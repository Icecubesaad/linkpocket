import { NextResponse } from "next/server";
import { ensureSchema, prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await ensureSchema();
    await prisma.bookmark.count();
    return NextResponse.json({ status: "ok", service: "LinkPocket" });
  } catch {
    return NextResponse.json({ status: "error", error: "Database unavailable" }, { status: 503 });
  }
}
