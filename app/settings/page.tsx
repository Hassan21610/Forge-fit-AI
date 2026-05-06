"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import { dashboardDate, dashboardNav } from "@/lib/mockData";
import { saveSettings } from "@/lib/supabase/persistence";
import type { ActivityLevel, HeightUnit, WeightUnit } from "@/lib/types";
import { useDashboardStore } from "@/store/useDashboardStore";

type SettingsState = {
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
  body: {
    activityLevel: ActivityLevel;
    age: number;
    currentWeightKg: number;
    goalWeightKg: number;
    heightCm: number;
    heightUnit: HeightUnit;
    weightUnit: WeightUnit;
  };
  training: {
    defaultExercise: string;
    enableSmartFeedback: boolean;
    restTimerDuration: number;
    targetRepsPerSet: number;
    weeklyWorkoutTarget: number;
  };
};

const defaultSettings: SettingsState = {
  camera: {
    mirrorWebcam: true,
    poseConfidenceThreshold: 65,
    requireFullBodyDetection: false,
    showSkeletonOverlay: true,
  },
  notifications: {
    formImprovementAlerts: true,
    nutritionReminders: false,
    progressSummaries: true,
    workoutReminders: true,
  },
  profile: {
    email: "alex@forgefit.ai",
    experienceLevel: "Intermediate",
    fitnessGoal: "Build strength",
    fullName: "Alex Carter",
    preferredTrainingStyle: "Strength training",
  },
  body: {
    activityLevel: "Moderately active",
    age: 24,
    currentWeightKg: 78,
    goalWeightKg: 72,
    heightCm: 178,
    heightUnit: "cm",
    weightUnit: "kg",
  },
  training: {
    defaultExercise: "Bicep Curl",
    enableSmartFeedback: true,
    restTimerDuration: 60,
    targetRepsPerSet: 12,
    weeklyWorkoutTarget: 4,
  },
};

function createSettingsFromStore(user: { email: string; name: string; plan: string }, body: SettingsState["body"]): SettingsState {
  const experienceLevel = user.plan.replace(/\s*plan$/i, "") || defaultSettings.profile.experienceLevel;

  return {
    ...defaultSettings,
    body,
    profile: {
      ...defaultSettings.profile,
      email: user.email || defaultSettings.profile.email,
      experienceLevel,
      fullName: user.name || defaultSettings.profile.fullName,
    },
  };
}

const exerciseOptions = ["Bicep Curl", "Squat", "Push-up", "Shoulder Press", "Lateral Raise", "Lunge", "Jumping Jack", "Side Bend"];
const experienceOptions = ["Beginner", "Intermediate", "Advanced"];
const goalOptions = ["Build strength", "Lose fat", "Improve form", "Increase endurance", "General fitness"];
const trainingStyleOptions = ["Strength training", "Hypertrophy", "Conditioning", "Mobility", "Mixed training"];
const activityLevelOptions: ActivityLevel[] = ["Sedentary", "Lightly active", "Moderately active", "Very active", "Athlete"];
const heightUnitOptions: HeightUnit[] = ["cm", "ft-in"];
const weightUnitOptions: WeightUnit[] = ["kg", "lb"];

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

function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "U";
}

