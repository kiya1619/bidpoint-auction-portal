
import { randomUUID } from "crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";

const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

export async function POST(request: Request) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { message: "Select an image to upload." },
        { status: 400 }
      );
    }

    const extension = allowedTypes.get(file.type);

    if (!extension) {
      return NextResponse.json(
        { message: "Only JPG, PNG, WEBP, and GIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { message: "Image size must be 4 MB or less." },
        { status: 400 }
      );
    }

    const filename = `${randomUUID()}.${extension}`;

    const blob = await put(`products/${filename}`, file, {
      access: "public",
      addRandomSuffix: true,
      storeId: process.env.PUBLIC_BLOB_STORE_ID!,
    });

    return NextResponse.json({
      success: true,
      imageUrl: blob.url,
    });
  } catch (error) {
    console.error("Product image upload error:", error);

    return NextResponse.json(
      { message: "Unable to upload the image." },
      { status: 500 }
    );
  }
}
