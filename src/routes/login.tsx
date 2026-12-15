import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AlmaLogo } from "@/components/turkana/AlmaLogo";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { signIn, session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState("");

  if (session) {
    void navigate({ to: "/home" });
  }

  return (
    <div className="rieraa-auth-sheet flex min-h-screen items-center px-4 py-10">
      <div className="mx-auto max-w-md overflow-hidden rounded-[2px] ring-1 ring-[#1c1914]/12">
        <div className="flex items-center gap-3 bg-[#17324a] px-5 py-4 text-[#f3ead8]">
          <AlmaLogo className="h-11 w-11 rounded-sm object-cover ring-1 ring-white/20" />
          <div>
            <h1 className="font-[family-name:var(--font-poster)] text-2xl font-semibold uppercase tracking-[0.08em]">
              Sign in
            </h1>
            <p className="text-sm text-[#f3ead8]/80">Work email and organization. Then the desk.</p>
          </div>
        </div>

        <form
          className="space-y-4 bg-[#efe6d4] px-5 py-6"
          onSubmit={(e) => {
            e.preventDefault();
            const ok = signIn(email, orgName);
            if (!ok) {
              setError("Use the email and organization from signup.");
              return;
            }
            void navigate({ to: "/home" });
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-semibold text-[#17324a]">
              Work email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full border border-[#c9bba3] bg-white px-3 text-[#1c1914] outline-none focus:border-[#17324a] focus:ring-2 focus:ring-[#17324a]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="org" className="text-sm font-semibold text-[#17324a]">
              Organization
            </label>
            <input
              id="org"
              required
              autoComplete="organization"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="h-11 w-full border border-[#c9bba3] bg-white px-3 text-[#1c1914] outline-none focus:border-[#17324a] focus:ring-2 focus:ring-[#17324a]"
            />
          </div>
          {error && <p className="text-sm font-semibold text-[#9b2c1e]">{error}</p>}
          <button
            type="submit"
            className="h-11 w-full bg-[#17324a] font-semibold text-[#f3ead8] hover:bg-[#122738]"
          >
            Sign in
          </button>
        </form>

        <p className="border-t border-[#c9bba3] bg-[#efe6d4] px-5 py-4 text-center text-sm text-[#1c1914]/75">
          New organization?{" "}
          <Link to="/signup" className="font-semibold text-[#17324a] underline underline-offset-4">
            Create a workspace
          </Link>
          <span className="mt-2 block">
            Emergency?{" "}
            <Link to="/sos" className="font-semibold text-[#9b2c1e] underline underline-offset-4">
              Open SOS
            </Link>{" "}
            — no login.
          </span>
        </p>
      </div>
      <p className="mx-auto mt-5 max-w-md text-center text-sm text-[#1c1914]/65">
        <Link to="/" className="underline underline-offset-4">
          Back to Rieraa
        </Link>
      </p>
    </div>
  );
}
