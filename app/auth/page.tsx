"use client";

import { FormEvent, MouseEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { getAppUrl, isSupabaseConfigured } from "@/lib/supabase/env";
import { ensureUserProfile } from "@/lib/supabase/persistence";

type AuthMode = "login" | "signup";
type SocialProvider = "google" | "github";

const panelStats = [
  ["12+", "Exercise modes"],
  ["94%", "Avg form score"],
  ["0", "Wearables needed"],
];

const fieldBase =
  "auth-input w-full rounded-2xl border bg-black/35 px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/30";

const socialButtons = [
  {
    name: "Google",
    icon: (
      <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.5c-.2 1.3-.8 2.3-1.8 3l2.9 2.3c1.7-1.6 2.7-3.9 2.7-6.6 0-.5 0-.9-.1-1.3H12z"
        />
        <path
          fill="#34A853"
          d="M6.4 14.4l-.7.5-2.4 1.9C4.9 20 8.2 22 12 22c2.4 0 4.7-.8 6.3-2.3l-2.9-2.3c-.8.5-1.9.9-3.4.9-2.6 0-4.8-1.8-5.6-4.1z"
        />
        <path
          fill="#FBBC05"
          d="M3.3 7.2C2.5 8.6 2 10.2 2 12s.5 3.4 1.3 4.8l3.1-2.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4z"
        />
        <path
          fill="#4285F4"
          d="M12 5.7c1.3 0 2.5.5 3.4 1.3l2.6-2.6C16.4 2.9 14.4 2 12 2 8.2 2 4.9 4 3.3 7.2l3.1 2.4C7.2 7.5 9.4 5.7 12 5.7z"
        />
      </svg>
    ),
  },
  {
    name: "GitHub",
    icon: (
      <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.8 9.7.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.6 2.4 1.1 2.9.9.1-.7.4-1.1.7-1.4-2.2-.3-4.5-1.1-4.5-5 0-1.1.4-2 1-2.8-.1-.3-.5-1.3.1-2.7 0 0 .9-.3 2.8 1.1.8-.2 1.6-.3 2.5-.3s1.7.1 2.5.3c1.9-1.4 2.8-1.1 2.8-1.1.6 1.4.2 2.4.1 2.7.7.8 1 1.7 1 2.8 0 3.9-2.3 4.7-4.5 5 .4.3.7 1 .7 2v2.9c0 .3.2.6.7.5 4-1.4 6.8-5.2 6.8-9.7C22 6.6 17.5 2 12 2z" />
      </svg>
    ),
  },
];

function getAuthErrorMessage(error: unknown, mode: AuthMode) {
  const message = error instanceof Error ? error.message : "Something went wrong. Try again.";
  const normalized = message.toLowerCase();

  if (normalized.includes("rate limit")) {
    return mode === "signup"
      ? "Supabase is limiting signup emails right now. Try Login with the same email/password, or wait a few minutes before creating another account."
      : "Too many auth attempts. Wait a few minutes, then try again.";
  }

  if (normalized.includes("email not confirmed")) {
    return "Your account exists, but email confirmation is still required. Check your inbox, then log in.";
  }

  if (normalized.includes("invalid login credentials")) {
    return "Email or password is incorrect. If you just created this account, confirm your email first.";
  }

  if (normalized.includes("user already registered") || normalized.includes("already exists")) {
    return "This email already has an account. Switch to Login and use the same password.";
  }

  return message;
}

function mockAuthApi(mode: AuthMode, values: { email: string; fullName: string; password: string }) {
  return new Promise<{ ok: true }>((resolve, reject) => {
    window.setTimeout(() => {
      if (values.email.toLowerCase() === "error@forgefit.ai") {
        reject(new Error("Mock API rejected this account. Try another email."));
        return;
      }

      console.info("Mock auth request", {
        email: values.email,
        fullName: mode === "signup" ? values.fullName : undefined,
        mode,
      });
      resolve({ ok: true });
    }, 900);
  });
}

async function supabaseAuthApi(mode: AuthMode, values: { email: string; fullName: string; password: string }) {
  const supabase = createClient();
  const origin = getAppUrl() || (typeof window !== "undefined" ? window.location.origin : "");

  if (mode === "login") {
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      throw error;
    }

    await ensureUserProfile();
    return { needsEmailConfirmation: false };
  }

  const { data, error } = await supabase.auth.signUp({
    email: values.email,
    options: {
      data: {
        full_name: values.fullName,
      },
      emailRedirectTo: origin ? `${origin}/auth/callback?next=/dashboard` : undefined,
    },
    password: values.password,
  });

  if (error) {
    if (error.message.toLowerCase().includes("rate limit")) {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (!loginError) {
        await ensureUserProfile();
        return { needsEmailConfirmation: false };
      }
    }

    throw error;
  }

  if (!data.session) {
    return { needsEmailConfirmation: true };
  }

  if (data.user) {
    const { error: profileError } = await supabase.from("profiles").upsert({
      email: values.email,
      full_name: values.fullName,
      id: data.user.id,
    });

    if (profileError) {
      console.error("Profile creation failed", profileError);
    }
  }

  return { needsEmailConfirmation: false };
}

