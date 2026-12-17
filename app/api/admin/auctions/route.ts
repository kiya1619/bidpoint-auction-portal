
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const productId = String(body.productId ?? "").trim();
    const participationFeeInput = String(body.participationFee ?? "");
    const minimumBidInput = String(body.minimumBid ?? "");
    const maximumBidInput = String(body.maximumBid ?? "");
    const startsAtInput = String(body.startsAt ?? "").trim();
    const durationHours = Number(body.durationHours ?? 24);
    const duplicateFeePolicy = body.duplicateFeePolicy ?? "ADMIN_DECIDES";

    const moneyPattern = /^\d+(\.\d{1,2})?$/;

    if (
      !productId ||
      !moneyPattern.test(participationFeeInput) ||
      !moneyPattern.test(minimumBidInput) ||
      !moneyPattern.test(maximumBidInput)
    ) {
      return NextResponse.json(
        { message: "Enter a product and valid monetary amounts." },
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

    const validPolicies = [
      "NO_REFUND",
      "REFUND_DUPLICATES",
      "ADMIN_DECIDES",
    ];

    if (!validPolicies.includes(duplicateFeePolicy)) {
      return NextResponse.json(
        { message: "Invalid duplicate fee policy." },
        { status: 400 }
      );
    }

    // Blank start time means start immediately.
    const startsAt = startsAtInput
      ? new Date(startsAtInput)
      : new Date();

    if (
      Number.isNaN(startsAt.getTime()) ||
      (startsAtInput !== "" && startsAt.getTime() <= Date.now())
    ) {
      return NextResponse.json(
        { message: "Auction start time must be in the future." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    const endsAt = new Date(
      startsAt.getTime() + durationHours * 60 * 60 * 1000
    );

    const auction = await prisma.$transaction(async (tx) => {
      const created = await tx.auction.create({
        data: {
          productId,
          participationFee,
          minimumBid,
          maximumBid,
          startsAt,
          endsAt,
          duplicateFeePolicy,
          status: startsAtInput ? "SCHEDULED" : "LIVE",
        },
        include: {
          product: true,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "AUCTION_CREATED",
          details: {
            auctionId: created.id,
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

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Auction created successfully.",
        auction,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Auction creation error:", error);

    return NextResponse.json(
      { message: "Unable to create auction." },
      { status: 500 }
    );
  }
}

export async function GET() {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const auctions = await prisma.auction.findMany({
      include: {
        product: true,
        _count: {
          select: { bids: true },
        },
        winner: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      total: auctions.length,
      auctions,
    });
  } catch (error) {
    console.error("Auction listing error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve auctions." },
      { status: 500 }
    );
  }
}
