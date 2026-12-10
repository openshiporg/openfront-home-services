# Openfront Home Services

The open-source alternative to ServiceTitan.

Openfront Home Services runs a plumbing, HVAC or electrical business on one system: calls, leads and online booking, the dispatch board, technicians and their trucks, flat-rate price books, good/better/best estimates, jobs and visits with checklists and photos, invoices, financing and payments, service agreements and memberships, parts and purchasing, manufacturer warranty claims, permits, commissions and payroll export, and the customer portal. AI agents can answer calls, book and dispatch work, and handle back-office tasks through MCP tools.

Built on Next.js and KeystoneJS 6 with PostgreSQL.

## Status

All of this is built and runs on the live site:

- **Platform:** company setup for a Texas plumbing and HVAC company, roles and permissions, maker-checker approvals, a hash-chained audit log, business calendars, and jurisdiction policy packs (FTC Cooling-Off Rule, Texas home solicitation, calling hours, call recording, sales tax, licensing, liens and wage-hour) that resolve by place and date and fail closed.
- **Calls, booking and dispatch:** customers with contacts, consent and sealed gate codes; leads from every channel, booked straight from the lead; arrival-window capacity that never overbooks; office and online booking; an AI receptionist over MCP tools; a dispatch board with eligibility checks and ranked recommendations; the technician's field view.
- **Price book and estimates:** versioned flat-rate price books, good/better/best estimates, sale with signature, change orders, and the right-to-cancel notices.
- **Invoices and payments:** invoices from sold work at frozen prices, card payment through Stripe (by staff or by the customer from the invoice's own link), cash and checks, refunds with approval, batches, financing records, AR close and the accounting export.
- **Memberships and agreements:** plans, staff-run billing, renewal notices, service agreements, online cancel.
- **Equipment, stock and compliance:** equipment and warranty registrations and claims, inventory, trucks, purchasing and receiving, permits, refrigerant log, liens.
- **Labour and pay:** timesheets, pay plans, credit for each sale (the seller is credited when the sale is recorded; payroll can change or split it), pay periods, commission and payroll export.
- **Customer site:** services, online booking, visit status, invoice payment and membership pages.

The main path: a call becomes a lead, the lead is booked into an arrival window, dispatch assigns a technician, the technician builds and sells an estimate on site and finishes the visit, the office posts the invoice, and the customer pays it by card. The job is then completed from its own page. Closing out: the day's payment batch is closed and matched to the deposit, the month's AR period is closed with a second person's approval, the accounting export downloads as CSV, and the pay period is calculated, approved and exported. Today shows the owner what was invoiced and collected today and this month, and what customers owe.

## Running it

```bash
cp .env.example .env   # set DATABASE_URL and SESSION_SECRET
npm ci
npm run migrate
npm run dev
```

Open `/dashboard`, create the first owner account, then load the company from the setup cards. Or, after creating the owner, run `npm run seed` to load Summit Plumbing & Air with a first working day: leads, office and AI-booked jobs, a recorded call, a hand-off to the office and the dispatcher's assignments. The seed is idempotent.

## Checks

```bash
npm run verify                                         # typecheck, lint, unit and node tests
HS_TEST_DATABASE_URL='postgresql://…?schema=vitest' npm test   # adds the database tests
```

The database tests load the seed company in one transaction. Against a remote database add `HS_TX_TIMEOUT_MS=600000` and run one file at a time.

`AGENTS.md` says where each part of the code lives and the rules that hold everywhere.

## License

MIT. See [LICENSE](./LICENSE).
