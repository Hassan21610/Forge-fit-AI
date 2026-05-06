"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import { dashboardDate, dashboardNav } from "@/lib/mockData";
import { saveWeightEntry } from "@/lib/supabase/persistence";
import type { BodyProfile, HeightUnit, WeightEntry, WeightUnit, WorkoutRow } from "@/lib/types";
import { useDashboardStore } from "@/store/useDashboardStore";

type ProgressKpi = {
  detail: string;
  label: string;
  value: string;
};

type ChartPoint = {
  calories: number;
  date: string;
  form: number;
  name: string;
  reps: number;
};

type DistributionPoint = {
  name: string;
  value: number;
};

type WeightChartPoint = {
  date: string;
  weight: number;
};

const chartColors = ["#ff6a00", "#ff9f1c", "#ffc46b", "#f97316", "#fb923c", "#fdba74"];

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

function ChartTooltip({ active, label, payload }: TooltipContentProps) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-orange-300/25 bg-black/85 px-4 py-3 text-sm font-bold text-orange-100 shadow-orange backdrop-blur-xl">
      <p className="text-white/54">{label}</p>
      {payload.map((item) => (
        <p key={item.dataKey?.toString()} className="mt-1 text-orange-100">
          {item.name}: {typeof item.value === "number" ? item.value.toLocaleString() : item.value}
        </p>
      ))}
    </div>
  );
}

function KpiCard({ metric }: { metric: ProgressKpi }) {
  return (
    <article className="dashboard-card rounded-3xl border border-white/10 bg-white/[0.045] p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <MiniIcon label={metric.label} />
        <span className="live-badge rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-200">
          Live
        </span>
      </div>
      <p className="text-sm font-semibold text-white/48">{metric.label}</p>
      <h2 className="mt-2 text-3xl font-black tracking-tight text-white">{metric.value}</h2>
      <p className="mt-2 text-sm font-semibold text-orange-200">{metric.detail}</p>
    </article>
  );
}

function ChartCard({
  children,
  eyebrow,
  title,
}: {
  children: React.ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-black text-white">{title}</h2>
      </div>
      <div className="h-72 min-w-0 rounded-3xl border border-white/8 bg-black/28 p-4">{children}</div>
    </section>
  );
}

