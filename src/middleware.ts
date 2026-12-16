import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/tasks", "/meetings", "/calendar", "/reports", "/team", "/notifications", "/account"];

export async function middleware(req: NextRequest) {
  const res = NextResponse.next({ request: req });
  const needsAuth = PROTECTED.some((p) => req.nextUrl.pathname.startsWith(p));
  const supabaseOn = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let signedIn = false;
  if (supabaseOn) {
    const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
      },
    });
    signedIn = Boolean((await sb.auth.getUser()).data.user);
  } else {
    signedIn = Boolean(req.cookies.get("cc_demo_user")?.value);
  }

  if (needsAuth && !signedIn) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = { matcher: ["/((?!_next|manifest.webmanifest|.*\\.(?:png|jpg|svg|webp|ico)).*)"] };
