"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CameraFeed } from "@/components/workout/CameraFeed";
import { FeedbackPanel } from "@/components/workout/FeedbackPanel";
import { RepCounter } from "@/components/workout/RepCounter";
import { usePoseDetection } from "@/hooks/usePoseDetection";
import { saveWorkout } from "@/lib/supabase/persistence";
import { useDashboardStore } from "@/store/useDashboardStore";

const exerciseGuides = {
  "Bicep Curl": {
    active: true,
    cues: ["Show shoulders, elbows, and wrists", "Stand close enough for upper body view", "Extend arm down, then curl up"],
    hint: "For Bicep Curl tracking, keep your shoulders, elbows, and wrists visible. Extend your arm down, curl up, then lower with control.",
    target: "12 reps",
  },
  "Push-up": {
    active: true,
    cues: ["Use a side view if possible", "Show shoulders, elbows, and wrists", "Lower until elbows bend near 90 degrees"],
    hint: "For Push-up tracking, place the camera to your side so shoulders, elbows, and wrists stay visible. Lower your chest, then press up until arms are straight.",
    target: "10 reps",
  },
  "Shoulder Press": {
    active: true,
    cues: ["Face the camera", "Show shoulders, elbows, and wrists", "Start hands near shoulders, then press overhead"],
    hint: "For Shoulder Press tracking, face the camera with your upper body visible. Start with hands near shoulders, press overhead until arms extend, then lower with control.",
    target: "10 reps",
  },
  Lunge: {
    active: true,
    cues: ["Step back so full body is visible", "Use a slight side angle", "Lower until front knee bends near 90 degrees"],
    hint: "For Lunge tracking, step back and use a slight side angle so hips, knees, and ankles are visible. Lunge down, then return to standing tall.",
    target: "10 reps",
  },
  "Lateral Raise": {
    active: true,
    cues: ["Face the camera", "Keep shoulders and wrists visible", "Raise arms only to shoulder height"],
    hint: "For Lateral Raise tracking, face the camera with your upper body visible. Start with arms down, raise to shoulder height, then lower slowly.",
    target: "12 reps",
  },
  "Jumping Jack": {
    active: true,
    cues: ["Step back so full body is visible", "Start with feet together and arms down", "Jump feet apart while raising arms overhead"],
    hint: "For Jumping Jack tracking, step back so wrists and ankles are visible. Start closed, jump open with arms overhead and feet apart, then return closed.",
    target: "20 reps",
  },
  "Side Bend": {
    active: true,
    cues: ["Face the camera", "Keep shoulders and hips visible", "Bend sideways, then return to center"],
    hint: "For Side Bend tracking, face the camera with shoulders and hips visible. Keep hips steady, bend to one side, then return to center to count a rep.",
    target: "12 reps",
  },
  Squat: {
    active: true,
    cues: ["Stand far enough back for full body", "Keep hips, knees, and ankles visible", "Squat until thighs are near parallel"],
    hint: "For squat tracking, step back so the camera can see your hips, knees, and ankles. Keep your feet shoulder-width apart, then squat down and stand tall.",
    target: "12 reps",
  },
};

const exercises = ["Bicep Curl", "Shoulder Press", "Lateral Raise", "Side Bend", "Push-up", "Squat", "Lunge", "Jumping Jack"];

type WorkoutSummary = {
  averageFormScore: number;
  calories: number;
  duration: string;
  exercise: string;
  feedbackMessages: string[];
  reps: number;
};

function formatTimer(seconds: number) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

