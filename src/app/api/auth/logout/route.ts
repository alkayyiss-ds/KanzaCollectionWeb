import { NextResponse } from "next/server";
import { USER_SESSION_COOKIE } from "@/lib/auth/user-session";

export async function POST() {
  const response = NextResponse.json({ loggedOut: true });
  response.cookies.set({
    name: USER_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
