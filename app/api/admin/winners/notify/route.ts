import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const notifiedAt = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const update = await tx.winner.updateMany({
        where: {
          notifiedAt: null,
        },
        data: {
          notifiedAt,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "WINNERS_NOTIFIED",
          details: {
            notifiedCount: update.count,
            notifiedAt: notifiedAt.toISOString(),
          },
        },
      });

      return update.count;
    });

    return NextResponse.json({
      success: true,
      message:
        result > 0
          ? `${result} winner${result === 1 ? "" : "s"} notified.`
          : "All winners have already been notified.",
      notifiedCount: result,
    });
  } catch (error) {
    console.error("Winner notification error:", error);

    return NextResponse.json(
      { message: "Unable to notify winners." },
      { status: 500 }
    );
  }
}
