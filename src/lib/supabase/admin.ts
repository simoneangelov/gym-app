import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

// The server-only secret key (never NEXT_PUBLIC_). It bypasses row-level security, so it's
// used only for admin calls such as sending invites, never for reading or writing data.
// Supports the newer secret key and the legacy service-role key name (the Vercel ↔ Supabase
// integration may set either).
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

export const hasAdminKey = Boolean(supabaseUrl && secretKey);

/** A Supabase client with admin rights. Call only from server actions, after checking the user. */
export function createAdminClient() {
  if (!secretKey) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