function ProgressShell({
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
    <main className="page-transition min-h-screen bg-[#070707] text-white">
      <div className="flex min-h-screen">
        <aside className="dashboard-sidebar fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/10 bg-black/55 p-5 backdrop-blur-2xl lg:block">
          <Link href="/" className="flex items-center gap-3 px-2 py-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-lg font-black text-black shadow-orange">
              F
            </div>
            <div>
              <p className="text-lg font-black tracking-wide">ForgeFit AI</p>
              <p className="text-xs text-white/42">Progress analytics</p>
            </div>
          </Link>

          <nav className="mt-8 space-y-2">
            {dashboardNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`dashboard-nav-item flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold ${
                  pathname === item.href
                    ? "dashboard-nav-active bg-orange-500 text-black shadow-orange"
                    : "text-white/54 hover:bg-white/[0.05] hover:text-orange-100"
                }`}
              >
                <MiniIcon label={item.label} />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="dashboard-coach-card mt-8 overflow-hidden rounded-3xl border border-orange-300/20 bg-orange-500/10 p-5">
            <p className="relative text-sm font-bold text-orange-100">Trend Engine</p>
            <p className="relative mt-2 text-sm leading-6 text-white/55">
              Saved AI sessions power reps, form, calories, records, and consistency insights.
            </p>
            <div className="relative mt-5 h-2 rounded-full bg-white/10">
              <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange" />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070707]/82 px-5 py-4 backdrop-blur-2xl sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Progress analytics</p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Your performance trends</h1>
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

function parseWorkoutTime(workout: WorkoutRow, index: number) {
  const parsed = Date.parse(workout.date);
  return Number.isNaN(parsed) ? index : parsed;
}

function estimateDurationMinutes(workout: WorkoutRow) {
  return Math.max(6, Math.round(workout.reps / 14 + workout.calories / 95));
}

function calculateBmi(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;

  if (!weightKg || !heightM) {
    return 0;
  }

  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

function getBmiCategory(bmi: number) {
  if (bmi < 18.5) {
    return "Underweight";
  }

  if (bmi < 25) {
    return "Normal";
  }

  if (bmi < 30) {
    return "Overweight";
  }

  return "Obese";
}

function kgToLb(kg: number) {
  return Number((kg * 2.20462).toFixed(1));
}

function lbToKg(lb: number) {
  return Number((lb / 2.20462).toFixed(1));
}

function cmToFeetInches(cm: number) {
  const totalInches = Math.round(cm / 2.54);
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
}

function feetInchesToCm(feet: number, inches: number) {
  return Math.round((feet * 12 + inches) * 2.54);
}

function formatWeight(kg: number, unit: WeightUnit) {
  return unit === "kg" ? `${kg} kg` : `${kgToLb(kg)} lb`;
}

function formatHeight(cm: number, unit: HeightUnit) {
  if (unit === "cm") {
    return `${cm} cm`;
  }

  const height = cmToFeetInches(cm);
  return `${height.feet} ft ${height.inches} in`;
}

function getGoalProgress(profile: BodyProfile, history: WeightEntry[]) {
  const startWeight = history[0]?.weightKg ?? profile.currentWeightKg;
  const totalDistance = profile.goalWeightKg - startWeight;
  const completedDistance = profile.currentWeightKg - startWeight;

  if (!totalDistance) {
    return 100;
  }

  return Math.max(0, Math.min(100, Math.round((completedDistance / totalDistance) * 100)));
}

function getMostFrequentExercise(workouts: WorkoutRow[]) {
  const counts = workouts.reduce<Record<string, number>>((accumulator, workout) => {
    accumulator[workout.name] = (accumulator[workout.name] ?? 0) + 1;
    return accumulator;
  }, {});

  return Object.entries(counts).sort(([, a], [, b]) => b - a)[0]?.[0] ?? "None";
}

function getBestExercise(workouts: WorkoutRow[]) {
  const totals = workouts.reduce<Record<string, { form: number; reps: number; sessions: number }>>((accumulator, workout) => {
    const current = accumulator[workout.name] ?? { form: 0, reps: 0, sessions: 0 };
    accumulator[workout.name] = {
      form: current.form + workout.form,
      reps: current.reps + workout.reps,
      sessions: current.sessions + 1,
    };
    return accumulator;
  }, {});

  return (
    Object.entries(totals)
      .map(([name, value]) => ({
        name,
        score: value.reps + (value.form / value.sessions) * 4,
      }))
      .sort((a, b) => b.score - a.score)[0]?.name ?? "None"
  );
}

export default function ProgressPage() {
  const router = useRouter();
  const addWeightEntry = useDashboardStore((state) => state.addWeightEntry);
  const bodyProfile = useDashboardStore((state) => state.bodyProfile);
  const updateBodyProfile = useDashboardStore((state) => state.updateBodyProfile);
  const workouts = useDashboardStore((state) => state.workouts);
  const weightHistory = useDashboardStore((state) => state.weightHistory);
  const stats = useDashboardStore((state) => state.stats);
  const [isChartReady, setIsChartReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [weightError, setWeightError] = useState("");
  const [weightInput, setWeightInput] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsChartReady(true);
      setIsLoading(false);
    }, 650);

    return () => window.clearTimeout(timer);
  }, []);

  const sortedWorkouts = useMemo(
    () => [...workouts].sort((a, b) => parseWorkoutTime(a, 0) - parseWorkoutTime(b, 0)),
    [workouts],
  );

  const analytics = useMemo(() => {
    const totalWorkouts = workouts.length;
    const totalReps = workouts.reduce((total, workout) => total + workout.reps, 0);
    const totalCalories = workouts.reduce((total, workout) => total + workout.calories, 0);
    const averageForm = totalWorkouts
      ? Math.round(workouts.reduce((total, workout) => total + workout.form, 0) / totalWorkouts)
      : 0;
    const highestRepWorkout = workouts.reduce<WorkoutRow | null>(
      (best, workout) => (!best || workout.reps > best.reps ? workout : best),
      null,
    );
    const bestFormWorkout = workouts.reduce<WorkoutRow | null>(
      (best, workout) => (!best || workout.form > best.form ? workout : best),
      null,
    );
    const longestWorkout = workouts.reduce<WorkoutRow | null>(
      (best, workout) => (!best || estimateDurationMinutes(workout) > estimateDurationMinutes(best) ? workout : best),
      null,
    );
    const bestExercise = getBestExercise(workouts);
    const mostFrequentExercise = getMostFrequentExercise(workouts);
    const firstForm = sortedWorkouts[0]?.form ?? averageForm;
    const latestForm = sortedWorkouts.at(-1)?.form ?? averageForm;
    const formImprovement = latestForm - firstForm;
    const thisWeekWorkouts = Math.min(totalWorkouts, workouts.filter((_, index) => index < 7).length);

    const kpis: ProgressKpi[] = [
      { detail: "Saved AI sessions", label: "Total Workouts", value: totalWorkouts.toLocaleString() },
      { detail: "Across all tracked sessions", label: "Total Reps", value: totalReps.toLocaleString() },
      { detail: "Average saved workout quality", label: "Average Form Score", value: `${averageForm}%` },
      { detail: "Estimated burn from history", label: "Total Calories", value: totalCalories.toLocaleString() },
      { detail: "Highest combined volume and form", label: "Best Exercise", value: bestExercise },
      { detail: stats.streakDays.detail, label: "Current Streak", value: `${stats.streakDays.value} days` },
    ];

    return {
      averageForm,
      bestExercise,
      bestFormWorkout,
      formImprovement,
      highestRepWorkout,
      kpis,
      longestWorkout,
      mostFrequentExercise,
      thisWeekWorkouts,
      totalWorkouts,
    };
  }, [stats.streakDays.detail, stats.streakDays.value, sortedWorkouts, workouts]);

  const chartData = useMemo<ChartPoint[]>(
    () =>
      sortedWorkouts.map((workout) => ({
        calories: workout.calories,
        date: workout.date,
        form: workout.form,
        name: workout.name,
        reps: workout.reps,
      })),
    [sortedWorkouts],
  );

  const distributionData = useMemo<DistributionPoint[]>(() => {
    const counts = workouts.reduce<Record<string, number>>((accumulator, workout) => {
      accumulator[workout.name] = (accumulator[workout.name] ?? 0) + 1;
      return accumulator;
    }, {});

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [workouts]);

  const bodyMetrics = useMemo(() => {
    const bmi = calculateBmi(bodyProfile.currentWeightKg, bodyProfile.heightCm);
    const startWeight = weightHistory[0]?.weightKg ?? bodyProfile.currentWeightKg;
    const weightChange = Number((bodyProfile.currentWeightKg - startWeight).toFixed(1));
    const goalProgress = getGoalProgress(bodyProfile, weightHistory);

    return {
      bmi,
      bmiCategory: getBmiCategory(bmi),
      goalProgress,
      weightChange,
    };
  }, [bodyProfile, weightHistory]);

  const weightChartData = useMemo<WeightChartPoint[]>(
    () =>
      weightHistory.map((entry) => ({
        date: entry.date,
        weight: bodyProfile.weightUnit === "kg" ? entry.weightKg : kgToLb(entry.weightKg),
      })),
    [bodyProfile.weightUnit, weightHistory],
  );

  const weightUnitLabel = bodyProfile.weightUnit;
  const heightInFeet = cmToFeetInches(bodyProfile.heightCm);

  function handleStartSession() {
    setIsStartingSession(true);
    window.setTimeout(() => router.push("/workout"), 420);
  }

  function handleAddWeight() {
    const rawWeight = Number(weightInput);

    if (!rawWeight) {
      setWeightError("Enter a valid weight before saving.");
      return;
    }

    const weightKg = bodyProfile.weightUnit === "kg" ? rawWeight : lbToKg(rawWeight);

    const entry = {
      date: new Date().toLocaleDateString([], { month: "short", day: "numeric" }),
      id: `${Date.now()}-${crypto.randomUUID()}`,
      weightKg,
    };

    addWeightEntry(entry);
    saveWeightEntry(entry).catch((error) => {
      setWeightError(error instanceof Error ? error.message : "Weight saved locally, but cloud sync failed.");
    });
    setWeightError("");
    setWeightInput("");
  }

  function updateHeightFeet(value: string) {
    updateBodyProfile({
      heightCm: feetInchesToCm(Number(value), heightInFeet.inches),
    });
  }

  function updateHeightInches(value: string) {
    updateBodyProfile({
      heightCm: feetInchesToCm(heightInFeet.feet, Number(value)),
    });
  }

  function handleGoalWeightChange(value: string) {
    const rawGoalWeight = Number(value);

    updateBodyProfile({
      goalWeightKg: bodyProfile.weightUnit === "kg" ? rawGoalWeight : lbToKg(rawGoalWeight),
    });
  }

  return (
    <ProgressShell isStartingSession={isStartingSession} onStartSession={handleStartSession}>
      <section className="mx-auto w-full max-w-7xl space-y-5 px-5 py-6 sm:px-8 lg:py-8">
        <div className="glass-panel rounded-[2rem] p-5 sm:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Progress analytics</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Your performance trends</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/56">
            Track reps, form score, calories, and consistency from your saved AI workout sessions.
          </p>
        </div>

        {isLoading && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="dashboard-skeleton h-32 rounded-3xl" />
            ))}
          </div>
        )}

        {!isLoading && <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Body metrics</p>
              <h2 className="mt-1 text-2xl font-black text-white">Transformation progress</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/52">
                Connect your body profile with workout performance to track strength and composition together.
              </p>
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-2 xl:max-w-2xl">
              <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-white/42">
                New weight ({weightUnitLabel})
                <input
                  className="auth-input min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                  min="0"
                  onChange={(event) => setWeightInput(event.target.value)}
                  placeholder={`Log new weight ${weightUnitLabel}`}
                  type="number"
                  value={weightInput}
                />
              </label>
              <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-white/42">
                Goal weight ({weightUnitLabel})
                <input
                  className="auth-input min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                  min="0"
                  onChange={(event) => handleGoalWeightChange(event.target.value)}
                  placeholder={`Goal weight ${weightUnitLabel}`}
                  type="number"
                  value={bodyProfile.weightUnit === "kg" ? bodyProfile.goalWeightKg : kgToLb(bodyProfile.goalWeightKg)}
                />
              </label>
              {bodyProfile.heightUnit === "cm" ? (
                <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-white/42">
                  Height (cm)
                  <input
                    className="auth-input min-w-0 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                    min="0"
                    onChange={(event) => updateBodyProfile({ heightCm: Number(event.target.value) })}
                    placeholder="Height cm"
                    type="number"
                    value={bodyProfile.heightCm}
                  />
                </label>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-white/42">
                    Height (ft)
                    <input
                      className="auth-input min-w-0 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                      min="0"
                      onChange={(event) => updateHeightFeet(event.target.value)}
                      placeholder="ft"
                      type="number"
                      value={heightInFeet.feet}
                    />
                  </label>
                  <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-white/42">
                    Height (in)
                    <input
                      className="auth-input min-w-0 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                      min="0"
                      onChange={(event) => updateHeightInches(event.target.value)}
                      placeholder="in"
                      type="number"
                      value={heightInFeet.inches}
                    />
                  </label>
                </div>
              )}
              <label className="grid gap-2 text-xs font-black uppercase tracking-[0.14em] text-white/42">
                Age (years)
                <input
                  className="auth-input min-w-0 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                  min="0"
                  onChange={(event) => updateBodyProfile({ age: Number(event.target.value) })}
                  placeholder="Age"
                  type="number"
                  value={bodyProfile.age}
                />
              </label>
              <button
                className="start-session-button self-end rounded-2xl bg-gradient-to-r from-orange-500 to-orange-300 px-5 py-3 font-black text-black shadow-orange"
                onClick={handleAddWeight}
              >
                Save Weight
              </button>
              {weightError && (
                <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-200 sm:col-span-2">
                  {weightError}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {[
              [
                "Current weight",
                formatWeight(bodyProfile.currentWeightKg, bodyProfile.weightUnit),
                `${bodyProfile.currentWeightKg} kg / ${kgToLb(bodyProfile.currentWeightKg)} lb`,
              ],
              [
                "Goal weight",
                formatWeight(bodyProfile.goalWeightKg, bodyProfile.weightUnit),
                `${bodyProfile.goalWeightKg} kg / ${kgToLb(bodyProfile.goalWeightKg)} lb`,
              ],
              ["BMI", `${bodyMetrics.bmi}`, bodyMetrics.bmiCategory],
              [
                bodyMetrics.weightChange <= 0 ? "Weight lost" : "Weight gained",
                formatWeight(Math.abs(bodyMetrics.weightChange), bodyProfile.weightUnit),
                `${Math.abs(bodyMetrics.weightChange)} kg / ${kgToLb(Math.abs(bodyMetrics.weightChange))} lb`,
              ],
              ["Goal progress", `${bodyMetrics.goalProgress}%`, "Current weight moving toward goal"],
              [
                "Body profile",
                formatHeight(bodyProfile.heightCm, bodyProfile.heightUnit),
                `${bodyProfile.heightCm} cm / ${formatHeight(bodyProfile.heightCm, "ft-in")} / ${bodyProfile.age} years / ${bodyProfile.activityLevel}`,
              ],
            ].map(([label, value, detail]) => (
              <div key={label} className="rounded-3xl border border-white/10 bg-black/24 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">{label}</p>
                <p className="mt-2 text-2xl font-black text-white">{value}</p>
                <p className="mt-1 text-sm font-semibold text-orange-200">{detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-3xl border border-white/10 bg-black/24 p-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-black text-white">Goal weight progress</p>
              <p className="text-sm font-bold text-orange-200">{bodyMetrics.goalProgress}%</p>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
              <div
                className="progress-fill h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange"
                style={{ width: `${bodyMetrics.goalProgress}%` }}
              />
            </div>
          </div>
        </section>}

        {!isLoading && <ChartCard eyebrow="Body" title="Weight history">
          {weightHistory.length && isChartReady ? (
            <ResponsiveContainer height="100%" minWidth={0} width="100%">
              <LineChart data={weightChartData}>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                <XAxis axisLine={false} dataKey="date" tick={{ fill: "rgba(255,255,255,0.42)", fontSize: 11 }} tickLine={false} />
                <YAxis hide />
                <Tooltip content={ChartTooltip} cursor={{ stroke: "rgba(255,106,0,0.28)" }} />
                <Line animationDuration={900} dataKey="weight" dot={{ fill: "#080808", r: 5, stroke: "#ff9f1c", strokeWidth: 3 }} name={`Weight ${bodyProfile.weightUnit}`} stroke="#ff9f1c" strokeLinecap="round" strokeWidth={4} type="monotone" />
              </LineChart>
            </ResponsiveContainer>
          ) : weightHistory.length ? (
            <div className="dashboard-skeleton h-full rounded-2xl" />
          ) : (
            <div className="grid h-full place-items-center rounded-2xl border border-white/10 bg-black/24 p-6 text-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">No weight history</p>
                <p className="mt-2 text-white/58">Log a weight entry to start tracking body transformation.</p>
              </div>
            </div>
          )}
        </ChartCard>}

        {!isLoading && !workouts.length ? (
          <div className="dashboard-card grid min-h-[28rem] place-items-center rounded-[2rem] border border-white/10 bg-white/[0.045] p-8 text-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">No saved workouts</p>
              <h2 className="mt-3 text-3xl font-black text-white">No saved workouts yet. Complete your first AI session.</h2>
              <button
                className="start-session-button mt-7 rounded-full bg-gradient-to-r from-orange-500 to-orange-300 px-6 py-3 font-black text-black shadow-orange"
                onClick={handleStartSession}
              >
                Start AI Session
              </button>
            </div>
          </div>
        ) : !isLoading ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
              {analytics.kpis.map((metric) => (
                <KpiCard key={metric.label} metric={metric} />
              ))}
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <ChartCard eyebrow="Volume" title="Reps over time">
                {isChartReady ? (
                  <ResponsiveContainer height="100%" minWidth={0} width="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                      <XAxis axisLine={false} dataKey="date" tick={{ fill: "rgba(255,255,255,0.42)", fontSize: 11 }} tickLine={false} />
                      <YAxis hide />
                      <Tooltip content={ChartTooltip} cursor={{ stroke: "rgba(255,106,0,0.28)" }} />
                      <Line animationDuration={900} dataKey="reps" dot={{ fill: "#080808", r: 5, stroke: "#ff9f1c", strokeWidth: 3 }} name="Reps" stroke="#ff6a00" strokeLinecap="round" strokeWidth={4} type="monotone" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="dashboard-skeleton h-full rounded-2xl" />
                )}
              </ChartCard>

              <ChartCard eyebrow="Quality" title="Form score trend">
                {isChartReady ? (
                  <ResponsiveContainer height="100%" minWidth={0} width="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                      <XAxis axisLine={false} dataKey="date" tick={{ fill: "rgba(255,255,255,0.42)", fontSize: 11 }} tickLine={false} />
                      <YAxis domain={[60, 100]} hide />
                      <Tooltip content={ChartTooltip} cursor={{ stroke: "rgba(255,106,0,0.28)" }} />
                      <Line animationDuration={900} dataKey="form" dot={{ fill: "#080808", r: 5, stroke: "#ffcf8a", strokeWidth: 3 }} name="Form" stroke="#ffcf8a" strokeLinecap="round" strokeWidth={4} type="monotone" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="dashboard-skeleton h-full rounded-2xl" />
                )}
              </ChartCard>

              <ChartCard eyebrow="Energy" title="Calories burned">
                {isChartReady ? (
                  <ResponsiveContainer height="100%" minWidth={0} width="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
                      <XAxis axisLine={false} dataKey="date" tick={{ fill: "rgba(255,255,255,0.42)", fontSize: 11 }} tickLine={false} />
                      <YAxis hide />
                      <Tooltip content={ChartTooltip} cursor={{ fill: "rgba(255,106,0,0.08)" }} />
                      <Bar animationDuration={900} dataKey="calories" fill="#ff6a00" name="Calories" radius={[12, 12, 4, 4]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="dashboard-skeleton h-full rounded-2xl" />
                )}
              </ChartCard>

              <ChartCard eyebrow="Split" title="Exercise distribution">
                {isChartReady ? (
                  <ResponsiveContainer height="100%" minWidth={0} width="100%">
                    <PieChart>
                      <Tooltip content={ChartTooltip} />
                      <Pie
                        animationDuration={900}
                        data={distributionData}
                        dataKey="value"
                        innerRadius={58}
                        nameKey="name"
                        outerRadius={96}
                        paddingAngle={4}
                        stroke="rgba(0,0,0,0.35)"
                      >
                        {distributionData.map((entry, index) => (
                          <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="dashboard-skeleton h-full rounded-2xl" />
                )}
              </ChartCard>
            </div>

            <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
              <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Personal records</p>
                <h2 className="mt-1 text-2xl font-black text-white">Session bests</h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    ["Highest reps", `${analytics.highestRepWorkout?.reps ?? 0} reps`, analytics.highestRepWorkout?.name ?? "None"],
                    ["Best form score", `${analytics.bestFormWorkout?.form ?? 0}%`, analytics.bestFormWorkout?.name ?? "None"],
                    [
                      "Longest session",
                      `${analytics.longestWorkout ? estimateDurationMinutes(analytics.longestWorkout) : 0} min`,
                      analytics.longestWorkout?.name ?? "None",
                    ],
                    ["Most frequent", analytics.mostFrequentExercise, `${analytics.totalWorkouts} saved sessions`],
                  ].map(([label, value, detail]) => (
                    <div key={label} className="rounded-3xl border border-white/10 bg-black/24 p-4">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">{label}</p>
                      <p className="mt-2 text-2xl font-black text-white">{value}</p>
                      <p className="mt-1 text-sm font-semibold text-orange-200">{detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Recent improvements</p>
                <h2 className="mt-1 text-2xl font-black text-white">AI insights</h2>
                <div className="mt-6 space-y-3">
                  {[
                    `Your form score ${analytics.formImprovement >= 0 ? "improved" : "changed"} by ${Math.abs(analytics.formImprovement)}%.`,
                    `You completed ${analytics.thisWeekWorkouts} workouts this week.`,
                    `Your strongest exercise is ${analytics.bestExercise}.`,
                  ].map((insight) => (
                    <div key={insight} className="rounded-3xl border border-orange-300/20 bg-orange-500/10 px-5 py-4 text-sm font-bold text-orange-100">
                      {insight}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        ) : null}
      </section>
    </ProgressShell>
  );
}
