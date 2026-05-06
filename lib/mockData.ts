import type { BodyProfile, DayVolume, FormPoint, NavItem, Stats, User, WeightEntry, WorkoutRow } from "./types";

export const user: User = {
  email: "alex@forgefit.ai",
  initials: "AC",
  name: "Alex Carter",
  plan: "Athlete plan",
};

export const dashboardDate = "Saturday, May 2, 2026";

export const dashboardNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/workout", label: "Start Workout" },
  { href: "/exercises", label: "Exercises" },
  { href: "/progress", label: "Progress" },
  { href: "/meals", label: "Meals" },
  { href: "/settings", label: "Settings" },
];

export const bodyProfile: BodyProfile = {
  activityLevel: "Moderately active",
  age: 24,
  currentWeightKg: 78,
  goalWeightKg: 72,
  heightCm: 178,
  heightUnit: "cm",
  weightUnit: "kg",
};

export const weightHistory: WeightEntry[] = [
  { date: "Apr 8", id: "weight-001", weightKg: 81.2 },
  { date: "Apr 15", id: "weight-002", weightKg: 80.1 },
  { date: "Apr 22", id: "weight-003", weightKg: 79.4 },
  { date: "Apr 29", id: "weight-004", weightKg: 78.6 },
  { date: "May 2", id: "weight-005", weightKg: 78 },
];

export const stats: Stats = {
  todayWorkout: {
    detail: "4 exercises queued",
    id: "todayWorkout",
    kind: "text",
    label: "Today's Workout",
    trend: "Next: AI bench form scan",
    value: "Push Day",
  },
  weeklyReps: {
    detail: "+18% vs last week",
    id: "weeklyReps",
    kind: "number",
    label: "Weekly Reps",
    trend: "Best week this month",
    value: 1284,
  },
  formAccuracy: {
    detail: "+6% improvement",
    id: "formAccuracy",
    kind: "number",
    label: "Form Accuracy",
    suffix: "%",
    trend: "Squat depth stabilized",
    value: 94,
  },
  calories: {
    detail: "156g protein",
    id: "calories",
    kind: "number",
    label: "Calories Logged",
    trend: "320 kcal remaining",
    value: 2140,
  },
  streakDays: {
    detail: "Personal best",
    id: "streakDays",
    kind: "number",
    label: "Current Streak",
    suffix: " days",
    trend: "3 sessions this week",
    value: 12,
  },
};

export const weeklyActivity: DayVolume[] = [
  { day: "Mon", reps: 620, value: 62 },
  { day: "Tue", reps: 440, value: 44 },
  { day: "Wed", reps: 780, value: 78 },
  { day: "Thu", reps: 560, value: 56 },
  { day: "Fri", reps: 920, value: 92 },
  { day: "Sat", reps: 700, value: 70 },
  { day: "Sun", reps: 480, value: 48 },
];

export const formTrend: FormPoint[] = [
  { score: 72, week: "W1" },
  { score: 78, week: "W2" },
  { score: 81, week: "W3" },
  { score: 87, week: "W4" },
  { score: 90, week: "W5" },
  { score: 94, week: "W6" },
];

export const recentWorkouts: WorkoutRow[] = [
  {
    calories: 410,
    date: "May 2, 2026",
    form: 96,
    id: "workout-001",
    name: "Squat Session",
    reps: 168,
    status: "Excellent",
  },
  {
    calories: 286,
    date: "May 1, 2026",
    form: 91,
    id: "workout-002",
    name: "Push-Up Control",
    reps: 142,
    status: "Strong",
  },
  {
    calories: 320,
    date: "Apr 30, 2026",
    form: 89,
    id: "workout-003",
    name: "Lunge Balance",
    reps: 116,
    status: "Improving",
  },
  {
    calories: 244,
    date: "Apr 29, 2026",
    form: 93,
    id: "workout-004",
    name: "Core Stability",
    reps: 96,
    status: "Clean",
  },
];
