# Knowledge Ghost — Vision, MVP & Architecture (v0.1)

## TL;DR

**Knowledge Ghost** is a workplace memory layer. It quietly watches work signals (starting with Slack), detects and captures high‑value insights using configurable transformers, stores them per tenant/user in Postgres and a vector DB, and makes them instantly retrievable via conversational search with source citations. Outcome: **no more knowledge loss**, **no more silos**, and **faster onboarding/recall** for any project.

---

## Product Principles

* **Consent & Control by design**: explicit org‑level opt‑in, scoped access, channel allowlists, and personal redaction controls.
* **Quote‑first truth**: always link back to source messages/files; generated text is never a substitute for the original.
* **Insight‑centric**: we save *decisions, how‑tos, status, rationale*, not indiscriminate logs.
* **Low‑friction UX**: zero-config defaults, one‑tap capture (emoji/shortcut), great search, and daily/weekly digests.
* **Auditable & safe**: immutable provenance, audit logs, PII/secrets detection, retention rules.

---

## MVP Scope (Phase 0 → 1)

1. **Slack ingest (read‑only)**: public + selected private channels; threads, files metadata, links.
2. **Transformer engine (rules + LLM)**: ships with a small library of stock transformers (below).
3. **Insight store**: normalized Postgres records + embedding metadata in Chroma.
4. **Conversational recall**: Slack slash commands + simple web console; source citations back to Slack.
5. **Admin guardrails**: workspace install, channel allowlist, retention window, “ghost” emoji opt‑in capture, audit log.
6. **Daily digest**: per‑user/project summary of newly captured insights.

Non‑goals (MVP): cross‑workspace federation, complex approvals, full doc search outside Slack (add later: Google Drive, Notion, GitHub, Jira).

---

## Core Concepts & Objects

* **Tenant**: a company/workspace boundary.
* **User**: Slack user mapped to tenant; auth via Slack OAuth.
* **Source**: where data came from (Slack channel/thread/file).
* **Event**: raw unit (message, file share, reaction, join/leave) used for derivation.
* **Insight**: structured capture (decision, how‑to, action, status, definition, dependency, Q\&A, meeting summary, incident note, design rationale).
* **Transformer**: configuration that decides *what to capture* and *how to structure it*.
* **Citation**: reference to original events/files/URLs with timestamps and message IDs.

---

## Data Model (initial)

> Store vectors in Chroma; store metadata + relationships in Postgres. Keep raw message text for provenance and rebuild.

```prisma
// Prisma-style sketch (adapt to your stack)
model Tenant {
  id            String   @id @default(cuid())
  name          String
  slackTeamId   String   @unique
  createdAt     DateTime @default(now())
  users         User[]
  transformers  Transformer[]
  channels      Channel[]
  insights      Insight[]
}

model User {
  id           String   @id @default(cuid())
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id])
  slackUserId  String   @unique
  email        String?
  displayName  String?
  role         String   // admin | member
  createdAt    DateTime @default(now())
}

model Channel {
  id           String   @id @default(cuid())
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id])
  slackChannelId String @unique
  name         String
  isPrivate    Boolean  @default(false)
}

model Event {
  id            String   @id @default(cuid())
  tenantId      String
  tenant        Tenant   @relation(fields: [tenantId], references: [id])
  sourceType    String   // slack.message | slack.file | slack.reaction
  sourceId      String   // slack ts/id
  channelId     String?
  channel       Channel? @relation(fields: [channelId], references: [id])
  authorSlackId String?
  text          String?
  raw           Json
  ts            DateTime
  createdAt     DateTime @default(now())
}

model Insight {
  id           String   @id @default(cuid())
  tenantId     String
  tenant       Tenant   @relation(fields: [tenantId], references: [id])
  kind         String   // decision | howto | action | status | rationale | incident | faq
  title        String
  body         String   // normalized, concise; quote-first where possible
  tags         String[]
  entities     Json?    // projects, services, owners
  confidence   Float    @default(0.8)
  createdBy    String?  // slack user id if derived from a person
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  // embedding pointers
  vectorId     String?  // id in Chroma
}

model Citation {
  id         String   @id @default(cuid())
  insightId  String
  insight    Insight  @relation(fields: [insightId], references: [id])
  eventId    String
  event      Event    @relation(fields: [eventId], references: [id])
  quote      String?
}

model Transformer {
  id         String   @id @default(cuid())
  tenantId   String
  tenant     Tenant   @relation(fields: [tenantId], references: [id])
  name       String
  enabled    Boolean  @default(true)
  priority   Int      @default(100)
  config     Json     // see DSL below
  createdAt  DateTime @default(now())
}

model AuditLog {
  id         String   @id @default(cuid())
  tenantId   String
  actorId    String?
  action     String
  details    Json?
  at         DateTime @default(now())
}
```

