import { NextResponse } from "next/server";
import { ensureSchema, prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

function parseBookmark(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "A JSON object is required" };
  const body = value as Record<string, unknown>;
  if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 120) return { error: "title must contain 1 to 120 characters" };
  if (typeof body.url !== "string" || body.url.length > 2048) return { error: "url must be a valid HTTP or HTTPS address" };
  try {
    const url = new URL(body.url);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("scheme");
  } catch {
    return { error: "url must be a valid HTTP or HTTPS address" };
  }
  if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 500)) return { error: "description must be text up to 500 characters" };
  return { data: { title: body.title.trim(), url: body.url.trim(), description: typeof body.description === "string" ? body.description.trim() : "" } };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  await ensureSchema();
  const bookmark = await prisma.bookmark.findUnique({ where: { id } });
  return bookmark ? NextResponse.json(bookmark) : NextResponse.json({ error: `Bookmark ${id} was not found` }, { status: 404 });
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }); }
  const parsed = parseBookmark(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 422 });
  try {
    await ensureSchema();
    const bookmark = await prisma.bookmark.update({ where: { id }, data: parsed.data });
    return NextResponse.json(bookmark);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: `Bookmark ${id} was not found` }, { status: 404 });
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL is already saved" }, { status: 409 });
    return NextResponse.json({ error: "Unable to update bookmark" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  try {
    await ensureSchema();
    await prisma.bookmark.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: `Bookmark ${id} was not found` }, { status: 404 });
    return NextResponse.json({ error: "Unable to delete bookmark" }, { status: 500 });
  }
}
