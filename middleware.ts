import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

const TEAM = ["OWNER", "STAFF"];

function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "").trim();
}

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    if (pathname.startsWith("/admin")) {
      const allowed = (process.env.ADMIN_ALLOWED_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      if (allowed.length > 0 && !allowed.includes(clientIp(req))) {
        return NextResponse.rewrite(new URL("/not-found-page", req.url), { status: 404 });
      }
      if (!TEAM.includes(String(req.nextauth.token?.role))) {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }
    return NextResponse.next();
  },
  {
    callbacks: { authorized: ({ token }) => !!token?.id },
    pages: { signIn: "/login" },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/seller/:path*", "/courier/:path*", "/account/:path*", "/notifications/:path*"],
};
