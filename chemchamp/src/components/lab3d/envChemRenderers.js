import { ELEMENT_STYLES } from "../../data/chemistry3dModels";

/**
 * Modular 3D Canvas Renderers for HSC Chemistry 2nd Paper Chapter 1 (Environmental Chemistry)
 * Supports 14 interactive 3D simulations using the shared rotatePoint / projectPoint / renderQueue pipeline.
 */

export const ENV_CHEM_SIM_TYPES = new Set([
  "graham",
  "gay_lussac",
  "avogadro",
  "maxwell",
  "andrews",
  "atmosphere",
  "ozone",
  "greenhouse",
  "acid_rain",
  "smog",
  "bronsted",
  "lewis",
  "eutrophication",
  "hardness",
]);

function draw3DSphere(ctx, sx, sy, rad, baseColor, highlightColor, label = "", showLabels = true, textColor = "#fff") {
  const r = Math.max(2.5, rad);
  const grad = ctx.createRadialGradient(sx - r * 0.32, sy - r * 0.32, r * 0.12, sx, sy, r);
  grad.addColorStop(0, highlightColor);
  grad.addColorStop(0.55, baseColor);
  grad.addColorStop(1, "rgba(2,6,23,0.85)");
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  if (showLabels && label && r >= 8) {
    ctx.fillStyle = textColor;
    ctx.font = `800 ${Math.max(8, Math.round(r * 0.72))}px 'Outfit', 'Noto Sans Bengali', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, sx, sy + 0.5);
  }
}

function draw3DAtom(ctx, el, sx, sy, factor, baseScale, showLabels, customLabel = null) {
  const style = ELEMENT_STYLES[el] || ELEMENT_STYLES.C;
  const rad = style.radius * (baseScale / 82) * factor;
  draw3DSphere(
    ctx,
    sx,
    sy,
    rad,
    style.color,
    style.highlight,
    customLabel !== null ? customLabel : el,
    showLabels,
    el === "H" ? "#0f172a" : "#ffffff"
  );
}

function draw3DBond(ctx, p1, p2, type = "single", isDark = true) {
  ctx.save();
  if (type === "dashed" || type === "coord") {
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = type === "coord" ? "#fbbf24" : isDark ? "rgba(148,163,184,0.8)" : "rgba(71,85,105,0.8)";
    ctx.lineWidth = type === "coord" ? 3 : 2.2;
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
    if (type === "coord") {
      // Draw arrowhead pointing from p1 to p2
      const mx = (p1.sx + p2.sx) / 2;
      const my = (p1.sy + p2.sy) / 2;
      const ang = Math.atan2(p2.sy - p1.sy, p2.sx - p1.sx);
      ctx.setLineDash([]);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ang) * 7, my + Math.sin(ang) * 7);
      ctx.lineTo(mx + Math.cos(ang + 2.4) * 6, my + Math.sin(ang + 2.4) * 6);
      ctx.lineTo(mx + Math.cos(ang - 2.4) * 6, my + Math.sin(ang - 2.4) * 6);
      ctx.closePath();
      ctx.fill();
    }
  } else if (type === "double") {
    const dx = p2.sx - p1.sx;
    const dy = p2.sy - p1.sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 3.2;
    const ny = (dx / len) * 3.2;
    ctx.strokeStyle = isDark ? "rgba(203,213,225,0.85)" : "rgba(51,65,85,0.85)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(p1.sx + nx, p1.sy + ny);
    ctx.lineTo(p2.sx + nx, p2.sy + ny);
    ctx.moveTo(p1.sx - nx, p1.sy - ny);
    ctx.lineTo(p2.sx - nx, p2.sy - ny);
    ctx.stroke();
  } else {
    ctx.strokeStyle = isDark ? "rgba(203,213,225,0.85)" : "rgba(51,65,85,0.85)";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
  }
  ctx.restore();
}

function draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark, wallTint = "rgba(56,189,248,0.10)") {
  const botRing = makeRing(yBottom, cylR);
  const topRing = makeRing(yTop, cylR);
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

  return {
    drawBack: () => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(topExt.left.sx, topExt.left.sy);
      ctx.lineTo(botExt.left.sx, botExt.left.sy);
      ctx.lineTo(botExt.right.sx, botExt.right.sy);
      ctx.lineTo(topExt.right.sx, topExt.right.sy);
      ctx.closePath();
      ctx.fillStyle = wallTint;
      ctx.fill();

      ctx.beginPath();
      botRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(30,41,59,0.75)" : "rgba(203,213,225,0.75)";
      ctx.fill();
      ctx.strokeStyle = isDark ? "rgba(148,163,184,0.45)" : "rgba(71,85,105,0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    },
    drawFront: () => {
      ctx.save();
      ctx.strokeStyle = isDark ? "rgba(148,163,184,0.48)" : "rgba(71,85,105,0.48)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(topExt.left.sx, topExt.left.sy);
      ctx.lineTo(botExt.left.sx, botExt.left.sy);
      ctx.moveTo(topExt.right.sx, topExt.right.sy);
      ctx.lineTo(botExt.right.sx, botExt.right.sy);
      ctx.stroke();

      ctx.beginPath();
      topRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.strokeStyle = isDark ? "rgba(226,232,240,0.42)" : "rgba(51,65,85,0.42)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    },
  };
}

export function renderEnvChemScene({
  gType,
  gVal,
  now,
  dt,
  rx,
  ry,
  cx,
  cy,
  baseScale,
  isDark,
  showLabels,
  particles,
  rotatePoint,
  projectPoint,
  renderQueue,
}) {
  const proj = (pt) => projectPoint(rotatePoint(pt, rx, ry), cx, cy, baseScale);
  const makeRing = (yVal, radius, segs = 32) =>
    Array.from({ length: segs }, (_, idx) => {
      const a = (idx * Math.PI * 2) / segs;
      return proj([Math.cos(a) * radius, yVal, Math.sin(a) * radius]);
    });
  const makeXRing = (xVal, radius, segs = 28) =>
    Array.from({ length: segs }, (_, idx) => {
      const a = (idx * Math.PI * 2) / segs;
      return proj([xVal, Math.cos(a) * radius, Math.sin(a) * radius]);
    });

  // 1. GRAHAM'S LAW OF DIFFUSION (Horizontal 3D Glass Tube: NH3 vs HCl -> NH4Cl white smoke ring)
  if (gType === "graham") {
    const xL = -2.35;
    const xR = 2.35;
    const tubeR = 0.62;
    const ringL = makeXRing(xL, tubeR);
    const ringR = makeXRing(xR, tubeR);
    // Meeting point at 59.5% from left (NH3 faster: d_NH3 / d_HCl = sqrt(36.5/17) = 1.465)
    const meetX = xL + 0.595 * (xR - xL);
    const nh3FrontX = xL + gVal * (meetX - xL);
    const hclFrontX = xR - gVal * (xR - meetX);

    renderQueue.push({
      z: 2.2,
      draw: (ctx) => {
        ctx.save();
        // Tube silhouette
        const topL = ringL.reduce((a, b) => (b.sy < a.sy ? b : a));
        const botL = ringL.reduce((a, b) => (b.sy > a.sy ? b : a));
        const topR = ringR.reduce((a, b) => (b.sy < a.sy ? b : a));
        const botR = ringR.reduce((a, b) => (b.sy > a.sy ? b : a));

        ctx.beginPath();
        ctx.moveTo(topL.sx, topL.sy);
        ctx.lineTo(topR.sx, topR.sy);
        ctx.lineTo(botR.sx, botR.sy);
        ctx.lineTo(botL.sx, botL.sy);
        ctx.closePath();
        ctx.fillStyle = isDark ? "rgba(56,189,248,0.08)" : "rgba(14,165,233,0.09)";
        ctx.fill();

        // Cotton plugs at both ends
        const drawPlug = (ring, color) => {
          ctx.beginPath();
          ring.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.45)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        };
        drawPlug(ringL, "rgba(56,189,248,0.55)");
        drawPlug(ringR, "rgba(251,191,36,0.55)");
        ctx.restore();
      },
    });

    // NH3 particles (left -> meetX, fast cyan)
    for (let i = 0; i < 16; i++) {
      const frac = ((i * 0.17 + now * 0.00055) % 1) * gVal;
      const px = xL + 0.15 + frac * (meetX - xL - 0.15);
      const ang = i * 2.1 + now * 0.0022;
      const rad = 0.12 + (i % 4) * 0.1;
      const p = proj([px, Math.cos(ang) * rad, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 6.5 * p.factor, "#06b6d4", "#cffafe"),
      });
    }

    // HCl particles (right -> meetX, slower amber)
    for (let i = 0; i < 14; i++) {
      const frac = ((i * 0.21 + now * 0.00037) % 1) * gVal;
      const px = xR - 0.15 - frac * (xR - meetX - 0.15);
      const ang = i * 1.9 - now * 0.0015;
      const rad = 0.12 + (i % 4) * 0.1;
      const p = proj([px, Math.cos(ang) * rad, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 7.5 * p.factor, "#f59e0b", "#fef3c7"),
      });
    }

    // White NH4Cl smoke ring forming when gVal > 0.72
    if (gVal > 0.72) {
      const ringAlpha = Math.min(1, (gVal - 0.72) / 0.28);
      const smokeRing = makeXRing(meetX, tubeR * 0.92, 24);
      renderQueue.push({
        z: 0,
        draw: (ctx) => {
          ctx.save();
          smokeRing.forEach((p, idx) => {
            const wobble = Math.sin(now * 0.004 + idx) * 2.5;
            const g = ctx.createRadialGradient(p.sx, p.sy, 1, p.sx, p.sy, (14 + wobble) * p.factor);
            g.addColorStop(0, `rgba(255,255,255,${0.85 * ringAlpha})`);
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, (14 + wobble) * p.factor, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        },
      });
    }

    // Front glass lines & labels
    renderQueue.push({
      z: -2.4,
      draw: (ctx) => {
        ctx.save();
        const topL = ringL.reduce((a, b) => (b.sy < a.sy ? b : a));
        const botL = ringL.reduce((a, b) => (b.sy > a.sy ? b : a));
        const topR = ringR.reduce((a, b) => (b.sy < a.sy ? b : a));
        const botR = ringR.reduce((a, b) => (b.sy > a.sy ? b : a));
        ctx.strokeStyle = isDark ? "rgba(148,163,184,0.55)" : "rgba(71,85,105,0.55)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(topL.sx, topL.sy);
        ctx.lineTo(topR.sx, topR.sy);
        ctx.moveTo(botL.sx, botL.sy);
        ctx.lineTo(botR.sx, botR.sy);
        ctx.stroke();

        if (showLabels) {
          const lblL = proj([xL, 1.0, 0]);
          const lblR = proj([xR, 1.0, 0]);
          const lblM = proj([meetX, -1.05, 0]);
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#38bdf8";
          ctx.fillText("NH₃ (M=17)", lblL.sx, lblL.sy);
          ctx.fillStyle = "#fbbf24";
          ctx.fillText("HCl (M=36.5)", lblR.sx, lblR.sy);
          if (gVal > 0.72) {
            ctx.fillStyle = "#ffffff";
            ctx.fillText("সাদা NH₄Cl বলয় (~59.5%)", lblM.sx, lblM.sy);
          } else {
            const pF1 = proj([nh3FrontX, 0.85, 0]);
            const pF2 = proj([hclFrontX, 0.85, 0]);
            ctx.fillStyle = "#67e8f9";
            ctx.fillText("→ দ্রুত", pF1.sx, pF1.sy);
            ctx.fillStyle = "#fcd34d";
            ctx.fillText("ধীর ←", pF2.sx, pF2.sy);
          }
        }
        ctx.restore();
      },
    });
    return;
  }

  // 2. GAY-LUSSAC'S LAW (Rigid bolted 3D cylinder, fixed V, heating increases P & particle velocity)
  if (gType === "gay_lussac") {
    const cylR = 1.24;
    const yBottom = -1.45;
    const yTop = 1.35;
    const shell = draw3DCylinderShell(
      ctxPlaceholder(),
      makeRing,
      yBottom,
      yTop,
      cylR,
      isDark,
      `rgba(${Math.round(56 + gVal * 195)}, ${Math.round(189 - gVal * 120)}, ${Math.round(248 - gVal * 210)}, 0.13)`
    );
    const speedScale = 0.65 + gVal * 1.9;
    const innerR = cylR - 0.14;

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      pt.x += pt.vx * dt * speedScale;
      pt.y += pt.vy * dt * speedScale;
      pt.z += pt.vz * dt * speedScale;
      if (pt.y < yBottom + 0.15) { pt.y = yBottom + 0.15; pt.vy = Math.abs(pt.vy); }
      if (pt.y > yTop - 0.15) { pt.y = yTop - 0.15; pt.vy = -Math.abs(pt.vy); }
      const d = Math.hypot(pt.x, pt.z);
      if (d > innerR) {
        const nx = pt.x / d, nz = pt.z / d;
        pt.x = nx * innerR; pt.z = nz * innerR;
        const dot = pt.vx * nx + pt.vz * nz;
        if (dot > 0) { pt.vx -= 2 * dot * nx; pt.vz -= 2 * dot * nz; }
      }
      const p = proj([pt.x, pt.y, pt.z]);
      const rCol = Math.round(56 + gVal * 195);
      const gCol = Math.round(189 - gVal * 125);
      const bCol = Math.round(248 - gVal * 215);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 7.2 * p.factor, `rgb(${rCol},${gCol},${bCol})`, "#ffffff"),
      });
    }

    renderQueue.push({
      z: 2.5,
      draw: (ctx) => {
        const s = draw3DCylinderShell(
          ctx, makeRing, yBottom, yTop, cylR, isDark,
          `rgba(${Math.round(56 + gVal * 195)}, ${Math.round(189 - gVal * 120)}, ${Math.round(248 - gVal * 210)}, 0.12)`
        );
        s.drawBack();
        // Burner glow underneath
        const baseC = proj([0, yBottom - 0.35, 0]);
        const heatR = (26 + gVal * 32) * baseC.factor;
        const grad = ctx.createRadialGradient(baseC.sx, baseC.sy, 2, baseC.sx, baseC.sy, heatR);
        grad.addColorStop(0, `rgba(251,146,60,${0.25 + gVal * 0.7})`);
        grad.addColorStop(1, "rgba(239,68,68,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(baseC.sx, baseC.sy, heatR, 0, Math.PI * 2);
        ctx.fill();
      },
    });

    renderQueue.push({
      z: -2.5,
      draw: (ctx) => {
        const s = draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark);
        s.drawFront();
        // Rigid steel bolted cap
        const capRing = makeRing(yTop, cylR + 0.06);
        ctx.beginPath();
        capRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(100,116,139,0.55)";
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (showLabels) {
          const topLbl = proj([0, yTop + 0.45, 0]);
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fbbf24";
          ctx.fillText(`🔒 V স্থির • P = ${(1 + gVal * 2).toFixed(2)} atm`, topLbl.sx, topLbl.sy);
        }
      },
    });
    void shell;
    return;
  }

  // 3. AVOGADRO'S LAW (Dynamic particle count n = 0.5..3.0 mol, piston rises linearly so V ∝ n)
  if (gType === "avogadro") {
    const cylR = 1.26;
    const yBottom = -1.55;
    const yTop = 1.55;
    const pistonY = -0.75 + gVal * 2.05;
    const activeCount = Math.max(6, Math.round(6 + gVal * (particles.length - 6)));
    const innerR = cylR - 0.14;

    for (let i = 0; i < activeCount; i++) {
      const pt = particles[i];
      pt.x += pt.vx * dt * 1.05;
      pt.y += pt.vy * dt * 1.05;
      pt.z += pt.vz * dt * 1.05;
      if (pt.y < yBottom + 0.14) { pt.y = yBottom + 0.14; pt.vy = Math.abs(pt.vy); }
      if (pt.y > pistonY - 0.14) { pt.y = pistonY - 0.14; pt.vy = -Math.abs(pt.vy); }
      const d = Math.hypot(pt.x, pt.z);
      if (d > innerR) {
        const nx = pt.x / d, nz = pt.z / d;
        pt.x = nx * innerR; pt.z = nz * innerR;
        const dot = pt.vx * nx + pt.vz * nz;
        if (dot > 0) { pt.vx -= 2 * dot * nx; pt.vz -= 2 * dot * nz; }
      }
      const p = proj([pt.x, pt.y, pt.z]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 7.2 * p.factor, "#10b981", "#a7f3d0"),
      });
    }

    renderQueue.push({
      z: 2.5,
      draw: (ctx) => draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark, "rgba(16,185,129,0.09)").drawBack(),
    });
    renderQueue.push({
      z: -2.4,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark).drawFront();
        const pisRing = makeRing(pistonY, cylR - 0.04);
        ctx.beginPath();
        pisRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(16,185,129,0.45)";
        ctx.fill();
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (showLabels) {
          const lbl = proj([0, pistonY + 0.42, 0]);
          const nMol = (0.5 + gVal * 2.5).toFixed(2);
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#34d399";
          ctx.fillText(`n = ${nMol} mol • V = ${(nMol * 22.4).toFixed(1)} L`, lbl.sx, lbl.sy);
        }
      },
    });
    return;
  }

  // 4. MAXWELL-BOLTZMANN SPEED DISTRIBUTION (Color-coded speeds: slow blue -> avg green -> fast red)
  if (gType === "maxwell") {
    const cylR = 1.32;
    const yBottom = -1.4;
    const yTop = 1.4;
    const tempScale = 0.65 + gVal * 1.85;
    const innerR = cylR - 0.14;

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      // Give each particle a realistic spread of speeds around the mean
      const individualFactor = 0.45 + ((i * 0.37) % 1.45);
      const spd = tempScale * individualFactor;
      pt.x += pt.vx * dt * spd;
      pt.y += pt.vy * dt * spd;
      pt.z += pt.vz * dt * spd;
      if (pt.y < yBottom + 0.14) { pt.y = yBottom + 0.14; pt.vy = Math.abs(pt.vy); }
      if (pt.y > yTop - 0.14) { pt.y = yTop - 0.14; pt.vy = -Math.abs(pt.vy); }
      const d = Math.hypot(pt.x, pt.z);
      if (d > innerR) {
        const nx = pt.x / d, nz = pt.z / d;
        pt.x = nx * innerR; pt.z = nz * innerR;
        const dot = pt.vx * nx + pt.vz * nz;
        if (dot > 0) { pt.vx -= 2 * dot * nx; pt.vz -= 2 * dot * nz; }
      }
      const p = proj([pt.x, pt.y, pt.z]);
      const col = spd < 1.0 ? ["#3b82f6", "#bfdbfe"] : spd < 1.85 ? ["#10b981", "#a7f3d0"] : ["#ef4444", "#fecaca"];
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 7.2 * p.factor, col[0], col[1]),
      });
    }

    renderQueue.push({
      z: 2.5,
      draw: (ctx) => draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark, "rgba(99,102,241,0.08)").drawBack(),
    });
    renderQueue.push({
      z: -2.5,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark).drawFront();
        if (showLabels) {
          const lbl = proj([0, yTop + 0.4, 0]);
          const T = Math.round(150 + gVal * 750);
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(`T = ${T} K  (নীল: ধীর • সবুজ: গড় • লাল: দ্রুত)`, lbl.sx, lbl.sy);
        }
      },
    });
    return;
  }

  // 5. ANDREWS CO2 ISOTHERM & CRITICAL TEMPERATURE (Liquefaction below Tc = 31.1°C)
  if (gType === "andrews") {
    const cylR = 1.24;
    const yBottom = -1.55;
    const yTop = 1.5;
    // gVal 0..1 controls compression (Volume decreases, Pressure rises)
    const pistonY = 1.15 - gVal * 1.85;
    const liquidLevel = gVal > 0.42 ? yBottom + Math.min(0.85, (gVal - 0.42) * 1.45) : yBottom;
    const innerR = cylR - 0.14;

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const isLiquidParticle = gVal > 0.42 && i < Math.floor((gVal - 0.42) * 38);
      const spd = isLiquidParticle ? 0.35 : 1.15;
      pt.x += pt.vx * dt * spd;
      pt.y += pt.vy * dt * spd;
      pt.z += pt.vz * dt * spd;

      const minY = isLiquidParticle ? yBottom + 0.1 : Math.max(liquidLevel + 0.12, yBottom + 0.14);
      const maxY = isLiquidParticle ? Math.max(minY + 0.05, liquidLevel - 0.08) : Math.max(minY + 0.1, pistonY - 0.12);
      if (pt.y < minY) { pt.y = minY; pt.vy = Math.abs(pt.vy); }
      if (pt.y > maxY) { pt.y = maxY; pt.vy = -Math.abs(pt.vy); }
      const d = Math.hypot(pt.x, pt.z);
      if (d > innerR) {
        const nx = pt.x / d, nz = pt.z / d;
        pt.x = nx * innerR; pt.z = nz * innerR;
        const dot = pt.vx * nx + pt.vz * nz;
        if (dot > 0) { pt.vx -= 2 * dot * nx; pt.vz -= 2 * dot * nz; }
      }
      const p = proj([pt.x, pt.y, pt.z]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) =>
          draw3DSphere(
            ctx, p.sx, p.sy,
            (isLiquidParticle ? 7.8 : 6.4) * p.factor,
            isLiquidParticle ? "#0284c7" : "#38bdf8",
            isLiquidParticle ? "#bae6fd" : "#e0f2fe"
          ),
      });
    }

    renderQueue.push({
      z: 2.5,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark, "rgba(14,165,233,0.09)").drawBack();
        // Shimmering liquid CO2 pool when gVal > 0.42
        if (gVal > 0.42) {
          const liqTop = makeRing(liquidLevel, cylR - 0.05);
          ctx.beginPath();
          liqTop.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.fillStyle = "rgba(14,165,233,0.42)";
          ctx.fill();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      },
    });
    renderQueue.push({
      z: -2.5,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark).drawFront();
        const pisRing = makeRing(pistonY, cylR - 0.04);
        ctx.beginPath();
        pisRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(148,163,184,0.5)";
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (showLabels) {
          const lbl = proj([0, yTop + 0.35, 0]);
          const phase = gVal < 0.42 ? "CO₂ গ্যাস (T = 21.5°C < T_c)" : gVal < 0.82 ? "গ্যাস + তরল CO₂ সাম্যাবস্থা" : "সম্পূর্ণ তরল CO₂!";
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = gVal > 0.42 ? "#38bdf8" : "#cbd5e1";
          ctx.fillText(phase, lbl.sx, lbl.sy);
        }
      },
    });
    return;
  }

  // 6. ATMOSPHERIC LAYERS (Concentric 3D Earth + 4 Shells + Orbiting Altitude Probe)
  if (gType === "atmosphere") {
    const earthCenter = proj([0, 0, 0]);
    const layers = [
      { name: "ট্রপোস্ফিয়ার (0–15 km)", r: 1.05, color: "rgba(56,189,248,0.22)", stroke: "#38bdf8", altMax: 15 },
      { name: "স্ট্র্যাটোস্ফিয়ার + O₃ (15–50 km)", r: 1.48, color: "rgba(16,185,129,0.18)", stroke: "#10b981", altMax: 50 },
      { name: "মেসোস্ফিয়ার (50–85 km)", r: 1.9, color: "rgba(168,85,247,0.14)", stroke: "#a855f7", altMax: 85 },
      { name: "থার্মোস্ফিয়ার (85–120+ km)", r: 2.32, color: "rgba(249,115,22,0.10)", stroke: "#f97316", altMax: 120 },
    ];

    const altKm = gVal * 120;
    const activeLayerIdx = altKm <= 15 ? 0 : altKm <= 50 ? 1 : altKm <= 85 ? 2 : 3;

    // Draw outer to inner translucent shells
    for (let i = layers.length - 1; i >= 0; i--) {
      const L = layers[i];
      const isAct = i === activeLayerIdx;
      const ring = makeRing(0, L.r, 40);
      renderQueue.push({
        z: 1.5 - i * 0.1,
        draw: (ctx) => {
          const radPx = L.r * baseScale * earthCenter.factor;
          ctx.save();
          ctx.beginPath();
          ctx.arc(earthCenter.sx, earthCenter.sy, radPx, 0, Math.PI * 2);
          ctx.fillStyle = L.color;
          ctx.fill();
          ctx.strokeStyle = isAct ? L.stroke : "rgba(148,163,184,0.28)";
          ctx.lineWidth = isAct ? 2.6 : 1;
          ctx.setLineDash(isAct ? [] : [4, 4]);
          ctx.stroke();

          // 3D equatorial tilted orbital ring
          ctx.setLineDash([]);
          ctx.beginPath();
          ring.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.strokeStyle = isAct ? L.stroke : "rgba(148,163,184,0.2)";
          ctx.lineWidth = isAct ? 1.8 : 0.8;
          ctx.stroke();
          ctx.restore();
        },
      });
    }

    // Earth core sphere
    renderQueue.push({
      z: 0,
      draw: (ctx) => {
        const er = 0.72 * baseScale * earthCenter.factor;
        draw3DSphere(ctx, earthCenter.sx, earthCenter.sy, er, "#0284c7", "#34d399", "পৃথিবী", showLabels);
      },
    });

    // Orbiting altitude probe
    const probeR = 0.82 + gVal * 1.5;
    const probeAng = now * 0.0014;
    const probePt = proj([Math.cos(probeAng) * probeR, Math.sin(probeAng * 0.7) * 0.45, Math.sin(probeAng) * probeR]);
    renderQueue.push({
      z: probePt.z - 0.5,
      draw: (ctx) => {
        draw3DSphere(ctx, probePt.sx, probePt.sy, 8.5 * probePt.factor, "#fbbf24", "#fef9c3");
        if (showLabels) {
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fde047";
          ctx.fillText(`🛰️ ${Math.round(altKm)} km — ${layers[activeLayerIdx].name}`, earthCenter.sx, earthCenter.sy - 2.45 * baseScale * earthCenter.factor);
        }
      },
    });
    return;
  }

  // 7. OZONE DEPLETION CHAIN REACTION (UV + CF2Cl2 -> Cl• + O3 -> ClO• + O2)
  if (gType === "ozone") {
    const stage = gVal < 0.35 ? 1 : gVal < 0.72 ? 2 : 3;
    const atoms = [];
    const bonds = [];

    if (stage === 1) {
      // UV cleaving Cl• from CF2Cl2
      const p = gVal / 0.35;
      atoms.push(
        { el: "C", pos: [-1.1, 0, 0], lbl: "C" },
        { el: "F", pos: [-1.85, 0.85, 0.4], lbl: "F" },
        { el: "F", pos: [-1.85, -0.85, 0.4], lbl: "F" },
        { el: "Cl", pos: [-1.2, 0, -1.05], lbl: "Cl" },
        { el: "Cl", pos: [0.0 + p * 1.7, 0, 0], lbl: "Cl•" }
      );
      bonds.push([0, 1, "single"], [0, 2, "single"], [0, 3, "single"]);
      if (p < 0.75) bonds.push([0, 4, p < 0.3 ? "single" : "dashed"]);
    } else if (stage === 2) {
      // Cl• attacks O3 -> ClO• + O2
      const p = (gVal - 0.35) / 0.37;
      atoms.push(
        { el: "Cl", pos: [-2.1 + p * 1.35, 0.2, 0], lbl: "Cl•" },
        { el: "O", pos: [0.2 - p * 0.45, 0.35, 0], lbl: "O" },
        { el: "O", pos: [1.05 + p * 0.4, -0.35, 0], lbl: "O" },
        { el: "O", pos: [1.85 + p * 0.4, 0.35, 0], lbl: "O" }
      );
      if (p > 0.35) bonds.push([0, 1, p > 0.7 ? "single" : "dashed"]);
      if (p < 0.7) bonds.push([1, 2, p < 0.3 ? "single" : "dashed"]);
      bonds.push([2, 3, "double"]);
    } else {
      // ClO• + O• -> Cl• + O2 (Catalyst regenerated!)
      const p = (gVal - 0.72) / 0.28;
      atoms.push(
        { el: "Cl", pos: [-0.9 - p * 1.0, 0.2, 0], lbl: "Cl•" },
        { el: "O", pos: [0.25 + p * 0.55, 0.15, 0], lbl: "O" },
        { el: "O", pos: [2.05 - p * 0.45, 0.15, 0], lbl: "O" }
      );
      if (p < 0.65) bonds.push([0, 1, p < 0.25 ? "single" : "dashed"]);
      if (p > 0.35) bonds.push([1, 2, p > 0.75 ? "double" : "dashed"]);
    }

    const projected = atoms.map((a) => ({ ...a, p: proj(a.pos) }));
    bonds.forEach(([i, j, type]) => {
      const a = projected[i].p;
      const b = projected[j].p;
      renderQueue.push({
        z: (a.z + b.z) / 2,
        draw: (ctx) => draw3DBond(ctx, a, b, type, isDark),
      });
    });
    projected.forEach((a) => {
      renderQueue.push({
        z: a.p.z,
        draw: (ctx) => draw3DAtom(ctx, a.el, a.p.sx, a.p.sy, a.p.factor, baseScale, showLabels, a.lbl),
      });
    });

    // UV beam in stage 1
    if (stage === 1) {
      const uvStart = proj([-0.5, 2.0, 0]);
      const uvEnd = proj([-0.4, 0.15, 0]);
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(uvStart.sx, uvStart.sy);
          ctx.lineTo(uvEnd.sx, uvEnd.sy);
          ctx.stroke();
          if (showLabels) {
            ctx.fillStyle = "#d8b4fe";
            ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("⚡ UV রশ্মি (hν)", uvStart.sx, uvStart.sy - 8);
          }
          ctx.restore();
        },
      });
    }

    if (showLabels) {
      const lbl = proj([0, -1.65, 0]);
      const stageTxt =
        stage === 1
          ? "ধাপ ১: UV রশ্মিতে CF₂Cl₂ → CF₂Cl• + Cl•"
          : stage === 2
          ? "ধাপ ২: Cl• + O₃ → ClO• + O₂ (ওজোন ক্ষয়)"
          : "ধাপ ৩: ClO• + O → Cl• + O₂ (Cl• পুনরুৎপন্ন!)";
      renderQueue.push({
        z: -2.6,
        draw: (ctx) => {
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#34d399";
          ctx.fillText(stageTxt, lbl.sx, lbl.sy);
        },
      });
    }
    return;
  }

  // 8. GREENHOUSE EFFECT & IR VIBRATION (CO2 molecules vibrating & trapping outgoing IR rays)
  if (gType === "greenhouse") {
    const surfaceRing = makeRing(-1.45, 2.05, 36);
    const atmoRing = makeRing(0.55, 2.05, 36);

    // Earth surface + greenhouse gas layer
    renderQueue.push({
      z: 2.2,
      draw: (ctx) => {
        ctx.save();
        ctx.beginPath();
        surfaceRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = `rgba(${Math.round(16 + gVal * 180)}, ${Math.round(145 - gVal * 70)}, ${Math.round(90 - gVal * 60)}, 0.45)`;
        ctx.fill();
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        atmoRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = `rgba(239,68,68,${0.08 + gVal * 0.22})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(248,113,113,${0.35 + gVal * 0.5})`;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();
      },
    });

    // Vibrating CO2 molecules in the atmosphere layer
    const co2Count = Math.max(2, Math.round(2 + gVal * 4));
    const vib = Math.sin(now * 0.012) * (0.06 + gVal * 0.14);
    for (let i = 0; i < co2Count; i++) {
      const ang = (i * Math.PI * 2) / co2Count + 0.4;
      const mx = Math.cos(ang) * 1.15;
      const mz = Math.sin(ang) * 1.15;
      const my = 0.55 + (i % 2 === 0 ? 0.15 : -0.15);
      const pC = proj([mx, my + vib, mz]);
      const pO1 = proj([mx - 0.42, my - vib, mz]);
      const pO2 = proj([mx + 0.42, my - vib, mz]);
      renderQueue.push({
        z: pC.z,
        draw: (ctx) => {
          draw3DBond(ctx, pO1, pC, "double", isDark);
          draw3DBond(ctx, pC, pO2, "double", isDark);
          draw3DSphere(ctx, pO1.sx, pO1.sy, 7 * pO1.factor, "#ef4444", "#fca5a5");
          draw3DSphere(ctx, pC.sx, pC.sy, 8 * pC.factor, "#475569", "#cbd5e1");
          draw3DSphere(ctx, pO2.sx, pO2.sy, 7 * pO2.factor, "#ef4444", "#fca5a5");
        },
      });
    }

    // Incoming Solar Rays (yellow) + Outgoing/Trapped IR Rays (red)
    renderQueue.push({
      z: -2.2,
      draw: (ctx) => {
        ctx.save();
        const sunTop = proj([-1.2, 2.0, 0]);
        const sunHit = proj([-0.5, -1.4, 0]);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sunTop.sx, sunTop.sy);
        ctx.lineTo(sunHit.sx, sunHit.sy);
        ctx.stroke();

        // Outgoing IR ray bounced back by CO2 layer
        const irUp = proj([0.4, 0.55, 0]);
        const irBack = proj([1.0, -1.4, 0]);
        ctx.strokeStyle = "#f87171";
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2.2 + gVal * 1.5;
        ctx.beginPath();
        ctx.moveTo(sunHit.sx, sunHit.sy);
        ctx.lineTo(irUp.sx, irUp.sy);
        ctx.lineTo(irBack.sx, irBack.sy);
        ctx.stroke();

        if (showLabels) {
          ctx.setLineDash([]);
          ctx.font = "800 10.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fde047";
          ctx.fillText("☀️ স্বল্পতরঙ্গ সৌর রশ্মি", sunTop.sx, sunTop.sy - 6);
          ctx.fillStyle = "#f87171";
          ctx.fillText(`🔥 IR তাপ শোষণ (CO₂: ${Math.round(280 + gVal * 320)} ppm)`, irUp.sx, irUp.sy - 16);
        }
        ctx.restore();
      },
    });
    return;
  }

  // 9. ACID RAIN FORMATION (SO2/NO2 rising -> Cloud H2SO4/HNO3 -> Color-coded pH rain droplets)
  if (gType === "acid_rain") {
    const ph = 5.6 - gVal * 2.2; // 5.6 down to 3.4
    const rainColor = ph > 5.0 ? "#38bdf8" : ph > 4.2 ? "#fbbf24" : "#f43f5e";
    const groundRing = makeRing(-1.5, 1.9, 32);

    renderQueue.push({
      z: 2.0,
      draw: (ctx) => {
        ctx.beginPath();
        groundRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(51,65,85,0.55)";
        ctx.fill();
        ctx.strokeStyle = rainColor;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      },
    });

    // Cloud puffs at top (y = 1.15)
    const cloudOffsets = [[-0.9, 1.15, 0], [0, 1.32, 0.25], [0.95, 1.15, -0.15], [-0.35, 1.08, -0.45], [0.45, 1.1, 0.4]];
    cloudOffsets.forEach(([x, y, z]) => {
      const p = proj([x, y, z]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) =>
          draw3DSphere(
            ctx, p.sx, p.sy, 26 * p.factor,
            ph > 5.0 ? "#94a3b8" : "#64748b",
            "#e2e8f0"
          ),
      });
    });

    // Rising SO2/NO2 emission bubbles on left
    const emitCount = Math.round(4 + gVal * 10);
    for (let i = 0; i < emitCount; i++) {
      const t = (now * 0.0005 + i / emitCount) % 1;
      const p = proj([-1.15 + Math.sin(t * 6 + i) * 0.22, -1.4 + t * 2.4, Math.cos(i * 2) * 0.35]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 6.2 * p.factor, "#eab308", "#fef08a"),
      });
    }

    // Falling acidic rain drops on right
    for (let i = 0; i < 16; i++) {
      const t = (now * 0.0009 + i * 0.0625) % 1;
      const x = -0.3 + ((i * 0.31) % 1.55);
      const z = ((i * 0.47) % 1.1) - 0.55;
      const y1 = 0.95 - t * 2.35;
      const p1 = proj([x, y1, z]);
      const p2 = proj([x, y1 - 0.22, z]);
      renderQueue.push({
        z: p1.z,
        draw: (ctx) => {
          ctx.strokeStyle = rainColor;
          ctx.lineWidth = 2.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        },
      });
    }

    if (showLabels) {
      const topLbl = proj([0, 1.85, 0]);
      const botLbl = proj([0, -1.85, 0]);
      renderQueue.push({
        z: -2.5,
        draw: (ctx) => {
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fde047";
          ctx.fillText("মেঘে বিক্রিয়া: SO₂ + NO₂ + H₂O → H₂SO₄ + HNO₃", topLbl.sx, topLbl.sy);
          ctx.fillStyle = rainColor;
          ctx.fillText(`বৃষ্টির pH = ${ph.toFixed(1)} ${ph < 5.0 ? "(অ্যাসিড বৃষ্টি!)" : "(স্বাভাবিক বৃষ্টি)"}`, botLbl.sx, botLbl.sy);
        },
      });
    }
    return;
  }

  // 10. PHOTOCHEMICAL SMOG (Diurnal 6 AM -> 6 PM sun arc + NO -> NO2 -> O3/PAN haze)
  if (gType === "smog") {
    const hour = 6 + gVal * 12; // 6:00 to 18:00
    const sunAng = Math.PI * (1 - gVal); // Left (morning) -> Top (noon) -> Right (evening)
    const sunPos = [Math.cos(sunAng) * 1.9, 0.2 + Math.sin(sunAng) * 1.65, -0.3];
    const uvIntensity = Math.sin(sunAng);
    const smogLevel = Math.exp(-Math.pow((hour - 13.5) / 3.2, 2)); // peaks around 1:30 PM

    const baseRing = makeRing(-1.4, 2.0, 32);
    renderQueue.push({
      z: 2.2,
      draw: (ctx) => {
        ctx.beginPath();
        baseRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(30,41,59,0.7)";
        ctx.fill();
        ctx.strokeStyle = "rgba(148,163,184,0.4)";
        ctx.stroke();

        // Brownish photochemical smog haze dome
        const c = proj([0, -0.4, 0]);
        const r = 1.65 * baseScale * c.factor;
        const g = ctx.createRadialGradient(c.sx, c.sy, 8, c.sx, c.sy, r);
        g.addColorStop(0, `rgba(217,119,6,${0.08 + smogLevel * 0.42})`);
        g.addColorStop(1, "rgba(217,119,6,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.sx, c.sy, r, 0, Math.PI * 2);
        ctx.fill();
      },
    });

    // Sun sphere
    const pSun = proj(sunPos);
    renderQueue.push({
      z: pSun.z,
      draw: (ctx) => draw3DSphere(ctx, pSun.sx, pSun.sy, (14 + uvIntensity * 8) * pSun.factor, "#f59e0b", "#fef9c3"),
    });

    // Pollutant particles (NO=blue morning -> NO2=amber -> O3/PAN=rose midday)
    for (let i = 0; i < 20; i++) {
      const ang = i * 1.3 + now * 0.0008;
      const r = 0.35 + (i % 5) * 0.28;
      const y = -1.1 + ((i * 0.19) % 1.3);
      const p = proj([Math.cos(ang) * r, y, Math.sin(ang) * r]);
      const col =
        gVal < 0.3
          ? ["#38bdf8", "#bae6fd"]
          : gVal < 0.65
          ? ["#f59e0b", "#fde68a"]
          : ["#f43f5e", "#fecdd3"];
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 6.8 * p.factor, col[0], col[1]),
      });
    }

    if (showLabels) {
      const lbl = proj([0, -1.8, 0]);
      const hh = Math.floor(hour);
      const phaseTxt =
        hour < 10 ? "সকাল: যানবাহনের NO + VOC নির্গমন" : hour < 15 ? "দুপুর: UV-তে O₃ + PAN তীব্র ধোঁয়াশা!" : "বিকেল: স্মগ ধীরে ধীরে হ্রাস";
      renderQueue.push({
        z: -2.5,
        draw: (ctx) => {
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fbbf24";
          ctx.fillText(`🕒 ${hh}:00 — ${phaseTxt}`, lbl.sx, lbl.sy);
        },
      });
    }
    return;
  }

  // 11. BRONSTED-LOWRY PROTON TRANSFER (NH3 + H2O <=> NH4+ + OH-)
  if (gType === "bronsted") {
    const p = gVal < 0.5 ? 2 * gVal * gVal : 1 - Math.pow(-2 * gVal + 2, 2) / 2;
    const hTransferX = 0.72 - p * 1.44; // Moves from H2O (+0.72) to NH3 (-0.72)
    const nhAngle = -0.35 + p * 0.18; // NH3 slightly flattens into tetrahedral NH4+

    const atoms = [
      { el: "N", pos: [-1.45, 0, 0], lbl: p > 0.6 ? "N⁺" : "N" },
      { el: "H", pos: [-2.15 + nhAngle * 0.4, 0.85, 0], lbl: "H" },
      { el: "H", pos: [-2.15 + nhAngle * 0.4, -0.45, 0.74], lbl: "H" },
      { el: "H", pos: [-2.15 + nhAngle * 0.4, -0.45, -0.74], lbl: "H" },
      // Transferring proton H+
      { el: "H", pos: [hTransferX, Math.sin(p * Math.PI) * 0.25, 0], lbl: "H⁺" },
      // Water -> OH-
      { el: "O", pos: [1.55, 0, 0], lbl: p > 0.6 ? "O⁻" : "O" },
      { el: "H", pos: [2.25, 0.75, 0.2], lbl: "H" },
    ];
    const bonds = [
      [0, 1, "single"], [0, 2, "single"], [0, 3, "single"],
      [5, 6, "single"],
    ];
    if (p > 0.22) bonds.push([0, 4, p > 0.72 ? "single" : "dashed"]);
    if (p < 0.78) bonds.push([5, 4, p < 0.28 ? "single" : "dashed"]);

    const projected = atoms.map((a) => ({ ...a, p: proj(a.pos) }));
    bonds.forEach(([i, j, type]) => {
      renderQueue.push({
        z: (projected[i].p.z + projected[j].p.z) / 2,
        draw: (ctx) => draw3DBond(ctx, projected[i].p, projected[j].p, type, isDark),
      });
    });
    projected.forEach((a, idx) => {
      renderQueue.push({
        z: a.p.z,
        draw: (ctx) => {
          if (idx === 4) {
            // Glowing H+ proton
            draw3DSphere(ctx, a.p.sx, a.p.sy, 11 * a.p.factor, "#f59e0b", "#fef9c3", "H⁺", showLabels, "#0f172a");
          } else {
            draw3DAtom(ctx, a.el, a.p.sx, a.p.sy, a.p.factor, baseScale, showLabels, a.lbl);
          }
        },
      });
    });

    if (showLabels) {
      const lbl = proj([0, -1.55, 0]);
      renderQueue.push({
        z: -2.5,
        draw: (ctx) => {
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#34d399";
          ctx.fillText(
            p < 0.5 ? "NH₃ (ক্ষারক) + H₂O (অম্ল) — H⁺ দান" : "NH₄⁺ (অনুবন্ধী অম্ল) + OH⁻ (অনুবন্ধী ক্ষারক)",
            lbl.sx,
            lbl.sy
          );
        },
      });
    }
    return;
  }

  // 12. LEWIS ACID-BASE ADDUCT (NH3 -> BF3: Planar sp2 120° bends into Tetrahedral sp3 109.5°)
  if (gType === "lewis") {
    const p = gVal < 0.5 ? 2 * gVal * gVal : 1 - Math.pow(-2 * gVal + 2, 2) / 2;
    const nX = -1.65 + p * 0.85; // -1.65 -> -0.80
    const bX = 1.45 - p * 0.65;  // +1.45 -> +0.80
    // F atoms bend from planar (x = bX) to tetrahedral (+0.48 behind B)
    const fBend = p * 0.52;
    const fRad = 1.18 - p * 0.08;

    const atoms = [
      { el: "N", pos: [nX, 0, 0], lbl: "N" },
      { el: "H", pos: [nX - 0.52, 0.88, 0], lbl: "H" },
      { el: "H", pos: [nX - 0.52, -0.44, 0.76], lbl: "H" },
      { el: "H", pos: [nX - 0.52, -0.44, -0.76], lbl: "H" },
      { el: "B", pos: [bX, 0, 0], lbl: "B" },
      { el: "F", pos: [bX + fBend, fRad, 0], lbl: "F" },
      { el: "F", pos: [bX + fBend, -fRad * 0.5, fRad * 0.866], lbl: "F" },
      { el: "F", pos: [bX + fBend, -fRad * 0.5, -fRad * 0.866], lbl: "F" },
    ];
    const bonds = [
      [0, 1, "single"], [0, 2, "single"], [0, 3, "single"],
      [4, 5, "single"], [4, 6, "single"], [4, 7, "single"],
    ];
    if (p > 0.25) bonds.push([0, 4, "coord"]);

    const projected = atoms.map((a) => ({ ...a, p: proj(a.pos) }));
    bonds.forEach(([i, j, type]) => {
      renderQueue.push({
        z: (projected[i].p.z + projected[j].p.z) / 2,
        draw: (ctx) => draw3DBond(ctx, projected[i].p, projected[j].p, type, isDark),
      });
    });
    projected.forEach((a) => {
      renderQueue.push({
        z: a.p.z,
        draw: (ctx) => draw3DAtom(ctx, a.el, a.p.sx, a.p.sy, a.p.factor, baseScale, showLabels, a.lbl),
      });
    });

    if (showLabels) {
      const lbl = proj([0, -1.65, 0]);
      const angle = (120 - p * 10.5).toFixed(1);
      renderQueue.push({
        z: -2.5,
        draw: (ctx) => {
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fbbf24";
          ctx.fillText(`∠F-B-F = ${angle}° • B সংকরায়ণ: ${p > 0.55 ? "sp³ (চতুস্তলকীয়)" : "sp² (সমতলীয়)"}`, lbl.sx, lbl.sy);
        },
      });
    }
    return;
  }

  // 13. EUTROPHICATION & DO/BOD SIMULATOR (3D Water Tank: Algal bloom grows, O2 bubbles deplete)
  if (gType === "eutrophication") {
    const cylR = 1.45;
    const yBottom = -1.45;
    const yTop = 1.25;
    const doVal = Math.max(0.8, 8.8 - gVal * 7.6); // 8.8 mg/L down to 1.2 mg/L
    const waterTint = `rgba(${Math.round(14 + gVal * 45)}, ${Math.round(165 - gVal * 45)}, ${Math.round(233 - gVal * 185)}, 0.22)`;

    renderQueue.push({
      z: 2.5,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark, waterTint).drawBack();
        // Green Algal Bloom surface mat thickening with gVal
        if (gVal > 0.15) {
          const algaeRing = makeRing(yTop - 0.08, cylR - 0.04);
          ctx.beginPath();
          algaeRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.fillStyle = `rgba(34,197,94,${Math.min(0.88, gVal * 0.95)})`;
          ctx.fill();
          ctx.strokeStyle = "#4ade80";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      },
    });

    // Dissolved O2 bubbles (many at low waste, very few at high waste)
    const o2Count = Math.max(2, Math.round((1 - gVal) * 20));
    for (let i = 0; i < o2Count; i++) {
      const ang = i * 2.1 + now * 0.0007;
      const rad = 0.25 + (i % 4) * 0.25;
      const y = yBottom + 0.2 + ((now * 0.00035 + i * 0.17) % 1) * (yTop - yBottom - 0.45);
      const p = proj([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 6.2 * p.factor, "#38bdf8", "#e0f2fe"),
      });
    }

    // Organic waste / bacteria particles increasing with gVal
    const wasteCount = Math.round(gVal * 18);
    for (let i = 0; i < wasteCount; i++) {
      const ang = i * 1.7 - now * 0.0005;
      const rad = 0.2 + (i % 5) * 0.22;
      const y = yBottom + 0.25 + ((i * 0.29) % 1.8);
      const p = proj([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 5.5 * p.factor, "#84cc16", "#d9f99d"),
      });
    }

    renderQueue.push({
      z: -2.5,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark).drawFront();
        if (showLabels) {
          const lbl = proj([0, yTop + 0.42, 0]);
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = doVal < 4 ? "#f43f5e" : "#38bdf8";
          ctx.fillText(
            `DO = ${doVal.toFixed(1)} mg/L ${doVal < 4 ? "⚠️ অক্সিজেন সংকট (মাছের মৃত্যু!)" : "✅ সুস্থ জলজ পরিবেশ"}`,
            lbl.sx,
            lbl.sy
          );
        }
      },
    });
    return;
  }

  // 14. WATER HARDNESS & PERMUTIT ION-EXCHANGE COLUMN (Ca2+/Mg2+ trapped, Na+ released)
  if (gType === "hardness") {
    const cylR = 1.05;
    const yBottom = -1.65;
    const yTop = 1.65;

    renderQueue.push({
      z: 2.5,
      draw: (ctx) => draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark, "rgba(56,189,248,0.08)").drawBack(),
    });

    // Packed amber Permutit / Zeolite resin beads in the middle zone (-0.75 to +0.75)
    for (let i = 0; i < 18; i++) {
      const ang = i * 2.399;
      const rad = 0.28 + (i % 3) * 0.24;
      const y = -0.68 + (i / 17) * 1.36;
      const p = proj([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 9.5 * p.factor, "#d97706", "#fde68a"),
      });
    }

    // Flowing ions: top half = Ca2+ (orange) & Mg2+ (purple); after resin bed = Na+ (cyan)
    for (let i = 0; i < 14; i++) {
      const flow = (gVal * 0.8 + now * 0.00035 + i / 14) % 1;
      const y = yTop - 0.15 - flow * (yTop - yBottom - 0.3);
      const ang = i * 1.6;
      const rad = 0.35 + (i % 3) * 0.18;
      const p = proj([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
      const isSwapped = y < -0.15;
      const col = isSwapped
        ? ["#38bdf8", "#e0f2fe", "Na⁺"]
        : i % 2 === 0
        ? ["#f97316", "#fed7aa", "Ca²⁺"]
        : ["#a855f7", "#e9d5ff", "Mg²⁺"];
      renderQueue.push({
        z: p.z - 0.05,
        draw: (ctx) => draw3DSphere(ctx, p.sx, p.sy, 8.2 * p.factor, col[0], col[1], col[2], showLabels),
      });
    }

    renderQueue.push({
      z: -2.5,
      draw: (ctx) => {
        draw3DCylinderShell(ctx, makeRing, yBottom, yTop, cylR, isDark).drawFront();
        if (showLabels) {
          const tLbl = proj([0, yTop + 0.32, 0]);
          const bLbl = proj([0, yBottom - 0.32, 0]);
          ctx.font = "800 10.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#fb923c";
          ctx.fillText("⬇ খর পানি (Ca²⁺, Mg²⁺)", tLbl.sx, tLbl.sy);
          ctx.fillStyle = "#38bdf8";
          ctx.fillText("⬇ মৃদু পানি (2Na⁺ মুক্ত)", bLbl.sx, bLbl.sy);
        }
      },
    });
  }
}

function ctxPlaceholder() {
  return null;
}