export default function WorkoutPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const addWorkout = useDashboardStore((state) => state.addWorkout);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState("Bicep Curl");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedWorkout, setHasSavedWorkout] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [workoutError, setWorkoutError] = useState("");
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  const selectedGuide = exerciseGuides[selectedExercise as keyof typeof exerciseGuides];

  useEffect(() => {
    const requestedExercise = new URLSearchParams(window.location.search).get("exercise");

    if (requestedExercise && exercises.includes(requestedExercise)) {
      setSelectedExercise(requestedExercise);
    }
  }, []);

  const {
    averageFormScore,
    cameraError,
    feedback,
    feedbackTimeline,
    feedbackTone,
    formScore,
    isCameraReady,
    isModelLoading,
    poseDetected,
    reps,
    resetSession,
    stage,
  } = usePoseDetection({
    canvasRef,
    enabled: cameraEnabled,
    selectedExercise,
    videoRef,
  });

  useEffect(() => {
    if (!cameraEnabled || !isCameraReady) {
      return;
    }

    const timer = window.setInterval(() => setElapsedSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, [cameraEnabled, isCameraReady]);

  const timer = useMemo(() => formatTimer(elapsedSeconds), [elapsedSeconds]);

  function estimateCalories(totalReps: number, seconds: number) {
    const exerciseMultiplier = selectedExercise === "Jumping Jack" ? 0.95 : selectedExercise === "Squat" || selectedExercise === "Lunge" ? 0.7 : 0.42;
    return Math.max(1, Math.round(totalReps * exerciseMultiplier + seconds * 0.055));
  }

  function handleStopCamera() {
    const summaryData: WorkoutSummary = {
      averageFormScore,
      calories: estimateCalories(reps, elapsedSeconds),
      duration: timer,
      exercise: selectedExercise,
      feedbackMessages: feedbackTimeline.map((item) => item.message).slice(0, 5),
      reps,
    };

    setSummary(summaryData);
    setSaveStatus("");
    setWorkoutError("");
    setCameraEnabled(false);
  }

  function handleRestartSession() {
    setSummary(null);
    setSaveStatus("");
    setWorkoutError("");
    setIsSaving(false);
    setHasSavedWorkout(false);
    setElapsedSeconds(0);
    resetSession();
    setCameraEnabled(true);
  }

  function handleSaveWorkout() {
    if (!summary || isSaving || hasSavedWorkout) {
      return;
    }

    if (summary.reps <= 0) {
      setWorkoutError("Complete at least one rep before saving a workout.");
      return;
    }

    setIsSaving(true);
    setSaveStatus("");
    setWorkoutError("");
    window.setTimeout(async () => {
      const savedWorkout = {
        calories: Math.floor(reps * 0.5),
        date: new Date().toLocaleDateString(),
        form: summary.averageFormScore,
        id: Date.now().toString(),
        name: selectedExercise,
        reps,
        status: summary.averageFormScore > 90 ? "Excellent" : "Good",
      };

      try {
        addWorkout(savedWorkout);
        await saveWorkout(savedWorkout);
        window.localStorage.setItem(
          "forgefit_last_workout",
          JSON.stringify({
            ...summary,
            dashboardWorkout: savedWorkout,
            savedAt: new Date().toISOString(),
          }),
        );
        setIsSaving(false);
        setHasSavedWorkout(true);
        setSaveStatus("Workout saved.");
        window.setTimeout(() => router.push("/dashboard"), 450);
      } catch (error) {
        setIsSaving(false);
        setWorkoutError(error instanceof Error ? error.message : "Workout saved locally, but cloud sync failed.");
      }
    }, 450);
  }

  return (
    <main className="page-transition min-h-screen bg-[#070707] text-white">
      <header className="border-b border-white/10 bg-black/45 px-5 py-4 backdrop-blur-2xl sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-lg font-black text-black shadow-orange">
              F
            </Link>
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">AI workout camera</p>
              <h1 className="text-2xl font-black tracking-tight">Live Form Trainer</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-full border border-white/10 bg-white/[0.04] p-1">
              <Link
                className="rounded-full px-4 py-2 text-sm font-black text-white/58 transition hover:bg-white/[0.05] hover:text-orange-100"
                href="/"
              >
                Home
              </Link>
              <Link
                className="rounded-full px-4 py-2 text-sm font-black text-white/58 transition hover:bg-white/[0.05] hover:text-orange-100"
                href="/dashboard"
              >
                Dashboard
              </Link>
            </div>
            <div className="flex rounded-full border border-white/10 bg-white/[0.04] p-1">
              {exercises.map((exercise) => (
                <button
                  key={exercise}
                  className={`rounded-full px-4 py-2 text-sm font-black transition ${
                    selectedExercise === exercise
                      ? "bg-orange-500 text-black shadow-orange"
                      : "text-white/52 hover:text-orange-100"
                  }`}
                  onClick={() => setSelectedExercise(exercise)}
                >
                  {exercise}
                  {!exerciseGuides[exercise as keyof typeof exerciseGuides].active && (
                    <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/50">Soon</span>
                  )}
                </button>
              ))}
            </div>
            <button
              className="rounded-full border border-white/10 px-4 py-2 text-sm font-bold text-white/64 transition hover:border-orange-300/50 hover:text-orange-100 disabled:cursor-not-allowed disabled:opacity-45"
              disabled={!cameraEnabled && !isCameraReady}
              onClick={handleStopCamera}
            >
              Stop Camera
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <CameraFeed
          cameraError={cameraError}
          canvasRef={canvasRef}
          enabled={cameraEnabled}
          isCameraReady={isCameraReady}
          isModelLoading={isModelLoading}
          onEnableCamera={() => setCameraEnabled(true)}
          poseHint={selectedGuide.hint}
          poseDetected={poseDetected}
          selectedExercise={selectedExercise}
          videoRef={videoRef}
        />

        <div className="space-y-5">
          <section className="glass-panel rounded-[2rem] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.24em] text-orange-300/80">Exercise setup</p>
                <h2 className="mt-2 text-2xl font-black text-white">{selectedExercise}</h2>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-black ${
                  selectedGuide.active ? "bg-orange-500 text-black shadow-orange" : "bg-white/10 text-white/52"
                }`}
              >
                {selectedGuide.active ? "Active" : "Coming next"}
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {selectedGuide.cues.map((cue) => (
                <div key={cue} className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-sm font-semibold text-white/68">
                  {cue}
                </div>
              ))}
            </div>
          </section>
          <RepCounter formScore={formScore} reps={reps} stage={stage} target={selectedGuide.target} timer={timer} />
          <FeedbackPanel feedback={feedback} feedbackTimeline={feedbackTimeline} tone={feedbackTone} />
        </div>
      </section>

      {summary && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-5 py-6 backdrop-blur-sm">
          <div className="workout-summary-modal glass-panel max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-start">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.24em] text-orange-300/80">Workout summary</p>
                <h2 className="mt-2 text-4xl font-black text-white">{summary.exercise}</h2>
                <p className="mt-2 text-sm text-white/50">Mock save enabled. Backend connection comes later.</p>
              </div>
              <div className="rounded-full border border-orange-300/20 bg-orange-500/10 px-4 py-2 text-sm font-black text-orange-100">
                Session Complete
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ["Total reps", summary.reps],
                ["Duration", summary.duration],
                ["Avg form", `${summary.averageFormScore}%`],
                ["Calories", summary.calories],
                ["Set", "01"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/38">{label}</p>
                  <p className="mt-2 text-2xl font-black text-white">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-3xl border border-white/10 bg-black/25 p-5">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-orange-300/80">Last feedback</p>
              <div className="mt-4 space-y-3">
                {summary.feedbackMessages.length ? (
                  summary.feedbackMessages.map((message, index) => (
                    <div key={`${message}-${index}`} className="rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm font-semibold text-white/72">
                      {message}
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white/45">
                    No feedback captured yet.
                  </div>
                )}
              </div>
            </div>

            {saveStatus && (
              <div className="mt-5 rounded-2xl border border-orange-300/25 bg-orange-500/10 px-4 py-3 text-sm font-bold text-orange-100">
                {saveStatus}
              </div>
            )}

            {workoutError && (
              <div className="mt-5 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-200">
                {workoutError}
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <button
                className="start-session-button rounded-2xl bg-gradient-to-r from-orange-500 to-orange-300 px-5 py-4 font-black text-black shadow-orange disabled:cursor-wait disabled:opacity-70"
                disabled={isSaving || hasSavedWorkout}
                onClick={handleSaveWorkout}
              >
                {isSaving ? "Saving..." : hasSavedWorkout ? "Saved" : "Save Workout"}
              </button>
              <button
                className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 font-black text-white/80 transition hover:border-orange-300/40 hover:text-orange-100"
                onClick={handleRestartSession}
              >
                Restart Session
              </button>
              <Link
                className="rounded-2xl border border-white/10 bg-black/30 px-5 py-4 text-center font-black text-white/80 transition hover:border-orange-300/40 hover:text-orange-100"
                href="/dashboard"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
