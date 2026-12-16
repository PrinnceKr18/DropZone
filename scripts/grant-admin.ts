/**
 * Give (or take away) admin rights:
 *   npm run admin:grant -- you@example.com
 *   npm run admin:grant -- you@example.com --revoke
 * Creates the user if they haven't signed in yet; signing in later with that email (magic link
 * or Google with the same address) logs into this account.
 */
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

async function main() {
  const [rawEmail, flag] = process.argv.slice(2);
  const email = z.string().trim().toLowerCase().email().safeParse(rawEmail);
  if (!email.success || (flag && flag !== "--revoke")) {
    console.error("Usage: npm run admin:grant -- you@example.com [--revoke]");
    process.exit(1);
  }
  const role = flag === "--revoke" ? "USER" : "ADMIN";
  const db = new PrismaClient();
  try {
    const user = await db.user.upsert({
      where: { email: email.data },
      create: { email: email.data, role },
      update: { role },
      select: { email: true, role: true },
    });
    console.log(`✔ ${user.email} is now ${user.role}`);
  } finally {
    await db.$disconnect();
  }
}

void main();
