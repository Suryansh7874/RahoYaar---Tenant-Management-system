import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaNeon({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const name = process.env.ADMIN_NAME;
  const phone = process.env.ADMIN_PHONE;
  const email = process.env.ADMIN_EMAIL || null;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !phone || !password) {
    throw new Error("Missing admin environment variables.");
  }

  if (password.length < 12) {
    throw new Error("Admin password must be at least 12 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { phone },
    update: {
      name,
      email,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
    create: {
      name,
      phone,
      email,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  console.log("Initial admin account created/updated successfully.");
}

main()
  .catch((error) => {
    console.error("Admin seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });