"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import { dashboardDate, dashboardNav } from "@/lib/mockData";
import { deleteMeal, loadMeals, saveMeal, type MealRecord } from "@/lib/supabase/persistence";

type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";

type Meal = MealRecord;

type MealForm = {
  calories: string;
  carbs: string;
  fat: string;
  food: string;
  mealType: MealType;
  protein: string;
};

type SummaryMetric = {
  detail: string;
  label: string;
  suffix?: string;
  value: number;
};

const mealTypes: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snack"];

const nutritionTargets = {
  calories: 2400,
  carbs: 280,
  fat: 70,
  protein: 170,
};

const initialMeals: Meal[] = [
  {
    calories: 420,
    carbs: 46,
    fat: 12,
    food: "Greek yogurt bowl",
    id: "meal-001",
    mealType: "Breakfast",
    protein: 34,
    time: "08:15",
  },
  {
    calories: 610,
    carbs: 58,
    fat: 18,
    food: "Chicken rice plate",
    id: "meal-002",
    mealType: "Lunch",
    protein: 52,
    time: "13:05",
  },
];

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

function MealsShell({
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
              <p className="text-xs text-white/42">Nutrition tracker</p>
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
            <p className="relative text-sm font-bold text-orange-100">Nutrition Sync</p>
            <p className="relative mt-2 text-sm leading-6 text-white/55">
              Track calories and macros beside workout form, reps, and progress.
            </p>
            <div className="relative mt-5 h-2 rounded-full bg-white/10">
              <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange" />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070707]/82 px-5 py-4 backdrop-blur-2xl sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Nutrition tracker</p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Fuel your training</h1>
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

function SummaryCard({ metric }: { metric: SummaryMetric }) {
  return (
    <article className="dashboard-card rounded-3xl border border-white/10 bg-white/[0.045] p-5">
      <div className="mb-5 flex items-center justify-between">
        <MiniIcon label={metric.label} />
        <span className="live-badge rounded-full bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-200">Live</span>
      </div>
      <p className="text-sm font-semibold text-white/48">{metric.label}</p>
      <h2 className="mt-2 text-3xl font-black tracking-tight text-white">
        {metric.value.toLocaleString()}
        {metric.suffix}
      </h2>
      <p className="mt-2 text-sm font-semibold text-orange-200">{metric.detail}</p>
    </article>
  );
}

function MacroBar({ label, value, target, unit }: { label: string; target: number; unit: string; value: number }) {
  const percent = Math.min(100, Math.round((value / target) * 100));

  return (
    <div className="rounded-3xl border border-white/10 bg-black/24 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-black text-white">{label}</p>
        <p className="text-sm font-bold text-orange-200">
          {value.toLocaleString()}
          {unit} / {target.toLocaleString()}
          {unit}
        </p>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
        <div
          className="progress-fill h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 text-xs font-bold text-white/38">{percent}% of daily target</p>
    </div>
  );
}

function MealTypeDropdown({
  onChange,
  value,
}: {
  onChange: (value: MealType) => void;
  value: MealType;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="grid gap-2 text-sm font-bold text-white/62">
      Meal type
      <div className="relative" onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}>
        <button
          className={`auth-input flex w-full items-center justify-between rounded-2xl border bg-black/35 px-4 py-3 text-left text-white outline-none transition ${
            isOpen ? "border-orange-300/80 shadow-orange" : "border-white/10"
          }`}
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          <span>{value}</span>
          <span className={`text-orange-200 transition ${isOpen ? "rotate-180" : ""}`}>v</span>
        </button>

        {isOpen && (
          <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-2xl border border-orange-300/30 bg-[#101010] p-1 shadow-orange">
            {mealTypes.map((type) => (
              <button
                key={type}
                className={`w-full rounded-xl px-4 py-3 text-left text-sm font-black transition ${
                  type === value ? "bg-orange-500 text-black" : "text-white/72 hover:bg-orange-500/12 hover:text-orange-100"
                }`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onChange(type);
                  setIsOpen(false);
                }}
                type="button"
              >
                {type}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function toNumber(value: string) {
  return Math.max(0, Number(value) || 0);
}

export default function MealsPage() {
  const router = useRouter();
  const [form, setForm] = useState<MealForm>({
    calories: "",
    carbs: "",
    fat: "",
    food: "",
    mealType: "Breakfast",
    protein: "",
  });
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [mealError, setMealError] = useState("");
  const [meals, setMeals] = useState<Meal[]>(initialMeals);

  useEffect(() => {
    let isMounted = true;

    loadMeals()
      .then((savedMeals) => {
        if (isMounted && savedMeals) {
          setMeals(savedMeals);
        }
      })
      .catch((error) => {
        console.error("Meal sync failed", error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const totals = useMemo(
    () =>
      meals.reduce(
        (total, meal) => ({
          calories: total.calories + meal.calories,
          carbs: total.carbs + meal.carbs,
          fat: total.fat + meal.fat,
          protein: total.protein + meal.protein,
        }),
        { calories: 0, carbs: 0, fat: 0, protein: 0 },
      ),
    [meals],
  );

  const summaryMetrics: SummaryMetric[] = [
    { detail: `${Math.max(0, nutritionTargets.calories - totals.calories).toLocaleString()} kcal remaining`, label: "Calories consumed", value: totals.calories },
    { detail: `${Math.max(0, nutritionTargets.protein - totals.protein)}g to protein target`, label: "Protein", suffix: "g", value: totals.protein },
    { detail: `${Math.max(0, nutritionTargets.carbs - totals.carbs)}g remaining`, label: "Carbs", suffix: "g", value: totals.carbs },
    { detail: `${Math.max(0, nutritionTargets.fat - totals.fat)}g remaining`, label: "Fat", suffix: "g", value: totals.fat },
    { detail: "Based on your daily target", label: "Remaining calories", value: Math.max(0, nutritionTargets.calories - totals.calories) },
  ];

  function updateField(field: keyof MealForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.food.trim()) {
      setMealError("Food name is required.");
      return;
    }

    if (!toNumber(form.calories)) {
      setMealError("Calories must be greater than 0.");
      return;
    }

    const now = new Date();
    const meal: Meal = {
      calories: toNumber(form.calories),
      carbs: toNumber(form.carbs),
      fat: toNumber(form.fat),
      food: form.food.trim(),
      id: `${Date.now()}-${crypto.randomUUID()}`,
      mealType: form.mealType,
      protein: toNumber(form.protein),
      time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMeals((current) => [meal, ...current]);
    saveMeal(meal).catch((error) => {
      setMealError(error instanceof Error ? error.message : "Meal saved locally, but cloud sync failed.");
    });
    setMealError("");
    setForm({
      calories: "",
      carbs: "",
      fat: "",
      food: "",
      mealType: form.mealType,
      protein: "",
    });
  }

  function handleStartSession() {
    setIsStartingSession(true);
    window.setTimeout(() => router.push("/workout"), 420);
  }

  function handleDeleteMeal(id: string) {
    setMeals((current) => current.filter((item) => item.id !== id));
    deleteMeal(id).catch((error) => {
      setMealError(error instanceof Error ? error.message : "Meal deleted locally, but cloud sync failed.");
    });
  }

  return (
    <MealsShell isStartingSession={isStartingSession} onStartSession={handleStartSession}>
      <section className="mx-auto w-full max-w-7xl space-y-5 px-5 py-6 sm:px-8 lg:py-8">
        <div className="glass-panel rounded-[2rem] p-5 sm:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Nutrition tracker</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Fuel your training</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/56">
            Track meals, calories, protein, carbs, and fats alongside AI workout performance.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {summaryMetrics.map((metric) => (
            <SummaryCard key={metric.label} metric={metric} />
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Meal log</p>
            <h2 className="mt-1 text-2xl font-black text-white">Add meal</h2>
            <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
              <label className="grid gap-2 text-sm font-bold text-white/62">
                Food name
                <input
                  className="auth-input rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                  onChange={(event) => updateField("food", event.target.value)}
                  placeholder="Chicken wrap"
                  value={form.food}
                />
              </label>

              <MealTypeDropdown onChange={(value) => updateField("mealType", value)} value={form.mealType} />

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ["calories", "Calories", "520"],
                  ["protein", "Protein", "42"],
                  ["carbs", "Carbs", "55"],
                  ["fat", "Fat", "14"],
                ].map(([field, label, placeholder]) => (
                  <label key={field} className="grid gap-2 text-sm font-bold text-white/62">
                    {label}
                    <input
                      className="auth-input rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
                      min="0"
                      onChange={(event) => updateField(field as keyof MealForm, event.target.value)}
                      placeholder={placeholder}
                      type="number"
                      value={form[field as keyof MealForm]}
                    />
                  </label>
                ))}
              </div>

              <button className="start-session-button rounded-2xl bg-gradient-to-r from-orange-500 to-orange-300 px-5 py-4 font-black text-black shadow-orange">
                Add Meal
              </button>
              {mealError && (
                <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-200">
                  {mealError}
                </div>
              )}
            </form>
          </section>

          <section className="dashboard-card rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Macro progress</p>
            <h2 className="mt-1 text-2xl font-black text-white">Daily targets</h2>
            <div className="mt-6 space-y-3">
              <MacroBar label="Protein progress" target={nutritionTargets.protein} unit="g" value={totals.protein} />
              <MacroBar label="Carbs progress" target={nutritionTargets.carbs} unit="g" value={totals.carbs} />
              <MacroBar label="Fat progress" target={nutritionTargets.fat} unit="g" value={totals.fat} />
              <MacroBar label="Calories progress" target={nutritionTargets.calories} unit=" kcal" value={totals.calories} />
            </div>
          </section>
        </div>

        <section className="dashboard-card overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.045]">
          <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">History</p>
              <h2 className="mt-1 text-2xl font-black text-white">Meal history</h2>
            </div>
            <span className="rounded-full border border-white/10 bg-black/30 px-4 py-2 text-sm font-bold text-white/62">
              {meals.length} logged
            </span>
          </div>

          {meals.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-white/36">
                    <th className="px-6 py-4 font-bold">Food</th>
                    <th className="px-6 py-4 font-bold">Meal Type</th>
                    <th className="px-6 py-4 font-bold">Calories</th>
                    <th className="px-6 py-4 font-bold">Protein</th>
                    <th className="px-6 py-4 font-bold">Carbs</th>
                    <th className="px-6 py-4 font-bold">Fat</th>
                    <th className="px-6 py-4 font-bold">Time</th>
                    <th className="px-6 py-4 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {meals.map((meal) => (
                    <tr key={meal.id} className="dashboard-table-row border-b border-white/[0.06] last:border-0">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <MiniIcon label={meal.food} />
                          <span className="font-bold text-white">{meal.food}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-sm font-bold text-orange-200">{meal.mealType}</td>
                      <td className="px-6 py-5 text-sm text-white/62">{meal.calories}</td>
                      <td className="px-6 py-5 text-sm text-white/62">{meal.protein}g</td>
                      <td className="px-6 py-5 text-sm text-white/62">{meal.carbs}g</td>
                      <td className="px-6 py-5 text-sm text-white/62">{meal.fat}g</td>
                      <td className="px-6 py-5 text-sm text-white/52">{meal.time}</td>
                      <td className="px-6 py-5">
                        <button
                          className="rounded-full border border-white/10 bg-black/30 px-4 py-2 text-sm font-black text-white/62 transition hover:border-orange-300/40 hover:text-orange-100"
                          onClick={() => handleDeleteMeal(meal.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid min-h-[18rem] place-items-center p-8 text-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">No meals logged</p>
                <h3 className="mt-3 text-2xl font-black text-white">
                  Start logging meals to connect your nutrition with training progress.
                </h3>
              </div>
            </div>
          )}
        </section>
      </section>
    </MealsShell>
  );
}
