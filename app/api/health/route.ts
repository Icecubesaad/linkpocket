import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.bookmark.count();
    return NextResponse.json({ status: "ok", service: "LinkPocket" });
  } catch {
    return NextResponse.json({ status: "error", error: "Database unavailable" }, { status: 503 });
  }
}
