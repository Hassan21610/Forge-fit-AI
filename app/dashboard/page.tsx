"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { CountUp } from "@/components/CountUp";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import { dashboardDate, dashboardNav } from "@/lib/mockData";
import type { StatMetric, WorkoutRow } from "@/lib/types";
import { useDashboardStore } from "@/store/useDashboardStore";

function MiniIcon({ label }: { label: string }) {
  const initial = label
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

  return (
    <div className="dashboard-mini-icon flex h-10 w-10 items-center justify-center rounded-2xl border border-orange-300/20 bg-orange-500/10 text-xs font-black text-orange-200">
      {initial}
    </div>
  );
}

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`dashboard-skeleton rounded-2xl ${className}`} />;
}

function ChartTooltip({ active, label, payload }: TooltipContentProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const value = payload[0]?.value;
  const displayValue = Array.isArray(value)
    ? value.join(" - ")
    : typeof value === "number"
      ? value.toLocaleString()
      : value;

  return (
    <div className="rounded-2xl border border-orange-300/25 bg-black/85 px-4 py-3 text-sm font-bold text-orange-100 shadow-orange backdrop-blur-xl">
      <p className="text-white/54">{label}</p>
      <p className="mt-1 text-orange-100">{displayValue}</p>
    </div>
  );
}

function StatValue({ stat }: { stat: StatMetric }) {
  if (stat.kind === "text") {
    return <h2 className="mt-2 text-3xl font-black tracking-tight text-white">{stat.value}</h2>;
  }

  return (
    <h2 className="mt-2 text-3xl font-black tracking-tight text-white transition-all duration-300">
      <CountUp suffix={stat.suffix} value={Number(stat.value)} />
    </h2>
  );
}

