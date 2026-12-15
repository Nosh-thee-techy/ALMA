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

const SLIDES_URL = "https://canva.link/wzltvq2vijmsymp";

export function MarketingLanding() {
  const { session, ready } = useAuth();
  const signedIn = ready && !!session;

  return (
    <div className="rieraa-poster min-h-dvh">
      <a href="#rieraa-offer" className="rieraa-skip">
        Skip to sign in
      </a>

      <article className="rieraa-poster-sheet">
        <div className="rieraa-poster-fold">
          <header className="rieraa-poster-mast flex flex-wrap items-center gap-3 px-4 py-3 sm:px-8 sm:py-4">
            <Link to="/" className="flex min-w-0 items-center gap-3 text-inherit">
              <AlmaLogo className="h-10 w-10 rounded-sm object-cover ring-1 ring-white/20" />
              <span className="rieraa-poster-display text-[1.65rem] font-bold leading-none sm:text-3xl">
                Rieraa
              </span>
            </Link>
            <p className="hidden min-w-0 flex-1 text-sm leading-snug text-[#f3ead8]/80 sm:block">
              Climate resilience for the Omo–Turkana basin — and rain-only cities like Nairobi.
            </p>
            <div id="rieraa-offer" className="ml-auto flex items-center gap-2 sm:gap-3">
              <a
                href={SLIDES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center px-2 text-sm font-semibold text-[#f3ead8] underline-offset-4 hover:underline focus-visible:outline-[#f3ead8]"
              >
                Slides
              </a>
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

          <div className="rieraa-poster-hero">
            <div className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-14">
              <h1 className="rieraa-poster-display max-w-[18ch] text-[2.35rem] font-bold leading-[1.05] text-[#17324a] sm:text-5xl lg:text-[3.65rem]">
                We help first-line responders and agricultural organizations.
                <span className="mt-2 block italic text-[#1f6b72]">We help the farmer.</span>
              </h1>
              <p className="mt-6 max-w-[38rem] text-lg leading-relaxed text-[#1c1914]/88">
                One climate-resilience platform. Sign in to the desk. Farmers use SMS and USSD — SOS
                never waits for an account.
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

            <figure className="relative min-h-[12rem] overflow-hidden border-t border-[#c9bba3] lg:min-h-0 lg:border-l lg:border-t-0">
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

          <section aria-label="How we work" className="border-t border-[#c9bba3]">
            <div className="rieraa-outlook">
              {PHASES.map((phase) => (
                <div
                  key={phase.label}
                  className="rieraa-outlook-phase px-4 py-3 text-[#f3ead8] sm:px-8 sm:py-4"
                >
                  <p className="rieraa-poster-display text-xl font-bold sm:text-3xl">{phase.label}</p>
                  <p className="mt-0.5 text-sm font-semibold tracking-wide">{phase.beat}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="grid border-t border-[#c9bba3] lg:grid-cols-2">
          <div className="border-b border-[#c9bba3] px-5 py-10 sm:px-10 lg:border-b-0 lg:border-r lg:px-14">
            <h2 className="rieraa-poster-display text-3xl font-bold text-[#17324a] sm:text-4xl">
              First-line responders and agricultural organizations
            </h2>
            <p className="mt-4 max-w-[36rem] text-base leading-relaxed">
              County disaster offices, NGO responders, and agri desks. Compound risk, sector
              playbooks, alerts, and who is still unreached — after you sign in.
            </p>
            <Link
              to={signedIn ? "/home" : "/login"}
              className="mt-6 inline-flex h-11 items-center bg-[#17324a] px-5 text-sm font-semibold text-[#f3ead8] hover:bg-[#122738]"
            >
              {signedIn ? "Open the desk" : "Sign in to the desk"}
            </Link>
          </div>
          <div className="bg-[#3d6b4a]/10 px-5 py-10 sm:px-10 lg:px-14">
            <h2 className="rieraa-poster-display text-3xl font-bold text-[#1f6b72] sm:text-4xl">
              Farmers
            </h2>
            <p className="mt-4 max-w-[36rem] text-base leading-relaxed">
              The demo user we walk. Readiness is their dashboard: this week’s actions, Alma, and the
              feature phone (SMS / USSD {ussdDialCode}). Not a toggle on the county stages.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/readiness"
                className="inline-flex h-11 items-center bg-[#1f6b72] px-5 text-sm font-semibold text-[#f3ead8] hover:bg-[#18555b]"
              >
                Open readiness
              </Link>
              <Link
                to="/phone"
                className="inline-flex h-11 items-center border border-[#1f6b72] px-5 text-sm font-semibold text-[#1f6b72] hover:bg-[#1f6b72] hover:text-[#f3ead8]"
              >
                Feature phone
              </Link>
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-[#c9bba3] px-5 py-5 sm:px-10">
          <p className="max-w-xl text-sm leading-relaxed text-[#1c1914]/75">
            SOS {sosDialCode} is always public. Before / During / After lives inside the platform
            after sign-in — not as a maze on this page.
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
  );
}
