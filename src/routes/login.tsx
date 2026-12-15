import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthSheet, authFieldClass } from "@/components/marketing/AuthSheet";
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
    <AuthSheet
      title="Sign in"
      subtitle="Work email and organization. Then the desk."
      footer={
        <>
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
        </>
      }
    >
      <form
        className="space-y-5"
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
            className={authFieldClass}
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
            className={authFieldClass}
          />
        </div>
        {error && <p className="text-sm font-semibold text-[#9b2c1e]">{error}</p>}
        <button
          type="submit"
          className="h-12 w-full bg-[#17324a] text-base font-semibold text-[#f3ead8] hover:bg-[#122738]"
        >
          Sign in
        </button>
      </form>
    </AuthSheet>
  );
}
