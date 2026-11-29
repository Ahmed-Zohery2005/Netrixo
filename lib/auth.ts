import "server-only";
import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { decrypt, hashToken, verifyTotp } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import type { Role } from "@/lib/generated/prisma/enums";
import { notify } from "@/lib/notify";
import { can, isTeam, type Permission } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";

const REFRESH_SECONDS = 60;
const TEAM_SESSION_SECONDS = 12 * 60 * 60;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

let DUMMY: string | null = null;
function dummyHash() {
  if (!DUMMY) DUMMY = bcrypt.hashSync("timing-equaliser", 12);
  return DUMMY;
}

export const AUTH_ERRORS = {
  invalid: "INVALID",
  locked: "LOCKED",
  twoFactorRequired: "2FA_REQUIRED",
  twoFactorInvalid: "2FA_INVALID",
} as const;

function ipFrom(req: unknown) {
  const h = (req as { headers?: Record<string, string | string[] | undefined> })?.headers ?? {};
  const raw = h["x-forwarded-for"] ?? h["x-real-ip"] ?? "";
  return (Array.isArray(raw) ? raw[0] : raw).split(",")[0].trim() || null;
}

async function registerFailure(userId: string, failedLogins: number, ip: string | null) {
  const next = failedLogins + 1;
  if (next >= MAX_FAILED) {
    await prisma.user.update({
      where: { id: userId },
      data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) },
    });
    await audit(userId, "auth.locked", userId, { attempts: next }, ip);
  } else {
    await prisma.user.update({ where: { id: userId }, data: { failedLogins: next } });
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        code: { label: "Code", type: "text" },
      },
      async authorize(credentials, req) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        const code = String(credentials?.code ?? "").trim();
        const ip = ipFrom(req);
        if (!email || !password || password.length > 200) throw new Error(AUTH_ERRORS.invalid);
        if (!(await rateLimit(`login:ip:${ip ?? "?"}`, 30, 15 * 60_000)) || !(await rateLimit(`login:${email}`, 15, 15 * 60_000))) {
          throw new Error(AUTH_ERRORS.locked);
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          await bcrypt.compare(password, dummyHash());
          throw new Error(AUTH_ERRORS.invalid);
        }
        if (user.lockedUntil && user.lockedUntil > new Date()) throw new Error(AUTH_ERRORS.locked);

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) {
          await registerFailure(user.id, user.failedLogins, ip);
          if (isTeam(user)) await audit(user.id, "auth.failed", user.id, { reason: "password" }, ip);
          throw new Error(AUTH_ERRORS.invalid);
        }

        if (user.totpEnabled && user.totpSecret) {
          if (!code) throw new Error(AUTH_ERRORS.twoFactorRequired);
          let passed = verifyTotp(decrypt(user.totpSecret), code);
          if (!passed) {
            const hashes = Array.isArray(user.recoveryCodes) ? (user.recoveryCodes as string[]) : [];
            const h = hashToken(code.toLowerCase());
            if (hashes.includes(h)) {
              passed = true;
              await prisma.user.update({ where: { id: user.id }, data: { recoveryCodes: hashes.filter((x) => x !== h) } });
              await audit(user.id, "auth.recovery_code_used", user.id, {}, ip);
            }
          }
          if (!passed) {
            await registerFailure(user.id, user.failedLogins, ip);
            await audit(user.id, "auth.failed", user.id, { reason: "2fa" }, ip);
            throw new Error(AUTH_ERRORS.twoFactorInvalid);
          }
        }

        await prisma.user.update({
          where: { id: user.id },
          data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date(), lastLoginIp: ip },
        });
        if (isTeam(user)) {
          await audit(user.id, "auth.login", user.id, {}, ip);
          await notify(user.id, "newSignIn", { ip: ip ?? "?" }, "/account/security");
        }
        return { id: user.id, email: user.email, name: user.name, role: user.role, sv: user.sessionVersion };
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, user }) {
      const now = Math.floor(Date.now() / 1000);
      if (user) {
        const u = user as { id: string; role: Role; sv: number };
        token.id = u.id;
        token.role = u.role;
        token.sv = u.sv;
        token.loginAt = now;
        token.refreshedAt = now;
        return token;
      }
      if (!token.id) return token;
      if (isTeam({ role: token.role ?? "" }) && token.loginAt && now - token.loginAt > TEAM_SESSION_SECONDS) {
        return { ...token, id: undefined, role: undefined };
      }
      if (!token.refreshedAt || now - token.refreshedAt > REFRESH_SECONDS) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.id },
          select: { role: true, name: true, email: true, sessionVersion: true },
        });
        if (!fresh || fresh.sessionVersion !== token.sv) return { ...token, id: undefined, role: undefined };
        token.role = fresh.role;
        token.name = fresh.name;
        token.email = fresh.email;
        token.refreshedAt = now;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.sv = token.sv as number;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return session.user;
}

/** Re-reads the user from the database so revoked sessions and changed permissions apply immediately. */
export async function getFreshUser() {
  const s = await getCurrentUser();
  if (!s) return null;
  const u = await prisma.user.findUnique({
    where: { id: s.id },
    select: { id: true, name: true, email: true, role: true, permissions: true, sessionVersion: true, totpEnabled: true },
  });
  if (!u || u.sessionVersion !== s.sv) return null;
  return u;
}

export async function requireUser(callbackUrl = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

export async function requireRole(role: Role | Role[], callbackUrl = "/") {
  await requireUser(callbackUrl);
  const user = await getFreshUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  const roles = Array.isArray(role) ? role : [role];
  if (!roles.includes(user.role)) redirect("/");
  return user;
}

export async function assertRole(role: Role | Role[]) {
  const user = await getFreshUser();
  const roles = Array.isArray(role) ? role : [role];
  if (!user || !roles.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}

/** Team pages: requires owner/staff, an active 2FA setup and (optionally) a permission. */
export async function requireTeam(perm?: Permission, callbackUrl = "/admin") {
  const s = await requireUser(callbackUrl);
  const user = await getFreshUser();
  if (!user || !isTeam(user)) redirect(s ? "/" : "/login");
  if (!user.totpEnabled) redirect("/account/security?required=1");
  if (perm && !can(user, perm)) redirect("/admin");
  return user;
}

/** Team actions: same checks, throws instead of redirecting. */
export async function assertPermission(perm?: Permission) {
  const user = await getFreshUser();
  if (!user || !isTeam(user) || !user.totpEnabled) throw new Error("FORBIDDEN");
  if (perm && !can(user, perm)) throw new Error("FORBIDDEN");
  return user;
}

export async function assertOwner() {
  const user = await getFreshUser();
  if (!user || user.role !== "OWNER" || !user.totpEnabled) throw new Error("FORBIDDEN");
  return user;
}

export async function requireApprovedSeller() {
  const user = await requireRole(["SELLER", "OWNER"], "/seller");
  const seller = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (!seller || seller.status !== "APPROVED") redirect("/sell");
  return { user, seller };
}

export async function requireApprovedCourier() {
  const user = await requireRole(["COURIER", "OWNER", "STAFF"], "/courier");
  const courier = await prisma.courier.findUnique({ where: { userId: user.id } });
  if (!courier || courier.status !== "APPROVED") redirect("/deliver");
  return { user, courier };
}

export const PASSWORD_MIN_TEAM = 12;
