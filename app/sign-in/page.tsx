import type { Metadata } from "next";
import { SignInButton } from "@/components/SignInButton";

export const metadata: Metadata = {
  title: "Sign In — Loop",
  description: "Sign in with GitHub to start generating your dev journal.",
};

export default function SignInPage() {
  return (
    <main className="signin-page">
      <div className="signin-bg" />
      <div className="signin-card">
        <div className="signin-logo">⟳</div>
        <h1 className="signin-title">Welcome to Loop</h1>
        <p className="signin-subtitle">
          Turn your GitHub commits into a readable dev journal.<br />
          Connect a repo and let AI write your weekly update.
        </p>
        <SignInButton />
        <p className="signin-footer">
          No credit card required · Free to use · Open source
        </p>
      </div>
    </main>
  );
}
