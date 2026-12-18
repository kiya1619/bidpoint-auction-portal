
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import bcrypt from "bcryptjs";

async function main() {
  const connectionString = process.env.DIRECT_URL;
  const password = process.env.NEW_ADMIN_PASSWORD;

  if (!connectionString || !password) {
    throw new Error("Missing database URL or new password.");
  }

  if (password.length < 12) {
    throw new Error("Password must be at least 12 characters.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const email = "admin@gmail.com";

    const admin = await prisma.user.findUnique({
      where: { email },
    });

    if (!admin || admin.role !== "ADMIN") {
      throw new Error("Existing administrator not found.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { email },
      data: { passwordHash },
    });

    console.log("Production admin password reset successfully.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
