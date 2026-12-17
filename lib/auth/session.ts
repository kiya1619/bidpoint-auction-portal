
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

export async function getCurrentUser() {
  try {
    const token = (await cookies()).get("session")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) return null;

    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret)
    );

    if (!payload.sub) return null;

    return await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  } catch {
    return null;
  }
}

export async function requireUser() {
  return await getCurrentUser();
}

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  return user;
}

export async function requireClient() {
  const user = await getCurrentUser();

  if (!user || user.role !== "CLIENT") {
    return null;
  }

  return user;
}
