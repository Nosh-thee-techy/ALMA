import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AlmaLogo } from "@/components/turkana/AlmaLogo";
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

  const fieldClass =
    "h-11 w-full border border-[#c9bba3] bg-white px-3 text-[#1c1914] outline-none focus:border-[#17324a] focus:ring-2 focus:ring-[#17324a]";

  return (
    <div className="rieraa-auth-sheet min-h-screen px-4 py-10">
      <div className="mx-auto max-w-md overflow-hidden rounded-[2px] ring-1 ring-[#1c1914]/12">
        <div className="flex items-center gap-3 bg-[#17324a] px-5 py-4 text-[#f3ead8]">
          <AlmaLogo className="h-11 w-11 rounded-sm object-cover ring-1 ring-white/20" />
          <div>
            <h1 className="font-[family-name:var(--font-poster)] text-2xl font-semibold uppercase tracking-[0.08em]">
              Create a workspace
            </h1>
            <p className="text-sm text-[#f3ead8]/80">Organizations that run the desk.</p>
          </div>
        </div>

        <form
          className="space-y-4 bg-[#efe6d4] px-5 py-6"
          onSubmit={(e) => {
            e.preventDefault();
            signUp({ orgName, fullName, email, role });
            void navigate({ to: "/home" });
          }}
        >
          <p className="text-sm leading-relaxed text-[#1c1914]/80">
            Farmers do not sign up here. They use SMS/USSD <strong>*384*96428#</strong>. This is for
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
              className={fieldClass}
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
              className={fieldClass}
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
              className={fieldClass}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#17324a]">I work as</legend>
            {(Object.keys(roleLabels) as OrgRole[]).map((r) => (
              <label key={r} className="flex cursor-pointer items-start gap-2 border border-[#c9bba3] bg-white px-3 py-2">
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
            className="h-11 w-full bg-[#17324a] font-semibold text-[#f3ead8] hover:bg-[#122738]"
          >
            Create workspace
          </button>
        </form>

        <p className="border-t border-[#c9bba3] bg-[#efe6d4] px-5 py-4 text-center text-sm text-[#1c1914]/75">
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
