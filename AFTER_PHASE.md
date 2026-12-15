# After phase — maize recovery (demo)

Crops only. Flood recovery on the farmer After screen. **Not a credit score. Not licensed insurance.**

Operational Farmer Readiness (`readiness_score.py`) is unchanged. This module adds a recovery checklist when a flood trigger fires.

## What it does

When the Kalokol flood trigger is fired:

1. A `hazard_alerts` row is written (`hazard=flood`).
2. Each demo maize farmer gets a **prototype** payout (pending, M-Pesa simulated) and a loan-pause row.
3. A recovery plan of five steps is created: damage log, loan relief, replant, drainage, coop log.
4. The farmer self-reports a step. An officer or lender can **verify**. Loan relief is lender-only.

No points, bands, or credit overlay.

## Demo farmers (PIN `1234` on `/readiness`)

| Name | Phone | Lang |
|---|---|---|
| Amina (demo) | +254700001101 | en |
| Joseph (demo) | +254700001102 | sw |
| Mary (demo) | +254700001103 | en |

## How to run

Engine on `:8787`, web on `:8080`.

1. Desk: open `/after` signed in → **Fire flood trigger**.
2. Farmer: `/readiness` as Amina, PIN 1234. After tab shows the flood, prototype payout, and steps.
3. Self-report a step on the phone UI.
4. Desk queue: pick Field officer / Cooperative / Lender → **Verify**. Loan relief is lender-only.
5. USSD simulator: option **7**, then **8** for After recovery.

API:

- `POST /api/after/fire`
- `GET /api/after/farmer?phone=&lang=`
- `POST /api/after/complete`
- `POST /api/after/verify`
- `GET /api/after/queue`
- `GET /api/after/demo`

## Honesty

- Payouts and loan changes are **simulated**. Real parametric cover needs a licensed partner.
- Basis risk: a ward trigger can miss or over-hit a single plot.
- Phones in seed data are fake; UI masks numbers.

## Tests

```bash
cd engine && python -m unittest tests.test_after_phase
```
