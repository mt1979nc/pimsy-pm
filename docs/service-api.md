# PATH service API

Scoped access for Grok Bot. The raw key is never stored in the app, the repo, or this document. App Service stores only the sha256 hash.

This is not the read-only database login. That login is `scripts/db/create-readonly-role.sql`.

## Environment

| Name | Where | Value |
|---|---|---|
| `PATH_SERVICE_KEY_HASH` | App Service configuration, and optionally `pathServiceKeyHash` in a Bicep deploy | 64-character sha256 hex of the raw key |

No other env var is required. The audit actor is `service:grok-bot`.

A Bicep deploy passes `pathServiceKeyHash`. The committed parameter is empty. An empty value on a later infrastructure deploy clears a hash that was set in the portal. Set the hash again after that deploy, or pass the same hash as a parameter without committing it.

## Generate a key and its hash

On your machine:

```bash
KEY="$(openssl rand -base64 32)"
HASH="$(printf '%s' "$KEY" | openssl dgst -sha256 -hex | awk '{print $NF}')"
printf '%s\n' "$HASH"
```

`KEY` is the secret you give Grok Bot out of band. `HASH` is what you set on the Web App. Do not commit either value, and do not put the raw key in a log or a pull request.

```bash
az webapp config appsettings set \
  --name pimsy-app \
  --resource-group <resource-group> \
  --settings PATH_SERVICE_KEY_HASH="$HASH"
```

Restart is not required for a Node process that reads `process.env` on each request. If the running container cached the environment at boot, restart the Web App from the portal after saving the setting.

## Authentication

Send the raw key on every request, either:

```
Authorization: Bearer <raw key>
```

or:

```
X-Path-Service-Key: <raw key>
```

The server hashes the presented key and compares it to `PATH_SERVICE_KEY_HASH` in constant time. A missing hash, a missing key, or a mismatch on a service route is **401**. A matching key on any route that is not in the list below is **403**. Cron secrets, the Prism read key, and signed-in sessions do not grant these routes. The service key does not grant cron, auth, users, roles, settings, or deletes.

## Allowed endpoints

Base URL: `https://pimsy-app.azurewebsites.net`

Ids are the PATH id (letters and digits). Dates are `YYYY-MM-DD`.

### GET /api/service/analytics

Purpose: analysis totals for completed implementations (forecast accuracy, on-time by owner, complexity, and era, plus slip attribution). Sites flagged out of analytics are already excluded by those totals. `completed` lists the underlying rows.

Body: none.

### GET /api/service/sites

### GET /api/service/roster

### GET /api/service/engagements

Purpose: the same read, three paths. Active implementation engagements (not archived, not cancelled), with roster fields: acronym, status, health, phase, customer, leads, splits, scope, go-live dates, contract, ARR, and net slip days.

Body: none.

### GET /api/service/sites/:id

Purpose: one site, including the customer profile fields the patch route can change, plus the latest 50 slips.

Body: none.

### PATCH /api/service/sites/:id

Purpose: update site fields. Unknown fields are rejected. This cannot archive a site, assign roles, or change a user.

Body (send only the fields to change):

```json
{
  "name": "North Clinic",
  "practiceType": "Outpatient",
  "website": "https://example.com",
  "phone": "555-0100",
  "city": "Austin",
  "state": "TX",
  "priorSystem": "Legacy",
  "seatCount": 12,
  "logoUrl": "https://example.com/logo.png",
  "status": "ONBOARDING",
  "acronym": "NORTH",
  "hubspotDealUrl": "https://app.hubspot.com/contacts/1/deal/2",
  "contractDate": "2026-12-01",
  "expectedArr": "32400",
  "capacityHandoffOn": "2026-12-20",
  "health": "GREEN",
  "currentPhase": "discovery",
  "aboutNotes": "Kickoff done.",
  "description": "Outpatient implementation.",
  "prismNote": null
}
```

`status` is `PROSPECT`, `ONBOARDING`, `LIVE`, `AT_RISK`, or `CHURNED`. `health` is `GREEN`, `YELLOW`, or `RED`. `seatCount` is an integer or null. Dates are `YYYY-MM-DD` or null. A logo URL clears an uploaded logo file reference. Empty strings clear optional text.

Response includes `changedFields` and the site. A write adds an audit row with `actor` `service:grok-bot`, the route, the customer or project id, and those fields.

### GET /api/service/slips

Purpose: slips on sites that are not archived, newest first, up to 500.

Query: `projectId` optional.

Body: none.

### POST /api/service/slips

Purpose: record a go-live slip. Weekends snap the same way as Record slip in the app. The date moves unless `approveGoLive` is false. The service key may record that move. It does not change the director rule for people in the UI. A slip cannot be deleted through this API.

Body:

```json
{
  "projectId": "<site id>",
  "targetGoLiveDate": "2026-12-18",
  "slipDays": 5,
  "cause": "CUSTOMER",
  "note": "Waiting on the payer list.",
  "approveGoLive": true
}
```

`targetGoLiveDate` or `slipDays` is required. `slipDays` wins when both are sent. `cause` is `CUSTOMER`, `PIMSY`, or null. `approveGoLive` defaults to true.

### PATCH /api/service/slips/:id

Purpose: change the cause or the note on an existing slip. Dates and day counts stay as they are. There is no delete.

Body:

```json
{ "cause": "PIMSY", "note": "Corrected after the call." }
```

### GET /api/service/comments

Purpose: comments on one task, oldest first, up to 200. Author email is not included.

Query: `taskId` required.

### POST /api/service/comments

Purpose: add a comment as `service:grok-bot`. It does not send email or an in-app notification. Default visibility is `INTERNAL`. `SHARED` is visible on the customer portal when the task itself is shared. An internal task forces `INTERNAL`.

Body:

```json
{
  "taskId": "<task id>",
  "body": "Payer list is in the shared folder.",
  "visibility": "INTERNAL"
}
```

### PATCH /api/service/comments/:id

Purpose: edit the body or visibility of a comment this service key wrote. A person's comment returns 403. There is no delete.

Body:

```json
{ "body": "Updated note.", "visibility": "INTERNAL" }
```

## Audit

Every service-key request that changes data writes `audit_log` through the existing audit helper. `actor_id` is null because the actor is not a user. `metadata` includes:

- `actor`: `service:grok-bot`
- `route`: method and path
- `changedFields`: the fields that changed
- the entity id on the audit row (`entity_id`)

## Not allowed

Any other method or path, including deletes, user and role changes, settings, auth, cron, file upload, and the Prism snapshot. A matching service key on those routes is **403**.
