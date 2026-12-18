
import bcrypt from "bcryptjs";
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME;

  if (!email || !password || !name) {
    throw new Error(
      "Please configure ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME in .env"
    );
  }

  if (password.length < 4) {
    throw new Error("Admin password must be at least 5 characters.");
  }

const connectionString =
  process.env.DIRECT_URL || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const existingAdmin = await prisma.user.findUnique({
  where: { email },
});

if (existingAdmin) {
  throw new Error(
    "An account with this email already exists. No changes were made."
  );
}

const admin = await prisma.user.create({
  data: {
    name,
    email,
    passwordHash,
    role: "ADMIN",
  },
});

    console.log(`Administrator account ready: ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Admin seed failed:", error);
  process.exit(1);
});
