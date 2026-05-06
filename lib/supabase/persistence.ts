import type { BodyProfile, User, WeightEntry, WorkoutRow } from "@/lib/types";
import { createClient } from "./client";
import { isSupabaseConfigured } from "./env";

export type MealRecord = {
  calories: number;
  carbs: number;
  fat: number;
  food: string;
  id: string;
  mealType: "Breakfast" | "Lunch" | "Dinner" | "Snack";
  protein: number;
  time: string;
};

type SettingsPayload = {
  bodyProfile: BodyProfile;
  camera: {
    mirrorWebcam: boolean;
    poseConfidenceThreshold: number;
    requireFullBodyDetection: boolean;
    showSkeletonOverlay: boolean;
  };
  notifications: {
    formImprovementAlerts: boolean;
    nutritionReminders: boolean;
    progressSummaries: boolean;
    workoutReminders: boolean;
  };
  profile: {
    email: string;
    experienceLevel: string;
    fitnessGoal: string;
    fullName: string;
    preferredTrainingStyle: string;
  };
  training: {
    defaultExercise: string;
    enableSmartFeedback: boolean;
    restTimerDuration: number;
    targetRepsPerSet: number;
    weeklyWorkoutTarget: number;
  };
};

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U"
  );
}

function getNameFromEmail(email = "") {
  const localPart = email.split("@")[0] ?? "";
  const cleaned = localPart.replace(/[._-]+/g, " ").trim();

  if (!cleaned) {
    return "ForgeFit User";
  }

  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

type SupabaseAuthUser = {
  email?: string;
  user_metadata?: {
    avatar_url?: string;
    display_name?: string;
    full_name?: string;
    name?: string;
    preferred_username?: string;
    user_name?: string;
  };
};

function getMetadataName(authUser: SupabaseAuthUser) {
  return (
    authUser.user_metadata?.full_name ??
    authUser.user_metadata?.name ??
    authUser.user_metadata?.display_name ??
    authUser.user_metadata?.user_name ??
    authUser.user_metadata?.preferred_username
  );
}

function isDemoProfileName(name?: string | null) {
  return !name || ["Alex Carter", "ForgeFit User"].includes(name);
}

function toUser(authUser: SupabaseAuthUser, profile?: { email?: string; full_name?: string; experience_level?: string }): User {
  const email = profile?.email ?? authUser.email ?? "";
  const name = profile?.full_name ?? getMetadataName(authUser) ?? getNameFromEmail(email);

  return {
    email,
    initials: getInitials(name),
    name,
    plan: `${profile?.experience_level ?? "Athlete"} plan`,
  };
}

export async function ensureUserProfile() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("email,full_name,experience_level")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  const metadataName = getMetadataName(user);

  if (profile) {
    if (metadataName && isDemoProfileName(profile.full_name)) {
      const { data: updatedProfile, error: updateError } = await supabase
        .from("profiles")
        .update({
          email: user.email ?? profile.email ?? "",
          full_name: metadataName,
        })
        .eq("id", user.id)
        .select("email,full_name,experience_level")
        .single();

      if (!updateError && updatedProfile) {
        return toUser(user, updatedProfile);
      }
    }

    return toUser(user, profile);
  }

  const fallbackName = metadataName ?? getNameFromEmail(user.email);
  const { data: insertedProfile, error: insertError } = await supabase
    .from("profiles")
    .insert({
      email: user.email ?? "",
      full_name: fallbackName,
      id: user.id,
    })
    .select("email,full_name,experience_level")
    .single();

  if (insertError) {
    throw insertError;
  }

  return toUser(user, insertedProfile);
}

export async function loadDashboardSnapshot() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [profileResult, bodyResult, workoutsResult, weightsResult] = await Promise.all([
    supabase.from("profiles").select("email,full_name,experience_level").eq("id", user.id).maybeSingle(),
    supabase.from("body_metrics").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("workouts").select("id,name,date,reps,form,calories,status").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("weight_entries").select("id,date,weight_kg").eq("user_id", user.id).order("created_at", { ascending: true }),
  ]);

  if (profileResult.error) {
    throw profileResult.error;
  }

  if (bodyResult.error) {
    throw bodyResult.error;
  }

  if (workoutsResult.error) {
    throw workoutsResult.error;
  }

  if (weightsResult.error) {
    throw weightsResult.error;
  }

  const resolvedUser = profileResult.data ? toUser(user, profileResult.data) : (await ensureUserProfile()) ?? toUser(user);

  return {
    bodyProfile: bodyResult.data
      ? {
          activityLevel: bodyResult.data.activity_level,
          age: bodyResult.data.age,
          currentWeightKg: bodyResult.data.current_weight_kg,
          goalWeightKg: bodyResult.data.goal_weight_kg,
          heightCm: bodyResult.data.height_cm,
          heightUnit: bodyResult.data.height_unit,
          weightUnit: bodyResult.data.weight_unit,
        }
      : null,
    user: resolvedUser,
    weightHistory: (weightsResult.data ?? []).map((entry) => ({
      date: entry.date,
      id: entry.id,
      weightKg: entry.weight_kg,
    })) satisfies WeightEntry[],
    workouts: (workoutsResult.data ?? []).map((workout) => ({
      calories: workout.calories,
      date: workout.date,
      form: workout.form,
      id: workout.id,
      name: workout.name,
      reps: workout.reps,
      status: workout.status,
    })) satisfies WorkoutRow[],
  };
}

