import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardClient } from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard — Loop",
  description: "Your dev journal dashboard",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const entries = await prisma.journalEntry.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  const connectedRepos = await prisma.connectedRepo.findMany({
    where: { userId: session.user.id },
    orderBy: { connectedAt: "desc" },
  });

  return (
    <DashboardClient
      initialEntries={entries}
      initialRepos={connectedRepos}
      user={{
        id: session.user.id!,
        name: session.user.name || "",
        username: (session.user as any).username || "",
        avatarUrl: (session.user as any).avatarUrl || session.user.image || "",
      }}
    />
  );
}
