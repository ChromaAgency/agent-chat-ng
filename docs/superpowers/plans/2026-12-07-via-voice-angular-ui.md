# VIA Voice → agent-chat-ng UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Voice Studio UX in Angular: Stitch designs → agent voice editor, LiveKit test tab, conversations, webhooks/API keys — against Django `/api/voice`.

**Architecture:** Voice is a section of the existing agent editor, not a separate product. Stitch project **Quantum Agents** supplies screens; Angular implements them with existing auth interceptor and design tokens already in the app.

**Tech Stack:** Angular 21, Signals, LiveKit client, Stitch MCP, Zod forms where the app already uses them

**Spec:** `quantum_agents/docs/superpowers/specs/2026-12-07-via-voice-into-quantum-design.md` (pointer in this repo under `docs/superpowers/specs/`)  
**Depends on:** Backend plan (APIs up) + worker plan (for real Probar audio; UI can mock token response earlier)  
**Stitch:** `projects/10407261642780823104` title Quantum Agents

## Global Constraints

- Reuse Quantum Agents Stitch theme (Space Grotesk / Manrope / navy+teal) — do not import Numeral8 VIA `tokens.css`.
- No fabricated API data: empty/disabled states when fields missing.
- Auth via existing `AuthService` + interceptor; no VIA JWT.
- Copy UI in español rioplatense (voseo) for voice surfaces.
- Browser verification with Cursor internal browser before done.
- Do not ping the user until automated checks + browser checklist pass, or hard blocker (missing mic permission / provider keys) is recorded once in the plan checklist output.

## File map

| Path | Responsibility |
|---|---|
| `src/app/core/services/voice.service.ts` | HTTP client for `/api/voice` |
| `src/app/models/voice.types.ts` | Types mirroring API |
| `src/app/features/agents/voice/*` | Editor tabs + enable voice |
| `src/app/features/voice-conversations/*` | List + drawer |
| `src/app/features/voice-settings/*` | Webhooks + API keys |
| `src/app/app.routes.ts` | Routes |
| `src/environments/*` | `livekit` URL if needed |

---

### Task 1: Stitch screens for voice surfaces

**Files:** Stitch only (no Angular yet). Use Stitch MCP `generate_screen_from_text` / `edit_screens` on project `10407261642780823104`.

**Screens to generate (desktop):**
1. Agent Voice — overlay + TTS/STT settings
2. Agent Voice — Test (Probar) with transcript pane
3. Voice conversations list + detail drawer
4. Webhooks / API keys settings

- [ ] **Step 1: List existing screens** via Stitch `list_screens` on Quantum Agents project

- [ ] **Step 2: Generate missing screens** with prompts that reference existing design system (navy primary `#0b1f3a`, teal secondary, Manrope body). Each screen: one job, no card soup in hero areas; fit dashboard-app patterns already in the project.

- [ ] **Step 3: Download screenshots** for reference into `docs/superpowers/stitch-refs/` (png) if download tool available

- [ ] **Step 4: Commit refs + note screen IDs in this plan’s checklist notes** (agent-chat-ng repo)

```bash
git add docs/superpowers
git commit -m "$(cat <<'EOF'
docs(voice): add Stitch screen refs for voice studio

EOF
)"
```

---

### Task 2: Voice API types + service

**Files:**
- Create: `src/app/models/voice.types.ts`, `src/app/core/services/voice.service.ts`
- Test: `src/app/core/services/voice.service.spec.ts` (HttpClientTestingModule / `HttpTestingController`)

**Interfaces:**
- `enableVoice(agentId: number): Observable<AgentChannelConfig>`
- `getVoiceConfig(agentId: number)`, `patchDraft(agentId, body)`, `publish(agentId, summary)`
- `listVersions`, `restoreVersion`
- `startWebTest(agentId): Observable<WebTestSession>` with `{conversationId, serverUrl, token, roomName}`
- `listConversations()`, `getConversation(id)`
- `listWebhooks`, CRUD; `createApiKey`

Base URL: `environment.apiUrl + '/voice'` (confirm existing `apiUrl` ends without trailing path conflict — today agents use `/api/agents`; voice must hit `/api/voice`).

- [ ] **Step 1: Failing unit test** — `patchDraft` sends PATCH to correct URL

- [ ] **Step 2–4: Implement types+service; green**

- [ ] **Step 5: Commit** `feat(voice): Angular VoiceService and types`

---

### Task 3: Agent editor — Voice section shell

**Files:**
- Modify: agent page/layout/sidebar to add **Voz** nav
- Create: `features/agents/voice/voice-shell.component.ts` with child tabs
- Modify: `app.routes.ts` — e.g. `agents/:id/voice`, `.../voice/test`, etc.

- [ ] **Step 1: Route smoke** — navigate to voice shell renders title and tab links (component test or route test)

- [ ] **Step 2: Implement enable-voice CTA calling `enableVoice` when config 404**

- [ ] **Step 3: Match Stitch layout structure (sidebar tabs)**

- [ ] **Step 4: Commit** `feat(voice): agent voice section shell and routes`

---

### Task 4: Draft tabs — Agente overlay, Voz, Herramientas, Flujo, Análisis, Avanzado

**Files:** under `features/agents/voice/tabs/*.ts`

- [ ] **Step 1: Each tab binds to draft fields; save calls `patchDraft`**

- [ ] **Step 2: Publish bar calls `publish`; versions tab lists + restore**

- [ ] **Step 3: Tools/Flow editors: minimal list+modal sufficient for VIA parity (JSON-backed arrays). Prefer simple forms over a full diagram library unless Stitch mandates a canvas — if canvas needed, use light SVG/list handoff editor.

- [ ] **Step 4: Commit** `feat(voice): draft editor tabs publish and versions`

---

### Task 5: Probar tab — LiveKit browser session

**Files:**
- Create: `features/agents/voice/tabs/voice-test.component.ts`
- Dependency: `livekit-client` in `package.json`

**Flow:**
1. User clicks Probar → `startWebTest`
2. Connect room with token; publish mic
3. Show connection state + transcript list updated if events polled or WS later (v1: poll conversation detail every N seconds during call)

- [ ] **Step 1: Component test** with mocked `VoiceService` + mocked LiveKit Room

- [ ] **Step 2: Implement; handle missing mic / token errors with clear toast**

- [ ] **Step 3: Commit** `feat(voice): LiveKit browser test tab`

---

### Task 6: Conversations + webhooks + API keys pages

**Files:**
- `features/voice-conversations/*`
- `features/voice-settings/*`
- Routes under `/app/voice/conversations`, `/app/voice/webhooks`, `/app/voice/api-keys`

- [ ] **Step 1: List + detail drawer** (messages timeline)

- [ ] **Step 2: Webhooks CRUD + API key create shows secret once**

- [ ] **Step 3: Commit** `feat(voice): conversations webhooks and API keys UI`

---

### Task 7: Browser verification checklist (mandatory)

Use Cursor browser tools against local `ng serve` + Django.

Checklist:
1. Login works
2. Open agent → Voz → enable
3. Edit overlay + voice settings → save
4. Publish
5. Probar: session endpoint returns token (LiveKit connect if keys present)
6. Conversations page loads
7. Webhooks/API keys pages load

- [ ] **Step 1: Run through checklist; fix failures**

- [ ] **Step 2: Record result in commit message or `docs/superpowers/plans/voice-ui-browser-check.md`**

- [ ] **Step 3: Commit** `test(voice): browser checklist for voice UI`

**Exit gate for Plan 3:** unit tests for VoiceService + critical components pass; browser checklist documented green or blocked only on missing external keys.
