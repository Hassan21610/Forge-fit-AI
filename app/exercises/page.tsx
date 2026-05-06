"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import { dashboardDate, dashboardNav } from "@/lib/mockData";
import { exerciseFilters, exercises, type Exercise, type ExerciseCategory, type ExerciseStatus } from "@/lib/exercises";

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

function StatusBadge({ status }: { status: ExerciseStatus }) {
  const className =
    status === "Scoring Ready"
      ? "border-orange-300/35 bg-orange-500/15 text-orange-100"
      : status === "AI Tracking Ready"
        ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100"
        : "border-white/10 bg-white/[0.045] text-white/46";

  return <span className={`rounded-full border px-3 py-1 text-xs font-black ${className}`}>{status}</span>;
}

function ExerciseCard({ exercise, onStart }: { exercise: Exercise; onStart: (exerciseName: string) => void }) {
  return (
    <article className="dashboard-card group flex min-h-[24rem] flex-col rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <MiniIcon label={exercise.name} />
          <div>
            <h2 className="text-xl font-black text-white">{exercise.name}</h2>
            <p className="mt-1 text-sm font-semibold text-orange-200">{exercise.targetMuscle}</p>
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs font-black text-white/52">
          {exercise.difficulty}
        </span>
      </div>

      <p className="mt-5 flex-1 text-sm leading-6 text-white/56">{exercise.description}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        <StatusBadge status={exercise.trackingStatus} />
        <StatusBadge status={exercise.scoringStatus} />
      </div>

      <div className="mt-5 rounded-3xl border border-white/10 bg-black/24 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/34">Category</p>
        <p className="mt-2 font-black text-white">{exercise.category}</p>
      </div>

      <button
        className="start-session-button mt-5 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-300 px-5 py-4 text-sm font-black text-black shadow-orange"
        onClick={() => onStart(exercise.name)}
      >
        Start Workout
      </button>
    </article>
  );
}

function ExercisesShell({
  children,
  isStartingSession,
  onStartSession,
}: {
  children: React.ReactNode;
  isStartingSession: boolean;
  onStartSession: () => void;
}) {
  const pathname = usePathname();

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <div className="flex min-h-screen">
        <aside className="dashboard-sidebar fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/10 bg-black/55 p-5 backdrop-blur-2xl lg:block">
          <Link href="/" className="flex items-center gap-3 px-2 py-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-lg font-black text-black shadow-orange">
              F
            </div>
            <div>
              <p className="text-lg font-black tracking-wide">ForgeFit AI</p>
              <p className="text-xs text-white/42">Exercise library</p>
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
            <p className="relative text-sm font-bold text-orange-100">Exercise Intelligence</p>
            <p className="relative mt-2 text-sm leading-6 text-white/55">
              Bicep Curl and Squat have full scoring. More scoring models are queued next.
            </p>
            <div className="relative mt-5 h-2 rounded-full bg-white/10">
              <div className="h-full w-1/4 rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange" />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070707]/82 px-5 py-4 backdrop-blur-2xl sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Movement library</p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Exercises</h1>
              </div>
              <div className="flex flex-wrap items-center gap-3">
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

export default function ExercisesPage() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<"All" | ExerciseCategory>("All");
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredExercises = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return exercises.filter((exercise) => {
      const matchesFilter = activeFilter === "All" || exercise.category === activeFilter;
      const matchesSearch =
        !normalizedQuery ||
        exercise.name.toLowerCase().includes(normalizedQuery) ||
        exercise.targetMuscle.toLowerCase().includes(normalizedQuery);

      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, searchQuery]);

  function startExercise(exerciseName = "Bicep Curl") {
    setIsStartingSession(true);
    window.setTimeout(() => router.push(`/workout?exercise=${encodeURIComponent(exerciseName)}`), 320);
  }

  return (
    <ExercisesShell isStartingSession={isStartingSession} onStartSession={() => startExercise()}>
      <section className="mx-auto w-full max-w-7xl space-y-5 px-5 py-6 sm:px-8 lg:py-8">
        <div className="glass-panel overflow-hidden rounded-[2rem] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">AI-ready workouts</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Choose your next tracked movement</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/56">
                Browse exercises by muscle group, check AI tracking support, and launch directly into the camera trainer.
              </p>
            </div>

            <div className="w-full xl:max-w-md">
              <label className="sr-only" htmlFor="exercise-search">
                Search exercises
              </label>
              <input
                id="exercise-search"
                className="auth-input w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-4 text-sm font-semibold text-white outline-none placeholder:text-white/32"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search exercise or target muscle"
                value={searchQuery}
              />
            </div>
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {exerciseFilters.map((filter) => (
              <button
                key={filter}
                className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-black transition ${
                  activeFilter === filter
                    ? "border-orange-300/50 bg-orange-500 text-black shadow-orange"
                    : "border-white/10 bg-white/[0.04] text-white/58 hover:border-orange-300/35 hover:text-orange-100"
                }`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredExercises.map((exercise) => (
            <ExerciseCard key={exercise.name} exercise={exercise} onStart={startExercise} />
          ))}
        </div>

        {!filteredExercises.length && (
          <div className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-8 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">No matches</p>
            <h2 className="mt-3 text-2xl font-black text-white">Try another muscle or exercise name.</h2>
          </div>
        )}
      </section>
    </ExercisesShell>
  );
}