Chroma collection metadata example:

```json
{
  "collection": "insights",
  "metadata": {
    "tenantId": "t_123",
    "kind": "decision",
    "channelId": "C045...",
    "source": "slack",
    "ts": "2025-09-13T17:20:00Z",
    "tags": ["release-notes", "infra"],
    "entities": {"service": "billing-api"}
  }
}
```

---

## Transformer Engine

**Goal:** Decide *what* to capture and produce a structured, minimal record.

Building blocks:

* **Triggers**: keyword/regex matchers, emoji reactions (e.g., 👻), time‑window aggregations (thread windows), role‑based (messages by owners/leads), or LLM classifier labels.
* **Extractors**: LLM-driven schema filling (JSON MODE), lightweight rules, NER for entities (service names, Jira keys, repo names), URL unrollers.
* **Validators**: confidence thresholds, *quote coverage* (percent content sourced from direct quotes), dedupe via MinHash/SimHash.
* **Actions**: persist insight, link citations, notify channel/user, add tags, schedule review.

### Stock Transformer Library (MVP)

1. **Decision Capture** — “We decided…”, “Let’s go with…”, ADR‑like.
2. **How‑To/Runbook** — imperative verb phrases + successful thread outcome.
3. **Action Items** — "@name can you … by Friday?"
4. **Incident Timeline** — detect outage/SEV chatter, build timeline.
5. **Meeting Summary** — summarize long thread with agenda/outcomes.
6. **FAQ Candidate** — repeated Q\&A patterns across channels.
7. **Design Rationale** — “Why did we choose X over Y?”
8. **Status Update** — weekly updates, standup patterns.
9. **Dependencies & Risks** — “Blocked by…”, “needs approval from…”.
10. **Glossary/Definition** — acronyms and internal terms explained once.

### Transformer Config (DSL sketch)

```json
{
  "name": "Decision Capture",
  "triggers": {
    "channels": {"allow": ["C*"], "deny": ["C‑random"]},
    "emoji": ["👻", "📌"],
    "classifier": {"label": "DECISION", "minScore": 0.75},
    "window": {"type": "thread", "maxAgeMinutes": 240}
  },
  "extract": {
    "schema": {
      "kind": "decision",
      "fields": ["title", "body", "tags", "entities", "owners"]
    },
    "quotePreference": "high",
    "normalize": ["strip_urls", "collapse_whitespace"]
  },
  "validate": {
    "minQuoteCoverage": 0.5,
    "dedupe": {"method": "simhash", "threshold": 0.92}
  },
  "onSave": {"notify": {"channel": "same-thread", "template": "ghost_captured"}}
}
```

---

## Pipelines & Flows

### 1) Capture Pipeline (event → insight)

```mermaid
flowchart LR
  A[Slack Event: message/thread/file] --> B[Pre-filter: channel allowlist, size limits]
  B --> C[Enrich: thread context, link unfurl, user roles]
  C --> D[Classify: rule + LLM labels]
  D -->|triggered| E[Extract to schema]
  E --> F[Validate: quotes, dedupe, confidence]
  F --> G[Persist: Postgres + Chroma]
  G --> H[Notify: thread reply / App Home / digest]
```

### 2) Query Pipeline (question → answer)

```mermaid
flowchart LR
  Q[User query (/ghost find ...)] --> A1[Intent: recall vs search vs create]
  A1 --> R1[Retriever: Insights-first]
  R1 --> R2[Backfill: raw Slack chunks if needed]
  R2 --> J[Judger: faithfulness guard]
  J --> S[Compose answer with citations]
  S --> U[Deliver in Slack + link to source]
```

### 3) Digest Pipeline (daily/weekly)

* Filter new insights per user’s channels/projects.
* Group by project/entity → short bullets with source links.
* Deliver to App Home + optional channel summary.

---

## Slack Integration (MVP)

