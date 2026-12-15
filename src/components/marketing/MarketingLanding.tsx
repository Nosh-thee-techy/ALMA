import { Link } from "@tanstack/react-router";
import { AlmaLogo } from "@/components/turkana/AlmaLogo";
import { useAuth } from "@/lib/auth";
import { sosDialCode } from "@/lib/sos-dial";
import { ussdDialCode } from "@/lib/ussd-dial";

const PHASES = [
  { label: "Before", beat: "Prepare" },
  { label: "During", beat: "Respond" },
  { label: "After", beat: "Recover" },
] as const;

export function MarketingLanding() {
  const { session, ready } = useAuth();
  const signedIn = ready && !!session;

  return (
    <div className="rieraa-poster min-h-dvh">
      <a
        href="#rieraa-offer"
        className="rieraa-skip"
      >
        Skip to sign in
      </a>

      <div className="mx-auto max-w-[72rem] px-3 py-3 sm:px-5 sm:py-5 lg:px-8">
        <article className="rieraa-poster-sheet overflow-hidden rounded-[2px] ring-1 ring-[#1c1914]/12">
          <div className="rieraa-poster-fold">
          <header className="rieraa-poster-mast flex flex-wrap items-center gap-3 px-4 py-3 sm:px-7 sm:py-4">
            <Link to="/" className="flex min-w-0 items-center gap-3 text-inherit">
              <AlmaLogo className="h-10 w-10 rounded-sm object-cover ring-1 ring-white/20" />
              <span className="rieraa-poster-display text-2xl font-semibold uppercase leading-none tracking-[0.12em] sm:text-[1.7rem]">
                Rieraa
              </span>
            </Link>
            <p className="hidden min-w-0 flex-1 text-sm leading-snug text-[#f3ead8]/80 sm:block">
              Climate resilience for the Omo–Turkana basin — and rain-only cities like Nairobi.
            </p>
            <div id="rieraa-offer" className="ml-auto flex items-center gap-2 sm:gap-3">
              {signedIn ? (
                <Link
                  to="/home"
                  className="inline-flex h-10 items-center bg-[#f3ead8] px-4 text-sm font-semibold text-[#17324a] transition-colors hover:bg-white"
                >
                  Open desk
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center bg-[#f3ead8] px-4 text-sm font-semibold text-[#17324a] transition-colors hover:bg-white"
                >
                  Sign in
                </Link>
              )}
              <Link
                to="/sos"
                className="rieraa-poster-sos inline-flex h-10 items-center bg-[#9b2c1e] px-4 text-sm font-semibold tracking-wide text-[#f8ece6]"
              >
                SOS
              </Link>
            </div>
          </header>

          <div className="grid gap-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)]">
            <div className="px-4 pb-8 pt-8 sm:px-8 sm:pt-10 lg:px-10">
              <h1 className="rieraa-poster-display max-w-[14ch] text-[2.75rem] font-semibold leading-[0.92] text-[#17324a] sm:text-6xl lg:text-[4.25rem]">
                We help organizations.
                <span className="mt-1 block text-[#1f6b72]">We help innovations.</span>
              </h1>
              <p className="mt-6 max-w-[38rem] text-lg leading-relaxed text-[#1c1914]/88">
                One climate-resilience platform. Sign in, then work the desk. Emergency help never
                waits for an account.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                {!signedIn && (
                  <Link
                    to="/signup"
                    className="font-semibold text-[#17324a] underline decoration-[#17324a]/35 underline-offset-4 hover:decoration-[#17324a]"
                  >
                    Create a workspace
                  </Link>
                )}
                <Link
                  to="/phone"
                  className="text-[#1c1914]/70 underline decoration-transparent underline-offset-4 hover:decoration-[#1c1914]/40"
                >
                  Feature phone {ussdDialCode}
                </Link>
              </div>
            </div>

            <figure className="relative h-44 overflow-hidden border-t border-[#c9bba3] sm:h-56 lg:h-auto lg:min-h-[22rem] lg:border-l lg:border-t-0">
              <img
                src="/rieraa-basin-map.jpg"
                alt="Illustrated Omo River flowing from the Ethiopian highlands into Lake Turkana."
                width={1280}
                height={720}
                className="h-full w-full object-cover object-[center_42%]"
              />
              <figcaption className="absolute bottom-3 left-3 right-3 bg-[#17324a]/90 px-3 py-2 text-xs leading-snug text-[#f3ead8]">
                Dual-trigger on the Omo (rain + Gibe III). Nairobi operates rain-only — no dam in
                that picture.
              </figcaption>
            </figure>
          </div>
          </div>

          <section aria-label="How we work" className="border-t border-[#c9bba3]">
            <div className="rieraa-outlook">
              {PHASES.map((phase) => (
                <div
                  key={phase.label}
                  className="rieraa-outlook-phase px-4 py-4 text-[#f3ead8] sm:px-6"
                >
                  <p className="rieraa-poster-display text-2xl font-semibold uppercase tracking-[0.08em] sm:text-3xl">
                    {phase.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold tracking-wide">{phase.beat}</p>
                </div>
              ))}
            </div>
            <p className="px-4 py-3 text-sm leading-relaxed text-[#1c1914]/80 sm:px-8">
              Before / During / After is the operating timeline inside the platform — not a maze on
              this page. After sign-in you pick the stage and the area (Omo–Turkana or Nairobi).
            </p>
          </section>

          <section className="grid border-t border-[#c9bba3] lg:grid-cols-2">
            <div className="border-b border-[#c9bba3] px-4 py-8 sm:px-8 lg:border-b-0 lg:border-r">
              <h2 className="rieraa-poster-display text-4xl font-semibold uppercase tracking-[0.06em] text-[#17324a]">
                Organizations
              </h2>
              <p className="mt-4 max-w-[36rem] text-base leading-relaxed">
                County disaster offices, NGO responders, and the ALMA desk. Compound risk, sector
                playbooks, alerts, and who is still unreached — after you sign in.
              </p>
              <p className="mt-5 text-sm leading-relaxed text-[#1c1914]/75">
                County · NGO · responders. Not a list of every livelihood on the basin.
              </p>
              <Link
                to={signedIn ? "/home" : "/login"}
                className="mt-6 inline-flex h-11 items-center bg-[#17324a] px-5 text-sm font-semibold text-[#f3ead8] hover:bg-[#122738]"
              >
                {signedIn ? "Open the desk" : "Sign in to the desk"}
              </Link>
            </div>
            <div className="bg-[#3d6b4a]/10 px-4 py-8 sm:px-8">
              <h2 className="rieraa-poster-display text-4xl font-semibold uppercase tracking-[0.06em] text-[#1f6b72]">
                Innovations
              </h2>
              <p className="mt-4 max-w-[36rem] text-base leading-relaxed">
                Builders wiring farmer readiness, SMS / USSD / voice / sign, and new climate tools
                into the same timeline — not a second product.
              </p>
              <p className="mt-5 text-sm leading-relaxed text-[#1c1914]/75">
                Farmer readiness · last-mile channels · partners. Prep catalog and Sauti / Sign stay
                inside the stages.
              </p>
              <Link
                to={signedIn ? "/home" : "/signup"}
                className="mt-6 inline-flex h-11 items-center border border-[#1f6b72] px-5 text-sm font-semibold text-[#1f6b72] hover:bg-[#1f6b72] hover:text-[#f3ead8]"
              >
                {signedIn ? "Open the desk" : "Create a workspace"}
              </Link>
            </div>
          </section>

          <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-[#c9bba3] px-4 py-5 sm:px-8">
            <p className="max-w-xl text-sm leading-relaxed text-[#1c1914]/75">
              SOS {sosDialCode} is always public. Public stage pages exist as deep links; they are
              not the front door.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
              <Link to="/sos" className="text-[#9b2c1e] underline-offset-4 hover:underline">
                Open SOS
              </Link>
              <Link to="/before" className="text-[#1c1914]/70 underline-offset-4 hover:underline">
                Public Before
              </Link>
              <Link to="/login" className="text-[#17324a] underline-offset-4 hover:underline">
                Sign in
              </Link>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
