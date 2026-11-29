import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

function strong(pw: string) {
  return pw.length >= 12 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw);
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const [emailArg, passwordArg, ...nameParts] = args.filter((a) => a !== "--force");
  const email = (emailArg ?? "").toLowerCase();
  const password = passwordArg ?? "";
  const name = nameParts.join(" ") || "Owner";
  if (!email || !strong(password)) {
    console.error('Usage: npm run create-owner -- <email> "<password>" [name] [--force]');
    console.error("Password: at least 12 characters with upper case, lower case and a number.");
    process.exit(1);
  }
  const existingOwner = await prisma.user.findFirst({ where: { role: "OWNER" } });
  if (existingOwner && existingOwner.email !== email && !force) {
    console.error(`An owner already exists (${existingOwner.email}). Use --force to transfer ownership to ${email}.`);
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    if (existingOwner && existingOwner.email !== email) {
      await tx.user.update({ where: { id: existingOwner.id }, data: { role: "CUSTOMER", sessionVersion: { increment: 1 } } });
    }
    await tx.user.upsert({
      where: { email },
      update: { role: "OWNER", password: hash, failedLogins: 0, lockedUntil: null, sessionVersion: { increment: 1 } },
      create: { email, password: hash, name, role: "OWNER" },
    });
  });
  console.log(`Owner account ready: ${email}`);
  console.log("Sign in, then turn on 2-step verification from Account security to open the admin area.");
}

main().finally(() => prisma.$disconnect());
