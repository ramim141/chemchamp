import { useEffect, useRef } from "react";
import { ELEMENT_STYLES } from "../../data/chemistry3dModels";
import { useTheme } from "../../context/ThemeContext";
import { ENV_CHEM_SIM_TYPES, renderEnvChemScene } from "./envChemRenderers";
import { QUAL_CHEM_SIM_TYPES, renderQualChemScene } from "./qualChemRenderers";

function rotatePoint([x, y, z], rx, ry) {
  // Rotate around Y axis
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  // Rotate around X axis
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

function projectPoint([x, y, z], cx, cy, scale, fov = 8.5) {
  const factor = fov / (fov + z);
  return {
    sx: cx + x * scale * factor,
    sy: cy - y * scale * factor,
    z,
    factor,
  };
}

function getSn2Frame(t) {
  // Smooth ease-in-out
  const p = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  const ohX = -3.1 + p * 1.65; // -3.1 -> -1.45
  const brX = 1.45 + p * 1.65; // 1.45 -> 3.1
  const hTiltX = -0.52 + p * 1.04; // -0.52 -> 0 -> +0.52 (Umbrella inversion!)
  const hRadius = 1.08 + Math.sin(p * Math.PI) * 0.14;

  const atoms = [
    { el: "C", pos: [0, 0, 0] },
    { el: "OH", pos: [ohX, 0, 0] },
    { el: "Br", pos: [brX, 0, 0] },
    { el: "H", pos: [hTiltX, hRadius, 0] },
    { el: "H", pos: [hTiltX, -hRadius * 0.5, hRadius * 0.866] },
    { el: "H", pos: [hTiltX, -hRadius * 0.5, -hRadius * 0.866] },
  ];

  const bonds = [
    [0, 3],
    [0, 4],
    [0, 5],
  ];

  if (p > 0.25) {
    bonds.push([0, 1, p > 0.72 ? "single" : "dashed"]);
  }
  if (p < 0.75) {
    bonds.push([0, 2, p < 0.28 ? "single" : "dashed"]);
  }

  return { atoms, bonds, progress: p };
}

function createInitialGasParticles(count = 28) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const rad = 0.2 + ((i * 0.37) % 0.85);
    const y = -1.4 + ((i * 0.43) % 2.2);
    const speed = 0.9 + ((i * 0.29) % 0.7);
    const theta = (i * 1.7) % (Math.PI * 2);
    const phi = ((i * 0.9) % 1.8) - 0.9;
    return {
      x: Math.cos(angle) * rad,
      y,
      z: Math.sin(angle) * rad,
      vx: Math.cos(theta) * Math.cos(phi) * speed,
      vy: Math.sin(phi) * speed,
      vz: Math.sin(theta) * Math.cos(phi) * speed,
    };
  });
}