function DashboardShell({
  children,
  isStartingSession,
  onStartSession,
}: {
  children: React.ReactNode;
  isStartingSession: boolean;
  onStartSession: () => void;
}) {
  const pathname = usePathname();
  const isLiveMode = useDashboardStore((state) => state.isLiveMode);
  const toggleLiveMode = useDashboardStore((state) => state.toggleLiveMode);

  return (
    <main className="page-transition min-h-screen bg-[#070707] text-white">
      <div className="flex min-h-screen">
        <aside className="dashboard-sidebar fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/10 bg-black/55 p-5 backdrop-blur-2xl lg:block">
          <Link href="/" className="flex items-center gap-3 px-2 py-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-lg font-black text-black shadow-orange">
              F
            </div>
            <div>
              <p className="text-lg font-black tracking-wide">ForgeFit AI</p>
              <p className="text-xs text-white/42">Coach dashboard</p>
            </div>
          </Link>

          <nav className="mt-8 space-y-2">
            {dashboardNav.map((item) => {
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`dashboard-nav-item flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold ${
                    isActive
                      ? "dashboard-nav-active bg-orange-500 text-black shadow-orange"
                      : "text-white/54 hover:bg-white/[0.05] hover:text-orange-100"
                  }`}
                >
                  <MiniIcon label={item.label} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="dashboard-coach-card mt-8 overflow-hidden rounded-3xl border border-orange-300/20 bg-orange-500/10 p-5">
            <p className="relative text-sm font-bold text-orange-100">AI Coach Ready</p>
            <p className="relative mt-2 text-sm leading-6 text-white/55">
              Camera calibration looks good. Start a guided set when you are ready.
            </p>
            <div className="relative mt-5 h-2 rounded-full bg-white/10">
              <div className="h-full w-[82%] rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange" />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070707]/82 px-5 py-4 backdrop-blur-2xl sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Performance hub</p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Dashboard</h1>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  className={`live-mode-toggle rounded-full border px-4 py-2 text-sm font-black transition ${
                    isLiveMode
                      ? "border-orange-300/40 bg-orange-500/15 text-orange-100"
                      : "border-white/10 bg-white/[0.04] text-white/56"
                  }`}
                  onClick={toggleLiveMode}
                >
                  Live Mode {isLiveMode ? "ON" : "OFF"}
                </button>
                <div className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-white/62">
                  {dashboardDate}
                </div>
                <button
                  className="start-session-button flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-orange-300 px-5 py-3 text-sm font-black text-black shadow-orange disabled:cursor-wait disabled:opacity-80"
                  disabled={isStartingSession}
                  onClick={onStartSession}
                >
                  {isStartingSession && <span className="start-session-spinner" />}
                  {isStartingSession ? "Opening Camera..." : "Start AI Session"}
                </button>
                <UserProfileMenu />
              </div>
            </div>
          </header>

          <div className="dashboard-mobile-nav border-b border-white/10 px-5 py-3 lg:hidden">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {dashboardNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${
                    pathname === item.href ? "bg-orange-500 text-black" : "bg-white/[0.05] text-white/58"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {children}
        </div>
      </div>
    </main>
  );
}

function LoadingDashboard({ isStartingSession, onStartSession }: { isStartingSession: boolean; onStartSession: () => void }) {
  return (
    <DashboardShell isStartingSession={isStartingSession} onStartSession={onStartSession}>
      <section className="mx-auto w-full max-w-7xl space-y-5 px-5 py-6 sm:px-8 lg:py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <article key={index} className="dashboard-card rounded-3xl border border-white/10 bg-white/[0.045] p-5">
              <SkeletonBlock className="h-10 w-10" />
              <SkeletonBlock className="mt-6 h-4 w-28" />
              <SkeletonBlock className="mt-4 h-9 w-32" />
              <SkeletonBlock className="mt-4 h-4 w-24" />
            </article>
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <SkeletonBlock className="h-[392px] rounded-[2rem]" />
          <SkeletonBlock className="h-[392px] rounded-[2rem]" />
        </div>
        <SkeletonBlock className="h-[360px] rounded-[2rem]" />
      </section>
    </DashboardShell>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const stats = useDashboardStore((state) => state.stats);
  const weeklyActivity = useDashboardStore((state) => state.weeklyActivity);
  const formTrend = useDashboardStore((state) => state.formTrend);
  const workouts = useDashboardStore((state) => state.workouts);
  const isLiveMode = useDashboardStore((state) => state.isLiveMode);
  const tick = useDashboardStore((state) => state.tick);
  const [isLoading, setIsLoading] = useState(true);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutRow | null>(null);

  const statCards = useMemo(() => Object.values(stats), [stats]);

  useEffect(() => {
    const loadTimer = window.setTimeout(() => setIsLoading(false), 850);
    return () => window.clearTimeout(loadTimer);
  }, []);

  useEffect(() => {
    if (!isLiveMode) {
      return;
    }

    const liveTimer = window.setInterval(() => tick(), 5000);
    return () => window.clearInterval(liveTimer);
  }, [isLiveMode, tick]);

  function handleStartSession() {
    setIsStartingSession(true);
    window.setTimeout(() => router.push("/workout"), 420);
  }

  if (isLoading) {
    return <LoadingDashboard isStartingSession={isStartingSession} onStartSession={handleStartSession} />;
  }

  return (
    <DashboardShell isStartingSession={isStartingSession} onStartSession={handleStartSession}>
      <section className="mx-auto w-full max-w-7xl space-y-5 px-5 py-6 sm:px-8 lg:py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {statCards.map((stat) => (
            <article key={stat.id} className="dashboard-card kpi-card rounded-3xl border border-white/10 bg-white/[0.045] p-5">
              <div className="mb-5 flex items-center justify-between">
                <MiniIcon label={stat.label} />
                <span className="live-badge rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-200">
                  Live
                </span>
              </div>
              <p className="text-sm font-semibold text-white/48">{stat.label}</p>
              <StatValue stat={stat} />
              <p className="mt-2 text-sm font-semibold text-orange-200">{stat.detail}</p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs leading-5 text-white/42">{stat.trend}</p>
                <span className="refresh-indicator h-4 w-4 rounded-full border border-orange-300/40" />
              </div>
            </article>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Weekly activity</p>
                <h2 className="mt-1 text-2xl font-black text-white">Workout volume</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-black/30 px-4 py-2 text-sm font-bold text-white/62">
                7 day view
              </span>
            </div>
            <div className="h-72 rounded-3xl border border-white/8 bg-black/28 p-4">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={weeklyActivity}>
                  <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                  <XAxis axisLine={false} dataKey="day" tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 12 }} tickLine={false} />
                  <YAxis hide />
                  <Tooltip content={ChartTooltip} cursor={{ fill: "rgba(255,106,0,0.08)" }} />
                  <Bar animationDuration={900} dataKey="reps" fill="#ff6a00" radius={[12, 12, 4, 4]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <div className="mb-6">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Form progress</p>
              <h2 className="mt-1 text-2xl font-black text-white">Form score trend</h2>
            </div>
            <div className="h-72 rounded-3xl border border-white/8 bg-black/28 p-4">
              <ResponsiveContainer height="100%" width="100%">
                <LineChart data={formTrend}>
                  <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                  <XAxis axisLine={false} dataKey="week" tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 12 }} tickLine={false} />
                  <YAxis domain={[60, 100]} hide />
                  <Tooltip content={ChartTooltip} cursor={{ stroke: "rgba(255,106,0,0.28)" }} />
                  <Line
                    animationDuration={900}
                    dataKey="score"
                    dot={{ fill: "#080808", r: 5, stroke: "#ff9f1c", strokeWidth: 3 }}
                    stroke="#ff9f1c"
                    strokeLinecap="round"
                    strokeWidth={4}
                    type="monotone"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        <section className="dashboard-card overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.045]">
          <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">History</p>
              <h2 className="mt-1 text-2xl font-black text-white">Recent workouts</h2>
            </div>
            <button className="rounded-full border border-white/10 px-4 py-2 text-sm font-bold text-white/64 transition hover:border-orange-300/50 hover:text-orange-100">
              View all
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-white/36">
                  <th className="px-6 py-4 font-bold">Workout</th>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold">Reps</th>
                  <th className="px-6 py-4 font-bold">Form</th>
                  <th className="px-6 py-4 font-bold">Calories</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {workouts.length ? (
                  workouts.map((workout) => (
                    <tr
                      key={workout.id}
                      className="dashboard-table-row cursor-pointer border-b border-white/[0.06] last:border-0"
                      onClick={() => setSelectedWorkout(workout)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          setSelectedWorkout(workout);
                        }
                      }}
                      tabIndex={0}
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <MiniIcon label={workout.name} />
                          <span className="font-bold text-white">{workout.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-sm text-white/52">{workout.date}</td>
                      <td className="px-6 py-5 font-bold text-white">{workout.reps}</td>
                      <td className="px-6 py-5 font-bold text-orange-200">{workout.form}%</td>
                      <td className="px-6 py-5 text-sm text-white/62">{workout.calories}</td>
                      <td className="px-6 py-5">
                        <span className="status-badge rounded-full border border-orange-300/20 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-100">
                          {workout.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-6 py-12 text-center" colSpan={6}>
                      <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">No workouts</p>
                      <p className="mt-2 text-lg font-black text-white">Complete your first AI session to populate history.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {selectedWorkout && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-5 backdrop-blur-sm">
            <div className="workout-modal glass-panel w-full max-w-lg rounded-[2rem] p-6">
              <div className="flex items-start justify-between gap-5">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Workout detail</p>
                  <h2 className="mt-2 text-3xl font-black text-white">{selectedWorkout.name}</h2>
                  <p className="mt-2 text-sm text-white/48">{selectedWorkout.date}</p>
                </div>
                <button
                  className="rounded-full border border-white/10 px-3 py-2 text-sm font-bold text-white/64 transition hover:border-orange-300/40 hover:text-orange-100"
                  onClick={() => setSelectedWorkout(null)}
                >
                  Close
                </button>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  ["Reps", selectedWorkout.reps],
                  ["Form", `${selectedWorkout.form}%`],
                  ["Calories", selectedWorkout.calories],
                  ["Status", selectedWorkout.status],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">{label}</p>
                    <p className="mt-2 text-2xl font-black text-white">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-3xl border border-orange-300/20 bg-orange-500/10 p-4">
                <p className="text-sm font-bold text-orange-100">AI summary</p>
                <p className="mt-2 text-sm leading-6 text-white/58">
                  {selectedWorkout.status} session. Form stayed stable through the final set, with minor posture drift near fatigue.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
