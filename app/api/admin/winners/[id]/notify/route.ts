import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const winner = await prisma.winner.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        auctionId: true,
        notifiedAt: true,
      },
    });

    if (!winner) {
      return NextResponse.json(
        { message: "Winner record not found." },
        { status: 404 }
      );
    }

    const notifiedAt = winner.notifiedAt ?? new Date();

    await prisma.$transaction([
      prisma.winner.update({
        where: { id },
        data: { notifiedAt },
      }),
      prisma.auditLog.create({
        data: {
          adminId: admin.id,
          action: "WINNER_NOTIFIED",
          details: {
            winnerId: id,
            userId: winner.userId,
            auctionId: winner.auctionId,
            notifiedAt: notifiedAt.toISOString(),
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: winner.notifiedAt
        ? "This winner was already notified."
        : "Winner notified successfully.",
      notifiedAt,
    });
  } catch (error) {
    console.error("Winner notification error:", error);

    return NextResponse.json(
      { message: "Unable to notify this winner." },
      { status: 500 }
    );
  }
}
