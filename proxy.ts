import { NextResponse, type NextRequest } from "next/server"
import { STUDIO_COOKIE, decideStudioAccess } from "@/lib/studio/auth"

// Guards the studio and its API with STUDIO_PASSWORD. Short links (/d/...) and the app
// itself stay public: prospects open those.
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
  const access = await decideStudioAccess({
    path,
    password: process.env.STUDIO_PASSWORD,
    cookie: req.cookies.get(STUDIO_COOKIE)?.value,
    production: process.env.NODE_ENV === "production",
  })
  if (access === "allow") return NextResponse.next()
  if (access === "locked") {
    return new NextResponse("The studio is locked. Set STUDIO_PASSWORD on this Vercel project, then redeploy.", { status: 503 })
  }
  if (access === "unauthorized") return NextResponse.json({ error: "Sign in to the studio first." }, { status: 401 })
  const login = new URL("/studio/login", req.url)
  login.searchParams.set("next", path + req.nextUrl.search)
  return NextResponse.redirect(login)
}

export const config = { matcher: ["/studio", "/studio/:path*", "/api/studio/:path*"] }
