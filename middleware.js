// middleware.js
import { NextResponse } from "next/server";

// Routes and which roles can access them
const PROTECTED_ROUTES = {
  "/dashboard": ["admin", "manager", "staff"],
  "/admin": ["admin"],
  "/manager": ["admin", "manager"],
  "/profile": ["admin", "manager", "staff"],
};

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const role = request.cookies.get("user-role")?.value;
  const uid = request.cookies.get("user-uid")?.value;

  // Check if this is a protected route
  const matchedRoute = Object.keys(PROTECTED_ROUTES).find((route) =>
    pathname.startsWith(route)
  );

  if (matchedRoute) {
    // Not logged in → go to login
    if (!uid || !role) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    // Wrong role → go to unauthorized
    const allowedRoles = PROTECTED_ROUTES[matchedRoute];
    if (!allowedRoles.includes(role)) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  // Logged-in user hits login page → redirect to dashboard
  if (pathname === "/login" && uid && role) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/manager/:path*", "/profile/:path*", "/login"],
};