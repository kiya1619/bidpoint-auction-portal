
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

const moneyPattern = /^\d+(\.\d{1,2})?$/;

const validPolicies = [
  "NO_REFUND",
  "REFUND_DUPLICATES",
  "ADMIN_DECIDES",
];

export async function PATCH(request: Request, context: Context) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;

  try {
    const body = await request.json();

    const productId = String(body.productId ?? "").trim();
    const participationFeeInput = String(body.participationFee ?? "");
    const minimumBidInput = String(body.minimumBid ?? "");
    const maximumBidInput = String(body.maximumBid ?? "");
    const startsAtInput = String(body.startsAt ?? "");
    const durationHours = Number(body.durationHours);
    const duplicateFeePolicy = body.duplicateFeePolicy;

    if (
      !productId ||
      !moneyPattern.test(participationFeeInput) ||
      !moneyPattern.test(minimumBidInput) ||
      !moneyPattern.test(maximumBidInput)
    ) {
      return NextResponse.json(
        { message: "Enter valid product and monetary amounts." },
        { status: 400 }
      );
    }

    const participationFee = new Prisma.Decimal(participationFeeInput);
    const minimumBid = new Prisma.Decimal(minimumBidInput);
    const maximumBid = new Prisma.Decimal(maximumBidInput);

    if (
      participationFee.lte(0) ||
      minimumBid.lte(0) ||
      maximumBid.lt(minimumBid)
    ) {
      return NextResponse.json(
        { message: "Invalid fee or bid range." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(durationHours) ||
      durationHours < 1 ||
      durationHours > 720
    ) {
      return NextResponse.json(
        { message: "Duration must be between 1 and 720 hours." },
        { status: 400 }
      );
    }

    if (!validPolicies.includes(duplicateFeePolicy)) {
      return NextResponse.json(
        { message: "Invalid duplicate fee policy." },
        { status: 400 }
      );
    }

    const startsAt = new Date(startsAtInput);

    if (
      !startsAtInput ||
      Number.isNaN(startsAt.getTime()) ||
      startsAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { message: "Auction start time must be in the future." },
        { status: 400 }
      );
    }

    const endsAt = new Date(
      startsAt.getTime() + durationHours * 60 * 60 * 1000
    );

    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "Auction"
        WHERE "id" = ${id}
        FOR UPDATE
      `;

      const existing = await tx.auction.findUnique({
        where: { id },
        include: {
          _count: { select: { bids: true } },
          winner: true,
        },
      });

      if (!existing) {
        throw new Error("AUCTION_NOT_FOUND");
      }

      if (
        existing.status !== "SCHEDULED" ||
        existing._count.bids > 0 ||
        existing.winner
      ) {
        throw new Error("AUCTION_NOT_EDITABLE");
      }

      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const updated = await tx.auction.update({
        where: { id },
        data: {
          productId,
          participationFee,
          minimumBid,
          maximumBid,
          startsAt,
          endsAt,
          duplicateFeePolicy,
        },
        include: { product: true },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "AUCTION_UPDATED",
          details: {
            auctionId: id,
            productId,
            participationFee: participationFee.toString(),
            minimumBid: minimumBid.toString(),
            maximumBid: maximumBid.toString(),
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            duplicateFeePolicy,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: "Auction updated successfully.",
      auction: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "AUCTION_NOT_FOUND") {
        return NextResponse.json(
          { message: "Auction not found." },
          { status: 404 }
        );
      }

      if (error.message === "AUCTION_NOT_EDITABLE") {
        return NextResponse.json(
          {
            message:
              "Only scheduled auctions without bids or winners can be edited.",
          },
          { status: 409 }
        );
      }

      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { message: "Product not found." },
          { status: 404 }
        );
      }
    }

    console.error("Auction update error:", error);

    return NextResponse.json(
      { message: "Unable to update auction." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: Context) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "Auction"
        WHERE "id" = ${id}
        FOR UPDATE
      `;

      const existing = await tx.auction.findUnique({
        where: { id },
        include: {
          _count: { select: { bids: true } },
          winner: true,
        },
      });

      if (!existing) {
        throw new Error("AUCTION_NOT_FOUND");
      }

      if (
        existing.status !== "SCHEDULED" ||
        existing._count.bids > 0 ||
        existing.winner
      ) {
        throw new Error("AUCTION_NOT_DELETABLE");
      }

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "AUCTION_DELETED",
          details: {
            auctionId: id,
            productId: existing.productId,
            participationFee: existing.participationFee.toString(),
            minimumBid: existing.minimumBid.toString(),
            maximumBid: existing.maximumBid.toString(),
            startsAt: existing.startsAt.toISOString(),
            endsAt: existing.endsAt.toISOString(),
          },
        },
      });

      await tx.auction.delete({
        where: { id },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Auction deleted successfully.",
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "AUCTION_NOT_FOUND") {
        return NextResponse.json(
          { message: "Auction not found." },
          { status: 404 }
        );
      }

      if (error.message === "AUCTION_NOT_DELETABLE") {
        return NextResponse.json(
          {
            message:
              "Only scheduled auctions without bids or winners can be deleted.",
          },
          { status: 409 }
        );
      }
    }

    console.error("Auction deletion error:", error);

    return NextResponse.json(
      { message: "Unable to delete auction." },
      { status: 500 }
    );
  }
}
