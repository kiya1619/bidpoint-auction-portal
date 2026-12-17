
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";

export async function GET() {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Forbidden. Administrator access required." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Admin access confirmed.",
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  });
}
