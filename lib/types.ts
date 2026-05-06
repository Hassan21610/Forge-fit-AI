export type StatKind = "number" | "text";

export type StatMetric<T extends number | string = number | string> = {
  detail: string;
  id: string;
  kind: StatKind;
  label: string;
  suffix?: string;
  trend: string;
  value: T;
};

export type Stats = {
  calories: StatMetric<number>;
  formAccuracy: StatMetric<number>;
  streakDays: StatMetric<number>;
  todayWorkout: StatMetric<string>;
  weeklyReps: StatMetric<number>;
};

export type DayVolume = {
  day: string;
  reps: number;
  value: number;
};

export type FormPoint = {
  score: number;
  week: string;
};

export type WorkoutRow = {
  calories: number;
  date: string;
  form: number;
  id: string;
  name: string;
  reps: number;
  status: string;
};

export type User = {
  email: string;
  initials: string;
  name: string;
  plan: string;
};

export type NavItem = {
  href: string;
  label: string;
};

export type ActivityLevel = "Sedentary" | "Lightly active" | "Moderately active" | "Very active" | "Athlete";
export type HeightUnit = "cm" | "ft-in";
export type WeightUnit = "kg" | "lb";

export type BodyProfile = {
  activityLevel: ActivityLevel;
  age: number;
  currentWeightKg: number;
  goalWeightKg: number;
  heightCm: number;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
};

export type WeightEntry = {
  date: string;
  id: string;
  weightKg: number;
};
