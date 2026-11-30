import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const FLAGS = ["--force", "--reset-2fa"];

function strong(pw: string) {
  return pw.length >= 12 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw);
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  // Emergency recovery: the owner can never switch 2-step verification off from
  // inside the site, so a lost authenticator plus lost recovery codes would lock
  // the admin area for good. This flag clears it, and only from a machine that
  // already holds DATABASE_URL. It is opt-in so a routine password change here
  // never drops the protection by accident.
  const reset2fa = args.includes("--reset-2fa");
  const [emailArg, passwordArg, ...nameParts] = args.filter((a) => !FLAGS.includes(a));
  const email = (emailArg ?? "").toLowerCase();
  const password = passwordArg ?? "";
  const name = nameParts.join(" ") || "Owner";
  if (!email || !strong(password)) {
    console.error('Usage: npm run create-owner -- <email> "<password>" [name] [--force] [--reset-2fa]');
    console.error("Password: at least 12 characters with upper case, lower case and a number.");
    console.error("--reset-2fa: also turn 2-step verification off for that account, for a lost authenticator.");
    process.exit(1);
  }
  const existingOwner = await prisma.user.findFirst({ where: { role: "OWNER" } });
  if (existingOwner && existingOwner.email !== email && !force) {
    console.error(`An owner already exists (${existingOwner.email}). Use --force to transfer ownership to ${email}.`);
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  const cleared = await prisma.$transaction(async (tx) => {
    if (existingOwner && existingOwner.email !== email) {
      await tx.user.update({ where: { id: existingOwner.id }, data: { role: "CUSTOMER", sessionVersion: { increment: 1 } } });
    }
    const owner = await tx.user.upsert({
      where: { email },
      update: {
        role: "OWNER",
        password: hash,
        failedLogins: 0,
        lockedUntil: null,
        sessionVersion: { increment: 1 },
        ...(reset2fa ? { totpEnabled: false, totpSecret: null, recoveryCodes: [] } : {}),
      },
      create: { email, password: hash, name, role: "OWNER" },
      select: { id: true, totpEnabled: true },
    });
    if (reset2fa) {
      await tx.auditLog.create({ data: { actorId: owner.id, action: "security.2fa_reset_cli", target: owner.id } });
    }
    return reset2fa;
  });
  console.log(`Owner account ready: ${email}`);
  if (cleared) {
    console.log("2-step verification was cleared and the old recovery codes no longer work.");
    console.log("Sign in now and set it up again from Account security; the admin area stays closed until you do.");
  } else {
    console.log("Sign in, then turn on 2-step verification from Account security to open the admin area.");
  }
}

main().finally(() => prisma.$disconnect());
