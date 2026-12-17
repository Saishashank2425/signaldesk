# SignalDesk

[![SignalDesk checks](https://github.com/Saishashank2425/signaldesk/actions/workflows/checks.yml/badge.svg)](https://github.com/Saishashank2425/signaldesk/actions/workflows/checks.yml)

When a service breaks, the original report and the eventual fix can get buried in chat. SignalDesk keeps both on a single incident card. This small MERN app uses one MongoDB collection and three HTTP routes.

[Read the code walkthrough](docs/learn.md) · [See the API tests](tests/incidents.test.js)

![Incident board showing an open checkout issue, a search investigation and a resolved email issue](docs/board.png)

## Run locally

Use Node.js 22.12+ or Node.js 24, npm and a running MongoDB server. The default database is `mongodb://127.0.0.1:27017/signaldesk`. To use Atlas, copy `.env.example` to `.env` and set MONGODB_URI to a dedicated SignalDesk database. Keep credentials out of Git.

```sh
git clone https://github.com/Saishashank2425/signaldesk.git
cd signaldesk
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4100. Rebuild after frontend edits and restart Node after backend edits. Express serves both the built frontend and the API.

## One-minute demo

1. The board starts empty. Report **Checkout requests timing out** for **Payments API** with **High** priority.
2. Click **Start investigation**. Watch the counts change and filter by Investigating.
3. Enter **Restarted the worker and verified checkout** as the fix. Click **Resolve incident**.
4. Refresh the page. The resolved incident and its fix persist in MongoDB.

## Architecture

```mermaid
flowchart LR
  UI["React board"] <-->|"HTTP + JSON"| API["Express on Node.js"]
  API <-->|"Mongoose"| DB[("MongoDB incidents")]
  Rules["Shared status and priority rules"] --> UI
  Rules --> API
```

| Route | Purpose |
| --- | --- |
| GET /api/incidents | Return the newest reports first |
| POST /api/incidents | Validate title, service and priority, then create an open incident |
| PATCH /api/incidents/:id | Advance one stage and require a fix when resolving |

The server enforces **Open → Investigating → Resolved**. The browser computes counts and filters from the returned records. Resolved incidents remain available as a reference.

## Testing

Run `npm test` with local MongoDB on port 27017. Tests always use the separate local database `signaldesk_test`, even when the application uses Atlas. Supertest sends requests to Express, and the suite removes the records it created. GitHub Actions starts its own MongoDB container, runs the tests and builds the UI.

## Scope and assistance

This is a local learning project. It has no authentication, automatic monitoring, pagination or live updates between browsers. Use fictional data and keep the server on loopback.

OpenAI Codex generated this implementation, tests and documentation. No Code0 activities are claimed for SignalDesk.
