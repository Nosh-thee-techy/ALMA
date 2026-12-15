import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthSheet, authFieldClass } from "@/components/marketing/AuthSheet";
import { roleLabels, useAuth, type OrgRole } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  component: SignUpPage,
});

function SignUpPage() {
  const { signUp, session } = useAuth();
  const navigate = useNavigate();
  const [orgName, setOrgName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("ngo");

  if (session) {
    void navigate({ to: "/home" });
  }

  return (
    <AuthSheet
      title="Create a workspace"
      subtitle="Organizations that run the desk."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[#17324a] underline underline-offset-4">
            Sign in
          </Link>
          <span className="mt-2 block">
            Emergency?{" "}
            <Link to="/sos" className="font-semibold text-[#9b2c1e] underline underline-offset-4">
              Open SOS
            </Link>
          </span>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          signUp({ orgName, fullName, email, role });
          void navigate({ to: "/home" });
        }}
      >
        <p className="text-sm leading-relaxed text-[#1c1914]/80">
          Farmers do not sign up here. They use Readiness and SMS/USSD. This form is for
          organizations.
        </p>
        <p className="text-xs leading-relaxed text-[#1c1914]/70">
          Stored only in this browser (local storage). Not sent to a server yet.
        </p>
        <div className="space-y-1.5">
          <label htmlFor="org" className="text-sm font-semibold text-[#17324a]">
            Organization
          </label>
          <input
            id="org"
            required
            placeholder="e.g. Turkana County DRM"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            className={authFieldClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm font-semibold text-[#17324a]">
            Your name
          </label>
          <input
            id="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={authFieldClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-semibold text-[#17324a]">
            Work email
          </label>
          <input
            id="email"
            type="email"
            required
            placeholder="you@organization.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authFieldClass}
          />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-[#17324a]">I work as</legend>
          {(Object.keys(roleLabels) as OrgRole[]).map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-start gap-2 border border-[#c9bba3] bg-white px-3 py-2.5"
            >
              <input
                type="radio"
                name="role"
                className="mt-1"
                checked={role === r}
                onChange={() => setRole(r)}
              />
              <span className="text-sm font-semibold">{roleLabels[r]}</span>
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          className="h-12 w-full bg-[#17324a] text-base font-semibold text-[#f3ead8] hover:bg-[#122738]"
        >
          Create workspace
        </button>
      </form>
    </AuthSheet>
  );
}
