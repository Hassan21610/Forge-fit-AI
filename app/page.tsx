"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const features = [
  {
    title: "Real-Time Pose Detection",
    body: "Track joints through your webcam with a live skeletal overlay built for high-tempo training.",
  },
  {
    title: "AI Form Feedback",
    body: "Get instant coaching cues when depth, alignment, or posture starts to drift.",
  },
  {
    title: "Automatic Rep Counting",
    body: "Count clean reps, sets, rest time, and workout duration without touching your device.",
  },
  {
    title: "Progress & Meal Tracking",
    body: "Connect training analytics with calories, macros, streaks, and long-term progress trends.",
  },
];

function PosePreview() {
  const [reps, setReps] = useState(24);
  const [progress, setProgress] = useState(76);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setReps((current) => (current >= 32 ? 24 : current + 1));
      setProgress((current) => (current >= 96 ? 58 : current + 8));
    }, 1800);

    return () => window.clearInterval(interval);
  }, []);

  const stats = [
    [reps.toString(), "Live reps"],
    ["94%", "Form score"],
    ["18:42", "Session"],
  ];

  return (
    <div className="glass-panel relative overflow-hidden rounded-[2rem] p-4 sm:p-5">
      <div className="pulse-glow absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(255,106,0,0.24),transparent_36%)]" />
      <div className="relative flex items-center justify-between pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-orange-200/70">Live coaching</p>
          <h2 className="mt-1 text-lg font-semibold text-white">Squat Analysis</h2>
        </div>
        <div className="rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-200">
          AI Active
        </div>
      </div>

      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#070707]">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,106,0,0.16),transparent_28%),radial-gradient(circle_at_50%_18%,rgba(255,255,255,0.1),transparent_18%)]" />
        <div className="absolute inset-x-0 top-1/3 h-16 scanline" />
        <div className="absolute left-5 right-5 top-5 flex justify-between text-xs text-white/55">
          <span>Webcam frame</span>
          <span>32 ms</span>
        </div>

        <div className="pose-skeleton absolute inset-0">
          <div className="absolute left-1/2 top-[17%] h-11 w-11 -translate-x-1/2 rounded-full border-2 border-orange-300 shadow-orange" />
          <div className="absolute left-1/2 top-[28%] h-[28%] w-1 -translate-x-1/2 rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute left-[31%] top-[35%] h-1 w-[38%] rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute left-[27%] top-[35%] h-[24%] w-1 -rotate-12 rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute right-[27%] top-[35%] h-[24%] w-1 rotate-12 rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute left-[39%] top-[55%] h-[26%] w-1 rotate-[19deg] rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute right-[39%] top-[55%] h-[26%] w-1 -rotate-[19deg] rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute left-[27%] top-[78%] h-1 w-[18%] rotate-[-10deg] rounded-full bg-orange-300 shadow-orange" />
          <div className="absolute right-[27%] top-[78%] h-1 w-[18%] rotate-[10deg] rounded-full bg-orange-300 shadow-orange" />
        </div>

        <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-black/70 p-3 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-white/65">Feedback</span>
            <span className="text-sm font-semibold text-orange-200">Go 6 cm lower</span>
          </div>
          <div className="h-2 rounded-full bg-white/10">
            <div
              className="progress-fill h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-3 gap-3">
        {stats.map(([value, label]) => (
          <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            <div className="text-xl font-bold text-white">{value}</div>
            <div className="mt-1 text-[11px] uppercase tracking-[0.12em] text-white/45">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-radial-grid">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500 text-lg font-black text-black shadow-orange">
            F
          </div>
          <span className="text-lg font-bold tracking-wide text-white">ForgeFit AI</span>
        </div>
        <div className="hidden items-center gap-8 text-sm text-white/62 md:flex">
          <a href="#features" className="transition hover:text-orange-200">Features</a>
          <a href="#analytics" className="transition hover:text-orange-200">Analytics</a>
          <a href="#coach" className="transition hover:text-orange-200">AI Coach</a>
        </div>
        <Link href="/auth" className="rounded-full border border-white/12 px-4 py-2 text-sm font-semibold text-white/85 transition hover:border-orange-300/60 hover:text-orange-100">
          Sign In
        </Link>
      </nav>

      <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-8 sm:px-8 md:pt-16 lg:grid-cols-[1fr_0.9fr] lg:px-10 lg:pb-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-500/10 px-4 py-2 text-sm font-semibold text-orange-100">
            <span className="h-2 w-2 rounded-full bg-orange-400 shadow-orange" />
            🔥 Real-time AI tracking — no wearable needed
          </div>
          <h1 className="max-w-4xl text-5xl font-black leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Train Smarter With Real-Time AI Form Correction
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/68 sm:text-xl">
            Use your webcam to track reps, analyse posture, correct exercise form, and monitor progress.
          </p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link href="/auth" className="rounded-full bg-orange-500 px-7 py-4 text-center text-base font-bold text-black shadow-orange transition hover:-translate-y-0.5 hover:bg-orange-400">
              Start AI Training
            </Link>
            <button className="rounded-full border border-white/14 bg-white/[0.04] px-7 py-4 text-base font-bold text-white transition hover:-translate-y-0.5 hover:border-orange-300/50 hover:bg-orange-500/10">
              View Demo
            </button>
          </div>
          <div className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-8">
            <div>
              <p className="text-2xl font-black text-white">98%</p>
              <p className="mt-1 text-sm text-white/50">Pose uptime</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">12+</p>
              <p className="mt-1 text-sm text-white/50">Exercise modes</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">0</p>
              <p className="mt-1 text-sm text-white/50">Wearables needed</p>
            </div>
          </div>
        </div>

        <PosePreview />
      </section>

      <section id="features" className="mx-auto w-full max-w-7xl px-5 pb-20 sm:px-8 lg:px-10">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.26em] text-orange-300/80">Core platform</p>
            <h2 className="mt-3 text-3xl font-black text-white sm:text-4xl">Everything a serious AI fitness product needs.</h2>
          </div>
          <p className="max-w-md text-base leading-7 text-white/55">
            Built for solo athletes, coaches, and gyms that need scalable form analysis without extra hardware.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className="glass-panel group rounded-3xl p-6 transition duration-300 hover:-translate-y-1 hover:border-orange-300/40"
            >
              <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/12 text-sm font-black text-orange-200 ring-1 ring-orange-300/20 group-hover:bg-orange-500 group-hover:text-black">
                0{index + 1}
              </div>
              <h3 className="text-xl font-bold text-white">{feature.title}</h3>
              <p className="mt-4 text-sm leading-7 text-white/55">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="analytics" className="mx-auto w-full max-w-7xl px-5 pb-24 sm:px-8 lg:px-10">
        <div className="glass-panel grid gap-8 rounded-[2rem] p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:p-10">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.26em] text-orange-300/80">Coach dashboard</p>
            <h2 className="mt-3 text-3xl font-black text-white">Progress, nutrition, and streaks in one command center.</h2>
            <p className="mt-5 text-base leading-7 text-white/58">
              ForgeFit AI connects every workout to measurable performance signals, so users know what improved and what needs attention next.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {["Weekly volume", "Macro balance", "Form trend"].map((label, index) => (
              <div key={label} className="rounded-3xl border border-white/10 bg-black/35 p-5">
                <div className="mb-5 h-28 rounded-2xl bg-[linear-gradient(160deg,rgba(255,106,0,0.35),rgba(255,255,255,0.04))]" />
                <p className="text-sm font-semibold text-white">{label}</p>
                <p className="mt-1 text-2xl font-black text-orange-200">+{(index + 2) * 8}%</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
