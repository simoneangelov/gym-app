import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { hasSupabaseEnv, supabaseKey, supabaseUrl } from "./env";
import {
  PROXY_AUTH_HEADER,
  PROXY_EMAIL_HEADER,
  PROXY_SESSION_HEADER,
  PROXY_USER_HEADER,
  sessionFingerprint,
} from "./proxy-headers";

const PUBLIC_PATHS = ["/login", "/auth"];

export async function updateSession(request: NextRequest) {
  if (!hasSupabaseEnv) return NextResponse.next({ request });

  // Session cookies the auth check refreshed, to send back to the browser.
  const refreshed: { name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] }[] = [];
  let refreshHeaders: Record<string, string> = {};

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // The page reads the refreshed session from the request; the browser gets it back on
        // the response (built below, once the check is done).
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          refreshed.push({ name, value, options });
        });
        refreshHeaders = { ...refreshHeaders, ...(headers ?? {}) };
      },
    },
  });

  // Refreshes the session if needed. Do not put code between client
  // creation and this call.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));
  const isVisitor = request.cookies.get(VISITOR_COOKIE)?.value === "1";

  const finish = (response: NextResponse) => {
    refreshed.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    Object.entries(refreshHeaders).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  };

  if (!user && !isPublic && !isVisitor) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return finish(NextResponse.redirect(url));
  }

  // Hand the checked user to the page and its server actions, so they don't ask Supabase
  // again (with this project's keys every check is a round trip to Supabase Auth). Always
  // set (or cleared) here, so a browser can't send its own.
  const headers = new Headers(request.headers);
  headers.set(PROXY_AUTH_HEADER, "1");
  headers.set(PROXY_USER_HEADER, typeof user?.sub === "string" ? user.sub : "");
  headers.set(PROXY_EMAIL_HEADER, typeof user?.email === "string" ? encodeURIComponent(user.email) : "");
  headers.set(PROXY_SESSION_HEADER, sessionFingerprint(request.cookies.getAll()));
  return finish(NextResponse.next({ request: { headers } }));
}
