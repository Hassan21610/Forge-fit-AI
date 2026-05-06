import { create } from "zustand";
import { bodyProfile, formTrend, recentWorkouts, stats, user, weeklyActivity, weightHistory } from "@/lib/mockData";
import type { BodyProfile, DayVolume, FormPoint, Stats, User, WeightEntry, WorkoutRow } from "@/lib/types";

type DashboardState = {
  addWorkout: (workout: WorkoutRow) => void;
  addWeightEntry: (entry: WeightEntry) => void;
  bodyProfile: BodyProfile;
  clearWorkouts: () => void;
  formTrend: FormPoint[];
  isLiveMode: boolean;
  resetProgress: () => void;
  setBodyProfile: (profile: BodyProfile) => void;
  setUser: (user: User) => void;
  setWeightHistory: (entries: WeightEntry[]) => void;
  setWorkouts: (workouts: WorkoutRow[]) => void;
  stats: Stats;
  tick: () => void;
  toggleLiveMode: () => void;
  updateBodyProfile: (profile: Partial<BodyProfile>) => void;
  updateUser: (user: Partial<User>) => void;
  user: User;
  weeklyActivity: DayVolume[];
  weightHistory: WeightEntry[];
  workouts: WorkoutRow[];
};

function buildEmptyStats(currentStats: Stats): Stats {
  return {
    ...currentStats,
    calories: {
      ...currentStats.calories,
      detail: "No meals logged yet",
      trend: "Start with your first meal entry",
      value: 0,
    },
    formAccuracy: {
      ...currentStats.formAccuracy,
      detail: "No saved form scores",
      trend: "Complete an AI session to score form",
      value: 0,
    },
    streakDays: {
      ...currentStats.streakDays,
      detail: "Start your streak",
      trend: "Save your first workout",
      value: 0,
    },
    todayWorkout: {
      ...currentStats.todayWorkout,
      detail: "No workout saved today",
      trend: "Next: start an AI session",
      value: "No session yet",
    },
    weeklyReps: {
      ...currentStats.weeklyReps,
      detail: "No reps logged yet",
      trend: "Reps appear after saved workouts",
      value: 0,
    },
  };
}

function buildStatsFromWorkouts(currentStats: Stats, workouts: WorkoutRow[]): Stats {
  if (!workouts.length) {
    return buildEmptyStats(currentStats);
  }

  const weeklyReps = workouts.reduce((total, workout) => total + workout.reps, 0);
  const calories = workouts.reduce((total, workout) => total + workout.calories, 0);
  const formAccuracy = Math.round(workouts.reduce((total, workout) => total + workout.form, 0) / workouts.length);
  const latestWorkout = workouts[0];

  return {
    ...currentStats,
    calories: {
      ...currentStats.calories,
      detail: `${workouts.length} saved workout${workouts.length === 1 ? "" : "s"}`,
      trend: "Estimated from completed sessions",
      value: calories,
    },
    formAccuracy: {
      ...currentStats.formAccuracy,
      detail: "Average saved workout quality",
      trend: `${latestWorkout.name} scored ${latestWorkout.form}%`,
      value: formAccuracy,
    },
    streakDays: {
      ...currentStats.streakDays,
      detail: "Based on saved activity",
      trend: `${workouts.length} total session${workouts.length === 1 ? "" : "s"}`,
      value: Math.min(workouts.length, 7),
    },
    todayWorkout: {
      ...currentStats.todayWorkout,
      detail: `${latestWorkout.reps} reps in latest session`,
      trend: latestWorkout.status,
      value: latestWorkout.name,
    },
    weeklyReps: {
      ...currentStats.weeklyReps,
      detail: `${workouts.length} saved session${workouts.length === 1 ? "" : "s"}`,
      trend: "Updates when workouts are saved",
      value: weeklyReps,
    },
  };
}

function buildWeeklyActivityFromWorkouts(currentActivity: DayVolume[], workouts: WorkoutRow[]) {
  const emptyActivity = currentActivity.map((day) => ({ ...day, reps: 0, value: 0 }));

  if (!workouts.length) {
    return emptyActivity;
  }

  return emptyActivity.map((day, index) => {
    const workout = workouts[index];
    const reps = workout?.reps ?? 0;

    return {
      ...day,
      reps,
      value: Math.min(100, Math.round(reps / 10)),
    };
  });
}

