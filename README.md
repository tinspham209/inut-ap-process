# Inut AP Process

Service for reconciling **paid expenses** from Trello's `Paid` list for the
current month or an inclusive range of months. It updates the description or
an existing comment on one configured result card. Trello remains
the source of truth. The service does not create or edit expense cards, Amazing
Fields, labels, workflow comments, assignments, or approval state, and it does not store
accounting data in a database.

The implementation follows [the technical specification](docs/specs.md),
[clarifications](docs/clarification.md), and the ordered
[implementation plan](docs/plan.md). The owner reports that the production
manual button, on-Paid trigger, and 19:00 Vietnam-time cron are active. This
runbook does not authorize changing source Paid cards, credentials, or trigger
configuration.

The range/comment/`NO_INVOICE` update is implemented locally but **not
deployed or fully accepted**. The production version may still have the older
contract; check consumers and complete the system gates before rollout.
The DOCX and `Inut AP Process.md` in `docs/` preserve historical requirements.
The presentation PPTX retains baseline examples and includes an amendment
summary with its deployment caveat; the current specifications and Markdown
presentation content provide the full contract.

## Local setup

Requirements: Node.js 22 and pnpm 11.5.3.

```sh
pnpm install --frozen-lockfile
cp .env.example .env
```

Populate `.env` privately with the required test-board values. Do not paste
secrets into chat, command arguments, issue text, logs, or URLs. `.env` is
ignored by Git; `.env.example` contains names only. `pnpm dev` loads `.env` for
local development. `pnpm start` uses the process environment supplied by the
hosting platform; use `pnpm start:local` to run the built server locally with
`.env`. The server fails fast if required configuration is missing or the cron
and button secrets are identical.

### Render service commands

In Render's **Settings → Build & Deploy**, use:

```sh
Build Command: pnpm install --frozen-lockfile && pnpm run build
Start Command: pnpm start
```

Add the required variables from `.env.example` in the Render service's
**Environment** settings. Render supplies them to the process; do not upload or
commit a `.env` file. Render also supplies `PORT`. After saving environment
variables or commands, redeploy the service. `pnpm dev` is only for local
watch-mode development and should not be the Render Start Command.

The Vercel-compatible Hono entry is `src/index.ts`, which default-exports the
configured app. Local Node serving is isolated in `src/server.ts` and is used
by `pnpm dev` / `pnpm start`. This entry-point refactor alone does not make
Vercel deployment safe: the reconciliation lock, cooldown, and Trello rate
limiter are still process-local. Do not deploy the service to a horizontally
scaled/serverless setup until those global coordination requirements are
addressed or the deployment is otherwise constrained to one instance.

Local code verification uses synthetic fixtures and fake Trello/Telegram HTTP;
it does not read production data or send messages:

```sh
pnpm run typecheck
pnpm test
pnpm run build
```

`pnpm run verify:trello-read` is the separate, **read-only** board-test
compatibility probe. It checks board/list/result-card identity, paginated
`pluginData=true` card reads, archived-Paid discovery (including the
`getListCards(paidListId, "closed")` fallback when no archived Paid card is
returned by the board-card read), and all Paid card fields against resolved
board configuration. After
the archived fixture has been restored and P02 proof is recorded, P10 may run
the clean-board check as
`pnpm run verify:trello-read -- --allow-no-archived`. The optional flag does
not change the default archived-proof requirement. Trello calls are read-only;
CFG-RK uses a read-only POST to the Amazing Fields configuration service.
Both reconciliation and verification fail closed (upstream 502, returned by the
API as HTTP 503 `TRELLO_UPSTREAM_FAILURE`) if any returned card page omits,
nulls, or malforms embedded `pluginData`, or returns conflicting duplicate card
payloads; a present empty array `[]` continues through Paid card validation.
Output is redacted metadata and never contains field values or raw pluginData.

## Configuration check and logs

Before calling reconciliation, use the authenticated, read-only
`GET /v1/config-check` route:

```sh
curl -i \
  -H "Authorization: Bearer $RECONCILE_BUTTON_SECRET" \
  http://localhost:3000/v1/config-check
```

The route is protected by either the cron or button secret. It checks that the
process loaded the required environment, verifies Trello access and the
configured board/list/result-card targets, then reads and validates the
Amazing Fields board configuration. It does **not** update Trello or send
Telegram. A `200` with `"status":"ready"` means those checks passed. A `503`
returns safe check names/codes; `401` means the diagnostic request was not
authorized. Telegram is reported as `configured_not_tested`: the route only
checks that startup configuration was present and does not call Telegram or
prove that the token/chat is valid. If required variables are missing or
invalid, startup remains fail-fast; the server logs the configuration error
without printing values, and the route cannot run until startup succeeds.

