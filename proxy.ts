import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE, TRIAL_DAYS, validGuestId } from "@/lib/guest-trial-cookie";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Session refresh must never break rendering: any unexpected auth-layer
  // failure fails closed to an anonymous passthrough (the pages themselves
  // re-verify identity server-side). Without this guard a single throwing
  // getClaims() 500s every route, including the post-sign-out landing page.
  try {
    await supabase.auth.getClaims();
  } catch (error) {
    console.error("[proxy] session refresh failed; continuing anonymously.", error instanceof Error ? error.message : error);
  }

  if (request.method === "GET" && ["/ask", "/for-you"].includes(request.nextUrl.pathname)
    && !validGuestId(request.cookies.get(GUEST_COOKIE)?.value)) {
    response.cookies.set(GUEST_COOKIE, crypto.randomUUID(), {
      httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:",
      path: "/", maxAge: TRIAL_DAYS * 86400,
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