export const useDashboardStore = create<DashboardState>((set) => ({
  addWeightEntry: (entry) =>
    set((state) => ({
      bodyProfile: {
        ...state.bodyProfile,
        currentWeightKg: entry.weightKg,
      },
      weightHistory: [...state.weightHistory, entry],
    })),
  addWorkout: (workout) =>
    set((state) => {
      const workouts = [workout, ...state.workouts];
      const nextFormAccuracy = Math.round(workouts.reduce((total, row) => total + row.form, 0) / workouts.length);

      return {
        formTrend: state.formTrend.map((point, index, points) =>
          index === points.length - 1 ? { ...point, score: nextFormAccuracy } : point,
        ),
        stats: buildStatsFromWorkouts(state.stats, workouts),
        weeklyActivity: buildWeeklyActivityFromWorkouts(state.weeklyActivity, workouts),
        workouts,
      };
    }),
  bodyProfile,
  clearWorkouts: () =>
    set((state) => ({
      formTrend: state.formTrend.map((point, index, points) => (index === points.length - 1 ? { ...point, score: 0 } : point)),
      stats: buildEmptyStats(state.stats),
      weeklyActivity: buildWeeklyActivityFromWorkouts(state.weeklyActivity, []),
      workouts: [],
    })),
  formTrend,
  isLiveMode: true,
  resetProgress: () =>
    set({
      bodyProfile,
      formTrend,
      stats,
      weeklyActivity,
      weightHistory,
      workouts: recentWorkouts,
    }),
  setBodyProfile: (nextBodyProfile) => set({ bodyProfile: nextBodyProfile }),
  setUser: (nextUser) => set({ user: nextUser }),
  setWeightHistory: (nextWeightHistory) =>
    set((state) => ({
      bodyProfile: {
        ...state.bodyProfile,
        currentWeightKg: nextWeightHistory.at(-1)?.weightKg ?? state.bodyProfile.currentWeightKg,
      },
      weightHistory: nextWeightHistory,
    })),
  setWorkouts: (nextWorkouts) =>
    set((state) => {
      const formAccuracy = nextWorkouts.length
        ? Math.round(nextWorkouts.reduce((total, workout) => total + workout.form, 0) / nextWorkouts.length)
        : 0;

      return {
        formTrend: state.formTrend.map((point, index, points) =>
          index === points.length - 1 ? { ...point, score: formAccuracy } : point,
        ),
        stats: buildStatsFromWorkouts(state.stats, nextWorkouts),
        weeklyActivity: buildWeeklyActivityFromWorkouts(state.weeklyActivity, nextWorkouts),
        workouts: nextWorkouts,
      };
    }),
  stats,
  toggleLiveMode: () => set((state) => ({ isLiveMode: !state.isLiveMode })),
  updateBodyProfile: (nextProfile) =>
    set((state) => ({
      bodyProfile: {
        ...state.bodyProfile,
        ...nextProfile,
      },
    })),
  updateUser: (nextUser) =>
    set((state) => ({
      user: {
        ...state.user,
        ...nextUser,
      },
    })),
  tick: () =>
    set((state) => {
      const repsDelta = Math.floor(Math.random() * 8) + 3;
      const caloriesDelta = Math.floor(Math.random() * 7) + 2;
      const formDelta = Math.random() > 0.55 ? 1 : -1;
      const nextFormAccuracy = Math.max(88, Math.min(100, state.stats.formAccuracy.value + formDelta));

      return {
        formTrend: state.formTrend.map((point, index, points) =>
          index === points.length - 1 ? { ...point, score: nextFormAccuracy } : point,
        ),
        stats: {
          ...state.stats,
          calories: {
            ...state.stats.calories,
            value: state.stats.calories.value + caloriesDelta,
          },
          formAccuracy: {
            ...state.stats.formAccuracy,
            value: nextFormAccuracy,
          },
          weeklyReps: {
            ...state.stats.weeklyReps,
            value: state.stats.weeklyReps.value + repsDelta,
          },
        },
        weeklyActivity: state.weeklyActivity.map((day, index, days) =>
          index === days.length - 1
            ? {
                ...day,
                reps: day.reps + repsDelta,
                value: Math.min(100, day.value + Math.ceil(repsDelta / 2)),
              }
            : day,
        ),
      };
    }),
  user,
  weeklyActivity,
  weightHistory,
  workouts: recentWorkouts,
}));
