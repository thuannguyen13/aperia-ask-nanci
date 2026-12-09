import { NextResponse } from "next/server"
import { STUDIO_COOKIE, hashStudioPassword, safeStudioNext } from "@/lib/studio/auth"

export async function POST(req: Request) {
  const form = await req.formData()
  const next = safeStudioNext(String(form.get("next") ?? ""))
  const password = process.env.STUDIO_PASSWORD
  if (!password || form.get("password") !== password) {
    const back = new URL("/studio/login", req.url)
    back.searchParams.set("next", next)
    back.searchParams.set("error", "1")
    return NextResponse.redirect(back, 303)
  }
  const res = NextResponse.redirect(new URL(next, req.url), 303)
  res.cookies.set(STUDIO_COOKIE, await hashStudioPassword(password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}