export default function Molecule3DCanvas({
  model,
  activeVariant = null,
  autoRotate = true,
  showLabels = true,
  showLonePairs = true,
  zoom = 1,
  sn2Progress = 0,
  sn2Playing = true,
  onSn2ProgressChange = null,
  gasParam = 0.35,
  gasPlaying = true,
  onGasParamChange = null,
  resetSignal = 0,
}) {
  const canvasRef = useRef(null);
  const { isDark } = useTheme();

  const rotRef = useRef({ x: 0.32, y: 0.55 });
  const velRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const sn2Ref = useRef(sn2Progress);
  const sn2DirRef = useRef(1);
  const gasRef = useRef(gasParam);
  const gasDirRef = useRef(1);
  const gasParticlesRef = useRef(createInitialGasParticles(28));
  const smoothZoomRef = useRef(zoom);
  const enterProgressRef = useRef(0);

  useEffect(() => {
    sn2Ref.current = sn2Progress;
  }, [sn2Progress]);

  useEffect(() => {
    gasRef.current = gasParam;
  }, [gasParam]);

  useEffect(() => {
    // Trigger smooth spring entrance whenever model or variant switches
    enterProgressRef.current = 0;
  }, [model?.id, activeVariant]);

  useEffect(() => {
    rotRef.current = { x: 0.32, y: 0.55 };
    velRef.current = { x: 0, y: 0 };
  }, [model?.id, resetSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !model) return;
    const ctx = canvas.getContext("2d");
    let animId = null;
    let lastTime = performance.now();

    const draw = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Resize canvas to crisp HiDPI using parent box (prevents flex height feedback loop)
      const rect = (canvas.parentElement || canvas).getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.min(2048, Math.floor(rect.width)));
      const height = Math.max(1, Math.min(2048, Math.floor(rect.height)));
      const targetW = Math.floor(width * dpr);
      const targetH = Math.floor(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle radial studio glow
      const cx = width / 2;
      const cy = height / 2;
      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.6);
      if (isDark) {
        bgGrad.addColorStop(0, "rgba(16, 185, 129, 0.10)");
        bgGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.35)");
        bgGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
      } else {
        bgGrad.addColorStop(0, "rgba(16, 185, 129, 0.12)");
        bgGrad.addColorStop(0.6, "rgba(241, 245, 249, 0.45)");
        bgGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Smooth entrance animation (cubic ease-out) & smooth zoom interpolation
      enterProgressRef.current = Math.min(1, enterProgressRef.current + dt * 4.2);
      const easeOut = 1 - Math.pow(1 - enterProgressRef.current, 3);
      const enterScale = 0.82 + 0.18 * easeOut;

      smoothZoomRef.current += (zoom - smoothZoomRef.current) * Math.min(1, dt * 12);
      const effectiveZoom = smoothZoomRef.current * enterScale;

      ctx.globalAlpha = easeOut;

      // Subtle floor grid ring for 3D depth reference
      const baseScale = Math.min(width, height) * 0.21 * effectiveZoom;
      if (!dragRef.current.active) {
        // Apply silky drag inertia
        rotRef.current.y += velRef.current.y;
        rotRef.current.x = Math.max(-1.45, Math.min(1.45, rotRef.current.x + velRef.current.x));
        velRef.current.x *= Math.pow(0.06, dt);
        velRef.current.y *= Math.pow(0.06, dt);

        if (autoRotate) {
          rotRef.current.y += dt * 0.55;
        }
      }

      // Advance SN2 reaction progress
      if (model.specialType === "sn2" && sn2Playing) {
        sn2Ref.current += dt * 0.26 * sn2DirRef.current;
        if (sn2Ref.current >= 1) {
          sn2Ref.current = 1;
          sn2DirRef.current = -1;
        } else if (sn2Ref.current <= 0) {
          sn2Ref.current = 0;
          sn2DirRef.current = 1;
        }
        if (onSn2ProgressChange) {
          onSn2ProgressChange(sn2Ref.current);
        }
      }

      // Advance Gas Law parameter oscillation
      if (model.specialType === "gas_law" && gasPlaying) {
        gasRef.current += dt * 0.16 * gasDirRef.current;
        if (gasRef.current >= 1) {
          gasRef.current = 1;
          gasDirRef.current = -1;
        } else if (gasRef.current <= 0) {
          gasRef.current = 0;
          gasDirRef.current = 1;
        }
        if (onGasParamChange) {
          onGasParamChange(gasRef.current);
        }
      }

      const rx = rotRef.current.x;
      const ry = rotRef.current.y;

      // Determine active atoms & bonds
      let atoms = model.atoms || [];
      let bonds = model.bonds || [];

      if (model.specialType === "sn2") {
        const frame = getSn2Frame(sn2Ref.current);
        atoms = frame.atoms;
        bonds = frame.bonds;
      } else if (model.variantData && activeVariant && model.variantData[activeVariant]) {
        atoms = model.variantData[activeVariant].atoms;
        bonds = model.variantData[activeVariant].bonds;
      }

      const renderQueue = [];

      // 0. Special 3D Gas Law, Environmental Chemistry & Qualitative Chemistry Simulation Renderer
      if (model.specialType === "gas_law" && QUAL_CHEM_SIM_TYPES.has(model.gasLawType)) {
        renderQualChemScene({
          gType: model.gasLawType,
          gVal: Math.max(0, Math.min(1, gasRef.current)),
          activeVariant,
          now,
          rx,
          ry,
          cx,
          cy,
          width,
          height,
          baseScale,
          isDark,
          showLabels,
          rotatePoint,
          projectPoint,
          renderQueue,
        });
      } else if (model.specialType === "gas_law" && ENV_CHEM_SIM_TYPES.has(model.gasLawType)) {
        renderEnvChemScene({
          gType: model.gasLawType,
          gVal: Math.max(0, Math.min(1, gasRef.current)),
          now,
          dt,
          rx,
          ry,
          cx,
          cy,
          baseScale,
          isDark,
          showLabels,
          particles: gasParticlesRef.current,
          rotatePoint,
          projectPoint,
          renderQueue,
        });
      } else if (model.specialType === "gas_law") {
        const gType = model.gasLawType || "boyle";
        const gVal = Math.max(0, Math.min(1, gasRef.current));
        const cylR = 1.28;
        const yBottom = -1.6;
        const yTop = 1.55;

        // Compute piston height & particle speed factor based on gas law
        let pistonY = 1.15;
        let speedScale = 1.0;
        let gasACount = 28;
        let showAttraction = false;
        let showRepulsion = false;
        let thermalLevel = 0.5; // 0 = cold, 1 = hot

        if (gType === "boyle") {
          const P = 1 + gVal * 4; // 1..5 atm
          const Vnorm = (10 / P - 2) / 8; // 1 down to 0
          pistonY = -0.68 + Vnorm * 1.98;
          speedScale = 1.05;
        } else if (gType === "charles") {
          pistonY = -0.52 + gVal * 1.85;
          const T = 173 + gVal * 400; // 173K..573K
          speedScale = Math.sqrt(T / 300) * 1.15;
          thermalLevel = gVal;
        } else if (gType === "dalton") {
          pistonY = 1.18;
          speedScale = 1.0;
          gasACount = Math.round((0.1 + gVal * 0.8) * 28);
        } else if (gType === "amagat") {
          const P = 10 + gVal * 590; // 10..600 atm
          pistonY = 1.22 - gVal * 1.85;
          speedScale = 0.95 + gVal * 0.45;
          showAttraction = P >= 45 && P <= 280;
          showRepulsion = P > 330;
        }

        const innerR = cylR - 0.14;
        const innerBottom = yBottom + 0.14;
        const innerTop = pistonY - 0.14;

        // Update 3D particle positions with cylinder + piston collision
        const particles = gasParticlesRef.current;
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          pt.x += pt.vx * dt * speedScale;
          pt.y += pt.vy * dt * speedScale;
          pt.z += pt.vz * dt * speedScale;

          if (pt.y < innerBottom) {
            pt.y = innerBottom;
            pt.vy = Math.abs(pt.vy);
          } else if (pt.y > innerTop) {
            pt.y = innerTop;
            pt.vy = -Math.abs(pt.vy);
          }

          const distXZ = Math.hypot(pt.x, pt.z);
          if (distXZ > innerR) {
            const nx = pt.x / distXZ;
            const nz = pt.z / distXZ;
            pt.x = nx * innerR;
            pt.z = nz * innerR;
            const dot = pt.vx * nx + pt.vz * nz;
            if (dot > 0) {
              pt.vx -= 2 * dot * nx;
              pt.vz -= 2 * dot * nz;
            }
          }
        }

        // Helper to project a horizontal 3D circle
        const makeRing = (yVal, radius, segs = 36) =>
          Array.from({ length: segs }, (_, idx) => {
            const a = (idx * Math.PI * 2) / segs;
            return projectPoint(
              rotatePoint([Math.cos(a) * radius, yVal, Math.sin(a) * radius], rx, ry),
              cx,
              cy,
              baseScale
            );
          });

        const botRing = makeRing(yBottom, cylR);
        const topRing = makeRing(yTop, cylR);
        const pisRing = makeRing(pistonY, cylR - 0.04);
        const pisTopRing = makeRing(pistonY + 0.2, cylR - 0.04);

        // Find leftmost and rightmost screen X of top & bottom rings for smooth glass silhouette
        const getExtremes = (ring) => {
          let left = ring[0];
          let right = ring[0];
          for (let i = 1; i < ring.length; i++) {
            if (ring[i].sx < left.sx) left = ring[i];
            if (ring[i].sx > right.sx) right = ring[i];
          }
          return { left, right };
        };
        const topExt = getExtremes(topRing);
        const botExt = getExtremes(botRing);

        // Queue cylinder glass back-wall, base plate & thermal burner
        renderQueue.push({
          z: 2.5,
          draw: () => {
            // Translucent cylindrical glass body shading
            const glassGrad = ctx.createLinearGradient(topExt.left.sx, 0, topExt.right.sx, 0);
            if (isDark) {
              glassGrad.addColorStop(0, "rgba(148, 163, 184, 0.14)");
              glassGrad.addColorStop(0.18, "rgba(255, 255, 255, 0.08)");
              glassGrad.addColorStop(0.5, "rgba(15, 23, 42, 0.08)");
              glassGrad.addColorStop(0.85, "rgba(56, 189, 248, 0.07)");
              glassGrad.addColorStop(1, "rgba(148, 163, 184, 0.16)");
            } else {
              glassGrad.addColorStop(0, "rgba(15, 23, 42, 0.08)");
              glassGrad.addColorStop(0.2, "rgba(255, 255, 255, 0.45)");
              glassGrad.addColorStop(0.5, "rgba(226, 232, 240, 0.12)");
              glassGrad.addColorStop(1, "rgba(15, 23, 42, 0.10)");
            }

            ctx.beginPath();
            ctx.moveTo(topExt.left.sx, topExt.left.sy);
            ctx.lineTo(botExt.left.sx, botExt.left.sy);
            ctx.lineTo(botExt.right.sx, botExt.right.sy);
            ctx.lineTo(topExt.right.sx, topExt.right.sy);
            ctx.closePath();
            ctx.fillStyle = glassGrad;
            ctx.fill();

            // Left & right crisp glass edge outlines
            ctx.beginPath();
            ctx.moveTo(topExt.left.sx, topExt.left.sy);
            ctx.lineTo(botExt.left.sx, botExt.left.sy);
            ctx.moveTo(topExt.right.sx, topExt.right.sy);
            ctx.lineTo(botExt.right.sx, botExt.right.sy);
            ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.42)" : "rgba(71, 85, 105, 0.45)";
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Specular vertical glass reflection highlight
            const specX1 = topExt.left.sx + (topExt.right.sx - topExt.left.sx) * 0.14;
            const specX2 = botExt.left.sx + (botExt.right.sx - botExt.left.sx) * 0.14;
            ctx.beginPath();
            ctx.moveTo(specX1, topExt.left.sy + 14);
            ctx.lineTo(specX2, botExt.left.sy - 14);
            ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(255, 255, 255, 0.7)";
            ctx.lineWidth = Math.max(3, 5 * zoom);
            ctx.lineCap = "round";
            ctx.stroke();

            // Metallic / glass base plate
            ctx.beginPath();
            botRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.closePath();
            ctx.fillStyle = isDark ? "rgba(30, 41, 59, 0.72)" : "rgba(148, 163, 184, 0.42)";
            ctx.fill();
            ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.55)" : "rgba(14, 165, 233, 0.65)";
            ctx.lineWidth = 1.8;
            ctx.stroke();

            // Multi-layer 3D Thermal Burner Flame / Ice Base for Charles's Law
            if (gType === "charles") {
              const baseCenter = projectPoint(rotatePoint([0, yBottom - 0.34, 0], rx, ry), cx, cy, baseScale);
              const glowR = (26 + thermalLevel * 26) * zoom;
              const heatGrad = ctx.createRadialGradient(
                baseCenter.sx,
                baseCenter.sy,
                2,
                baseCenter.sx,
                baseCenter.sy,
                glowR
              );
              if (thermalLevel < 0.35) {
                heatGrad.addColorStop(0, "rgba(224, 242, 254, 0.95)");
                heatGrad.addColorStop(0.45, "rgba(56, 189, 248, 0.6)");
                heatGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
              } else {
                heatGrad.addColorStop(0, "rgba(254, 249, 195, 0.95)");
                heatGrad.addColorStop(0.35, "rgba(251, 146, 60, 0.75)");
                heatGrad.addColorStop(0.7, "rgba(239, 68, 68, 0.35)");
                heatGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
              }
              ctx.beginPath();
              ctx.arc(baseCenter.sx, baseCenter.sy, glowR, 0, Math.PI * 2);
              ctx.fillStyle = heatGrad;
              ctx.fill();

              // Draw stylized inner flame teardrop when hot
              if (thermalLevel >= 0.35) {
                const fh = (14 + thermalLevel * 18) * zoom;
                const fw = (8 + thermalLevel * 6) * zoom;
                ctx.beginPath();
                ctx.moveTo(baseCenter.sx, baseCenter.sy - fh * 0.85);
                ctx.quadraticCurveTo(baseCenter.sx + fw, baseCenter.sy, baseCenter.sx, baseCenter.sy + fh * 0.35);
                ctx.quadraticCurveTo(baseCenter.sx - fw, baseCenter.sy, baseCenter.sx, baseCenter.sy - fh * 0.85);
                ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
                ctx.fill();
              }
            }
          },
        });

        // Graduated Volume Scale Ticks on front-right glass wall
        if (showLabels) {
          const tickLevels = [0.2, 0.4, 0.6, 0.8];
          renderQueue.push({
            z: -1.9,
            draw: () => {
              ctx.font = "600 9px Outfit, 'Noto Sans Bengali', sans-serif";
              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              tickLevels.forEach((lvl, idx) => {
                const ty = botExt.right.sy - lvl * (botExt.right.sy - topExt.right.sy);
                const tx = botExt.right.sx + (topExt.right.sx - botExt.right.sx) * lvl;
                ctx.beginPath();
                ctx.moveTo(tx - 8, ty);
                ctx.lineTo(tx, ty);
                ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(71, 85, 105, 0.6)";
                ctx.lineWidth = 1.2;
                ctx.stroke();
                ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.75)" : "rgba(71, 85, 105, 0.8)";
                ctx.fillText(`${(idx + 1) * 2.5}L`, tx + 5, ty);
              });
            },
          });
        }

        // Top rim ring (drawn in front)
        renderQueue.push({
          z: -2.0,
          draw: () => {
            ctx.beginPath();
            topRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.closePath();
            ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.45)" : "rgba(71, 85, 105, 0.5)";
            ctx.lineWidth = 1.8;
            ctx.stroke();
          },
        });

        // Queue 3D gas particles (+ van der Waals attraction lines for Amagat)
        const projParticles = particles.map((pt, idx) => {
          const rot = rotatePoint([pt.x, pt.y, pt.z], rx, ry);
          const proj = projectPoint(rot, cx, cy, baseScale);
          return { ...pt, ...proj, idx };
        });

        if (showAttraction) {
          for (let i = 0; i < projParticles.length; i++) {
            for (let j = i + 1; j < projParticles.length; j++) {
              const a = projParticles[i];
              const b = projParticles[j];
              const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
              if (d < 0.72) {
                renderQueue.push({
                  z: (a.z + b.z) / 2 + 0.05,
                  draw: () => {
                    ctx.beginPath();
                    ctx.moveTo(a.sx, a.sy);
                    ctx.lineTo(b.sx, b.sy);
                    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
                    ctx.lineWidth = 1.3;
                    ctx.setLineDash([3, 3]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                  },
                });
              }
            }
          }
        }

        projParticles.forEach((p, idx) => {
          const isSpeciesA = gType !== "dalton" || idx < gasACount;
          const r = (gType === "amagat" && showRepulsion ? 10.5 : 8.5) * zoom * p.factor;
          renderQueue.push({
            z: p.z,
            draw: () => {
              const grad = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.3, r * 0.1, p.sx, p.sy, r);
              if (gType === "charles") {
                if (thermalLevel < 0.35) {
                  grad.addColorStop(0, "#e0f2fe");
                  grad.addColorStop(0.6, "#38bdf8");
                  grad.addColorStop(1, "#0369a1");
                } else if (thermalLevel < 0.7) {
                  grad.addColorStop(0, "#d1fae5");
                  grad.addColorStop(0.6, "#10b981");
                  grad.addColorStop(1, "#065f46");
                } else {
                  grad.addColorStop(0, "#fef3c7");
                  grad.addColorStop(0.6, "#f97316");
                  grad.addColorStop(1, "#9a3412");
                }
              } else if (gType === "dalton") {
                if (isSpeciesA) {
                  grad.addColorStop(0, "#cffafe");
                  grad.addColorStop(0.6, "#06b6d4");
                  grad.addColorStop(1, "#155e75");
                } else {
                  grad.addColorStop(0, "#ffe4e6");
                  grad.addColorStop(0.6, "#f43f5e");
                  grad.addColorStop(1, "#9f1239");
                }
              } else if (gType === "amagat" && showRepulsion) {
                grad.addColorStop(0, "#fef08a");
                grad.addColorStop(0.6, "#f59e0b");
                grad.addColorStop(1, "#92400e");
              } else {
                grad.addColorStop(0, "#a7f3d0");
                grad.addColorStop(0.6, "#10b981");
                grad.addColorStop(1, "#064e3b");
              }

              ctx.beginPath();
              ctx.arc(p.sx, p.sy, Math.max(3, r), 0, Math.PI * 2);
              ctx.fillStyle = grad;
              ctx.fill();

              if (showRepulsion) {
                ctx.strokeStyle = "rgba(251, 191, 36, 0.5)";
                ctx.lineWidth = 1;
                ctx.stroke();
              }
            },
          });
        });

        // Queue 3D Movable Piston Disc + Rod
        const rodBot = projectPoint(rotatePoint([0, pistonY + 0.18, 0], rx, ry), cx, cy, baseScale);
        const rodTop = projectPoint(rotatePoint([0, yTop + 0.55, 0], rx, ry), cx, cy, baseScale);
        renderQueue.push({
          z: -0.15,
          draw: () => {
            // Piston lower disc
            ctx.beginPath();
            pisRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.closePath();
            ctx.fillStyle = isDark ? "rgba(16, 185, 129, 0.35)" : "rgba(5, 150, 105, 0.32)";
            ctx.fill();
            ctx.strokeStyle = "#10b981";
            ctx.lineWidth = 1.8;
            ctx.stroke();

            // Piston top metallic cap
            ctx.beginPath();
            pisTopRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.closePath();
            ctx.fillStyle = isDark ? "rgba(52, 211, 153, 0.42)" : "rgba(16, 185, 129, 0.38)";
            ctx.fill();
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Piston rod
            ctx.beginPath();
            ctx.moveTo(rodBot.sx, rodBot.sy);
            ctx.lineTo(rodTop.sx, rodTop.sy);
            ctx.strokeStyle = isDark ? "#cbd5e1" : "#475569";
            ctx.lineWidth = Math.max(4, 6 * zoom);
            ctx.lineCap = "round";
            ctx.stroke();

            // Handle bar on top of rod
            ctx.beginPath();
            ctx.moveTo(rodTop.sx - 18 * zoom, rodTop.sy);
            ctx.lineTo(rodTop.sx + 18 * zoom, rodTop.sy);
            ctx.strokeStyle = "#10b981";
            ctx.lineWidth = Math.max(4, 6 * zoom);
            ctx.stroke();

            // Optional crisp pill badge on top of piston rod
            if (showLabels) {
              const labelTxt =
                gType === "boyle"
                  ? `P = ${(1 + gVal * 4).toFixed(1)} atm`
                  : gType === "charles"
                  ? `T = ${Math.round(173 + gVal * 400)} K`
                  : gType === "dalton"
                  ? `X(N₂) = ${(0.1 + gVal * 0.8).toFixed(2)}`
                  : `P = ${Math.round(10 + gVal * 590)} atm`;
              ctx.font = "800 11px Outfit, 'Noto Sans Bengali', sans-serif";
              const tw = ctx.measureText(labelTxt).width;
              const bw = tw + 16;
              const bh = 20;
              const bx = rodTop.sx - bw / 2;
              const by = rodTop.sy - bh - 10;

              ctx.beginPath();
              ctx.roundRect(bx, by, bw, bh, 8);
              ctx.fillStyle = isDark ? "rgba(2, 6, 23, 0.88)" : "rgba(255, 255, 255, 0.92)";
              ctx.fill();
              ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
              ctx.lineWidth = 1.2;
              ctx.stroke();

              ctx.fillStyle = isDark ? "#34d399" : "#047857";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(labelTxt, rodTop.sx, by + bh / 2 + 0.5);
            }
          },
        });
      }

      // 1. Special Orbital Renderer (s, px, py, pz, dz2)
      if (model.specialType === "orbital") {
        const orb = activeVariant || "px";
        // Draw 3D XYZ axes
        const axes = [
          { label: "X", p1: [-2.1, 0, 0], p2: [2.1, 0, 0], color: "#f43f5e" },
          { label: "Y", p1: [0, -2.1, 0], p2: [0, 2.1, 0], color: "#10b981" },
          { label: "Z", p1: [0, 0, -2.1], p2: [0, 0, 2.1], color: "#38bdf8" },
        ];
        axes.forEach((ax) => {
          const a = projectPoint(rotatePoint(ax.p1, rx, ry), cx, cy, baseScale);
          const b = projectPoint(rotatePoint(ax.p2, rx, ry), cx, cy, baseScale);
          renderQueue.push({
            z: (a.z + b.z) / 2 + 1.5,
            draw: () => {
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.strokeStyle = isDark ? "rgba(148,163,184,0.35)" : "rgba(71,85,105,0.35)";
              ctx.lineWidth = 1.5;
              ctx.setLineDash([4, 4]);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = ax.color;
              ctx.font = "bold 12px Outfit, 'Noto Sans Bengali', sans-serif";
              ctx.fillText(ax.label, b.sx + 6, b.sy + 4);
            },
          });
        });

        // Nucleus dot
        const origin = projectPoint([0, 0, 0], cx, cy, baseScale);
        renderQueue.push({
          z: 0,
          draw: () => {
            ctx.beginPath();
            ctx.arc(origin.sx, origin.sy, 6, 0, Math.PI * 2);
            ctx.fillStyle = "#f59e0b";
            ctx.fill();
          },
        });

        const addLobe = (center, radius, colorTop, colorEdge, phaseText) => {
          const p = projectPoint(rotatePoint(center, rx, ry), cx, cy, baseScale);
          const r = radius * baseScale * p.factor;
          renderQueue.push({
            z: p.z,
            draw: () => {
              const g = ctx.createRadialGradient(p.sx - r * 0.25, p.sy - r * 0.25, r * 0.1, p.sx, p.sy, r);
              g.addColorStop(0, colorTop);
              g.addColorStop(1, colorEdge);
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, Math.max(4, r), 0, Math.PI * 2);
              ctx.fillStyle = g;
              ctx.fill();
              ctx.strokeStyle = colorTop;
              ctx.lineWidth = 1.2;
              ctx.stroke();
              if (showLabels && phaseText) {
                ctx.fillStyle = isDark ? "#ffffff" : "#0f172a";
                ctx.font = "bold 14px Outfit, 'Noto Sans Bengali', sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(phaseText, p.sx, p.sy);
              }
            },
          });
        };

        if (orb === "s") {
          addLobe([0, 0, 0], 1.35, "rgba(52, 211, 153, 0.75)", "rgba(16, 185, 129, 0.18)", "+");
        } else if (orb === "px") {
          addLobe([0.95, 0, 0], 0.85, "rgba(56, 189, 248, 0.82)", "rgba(14, 165, 233, 0.2)", "+");
          addLobe([-0.95, 0, 0], 0.85, "rgba(251, 113, 133, 0.82)", "rgba(225, 29, 72, 0.2)", "−");
        } else if (orb === "py") {
          addLobe([0, 0.95, 0], 0.85, "rgba(52, 211, 153, 0.82)", "rgba(16, 185, 129, 0.2)", "+");
          addLobe([0, -0.95, 0], 0.85, "rgba(251, 191, 36, 0.82)", "rgba(217, 119, 6, 0.2)", "−");
        } else if (orb === "pz") {
          addLobe([0, 0, 0.95], 0.85, "rgba(167, 139, 250, 0.82)", "rgba(124, 58, 237, 0.2)", "+");
          addLobe([0, 0, -0.95], 0.85, "rgba(244, 114, 182, 0.82)", "rgba(219, 39, 119, 0.2)", "−");
        } else if (orb === "dz2") {
          addLobe([0, 1.05, 0], 0.78, "rgba(56, 189, 248, 0.82)", "rgba(14, 165, 233, 0.2)", "+");
          addLobe([0, -1.05, 0], 0.78, "rgba(56, 189, 248, 0.82)", "rgba(14, 165, 233, 0.2)", "+");
          // Equatorial donut ring
          const ringPts = Array.from({ length: 32 }, (_, i) => {
            const a = (i * Math.PI * 2) / 32;
            return projectPoint(rotatePoint([Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92], rx, ry), cx, cy, baseScale);
          });
          renderQueue.push({
            z: 0.05,
            draw: () => {
              ctx.beginPath();
              ringPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
              ctx.closePath();
              ctx.strokeStyle = "rgba(251, 113, 133, 0.75)";
              ctx.lineWidth = Math.max(8, 12 * zoom);
              ctx.stroke();
            },
          });
        }
      }

      // 2. Mirror Plane (Chiral Enantiomers)
      if (model.mirrorPlane) {
        const corners = [
          [0, 1.85, 1.55],
          [0, 1.85, -1.55],
          [0, -1.55, -1.55],
          [0, -1.55, 1.55],
        ].map((pt) => projectPoint(rotatePoint(pt, rx, ry), cx, cy, baseScale));

        renderQueue.push({
          z: 0,
          draw: () => {
            ctx.beginPath();
            corners.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
            ctx.closePath();
            ctx.fillStyle = isDark ? "rgba(56, 189, 248, 0.12)" : "rgba(14, 165, 233, 0.14)";
            ctx.fill();
            ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
          },
        });
      }

      // 3. Benzene Delocalized Aromatic Rings
      if (model.aromaticRing) {
        const { radius, yOffset } = model.aromaticRing;
        [yOffset, -yOffset].forEach((yVal) => {
          const pts = Array.from({ length: 36 }, (_, i) => {
            const a = (i * Math.PI * 2) / 36;
            return projectPoint(rotatePoint([Math.cos(a) * radius, yVal, Math.sin(a) * radius], rx, ry), cx, cy, baseScale);
          });
          const avgZ = pts.reduce((acc, p) => acc + p.z, 0) / pts.length;
          renderQueue.push({
            z: avgZ,
            draw: () => {
              ctx.beginPath();
              pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
              ctx.closePath();
              ctx.strokeStyle = yVal > 0 ? "rgba(52, 211, 153, 0.65)" : "rgba(56, 189, 248, 0.55)";
              ctx.lineWidth = Math.max(3, 5 * zoom);
              ctx.setLineDash([8, 5]);
              ctx.stroke();
              ctx.setLineDash([]);
            },
          });
        });
      }

      // 4. Ethene Pi-Clouds
      if (model.piClouds && showLonePairs) {
        model.piClouds.forEach((cloud) => {
          const p = projectPoint(rotatePoint(cloud.pos, rx, ry), cx, cy, baseScale);
          renderQueue.push({
            z: p.z + 0.1,
            draw: () => {
              ctx.beginPath();
              ctx.ellipse(
                p.sx,
                p.sy,
                Math.max(8, cloud.rx * baseScale * p.factor),
                Math.max(5, cloud.ry * baseScale * p.factor),
                0,
                0,
                Math.PI * 2
              );
              ctx.fillStyle = cloud.color;
              ctx.fill();
              ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
              ctx.lineWidth = 1;
              ctx.stroke();
            },
          });
        });
      }

      // 5. Project all atoms
      const projectedAtoms = atoms.map((atom) => {
        const rotated = rotatePoint(atom.pos, rx, ry);
        const proj = projectPoint(rotated, cx, cy, baseScale);
        const style = ELEMENT_STYLES[atom.el] || ELEMENT_STYLES.C;
        return { ...atom, ...proj, style };
      });

      // 6. Queue Bonds
      bonds.forEach((bond) => {
        const [i, j, type = "single"] = bond;
        const a = projectedAtoms[i];
        const b = projectedAtoms[j];
        if (!a || !b) return;
        const avgZ = (a.z + b.z) / 2;

        renderQueue.push({
          z: avgZ + 0.02,
          draw: () => {
            const dx = b.sx - a.sx;
            const dy = b.sy - a.sy;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;

            const strokeColor =
              type === "coordinate"
                ? "#38bdf8"
                : type === "dashed"
                ? "#f59e0b"
                : isDark
                ? "#94a3b8"
                : "#64748b";

            const drawLine = (ox, oy, widthPx, dashed = false) => {
              ctx.beginPath();
              ctx.moveTo(a.sx + ox, a.sy + oy);
              ctx.lineTo(b.sx + ox, b.sy + oy);
              ctx.strokeStyle = strokeColor;
              ctx.lineWidth = widthPx;
              ctx.lineCap = "round";
              if (dashed) ctx.setLineDash([6, 5]);
              ctx.stroke();
              if (dashed) ctx.setLineDash([]);
            };

            if (type === "double") {
              const offset = 4.2 * zoom;
              drawLine(nx * offset, ny * offset, Math.max(2.5, 3.6 * zoom));
              drawLine(-nx * offset, -ny * offset, Math.max(2.5, 3.6 * zoom));
            } else if (type === "triple") {
              const offset = 5.5 * zoom;
              drawLine(0, 0, Math.max(2.2, 3.2 * zoom));
              drawLine(nx * offset, ny * offset, Math.max(2.2, 3.2 * zoom));
              drawLine(-nx * offset, -ny * offset, Math.max(2.2, 3.2 * zoom));
            } else if (type === "dashed") {
              drawLine(0, 0, Math.max(2.5, 3.5 * zoom), true);
            } else {
              drawLine(0, 0, Math.max(3, 5 * zoom));
            }
          },
        });
      });

      // 7. Queue Lone Pairs
      if (showLonePairs && model.lonePairs && model.lonePairs.length > 0) {
        model.lonePairs.forEach((lp) => {
          const tipPos = [
            lp.from[0] + lp.dir[0] * 0.75,
            lp.from[1] + lp.dir[1] * 0.75,
            lp.from[2] + lp.dir[2] * 0.75,
          ];
          const pFrom = projectPoint(rotatePoint(lp.from, rx, ry), cx, cy, baseScale);
          const pTip = projectPoint(rotatePoint(tipPos, rx, ry), cx, cy, baseScale);

          renderQueue.push({
            z: pTip.z,
            draw: () => {
              const r = 18 * zoom * pTip.factor;
              // Soft glowing teardrop
              ctx.beginPath();
              ctx.moveTo(pFrom.sx, pFrom.sy);
              ctx.lineTo(pTip.sx, pTip.sy);
              ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
              ctx.lineWidth = r * 0.8;
              ctx.lineCap = "round";
              ctx.stroke();

              const g = ctx.createRadialGradient(pTip.sx, pTip.sy, 2, pTip.sx, pTip.sy, r);
              g.addColorStop(0, "rgba(251, 191, 36, 0.55)");
              g.addColorStop(1, "rgba(245, 158, 11, 0.08)");
              ctx.beginPath();
              ctx.arc(pTip.sx, pTip.sy, r, 0, Math.PI * 2);
              ctx.fillStyle = g;
              ctx.fill();
              ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
              ctx.lineWidth = 1.2;
              ctx.setLineDash([3, 3]);
              ctx.stroke();
              ctx.setLineDash([]);

              // Two electron dots
              ctx.fillStyle = "#fbbf24";
              ctx.beginPath();
              ctx.arc(pTip.sx - 4, pTip.sy, 2.8, 0, Math.PI * 2);
              ctx.arc(pTip.sx + 4, pTip.sy, 2.8, 0, Math.PI * 2);
              ctx.fill();
            },
          });
        });
      }

      // 8. Queue Glossy 3D Atoms
      projectedAtoms.forEach((a) => {
        const radius = a.style.radius * zoom * a.factor;
        renderQueue.push({
          z: a.z,
          draw: () => {
            // Soft outer halo
            ctx.beginPath();
            ctx.arc(a.sx, a.sy, radius, 0, Math.PI * 2);
            const grad = ctx.createRadialGradient(
              a.sx - radius * 0.32,
              a.sy - radius * 0.32,
              radius * 0.1,
              a.sx,
              a.sy,
              radius
            );
            grad.addColorStop(0, a.style.highlight);
            grad.addColorStop(0.55, a.style.color);
            grad.addColorStop(1, isDark ? "#020617" : "#1e293b");
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.strokeStyle = isDark ? "rgba(255,255,255,0.18)" : "rgba(15,23,42,0.2)";
            ctx.lineWidth = 1;
            ctx.stroke();

            if (showLabels) {
              ctx.fillStyle = a.el === "H" ? "#0f172a" : "#ffffff";
              const fontSize = Math.max(9, Math.min(13, Math.round(radius * 0.62)));
              ctx.font = `800 ${fontSize}px Outfit, 'Noto Sans Bengali', sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(a.el, a.sx, a.sy + 0.5);
            }
          },
        });
      });

      // Painter's Algorithm: draw farthest (largest z) first
      renderQueue.sort((itemA, itemB) => itemB.z - itemA.z);
      renderQueue.forEach((item) => item.draw(ctx));

      ctx.restore();
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [model, activeVariant, autoRotate, showLabels, showLonePairs, zoom, sn2Playing, gasPlaying, isDark, onSn2ProgressChange, onGasParamChange]);

  const handlePointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    const stepY = dx * 0.011;
    const stepX = dy * 0.011;
    rotRef.current.y += stepY;
    rotRef.current.x = Math.max(-1.45, Math.min(1.45, rotRef.current.x + stepX));
    velRef.current = { x: stepX * 0.65, y: stepY * 0.65 };
  };

  const handlePointerUp = (e) => {
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing select-none"
      aria-label={`${model?.title || "3D"} ইন্টারেক্টিভ ৩ডি মডেল`}
    />
  );
}