`pnpm dev` uses Hono's built-in logger middleware with a sanitizing `PrintFunc`
and writes newline-delimited JSON logs to the terminal. Each request includes a
generated `requestId` (also returned as `X-Request-Id`), method, route, status
and duration. Reconciliation logs include only caller type, stage
(`trello_read`, `amazing_fields_config`, `paid_card_validation`,
`telegram_notification` or `result_card_write`), duration, outcome code,
upstream HTTP status when available, card/issue counts and notification status.
For invalid Paid data, logs include aggregated field/reason counts only (not
card identities or entered values); archived Paid is logged as a count.
Request rejections include a safe reason code, and Telegram failures include
the failure category, attempt count, and upstream HTTP status when available.
Authorization headers, query strings, request/response bodies, field values,
card URLs, pluginData and exception messages are not logged. Use the request ID
and safe error code to correlate a failure with its HTTP response.

Example diagnostic results:

```json
{"status":"ready","checks":[{"name":"environment","status":"passed"},{"name":"telegram_configuration","status":"configured_not_tested"},{"name":"trello_access_and_targets","status":"passed"},{"name":"amazing_fields_board_config","status":"passed"}]}
```

If a check fails, fix the indicated local configuration or Trello access and
call `GET /v1/config-check` again before `POST /v1/reconcile`.

Board configuration may use inline `CFG` or `CFG-RK`. The latter uses an
undocumented Amazing Fields service; its read key must never be logged. A
configuration failure stops reconciliation; safe log reasons distinguish an
invalid key, service failure, or incompatible schema. Resolve the cause and
retry the read-only check; do not fall back to stale configuration.

## HTTP API

