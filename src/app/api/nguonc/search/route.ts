import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listFilms, NguonCError } from "@/lib/nguonc";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Hãy đăng nhập để tìm phim." }, { status: 401 });
  }

  const params = new URL(req.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  const page = Number(params.get("page") ?? 1);
  if (query.length > 200 || !Number.isSafeInteger(page) || page < 1) {
    return NextResponse.json({ error: "Thông tin tìm phim không hợp lệ." }, { status: 400 });
  }
  if (!query && params.get("browse") !== "latest") {
    return NextResponse.json({ films: [], totalPages: 0 });
  }

  try {
    return NextResponse.json(await listFilms(query, page));
  } catch (error) {
    if (error instanceof NguonCError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Không thể kết nối với Nguồn C. Hãy thử lại sau." }, { status: 502 });
  }
}
