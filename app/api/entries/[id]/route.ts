import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const { editedContent, isPublished } = body as {
    editedContent?: string;
    isPublished?: boolean;
  };

  // Verify ownership
  const entry = await prisma.journalEntry.findUnique({ where: { id } });
  if (!entry || entry.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updateData: any = {};
  if (editedContent !== undefined) updateData.editedContent = editedContent;
  if (isPublished !== undefined) {
    updateData.isPublished = isPublished;
    updateData.publishedAt = isPublished ? new Date() : null;
  }

  const updated = await prisma.journalEntry.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json({ entry: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Verify ownership
  const entry = await prisma.journalEntry.findUnique({ where: { id } });
  if (!entry || entry.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.journalEntry.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
