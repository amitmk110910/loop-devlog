import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Use the edge-safe auth config — no Prisma or Node.js modules imported here.
const { auth } = NextAuth(authConfig);

export const proxy = auth((request) => {
  const isLoggedIn = !!request.auth;
  const { pathname } = request.nextUrl;

  // Public routes — always allowed
  const isPublic =
    pathname.startsWith("/u/") ||
    pathname === "/sign-in" ||
    pathname.startsWith("/api/auth");

  if (isPublic) return NextResponse.next();

  // Protected — redirect to sign-in if not authenticated
  if (!isLoggedIn) {
    const signInUrl = new URL("/sign-in", request.nextUrl.origin);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
