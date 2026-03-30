import { NextRequest, NextResponse } from "next/server";

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

// POST /api/replay - 리플레이 파일 업로드
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const matchId = formData.get("matchId") as string | null;

    if (!file) {
      return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });
    }

    // 파일 타입 검증
    const allowedTypes = [".rofl", ".mp4", ".webm", ".mov"];
    const fileName = file.name.toLowerCase();
    const isAllowed = allowedTypes.some((ext) => fileName.endsWith(ext));
    if (!isAllowed) {
      return NextResponse.json(
        { error: "지원하지 않는 파일 형식입니다. (.rofl, .mp4, .webm, .mov)" },
        { status: 400 }
      );
    }

    // 파일 크기 검증
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "파일 크기는 500MB를 초과할 수 없습니다." },
        { status: 400 }
      );
    }

    // TODO: Cloudflare R2 업로드 (Phase 2에서 구현)
    // 현재는 업로드 성공 응답만 반환
    const replayId = `replay_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    return NextResponse.json({
      replayId,
      matchId: matchId ?? null,
      fileName: file.name,
      fileSize: file.size,
      status: "UPLOADED",
      message: "리플레이 파일이 업로드되었습니다. AI 분석은 Phase 2에서 지원됩니다.",
    });
  } catch (e) {
    console.error("[API/replay]", e);
    return NextResponse.json({ error: "업로드 중 오류가 발생했습니다." }, { status: 500 });
  }
}