* **Install & OAuth**: workspace-level; map team/user IDs to Tenant/User.
* **Scopes (indicative)**: `channels:history`, `groups:history`, `im:history` (optional), `mpim:history`, `reactions:read`, `users:read`, `chat:write`, `commands`, `files:read`.
* **Events**: `message.channels`, `message.groups`, `reaction_added`, `app_mention`, `link_shared`, `file_shared`.
* **App Home**: personal inbox of captured insights, filters, toggle transformers.
* **Shortcuts**: message shortcut “Save as Insight”, global “Find with Ghost”.
* **Slash Commands**: `/ghost capture`, `/ghost find <query>`, `/ghost settings`, `/ghost help`.
* **Signals**: 👻 reaction forces capture; 📌 suggests “how‑to”.

> Note: Respect channel privacy. For private channels/DMs require explicit add and show banners explaining scope. Support *personal mode* (user-only vault) vs *org mode* (shared by default with channel-level ACL mirroring Slack membership at capture time).

---

## Security, Privacy & Governance

* **Multi-tenancy**: hard tenant isolation at DB level; separate Chroma collections per tenant.
* **Access control**: insight ACL mirrors Slack visibility at capture time; admins can broaden via review workflow.
* **Encryption**: at rest (DB & Chroma); keys per tenant; optional BYOK/KMS.
* **Secrets/PII guard**: detectors pre‑persist; redact or store hashed placeholders; per‑transformer redaction rules.
* **Retention**: default 365 days (configurable); legal hold override; user‑initiated purge with audit trail.
* **Audit**: who viewed/edited/exported insights, transformer changes, data exports.
* **Compliance path**: SOC 2 roadmap, DPA templates, DPIA guidance.

---

## RAG, Answering & Quality

* **Indexing**: embed *insights* and optionally *quotable spans* from source messages.
* **Retrieval tiers**: (1) insights collection, (2) raw slack spans (for coverage), (3) external docs (future connectors).
* **Generation**: instruction-tuned models with *quote-first* prompting; max 2–3 cited items; discourage invention.
* **Faithfulness**: verifier model on composed answer; thresholded to include only supported claims.
* **Dedup/rot control**: periodic consolidation of near-duplicates; mark superseded insights.

**Evaluation (MVP)**

* Capture precision/recall across labeled seed channels.
* Answer faithfulness score (manual audits + LLM grader constrained to quotes).
* Coverage: # of projects with at least N insights/week.
* Time‑to‑first‑answer for new user setup.

---

## Observability & Cost Controls

* **Telemetry**: OpenTelemetry traces for ingest/classify/extract/save; per-tenant budgets and rate limits.
* **LLM routing**: small models for classify, larger for extract when needed; batch windows for busy threads.
* **Backpressure**: queue spikes, sample low-signal chatter, prioritize tagged/emoji messages.
* **Dashboards**: capture volume, top transformers, dedupe ratio, spend per tenant.

---

## Admin & End‑User UX

**Admin Console (web)**

* Install Slack; choose channels; toggle transformers; retention; redaction rules; exports; audit log.

**User UX (Slack)**

* App Home: My insights, filters (project, kind, tag), quick search.
* Message shortcut: Save as → choose type/tags if needed.
* Slash recall: `/ghost find how to restart billing-api` → answer + citations.

---

## Risks & Mitigations

* **Over‑capture (noise)** → conservative defaults, emoji opt‑in, review queue, dedupe.
* **Privacy concerns** → transparent scopes, private-mode vault, redaction previews.
* **Hallucinations** → quote-first answers, verifier gate, “show sources only” option.
* **Slack scope friction** → minimal scopes at MVP; expand only with clear value.

---

## Open Questions

* Should DMs be in-scope for *personal mode* by default? (Probably opt-in.)
* How do we mirror Slack ACLs over time (membership changes vs historical access)?
* Do we allow per‑insight “publish to team knowledge base” with review?
* How to treat edits/deletes of source messages (tombstones vs update insight)?

---

## Roadmap (Sketch)

1. **P0**: Slack ingest → Decision/How‑to/Action transformers → Search & citations → Daily digest → Admin basics.
2. **P1**: Incident timeline + Status/FAQ transformers; Review queue; Personal vault.
3. **P2**: New connectors (GitHub/Jira/Drive/Notion); Cross‑source linking; Project knowledge pages.

---

## Seed Tasks (Concrete Next Steps)

* Create Slack app (socket mode), minimal scopes, App Home tab shell.
* Set up Postgres schema + Chroma tenancy; write ingestion workers.
* Implement emoji‑forced capture + message shortcut modal.
* Build Decision & How‑to transformers end‑to‑end with eval harness.
* Ship `/ghost find` with insights‑first retrieval and citations.
* Add daily digest job + Admin toggles for transformers/retention.
