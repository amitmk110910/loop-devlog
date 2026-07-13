import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRecentActivity } from "@/lib/github";
import { generateEntry } from "@/lib/gemini";
import { decrypt } from "@/lib/crypto";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { repoFullName, periodDays = 7 } = body as {
    repoFullName: string;
    periodDays?: number;
  };

  if (!repoFullName || !repoFullName.includes("/")) {
    return NextResponse.json({ error: "Invalid repoFullName" }, { status: 400 });
  }

  if (periodDays < 1 || periodDays > 730) {
    return NextResponse.json({ error: "periodDays must be between 1 and 730" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { accessToken: true },
  });

  if (!user?.accessToken) {
    return NextResponse.json({ error: "No access token" }, { status: 403 });
  }

  let rawToken = user.accessToken;
  // Attempt decryption
  try {
    rawToken = decrypt(user.accessToken);
  } catch (e) {
    console.warn("Token decryption failed, assuming plaintext (legacy)");
  }

  const [owner, repo] = repoFullName.split("/");
  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - periodDays);

  try {
    // 1. Fetch GitHub activity
    const { commits, prs } = await getRecentActivity(
      rawToken,
      owner,
      repo,
      periodStart
    );

    if (commits.length === 0 && prs.length === 0) {
      console.warn("Validation Error (422): No activity found in this period.");
      console.warn("Request Body:", { repoFullName, periodDays });
      console.warn("GitHub Activity Found:", { commitsCount: commits.length, prsCount: prs.length });
      
      return NextResponse.json(
        { error: "No activity found in this period" },
        { status: 422 }
      );
    }

    // 2. Generate summary with Gemini
    const generatedContent = await generateEntry(
      commits,
      prs,
      repoFullName,
      periodStart,
      periodEnd
    );

    // 3. Save as draft entry
    const entry = await prisma.journalEntry.create({
      data: {
        userId: session.user.id,
        repoFullName,
        periodStart,
        periodEnd,
        rawData: JSON.stringify({ commits, prs }),
        generatedContent,
        isPublished: false,
      },
    });

    // 4. Upsert connected repo record
    await prisma.connectedRepo.upsert({
      where: {
        userId_repoFullName: {
          userId: session.user.id,
          repoFullName,
        },
      },
      create: {
        userId: session.user.id,
        repoOwner: owner,
        repoName: repo,
        repoFullName,
      },
      update: {},
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error: any) {
    console.error("Generate error:", error);
    
    // Extract the real error message for the frontend
    const errorMessage = error instanceof Error 
      ? error.message 
      : typeof error === "string" 
        ? error 
        : "Failed to generate entry";

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