export async function saveWorkout(workout: WorkoutRow) {
  if (!isSupabaseConfigured()) {
    return;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { error } = await supabase.from("workouts").upsert({
    calories: workout.calories,
    date: workout.date,
    form: workout.form,
    id: workout.id,
    name: workout.name,
    reps: workout.reps,
    status: workout.status,
    user_id: user.id,
  });

  if (error) {
    throw error;
  }
}

export async function saveWeightEntry(entry: WeightEntry) {
  if (!isSupabaseConfigured()) {
    return;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { error } = await supabase.from("weight_entries").upsert({
    date: entry.date,
    id: entry.id,
    user_id: user.id,
    weight_kg: entry.weightKg,
  });

  if (error) {
    throw error;
  }
}

export async function saveSettings(payload: SettingsPayload) {
  if (!isSupabaseConfigured()) {
    return;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const [profileResult, bodyResult, settingsResult] = await Promise.all([
    supabase.from("profiles").upsert({
      email: payload.profile.email,
      experience_level: payload.profile.experienceLevel,
      fitness_goal: payload.profile.fitnessGoal,
      full_name: payload.profile.fullName,
      id: user.id,
      preferred_training_style: payload.profile.preferredTrainingStyle,
    }),
    supabase.from("body_metrics").upsert({
      activity_level: payload.bodyProfile.activityLevel,
      age: payload.bodyProfile.age,
      current_weight_kg: payload.bodyProfile.currentWeightKg,
      goal_weight_kg: payload.bodyProfile.goalWeightKg,
      height_cm: payload.bodyProfile.heightCm,
      height_unit: payload.bodyProfile.heightUnit,
      user_id: user.id,
      weight_unit: payload.bodyProfile.weightUnit,
    }),
    supabase.from("user_settings").upsert({
      default_exercise: payload.training.defaultExercise,
      enable_smart_feedback: payload.training.enableSmartFeedback,
      form_improvement_alerts: payload.notifications.formImprovementAlerts,
      mirror_webcam: payload.camera.mirrorWebcam,
      nutrition_reminders: payload.notifications.nutritionReminders,
      pose_confidence_threshold: payload.camera.poseConfidenceThreshold,
      progress_summaries: payload.notifications.progressSummaries,
      require_full_body_detection: payload.camera.requireFullBodyDetection,
      rest_timer_duration: payload.training.restTimerDuration,
      show_skeleton_overlay: payload.camera.showSkeletonOverlay,
      target_reps_per_set: payload.training.targetRepsPerSet,
      user_id: user.id,
      weekly_workout_target: payload.training.weeklyWorkoutTarget,
      workout_reminders: payload.notifications.workoutReminders,
    }),
  ]);

  const error = profileResult.error ?? bodyResult.error ?? settingsResult.error;

  if (error) {
    throw error;
  }
}

export async function loadMeals() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data, error } = await supabase
    .from("meals")
    .select("id,food,meal_type,calories,protein,carbs,fat,time")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map((meal) => ({
    calories: meal.calories,
    carbs: meal.carbs,
    fat: meal.fat,
    food: meal.food,
    id: meal.id,
    mealType: meal.meal_type,
    protein: meal.protein,
    time: meal.time,
  })) satisfies MealRecord[];
}

export async function saveMeal(meal: MealRecord) {
  if (!isSupabaseConfigured()) {
    return;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { error } = await supabase.from("meals").upsert({
    calories: meal.calories,
    carbs: meal.carbs,
    fat: meal.fat,
    food: meal.food,
    id: meal.id,
    meal_type: meal.mealType,
    protein: meal.protein,
    time: meal.time,
    user_id: user.id,
  });

  if (error) {
    throw error;
  }
}

export async function deleteMeal(id: string) {
  if (!isSupabaseConfigured()) {
    return;
  }

  const supabase = createClient();
  const { error } = await supabase.from("meals").delete().eq("id", id);

  if (error) {
    throw error;
  }
}
