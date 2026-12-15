# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary — First-line responders and agricultural organizations:** County disaster officers, NGO responders, and agri desks who run early action from a laptop. They sign in (existing ALMA desk auth) and then work the platform.

**Primary — Farmers:** The demo last-mile user. Their dashboard is **Readiness** (`/readiness`): this week’s actions, Alma, and the feature phone. SMS/USSD/voice/sign are channels, not a toggle on the county stages. SOS is never behind an account.

*(updated from explicit 2026-12-15 copy: not “innovations”; farmers, not an agency.)*

## Product Purpose

Rieraa helps **first-line responders and agricultural organizations**, and it helps **the farmer**, on one climate-resilience timeline — Before (prepare), During (respond), After (recover). The operator desk can watch Omo–Turkana (rain + dam). **The farmer app is a Juja (Kiambu) farm**: maize, vegetables, rain, drainage, and recovery — not Gibe III or Turkana flood-from-dam.

The public **marketing landing is not the platform**. A visitor sees a short story and a simple sign-in; after sign-in they enter the desk (`/home`) where Before / During / After and operating area (Omo vs Nairobi) live.

ALMA, ELMA, Aetheris, and the sign-language layer remain engines *inside* those stages, not separate apps. SOS stays zero-friction: web `/sos`, USSD `*384*96429#`, and dedicated voice.

## Positioning

**True Dual-Trigger Compound Risk Intelligence:** Neighboring systems typically monitor either upstream rainfall or static reservoir levels. ALMA models the spatial and temporal collision of upstream rainfall runoff and Gibe III dam spillway releases into a single 24-hour arrival window. Rain-only areas (e.g. Nairobi) drop the dam from the operating picture.

**Detect-to-Action Pipeline:** Instead of broadcasting generic panic warnings ("Floods coming"), ALMA calculates safe, high-ground grazing corridors (via satellite NDVI) and delivers sector-specific, multi-lingual action playbooks directly over zero-internet SMS/USSD.

## Operating Context

- **Marketing (`/`):** Short public site. Two audiences, two doors: responders sign in to the desk; farmers open Readiness. No user-type toggle on one page.
- **Platform (after ALMA desk sign-in, `/home`):** Operator desk. Before (prepare / climate) · During (respond / SOS) · After (recover / audit) and area (Omo–Turkana rain+dam vs Nairobi rain-only) live here. Those stages are not a second farmer checklist.
- **Farmer Readiness (`/readiness`):** Farmer dashboard for a Juja peri-urban farm. Feature phone (`/phone`) is the last-mile channel for the same tips. Demo: Amina `+254700001101` PIN `1234`.
- **Public ungated SOS (`/sos`):** Always available, no login wall. Small persistent SOS path from marketing.
- **Public stage deep links (`/before`, `/during`, `/after`):** May remain; they are not the landing.
- Cross-border Omo–Turkana pilot (Kenya / Ethiopia sides), with expansion zones signaled for Tana River System and Northern Arid Lands.
- Last-mile channels: SMS, USSD (`*384*96428#`), dashboard, and radio-oriented delivery in the alert model.
- Prototype / hackathon deployment: mock rainfall modeled on CHIRPS-style estimates; dam reservoir levels are simulated/estimated, not live telemetry.
- Telegram bot: one last-mile chat for **farmers** (Readiness: this week, where-to-get-help, SOS) and **first responders** (desk: situation, SOS queue, shelters, watch alerts). Token lives in env only. Webhook when `PUBLIC_BASE_URL` is https; otherwise the engine long-polls. SOS stays ungated.

## Capabilities and Constraints

- Dual-trigger compound risk tiers (Safe / Watch / Warning / Severe / Compound) shared across Dashboard, Communities, and Sector Guidance.
- `rain_dam` vs `rain_only` hazard modes must remain honest: Nairobi has no dam in the picture.
- Sector playbooks for Agriculture, Livestock, Fisheries, and Health, driven by the same compound-risk source of truth.
- Prep catalog, Sauti (voice) / Sign layer, and ungated SOS must not be destroyed by information-architecture work.
- Alert simulator with demo SMS dispatch (Africa's Talking sandbox when credentials exist; otherwise clearly labeled demo/simulation mode).
- Alerts Log verification states: Unconfirmed (model estimate), Confirmed (field report), False alarm.
- Domain terminology that must remain precise: Compound Risk, Hydrograph, Propagation Delay, NDVI Forage Index, Sector Playbooks.
- Constraint: do not invent live dam telemetry access; keep mock vs real feeds visually and copy-wise distinct.
- Auth: keep existing ALMA desk local-storage workspace auth; do not invent a new identity provider.

## Brand Commitments

- Public name: **Rieraa** — Before, During, After. One climate-resilience platform.
- Engine name: **ALMA** — Automated Land & Moisture Action (compound rain + dam risk inside the stages).
- Persona: active Early Action — not a passive monitoring dashboard, not a donor brochure.
- Secondary line: Omo River – Lake Turkana.
- Low-bandwidth first: USSD/SMS feature-phone accessibility (`*384*96428#`) and ungated SOS (`*384*96429#`) stay front and center.
- Homepage is marketing, not a maze of stage buttons or a vertical “who is this for” persona dump.

## Evidence on Hand

- Working web prototype with Dashboard, Alerts Log, Communities, Simulator, and Sector Guidance.
- Mock basin data and compound-risk logic in `src/lib/turkana-data.ts`.
- Demo SMS path via Africa's Talking sandbox (`AT_API_KEY` / `AT_USERNAME`) or simulated confirmation without credentials.
- No live Gibe III telemetry, no production field testimonials, and no verified multi-lingual SMS corpora in-repo—future work must not fabricate those as proven facts.

## Product Principles

1. **Compound truth over single-signal noise** — always show rainfall + dam collision, not isolated gauges.
2. **Detect to action** — every risk view should connect to a sector playbook or last-mile channel, not stop at a chart.
3. **Honest telemetry** — label simulations and mocks explicitly; never imply live dam feeds the prototype does not have.
4. **Low-bandwidth parity** — feature-phone SMS/USSD is a first-class surface, not a footnote to the dashboard.
5. **Domain language stays precise** — keep Compound Risk, Hydrograph, Propagation Delay, NDVI Forage Index, and Sector Playbooks intact.
6. **Landing is not the desk** — visitors sign in simply, then operate; SOS stays public.
7. **One dashboard per user** — responders work the desk; farmers work Readiness. Do not switch users with a toggle on the same page.

## Accessibility & Inclusion

Last-mile users are often feature-phone-reliant with intermittent or no internet; SMS/USSD (`*384*96428#`) and clear, sector-specific guidance are accessibility requirements for the product, not optional extras. Multi-lingual playbook delivery is a stated product direction; exact languages and copy sets are not yet locked as production assets in this repo. Sign language is a first-class channel inside the stages. Ungated SOS must remain usable without an account or role picker.
