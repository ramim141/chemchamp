import React, { useState, useMemo } from "react";
import { RotateCw } from "lucide-react";
import Molecule3DCanvas from "../lab3d/Molecule3DCanvas";
import { CHEMISTRY_3D_MODELS } from "../../data/chemistry3dModels";

const DEMO_MODEL_IDS = ["ch4", "boyles-law-3d", "rutherford-gold-foil-3d"];

export default function HeroLive3DPreview() {
  const demoModels = useMemo(() => {
    const picked = DEMO_MODEL_IDS.map((id) =>
      CHEMISTRY_3D_MODELS.find((m) => m.id === id)
    ).filter(Boolean);
    return picked.length > 0 ? picked : CHEMISTRY_3D_MODELS.slice(0, 3);
  }, []);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [gasParam, setGasParam] = useState(0.35);
  const activeModel = demoModels[selectedIdx] || demoModels[0];

  if (!activeModel) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {demoModels.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-colors shrink-0 cursor-pointer ${
                idx === selectedIdx
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              {m.title}
            </button>
          ))}
        </div>
        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 shrink-0">
          <RotateCw className="w-3 h-3" />
          ৩৬০° ঘোরান
        </span>
      </div>

      <div className="relative h-[190px] w-full rounded-xl bg-slate-950/90 border border-slate-800/80 overflow-hidden">
        <Molecule3DCanvas
          model={activeModel}
          autoRotate={true}
          showLabels={true}
          showLonePairs={true}
          zoom={0.92}
          gasPlaying={true}
          gasParam={gasParam}
          onGasParamChange={setGasParam}
        />

        <div className="absolute bottom-2 left-2 right-2 pointer-events-none flex items-center justify-between gap-1.5">
          <span className="px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-mono font-bold text-emerald-400">
            {activeModel.formula} • {activeModel.hybridization}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-mono font-bold text-amber-400">
            {activeModel.bondAngle}
          </span>
        </div>
      </div>
    </div>
  );
}
