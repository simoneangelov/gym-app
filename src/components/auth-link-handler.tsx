"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect } from "react";
import { hasSupabaseEnv, supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Supabase's default invite email (its template can't be edited without custom SMTP) links
 * to the site with the session in the URL fragment: #access_token=…&refresh_token=…&type=invite.
 * The server never sees a fragment, so pick it up here, save the session as cookies, and
 * send new members to choose a password. Renders nothing.
 */
export function AuthLinkHandler() {
  useEffect(() => {
    if (!hasSupabaseEnv || !window.location.hash.includes("access_token=")) return;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    const type = params.get("type");
    // Don't leave tokens in the address bar or history.
    history.replaceState(null, "", window.location.pathname + window.location.search);
    if (!access_token || !refresh_token) return;

    const supabase = createBrowserClient(supabaseUrl, supabaseKey);
    supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) return;
      const next =
        type === "invite" ? "/reset-password?welcome=1" : type === "recovery" ? "/reset-password" : "/";
      window.location.replace(next);
    });
  }, []);
  return null;
}
