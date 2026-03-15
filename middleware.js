// middleware.js
import { NextResponse } from "next/server";

const PROTECTED_ROUTES = {
  "/dashboard": ["admin", "manager", "staff"],
  "/dashboard/finance": ["admin", "manager"],
  "/dashboard/hr": ["admin", "manager"],
  "/dashboard/inventory": ["admin", "manager", "staff"],
  "/dashboard/procurement": ["admin", "manager"],
  "/dashboard/sales": ["admin", "manager"],
  "/dashboard/projects": ["admin", "manager", "staff"],
  "/dashboard/reports": ["admin", "manager"],
  "/dashboard/ai": ["admin", "manager", "staff"],
  "/dashboard/settings": ["admin"],
};

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const role = request.cookies.get("user-role")?.value;
  const uid = request.cookies.get("user-uid")?.value;

  const matchedRoute = Object.keys(PROTECTED_ROUTES)
    .sort((a, b) => b.length - a.length) // longest match first
    .find((route) => pathname === route || pathname.startsWith(route + "/"));

  if (matchedRoute) {
    if (!uid || !role) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (!PROTECTED_ROUTES[matchedRoute].includes(role)) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  if (pathname === "/login" && uid && role) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};