function calculateBmi(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;

  if (!weightKg || !heightM) {
    return 0;
  }

  return Number((weightKg / (heightM * heightM)).toFixed(1));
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

function SettingsShell({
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
              <p className="text-xs text-white/42">Account settings</p>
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
            <p className="relative text-sm font-bold text-orange-100">Coach Calibration</p>
            <p className="relative mt-2 text-sm leading-6 text-white/55">
              Personalize training targets, camera behavior, and AI feedback cadence.
            </p>
            <div className="relative mt-5 h-2 rounded-full bg-white/10">
              <div className="h-full w-[76%] rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange" />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070707]/82 px-5 py-4 backdrop-blur-2xl sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Account settings</p>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Personalize your AI coach</h1>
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

function SectionCard({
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
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-black text-white">{title}</h2>
      <div className="mt-6 grid gap-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  onChange,
  options,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options?: string[];
  type?: string;
  value: string | number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  if (options) {
    return (
      <div className="grid gap-2 text-sm font-bold text-white/62">
        {label}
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
              {options.map((option) => {
                const isSelected = option === String(value);

                return (
                  <button
                    key={option}
                    className={`w-full rounded-xl px-4 py-3 text-left text-sm font-black transition ${
                      isSelected
                        ? "bg-orange-500 text-black"
                        : "text-white/72 hover:bg-orange-500/12 hover:text-orange-100"
                    }`}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      onChange(option);
                      setIsOpen(false);
                    }}
                    type="button"
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <label className="grid gap-2 text-sm font-bold text-white/62">
      {label}
      <input
        className="auth-input rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-white outline-none placeholder:text-white/32"
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
    </label>
  );
}

function Toggle({
  checked,
  label,
  onChange,
  text,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
  text: string;
}) {
  return (
    <button
      className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-black/24 p-4 text-left transition hover:border-orange-300/35"
      onClick={() => onChange(!checked)}
      type="button"
    >
      <span>
        <span className="block text-sm font-black text-white">{label}</span>
        <span className="mt-1 block text-sm leading-5 text-white/46">{text}</span>
      </span>
      <span className={`flex h-7 w-12 items-center rounded-full p-1 transition ${checked ? "bg-orange-500 shadow-orange" : "bg-white/12"}`}>
        <span className={`h-5 w-5 rounded-full bg-black transition ${checked ? "translate-x-5" : "translate-x-0 bg-white/48"}`} />
      </span>
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const savedBodyProfile = useDashboardStore((state) => state.bodyProfile);
  const savedUser = useDashboardStore((state) => state.user);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [settings, setSettings] = useState<SettingsState>(() => createSettingsFromStore(savedUser, savedBodyProfile));
  const [toast, setToast] = useState("");
  const clearWorkouts = useDashboardStore((state) => state.clearWorkouts);
  const resetProgress = useDashboardStore((state) => state.resetProgress);
  const updateBodyProfile = useDashboardStore((state) => state.updateBodyProfile);
  const updateUser = useDashboardStore((state) => state.updateUser);
  const bmi = calculateBmi(settings.body.currentWeightKg, settings.body.heightCm);
  const heightInFeet = cmToFeetInches(settings.body.heightCm);

  useEffect(() => {
    setSettings((current) => ({
      ...current,
      body: savedBodyProfile,
      profile: {
        ...current.profile,
        email: savedUser.email || current.profile.email,
        experienceLevel: savedUser.plan.replace(/\s*plan$/i, "") || current.profile.experienceLevel,
        fullName: savedUser.name || current.profile.fullName,
      },
    }));
  }, [savedBodyProfile, savedUser.email, savedUser.name, savedUser.plan]);

  function updateProfile(field: keyof SettingsState["profile"], value: string) {
    setSettings((current) => ({ ...current, profile: { ...current.profile, [field]: value } }));
  }

  function updateTraining(field: keyof SettingsState["training"], value: string | number | boolean) {
    setSettings((current) => ({ ...current, training: { ...current.training, [field]: value } }));
  }

  function updateBody(field: keyof SettingsState["body"], value: string | number) {
    setSettings((current) => ({ ...current, body: { ...current.body, [field]: value } }));
  }

  function updateCurrentWeight(value: string) {
    const numericValue = Number(value);
    updateBody("currentWeightKg", settings.body.weightUnit === "kg" ? numericValue : lbToKg(numericValue));
  }

  function updateGoalWeight(value: string) {
    const numericValue = Number(value);
    updateBody("goalWeightKg", settings.body.weightUnit === "kg" ? numericValue : lbToKg(numericValue));
  }

  function updateHeightFeet(value: string) {
    const feet = Number(value);
    const currentHeight = cmToFeetInches(settings.body.heightCm);
    updateBody("heightCm", feetInchesToCm(feet, currentHeight.inches));
  }

  function updateHeightInches(value: string) {
    const inches = Number(value);
    const currentHeight = cmToFeetInches(settings.body.heightCm);
    updateBody("heightCm", feetInchesToCm(currentHeight.feet, inches));
  }

  function updateCamera(field: keyof SettingsState["camera"], value: number | boolean) {
    setSettings((current) => ({ ...current, camera: { ...current.camera, [field]: value } }));
  }

  function updateNotifications(field: keyof SettingsState["notifications"], value: boolean) {
    setSettings((current) => ({ ...current, notifications: { ...current.notifications, [field]: value } }));
  }

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  async function handleSave() {
    updateUser({
      email: settings.profile.email,
      initials: getInitials(settings.profile.fullName),
      name: settings.profile.fullName.trim() || "ForgeFit User",
      plan: `${settings.profile.experienceLevel} plan`,
    });
    updateBodyProfile(settings.body);

    try {
      await saveSettings({
        bodyProfile: settings.body,
        camera: settings.camera,
        notifications: settings.notifications,
        profile: settings.profile,
        training: settings.training,
      });
      showToast("Settings saved successfully.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Settings saved locally, but cloud sync failed.");
    }
  }

  function handleStartSession() {
    setIsStartingSession(true);
    window.setTimeout(() => router.push("/workout"), 420);
  }

  return (
    <SettingsShell isStartingSession={isStartingSession} onStartSession={handleStartSession}>
      <section className="mx-auto w-full max-w-7xl space-y-5 px-5 py-6 sm:px-8 lg:py-8">
        <div className="glass-panel rounded-[2rem] p-5 sm:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-300/80">Account settings</p>
          <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
            <div>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Personalize your AI coach</h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-white/56">
                Manage your profile, training targets, camera setup, and notification preferences.
              </p>
            </div>
            <button
              className="start-session-button rounded-full bg-gradient-to-r from-orange-500 to-orange-300 px-6 py-3 font-black text-black shadow-orange"
              onClick={handleSave}
            >
              Save Settings
            </button>
          </div>
        </div>

        {toast && (
          <div className="rounded-2xl border border-orange-300/25 bg-orange-500/10 px-5 py-4 text-sm font-black text-orange-100 shadow-orange">
            {toast}
          </div>
        )}

        <div className="grid gap-5 xl:grid-cols-2">
          <SectionCard eyebrow="Profile" title="Account profile">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" onChange={(value) => updateProfile("fullName", value)} value={settings.profile.fullName} />
              <Field label="Email" onChange={(value) => updateProfile("email", value)} type="email" value={settings.profile.email} />
              <Field label="Fitness goal" onChange={(value) => updateProfile("fitnessGoal", value)} options={goalOptions} value={settings.profile.fitnessGoal} />
              <Field label="Experience level" onChange={(value) => updateProfile("experienceLevel", value)} options={experienceOptions} value={settings.profile.experienceLevel} />
              <div className="sm:col-span-2">
                <Field
                  label="Preferred training style"
                  onChange={(value) => updateProfile("preferredTrainingStyle", value)}
                  options={trainingStyleOptions}
                  value={settings.profile.preferredTrainingStyle}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="Body profile" title="Body metrics">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Weight unit"
                onChange={(value) => updateBody("weightUnit", value as WeightUnit)}
                options={weightUnitOptions}
                value={settings.body.weightUnit}
              />
              <Field
                label="Height unit"
                onChange={(value) => updateBody("heightUnit", value as HeightUnit)}
                options={heightUnitOptions}
                value={settings.body.heightUnit}
              />
              {settings.body.heightUnit === "cm" ? (
                <Field
                  label="Height (cm)"
                  onChange={(value) => updateBody("heightCm", Number(value))}
                  type="number"
                  value={settings.body.heightCm}
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Height (ft)" onChange={updateHeightFeet} type="number" value={heightInFeet.feet} />
                  <Field label="Height (in)" onChange={updateHeightInches} type="number" value={heightInFeet.inches} />
                </div>
              )}
              <Field
                label={`Current weight (${settings.body.weightUnit})`}
                onChange={updateCurrentWeight}
                type="number"
                value={settings.body.weightUnit === "kg" ? settings.body.currentWeightKg : kgToLb(settings.body.currentWeightKg)}
              />
              <Field
                label={`Goal weight (${settings.body.weightUnit})`}
                onChange={updateGoalWeight}
                type="number"
                value={settings.body.weightUnit === "kg" ? settings.body.goalWeightKg : kgToLb(settings.body.goalWeightKg)}
              />
              <Field label="Age (years)" onChange={(value) => updateBody("age", Number(value))} type="number" value={settings.body.age} />
              <div className="sm:col-span-2">
                <Field
                  label="Activity level"
                  onChange={(value) => updateBody("activityLevel", value as ActivityLevel)}
                  options={activityLevelOptions}
                  value={settings.body.activityLevel}
                />
              </div>
            </div>
            <div className="rounded-3xl border border-orange-300/20 bg-orange-500/10 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-300/80">BMI preview</p>
              <p className="mt-2 text-3xl font-black text-white">{bmi}</p>
              <p className="mt-1 text-sm font-bold text-orange-200">{getBmiCategory(bmi)}</p>
              <p className="mt-2 text-xs font-bold text-white/42">
                Based on {formatWeight(settings.body.currentWeightKg, settings.body.weightUnit)} and{" "}
                {formatHeight(settings.body.heightCm, settings.body.heightUnit)}
              </p>
            </div>
          </SectionCard>

          <SectionCard eyebrow="Training" title="Training preferences">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Weekly workout target"
                onChange={(value) => updateTraining("weeklyWorkoutTarget", Number(value))}
                type="number"
                value={settings.training.weeklyWorkoutTarget}
              />
              <Field
                label="Default exercise"
                onChange={(value) => updateTraining("defaultExercise", value)}
                options={exerciseOptions}
                value={settings.training.defaultExercise}
              />
              <Field
                label="Target reps per set"
                onChange={(value) => updateTraining("targetRepsPerSet", Number(value))}
                type="number"
                value={settings.training.targetRepsPerSet}
              />
              <Field
                label="Rest timer duration"
                onChange={(value) => updateTraining("restTimerDuration", Number(value))}
                type="number"
                value={settings.training.restTimerDuration}
              />
            </div>
            <Toggle
              checked={settings.training.enableSmartFeedback}
              label="Enable smart feedback"
              onChange={(checked) => updateTraining("enableSmartFeedback", checked)}
              text="Let ForgeFit prioritize form corrections during live sessions."
            />
          </SectionCard>

          <SectionCard eyebrow="Camera" title="Camera preferences">
            <Toggle
              checked={settings.camera.mirrorWebcam}
              label="Mirror webcam"
              onChange={(checked) => updateCamera("mirrorWebcam", checked)}
              text="Match your movement like a mirror during workouts."
            />
            <Toggle
              checked={settings.camera.requireFullBodyDetection}
              label="Require full-body detection"
              onChange={(checked) => updateCamera("requireFullBodyDetection", checked)}
              text="Ask for full body visibility before lower-body tracking starts."
            />
            <Toggle
              checked={settings.camera.showSkeletonOverlay}
              label="Show skeleton overlay"
              onChange={(checked) => updateCamera("showSkeletonOverlay", checked)}
              text="Display live pose landmarks on top of the camera feed."
            />
            <label className="grid gap-3 rounded-3xl border border-white/10 bg-black/24 p-4 text-sm font-bold text-white/62">
              Pose confidence threshold
              <input
                className="accent-orange-500"
                max="95"
                min="35"
                onChange={(event) => updateCamera("poseConfidenceThreshold", Number(event.target.value))}
                type="range"
                value={settings.camera.poseConfidenceThreshold}
              />
              <span className="text-orange-200">{settings.camera.poseConfidenceThreshold}% confidence required</span>
            </label>
          </SectionCard>

          <SectionCard eyebrow="Notifications" title="Notification preferences">
            <Toggle
              checked={settings.notifications.workoutReminders}
              label="Workout reminders"
              onChange={(checked) => updateNotifications("workoutReminders", checked)}
              text="Receive nudges when your weekly target is falling behind."
            />
            <Toggle
              checked={settings.notifications.progressSummaries}
              label="Progress summaries"
              onChange={(checked) => updateNotifications("progressSummaries", checked)}
              text="Get weekly recaps for reps, form, calories, and streaks."
            />
            <Toggle
              checked={settings.notifications.nutritionReminders}
              label="Nutrition reminders"
              onChange={(checked) => updateNotifications("nutritionReminders", checked)}
              text="Remember to log meals around training sessions."
            />
            <Toggle
              checked={settings.notifications.formImprovementAlerts}
              label="Form improvement alerts"
              onChange={(checked) => updateNotifications("formImprovementAlerts", checked)}
              text="Highlight exercises where your score is improving or slipping."
            />
          </SectionCard>
        </div>

        <section className="dashboard-card rounded-[2rem] border border-orange-300/20 bg-orange-500/[0.055] p-5 sm:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300/80">Danger zone</p>
          <h2 className="mt-1 text-2xl font-black text-white">Data controls</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              className="rounded-2xl border border-orange-300/30 bg-black/30 px-5 py-4 font-black text-orange-100 transition hover:border-orange-300/60"
              onClick={() => {
                setSettings(defaultSettings);
                resetProgress();
                updateUser({
                  email: defaultSettings.profile.email,
                  initials: getInitials(defaultSettings.profile.fullName),
                  name: defaultSettings.profile.fullName,
                  plan: `${defaultSettings.profile.experienceLevel} plan`,
                });
                updateBodyProfile(defaultSettings.body);
                showToast("Progress and body metrics reset to defaults.");
              }}
            >
              Reset Progress
            </button>
            <button
              className="rounded-2xl border border-white/10 bg-black/30 px-5 py-4 font-black text-white/72 transition hover:border-orange-300/40 hover:text-orange-100"
              onClick={() => {
                clearWorkouts();
                showToast("Saved workouts cleared.");
              }}
            >
              Clear Saved Workouts
            </button>
          </div>
        </section>
      </section>
    </SettingsShell>
  );
}
