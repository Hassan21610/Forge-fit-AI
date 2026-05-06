"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ensureUserProfile, loadDashboardSnapshot } from "@/lib/supabase/persistence";
import { useDashboardStore } from "@/store/useDashboardStore";

export function AppDataSync() {
  const setBodyProfile = useDashboardStore((state) => state.setBodyProfile);
  const setUser = useDashboardStore((state) => state.setUser);
  const setWeightHistory = useDashboardStore((state) => state.setWeightHistory);
  const setWorkouts = useDashboardStore((state) => state.setWorkouts);

  useEffect(() => {
    let isMounted = true;

    async function syncData() {
      const hydratedUser = await ensureUserProfile();

      if (isMounted && hydratedUser) {
        setUser(hydratedUser);
      }

      return loadDashboardSnapshot();
    }

    syncData()
      .then((snapshot) => {
        if (!isMounted || !snapshot) {
          return;
        }

        setUser(snapshot.user);

        if (snapshot.bodyProfile) {
          setBodyProfile(snapshot.bodyProfile);
        }

        setWorkouts(snapshot.workouts);

        setWeightHistory(snapshot.weightHistory);
      })
      .catch((error) => {
        console.error("ForgeFit data sync failed", error);
      });

    return () => {
      isMounted = false;
    };
  }, [setBodyProfile, setUser, setWeightHistory, setWorkouts]);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        ensureUserProfile()
          .then((hydratedUser) => {
            if (hydratedUser) {
              setUser(hydratedUser);
            }
          })
          .catch((error) => console.error("ForgeFit profile refresh failed", error));
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser]);

  return null;
}