Run behind HTTPS. `GET /health` returns `{"status":"ok"}` and performs no
Trello or Telegram I/O. `POST /v1/reconcile` accepts an empty body and a
`Bearer` secret in `Authorization`. The reconciliation POST body must be empty
or the empty JSON object `{}` (Trello Automation's default); do not send fields:

| Caller | Header value |
| --- | --- |
| Manual Trello button | `Bearer <RECONCILE_BUTTON_SECRET>` |
| Cron | `Bearer <RECONCILE_CRON_SECRET>` |

Do not send the caller type in a query parameter or request body. Cron, button,
and paid-trigger secrets must be distinct. The local update accepts:

| Query | Meaning |
| --- | --- |
| `start=MM-YYYY&end=MM-YYYY` | Optional pair, both inclusive. Equal months are allowed; neither may be in the future. If omitted, use the current Vietnam month through the actual run time. |
| `cmt_id=<id>` | Optional 24-character hexadecimal Trello action ID for an existing comment on the configured result card. If omitted, update the description. |

Unknown, duplicate, empty, malformed or unpaired parameters return `400` before
Trello I/O. For example, `POST /v1/reconcile?start=10-2026&end=10-2026`
updates the description with October's report. Add `cmt_id` to update only the
selected comment. Use an existing comment authored by the service token's
Trello account: the local implementation conservatively rejects other authors.
Retrieve the action `id` from Trello's card actions API, not the card URL or an
MCP ARI, using authenticated HTTPS and without putting credentials in URLs.
The service never creates a comment or falls back to the description on error.

A successful response follows a verified write and includes `month` (`MM-YYYY`
or a range), `start`, `end`, `asOf`, `totalCardCount`, `totalSpentVnd`,
`cashSpentVnd`, `bankTransferSpentVnd`, `noInvoiceCardCount`,
`noInvoiceSpentVnd`, `spentByExpenseType`, `updatedTarget`, and
`updatedCardUrl`; only comment mode includes `updatedCommentId`. The changed
`month` and display date formats are **breaking changes** for parsers.

When deploying the paid-trigger caller update, configure
`RECONCILE_PAID_TRIGGER_SECRET` in the host and update the Trello Automation
that fires on entry to `Paid` to use it. The paid-trigger caller bypasses the
manual button cooldown but shares the in-progress lock. Until that release and
header change are deployed, the current automation continues to use the button
caller and its 60-second cooldown. Do not manually press `Trigger Get Total`
for every card; check the result card's `Cập nhật` line.

| Status | Meaning |
| --- | --- |
| `400` | Invalid body/query or comment is not on the configured card |
| `401` | Missing or invalid authorization |
| `403` / `404` | Comment is not editable / not found |
| `409` | A reconciliation is already running or a checked source/target changed |
| `422` | Invalid Paid-card data or archived Paid card |
| `429` | Button success cooldown; includes `Retry-After` |
| `502` / `503` | Trello, Amazing Fields, Telegram, or service failure |

Request/authentication errors such as `400` and `401` do not send Telegram.
Telegram is reserved for invalid Paid-card data (`422`).

Only one run executes at a time in a process. A successful button run starts a
60-second cooldown at completion; failed runs do not. Cron bypasses the button
cooldown but not the in-progress lock. Lock and cooldown metadata are in RAM,
so a restart clears the cooldown. Run one service instance; multiple instances
do not share this state.

The service reads all cards associated with the configured Paid list, including
closed cards. An archived Paid card blocks publication and must be restored by
the board owner; the service never unarchives or changes it. A valid run
updates only the selected target's managed report, preserving other content.
The display contains the reporting month/range, date range, update time, card
count, total, cash, bank transfer, no-invoice count and spend, and category
breakdown. `NO_INVOICE` must be a native card label with that exact
case-sensitive name; flagged cards remain part of the total. Accounting owns
the label, and an unflagged card is not proof of an invoice. VND display
amounts use comma-separated thousands (for
example, `1,000,000 VND`); API amounts remain integer VND.
A field-data failure returns the complete
`issues` list and attempts one Telegram summary; the message may be shortened,
but the API issue list is not. A failed Telegram notification does not change
the original `422`.

All Paid cards are validated, including those outside the requested range.
Reports are recalculated from the current source, not locked snapshots. A
historical description is replaced by the next default run; comments are not
automatically refreshed. Trello has no proven atomic compare-and-swap, so a
race remains after the final re-read. The local comment guard is 16,384
characters; Trello's actual maximum has not been independently confirmed.

## Manual Trello workflow

Trello Free/Amazing Fields Free does not enforce these role checks. People
remain responsible for the workflow and its activity history:

| List | Required human action |
| --- | --- |
| `Draft` | Requester creates the card, assigns themselves, fills amount, expense type and payment method, adds purpose/supporting documents, and leaves payment date empty. |
| `Requesting` | Requester moves the card, adds the director as an assignee, and comments with an @mention requesting approval. |
| `Approved` | Director approves and moves the card, adds Accounting as an assignee, and comments with an @mention handing it over. Accounting checks the documentation, amount, category and payment method before paying. |
| `Paid` | Accounting enters the actual payment date **and time** before moving the card, confirms the saved value, then comments with payment confirmation/date/method. Keep Paid cards in Paid; never archive, discard or delete them. |
| `Discard` | Only unpaid cards may be discarded. Comment the cancellation reason and mention relevant people before archiving. Reused requests return to Draft/Requesting and go through approval again. |

Comment every list move, including reversals. Comments and assignments are audit
and reminder mechanisms, not accounting inputs or proof that the API can
enforce role permissions.

For click-by-click board instructions, Power-Up authorization, correct ticket
creation, labels, and the update triggers, see the
[AP Process board user guide](docs/ap-process-board-user-guide.md).

## Operations and rollback

- Cron schedule: 19:00 `Asia/Ho_Chi_Minh` daily (12:00 UTC). Keep credentials in
  protected headers/environment, never in URLs or cron request bodies.
- Monitor non-2xx responses and configure the cron provider's HTTP-failure
  alert. Restrict access to responses/logs containing card links and issue
  details.
- For invalid data, open the linked card and ask the responsible requester or
  Accounting to correct it. Only Accounting enters the actual payment date.
- To roll back, disable cron and Trello Automation first, then stop the
  service. Do not delete or change Paid cards. Treat an old/incorrect summary as
  untrusted until a complete successful reconciliation updates it.

## Gates before live testing or production

Mock tests and read-only probes do not establish:

- Accounting/consumer acceptance of the changed schema, label convention and
  report format, or end-to-end reconciliation on the test host. A synthetic
  same-author comment JSON update was verified on the test board; other-author
  permissions and the actual Trello comment length limit remain unverified.
- Evidence that the currently used HTTPS host runs one instance and has a
  request deadline sufficient for the actual Paid-card count.
- Authenticated button/cron behavior, real host/cron duration at the expected
  Paid-card count, and the cron provider's HTTP-failure alert.
- Operator access to the full issue list when Telegram truncates its summary.
- Any outstanding evidence for G01–G05/G07; owner decisions for G06/G08/A05
  and the reported G09 UI observation are recorded in `docs/plan.md`.

The owner reports that the local result-card display and human
workflow/accounting checks look good, and that the production manual button,
move-to-Paid trigger, and daily cron are active. An idle host may take about
50–60 seconds to cold-start; allow up to 3 minutes before reporting a missing
update. The shared screenshot is not stored here because it contains financial
data. Do not add, edit, archive, or delete Paid source cards for testing; do not
change production triggers or send extra Telegram alerts without separate
approval.

Remaining system-acceptance evidence is tracked in `docs/plan.md`; do not treat
owner-reported trigger status as proof of every host, alert, timing, or rollback
check. If read-only preflight finds an archived Paid card, stop and ask the board
owner to restore the fixture; the service never changes its status. Never
archive or delete a Paid card for test cleanup.
