import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { prisma } from "@/lib/db";
import { authConfig } from "@/lib/auth.config";
import { encrypt } from "@/lib/crypto";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: "read:user user:email repo",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, profile }) {
      if (profile) {
        token.githubId = String(profile.id);
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.githubId) {
        // Fetch the user by githubId to get our internal DB ID and profile data
        const dbUser = await prisma.user.findUnique({
          where: { githubId: token.githubId as string },
          select: { id: true, username: true, avatarUrl: true },
        });
        if (dbUser) {
          session.user.id = dbUser.id; // Set our internal DB CUID as the session user ID
          (session.user as any).username = dbUser.username;
          (session.user as any).avatarUrl = dbUser.avatarUrl;
        }
      }
      return session;
    },
    async signIn({ account, profile }) {
      if (account?.provider === "github" && profile) {
        const githubProfile = profile as any;
        
        // Encrypt the token before saving
        const rawToken = account.access_token || "";
        const encryptedToken = rawToken ? encrypt(rawToken) : "";

        // Upsert user with GitHub info and access token
        await prisma.user.upsert({
          where: { githubId: String(githubProfile.id) },
          create: {
            githubId: String(githubProfile.id),
            username: githubProfile.login,
            name: githubProfile.name || githubProfile.login,
            email: githubProfile.email || null,
            avatarUrl: githubProfile.avatar_url,
            accessToken: encryptedToken,
          },
          update: {
            username: githubProfile.login,
            name: githubProfile.name || githubProfile.login,
            email: githubProfile.email || null,
            avatarUrl: githubProfile.avatar_url,
            accessToken: encryptedToken,
          },
        });
      }
      return true;
    },
  },
  pages: {
    signIn: "/sign-in",
  },
});

