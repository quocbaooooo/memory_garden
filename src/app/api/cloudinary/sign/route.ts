import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { signCloudinaryUpload } from "@/lib/cloudinary";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để tải ảnh lên." },
        { status: 401 }
      );
    }

    const payload = signCloudinaryUpload("memory-garden");
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Cloudinary sign error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Chưa cấu hình Cloudinary trong .env.local.",
      },
      { status: 503 }
    );
  }
}
