import { NextResponse, type NextRequest } from "next/server";

// Zasticene stranice zahtevaju auth cookie; provera role se radi na API-ju i u komponentama.
export function middleware(req: NextRequest) {
  if (!req.cookies.get("auth")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/change-password", "/courses/:path*", "/assignments/:path*", "/submissions/:path*", "/admin/:path*"],
};
