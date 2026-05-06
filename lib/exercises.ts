export type ExerciseCategory = "Upper Body" | "Lower Body" | "Core" | "Cardio";

export type ExerciseDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type ExerciseStatus = "AI Tracking Ready" | "Scoring Ready" | "Coming Soon";

export type Exercise = {
  category: ExerciseCategory;
  description: string;
  difficulty: ExerciseDifficulty;
  name: string;
  scoringStatus: ExerciseStatus;
  targetMuscle: string;
  trackingStatus: ExerciseStatus;
};

export const exerciseFilters: Array<"All" | ExerciseCategory> = ["All", "Upper Body", "Lower Body", "Core", "Cardio"];

export const exercises: Exercise[] = [
  {
    category: "Upper Body",
    description: "Track elbow angle, shoulder stability, full extension, and contraction quality.",
    difficulty: "Beginner",
    name: "Bicep Curl",
    scoringStatus: "Scoring Ready",
    targetMuscle: "Biceps",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Lower Body",
    description: "Measure squat depth, knee control, torso position, stance stability, and hip hinge.",
    difficulty: "Intermediate",
    name: "Squat",
    scoringStatus: "Scoring Ready",
    targetMuscle: "Quads, Glutes",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Upper Body",
    description: "Count reps from elbow extension and depth while coaching clean lockout control.",
    difficulty: "Intermediate",
    name: "Push-up",
    scoringStatus: "Coming Soon",
    targetMuscle: "Chest, Triceps",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Upper Body",
    description: "Detect press position, overhead extension, and controlled lowering from the front camera.",
    difficulty: "Intermediate",
    name: "Shoulder Press",
    scoringStatus: "Coming Soon",
    targetMuscle: "Shoulders",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Upper Body",
    description: "Guide shoulder-height raises with live wrist tracking and controlled range cues.",
    difficulty: "Beginner",
    name: "Lateral Raise",
    scoringStatus: "Coming Soon",
    targetMuscle: "Side Delts",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Lower Body",
    description: "Track lunge depth, standing reset, and knee position for lower-body control.",
    difficulty: "Intermediate",
    name: "Lunge",
    scoringStatus: "Coming Soon",
    targetMuscle: "Quads, Glutes",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Cardio",
    description: "Count open-close cycles using wrist height and ankle spread for conditioning sessions.",
    difficulty: "Beginner",
    name: "Jumping Jack",
    scoringStatus: "Coming Soon",
    targetMuscle: "Full Body",
    trackingStatus: "AI Tracking Ready",
  },
  {
    category: "Core",
    description: "Use shoulder and hip alignment to track side bends and coach steady core control.",
    difficulty: "Beginner",
    name: "Side Bend",
    scoringStatus: "Coming Soon",
    targetMuscle: "Obliques",
    trackingStatus: "AI Tracking Ready",
  },
];
