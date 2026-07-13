import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserRepos } from "@/lib/github";
import { decrypt } from "@/lib/crypto";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { accessToken: true },
  });

  if (!user?.accessToken) {
    return NextResponse.json({ error: "No access token" }, { status: 403 });
  }

  try {
    let rawToken = user.accessToken;
    // Attempt decryption (in case of old unencrypted data, handle gracefully if needed, but here we expect encrypted)
    try {
      rawToken = decrypt(user.accessToken);
    } catch (e) {
      // Fallback if it's plaintext and we failed to decrypt (for local dev backwards compatibility)
      console.warn("Token decryption failed, assuming plaintext (legacy)");
    }
    
    const repos = await getUserRepos(rawToken);
    return NextResponse.json({ repos });
  } catch (error) {
    console.error("Failed to fetch repos:", error);
    return NextResponse.json({ error: "Failed to fetch repos" }, { status: 500 });
  }
}
