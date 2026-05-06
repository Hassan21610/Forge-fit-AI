"use client";

type RepCounterProps = {
  formScore: number;
  reps: number;
  stage: "up" | "down";
  target: string;
  timer: string;
};

export function RepCounter({ formScore, reps, stage, target, timer }: RepCounterProps) {
  const metrics = [
    ["Set", "01"],
    ["Target", target],
  ];

  return (
    <aside className="glass-panel rounded-[2rem] p-5">
      <p className="text-sm font-bold uppercase tracking-[0.24em] text-orange-300/80">Live session</p>

      <div className="mt-5 rounded-3xl border border-orange-300/20 bg-orange-500/10 p-5 text-center">
        <p className="text-sm font-bold text-white/50">Reps</p>
        <p className="mt-2 text-7xl font-black text-white">{reps}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">{label}</p>
            <p className="mt-2 text-xl font-black text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">Stage</p>
          <p className="mt-2 text-xl font-black capitalize text-orange-100">{stage}</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">Timer</p>
          <p className="mt-2 text-xl font-black text-white">{timer}</p>
        </div>
      </div>

      <div className="mt-4 rounded-3xl border border-white/10 bg-black/35 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-bold text-white/60">Form score</p>
          <p className="text-lg font-black text-orange-100">{formScore}%</p>
        </div>
        <div className="h-2 rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange transition-all duration-500"
            style={{ width: `${formScore}%` }}
          />
        </div>
      </div>
    </aside>
  );
}