async function supabaseSocialAuth(provider: SocialProvider) {
  const supabase = createClient();
  const origin = getAppUrl() || window.location.origin;
  const redirectTo = `${origin}/auth/callback?next=/dashboard`;
  const { error } = await supabase.auth.signInWithOAuth({
    options: {
      queryParams:
        provider === "google"
          ? {
              access_type: "offline",
              prompt: "select_account",
            }
          : undefined,
      redirectTo,
    },
    provider,
  });

  if (error) {
    throw error;
  }
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signup");
  const [shakeKey, setShakeKey] = useState(0);
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [values, setValues] = useState({
    fullName: "",
    email: "",
    password: "",
  });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);

    if (searchParams.get("error") === "oauth") {
      const message = searchParams.get("message");
      setApiError(
        message
          ? `OAuth login failed: ${message}`
          : "OAuth login failed. Check that the provider is enabled in Supabase and the redirect URL is allowed.",
      );
    }
  }, []);

  const errors = useMemo(() => {
    const nextErrors: Partial<Record<keyof typeof values, string>> = {};

    if (mode === "signup" && values.fullName.trim().length < 2) {
      nextErrors.fullName = "Enter your full name.";
    }

    if (!/^\S+@\S+\.\S+$/.test(values.email)) {
      nextErrors.email = "Use a valid email address.";
    }

    if (values.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    return nextErrors;
  }, [mode, values]);

  const showError = (field: keyof typeof values) => submitted && errors[field];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setApiError("");

    if (Object.keys(errors).length > 0) {
      setShakeKey((current) => current + 1);
      return;
    }

    setIsLoading(true);

    try {
      if (isSupabaseConfigured()) {
        const result = await supabaseAuthApi(mode, values);

        if (result.needsEmailConfirmation) {
          setApiError("Account created. Check your email to confirm your ForgeFit AI login before opening the dashboard.");
          setIsLoading(false);
          return;
        }
      } else {
        await mockAuthApi(mode, values);
      }
      window.localStorage.setItem(
        "forgefit_mock_session",
        JSON.stringify({
          email: values.email,
          name: mode === "signup" ? values.fullName : "Alex Carter",
          signedInAt: new Date().toISOString(),
        }),
      );
      const nextPath = new URLSearchParams(window.location.search).get("next") ?? "/dashboard";
      router.push(nextPath.startsWith("/") ? nextPath : "/dashboard");
    } catch (error) {
      setApiError(getAuthErrorMessage(error, mode));
      setShakeKey((current) => current + 1);
      setIsLoading(false);
    }
  }

  async function handleSocialLogin(provider: SocialProvider) {
    setApiError("");
    setSocialLoading(provider);

    try {
      if (!isSupabaseConfigured()) {
        throw new Error("Social login needs Supabase env variables configured.");
      }

      await supabaseSocialAuth(provider);
    } catch (error) {
      setApiError(
        `${provider === "google" ? "Google" : "GitHub"} login could not start. Make sure this provider is enabled in Supabase Auth settings.`,
      );
      console.error(error);
      setSocialLoading(null);
    }
  }

  function addRipple(event: MouseEvent<HTMLButtonElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const id = Date.now();

    setRipples((current) => [
      ...current,
      {
        id,
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      },
    ]);

    window.setTimeout(() => {
      setRipples((current) => current.filter((ripple) => ripple.id !== id));
    }, 600);
  }

  return (
    <main className="min-h-screen overflow-hidden bg-radial-grid px-5 py-6 text-white sm:px-8 lg:px-10">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500 text-lg font-black text-black shadow-orange">
            F
          </div>
          <span className="text-lg font-bold tracking-wide">ForgeFit AI</span>
        </Link>
        <Link
          href="/"
          className="rounded-full border border-white/12 px-4 py-2 text-sm font-semibold text-white/75 transition hover:border-orange-300/60 hover:text-orange-100"
        >
          Back Home
        </Link>
      </div>

      <section className="mx-auto grid min-h-[calc(100vh-5.5rem)] w-full max-w-7xl items-center gap-6 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:py-14">
        <div className="auth-brand-panel glass-panel relative overflow-hidden rounded-[2rem] p-7 sm:p-9 lg:min-h-[680px]">
          <div className="pulse-glow absolute inset-0 bg-[radial-gradient(circle_at_35%_15%,rgba(255,159,28,0.34),transparent_34%),linear-gradient(145deg,rgba(255,106,0,0.45),rgba(255,106,0,0.08)_44%,transparent)]" />
          <div className="moving-brand-glow absolute inset-0" />
          <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full border border-orange-300/20" />
          <div className="absolute bottom-10 right-8 h-36 w-36 rounded-full border border-orange-300/25" />

          <div className="relative flex h-full flex-col justify-between">
            <div>
              <div className="inline-flex rounded-full border border-orange-200/20 bg-black/25 px-4 py-2 text-sm font-semibold text-orange-100">
                AI coaching for every set
              </div>
              <h1 className="mt-8 max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Build stronger habits with a trainer that watches your form.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-white/66 sm:text-lg">
                Sign in to track reps, review posture feedback, monitor streaks, and keep your nutrition data in one clean command center.
              </p>
            </div>

            <div className="relative mt-10 grid gap-3 sm:grid-cols-3 lg:mt-0">
              {panelStats.map(([value, label]) => (
                <div key={label} className="metric-pulse rounded-3xl border border-white/12 bg-black/30 p-5 backdrop-blur-xl">
                  <p className="text-3xl font-black text-white">{value}</p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-orange-100/70">{label}</p>
                </div>
              ))}
            </div>

            <div className="relative mt-6 rounded-3xl border border-white/12 bg-black/35 p-5 backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-white/72">Today&apos;s readiness</span>
                <span className="text-sm font-bold text-orange-200">Elite</span>
              </div>
              <div className="h-2 rounded-full bg-white/10">
                <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-orange-500 to-orange-200 shadow-orange" />
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel mx-auto w-full max-w-xl rounded-[2rem] p-5 sm:p-7">
          <div className="auth-toggle relative rounded-[1.55rem] border border-white/10 bg-black/35 p-2">
            <motion.div
              className="auth-toggle-pill absolute bottom-2 left-2 top-2 w-[calc(50%-0.75rem)] rounded-2xl bg-gradient-to-r from-orange-500 to-orange-300 shadow-orange"
              animate={{
                x: mode === "signup" ? "calc(100% + 0.5rem)" : 0,
                boxShadow:
                  mode === "signup"
                    ? "0 0 42px rgba(255,106,0,0.54), inset 0 1px 0 rgba(255,255,255,0.34)"
                    : "0 0 30px rgba(255,106,0,0.38), inset 0 1px 0 rgba(255,255,255,0.3)",
              }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            />
            <div className="relative grid grid-cols-2 gap-2">
              {(["login", "signup"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setMode(item);
                    setSubmitted(false);
                    setApiError("");
                  }}
                  className={`relative z-10 rounded-2xl px-4 py-3 text-sm font-bold transition duration-300 ${
                    mode === item
                      ? "text-black drop-shadow-[0_0_18px_rgba(255,255,255,0.42)]"
                      : "text-white/45 hover:text-white/82"
                  }`}
                >
                  {item === "login" ? "Login" : "Sign Up"}
                </button>
              ))}
            </div>
          </div>

          <div className="px-1 pb-2 pt-8">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-orange-300/80">
              {mode === "login" ? "Welcome back" : "Start your training"}
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              {mode === "login" ? "Continue your ForgeFit plan." : "Create your ForgeFit account."}
            </h2>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {socialButtons.map((button) => (
              <button
                key={button.name}
                disabled={Boolean(socialLoading) || isLoading}
                onClick={() => handleSocialLogin(button.name.toLowerCase() as SocialProvider)}
                className="social-auth-button flex items-center justify-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-bold text-white/84"
                type="button"
              >
                {button.icon}
                {socialLoading === button.name.toLowerCase() ? "Connecting..." : button.name}
              </button>
            ))}
          </div>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/36">or use email</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <motion.form
            key={shakeKey}
            animate={submitted && Object.keys(errors).length > 0 ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
            transition={{ duration: 0.34 }}
            onSubmit={handleSubmit}
            className="space-y-4"
            noValidate
          >
            {mode === "signup" && (
              <label className="auth-field block">
                <span className="mb-2 block text-sm font-semibold text-white/72">Full name</span>
                <div className="relative">
                <input
                  value={values.fullName}
                  disabled={isLoading}
                  onChange={(event) => {
                    setApiError("");
                    setValues((current) => ({ ...current, fullName: event.target.value }));
                  }}
                    className={`${fieldBase} ${showError("fullName") ? "border-red-400/70" : "border-white/12"}`}
                    placeholder="Alex Carter"
                  />
                  {values.fullName && <span className="typing-signal" />}
                </div>
                {showError("fullName") && <p className="mt-2 text-sm text-red-300">{errors.fullName}</p>}
              </label>
            )}

            <label className="auth-field block">
              <span className="mb-2 block text-sm font-semibold text-white/72">Email</span>
              <div className="relative">
                <input
                  value={values.email}
                  disabled={isLoading}
                  onChange={(event) => {
                    setApiError("");
                    setValues((current) => ({ ...current, email: event.target.value }));
                  }}
                  className={`${fieldBase} ${showError("email") ? "border-red-400/70" : "border-white/12"}`}
                  placeholder="you@forgefit.ai"
                  type="email"
                />
                {values.email && <span className="typing-signal" />}
              </div>
              {showError("email") && <p className="mt-2 text-sm text-red-300">{errors.email}</p>}
            </label>

            <label className="auth-field block">
              <span className="mb-2 block text-sm font-semibold text-white/72">Password</span>
              <div className="relative">
                <input
                  value={values.password}
                  disabled={isLoading}
                  onChange={(event) => {
                    setApiError("");
                    setValues((current) => ({ ...current, password: event.target.value }));
                  }}
                  className={`${fieldBase} ${showError("password") ? "border-red-400/70" : "border-white/12"}`}
                  placeholder="Minimum 8 characters"
                  type="password"
                />
                {values.password && <span className="typing-signal" />}
              </div>
              {showError("password") && <p className="mt-2 text-sm text-red-300">{errors.password}</p>}
            </label>

            <div className="flex flex-col justify-between gap-3 pt-1 text-sm text-white/52 sm:flex-row sm:items-center">
              <label className="auth-checkbox flex cursor-pointer items-center gap-2">
                <input className="sr-only" type="checkbox" />
                <span className="auth-checkbox-box" />
                Keep me signed in
              </label>
              <button type="button" className="text-left font-semibold text-orange-200 hover:text-orange-100">
                Forgot password?
              </button>
            </div>

            {apiError && (
              <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-sm font-semibold text-red-200">
                {apiError}
              </div>
            )}

            <motion.button
              type="submit"
              onClick={addRipple}
              disabled={isLoading}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 280, damping: 18 }}
              className="primary-auth-button mt-2 flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-400 to-orange-300 px-5 py-4 text-base font-black text-black shadow-orange disabled:cursor-not-allowed disabled:opacity-75"
            >
              {isLoading && <span className="loading-spinner relative z-10" />}
              <span className="relative z-10">
                {isLoading ? "Checking credentials..." : mode === "login" ? "Login" : "Create Account"}
              </span>
              <AnimatePresence>
                {ripples.map((ripple) => (
                  <motion.span
                    key={ripple.id}
                    className="button-ripple"
                    initial={{ height: 0, opacity: 0.42, width: 0 }}
                    animate={{ height: 360, opacity: 0, width: 360 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    style={{ left: ripple.x, top: ripple.y }}
                  />
                ))}
              </AnimatePresence>
            </motion.button>

            {submitted && !isLoading && Object.keys(errors).length === 0 && !apiError && (
              <div className="rounded-2xl border border-orange-300/30 bg-orange-500/10 p-4 text-sm font-semibold text-orange-100">
                Looks good. Redirecting to your dashboard.
              </div>
            )}
          </motion.form>
        </div>
      </section>
    </main>
  );
}
