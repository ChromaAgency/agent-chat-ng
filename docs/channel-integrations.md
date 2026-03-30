# Channel Integrations: Web + WhatsApp Embedded Signup

This document reflects the contracts currently wired in frontend.

## 1. Create/Get Channel (admin app)

- `POST /api/chat/channels/`
- `GET /api/chat/channels/:id/`
- Request body:

```json
{
  "name": "Website Support",
  "channel_type": "public",
  "channel_integration": "web",
  "external_id": "",
  "description": "Website chat channel",
  "agent": 12,
  "access_token": "",
  "web_config": {
    "allowed_domains": ["example.com", "app.example.com"]
  }
}
```

Response fields relevantes para frontend web:
- `access_token`
- `web_embed_snippet`

## 2. Web Chat Runtime Init (public endpoint, no auth)

- `POST /api/chat/channels/web`
- Request body:

```json
{
  "access_token": "CHANNEL_EMBED_KEY",
  "visitor_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

- Response body:

```json
{
  "thread_id": "42",
  "participant_id": "17",
  "token": "xK9mP2qR..."
}
```

Notes:
- `token` is a visitor session token (7 days), used in WebSocket querystring.
- Do not use `access_token` on WebSocket URL.

## 3. WebSocket for Web Channel

- `wss://YOUR_SERVER/ws/chat/{thread_id}/?token={token}`

Server status event on successful connection:

```json
{
  "type": "status",
  "message": "Connected to server"
}
```

Rejection codes:
- `4001`: missing token and unauthenticated session.
- `4003`: invalid or expired token.

## 4. Install snippet para sitio web

Fuente principal (recomendada):
- `web_embed_snippet` dentro de la respuesta del canal (`POST/GET /api/chat/channels/...`)

Opcional legacy/fallback:
- `GET /api/chat/channels/:id/web-snippet/`

Accepted response fields:
- `snippet`
- `javascript_snippet`
- `embed_code`

Si backend no devuelve `web_embed_snippet` ni endpoint de snippet usable, frontend genera un fallback snippet que:
- define `window.QuantumChatConfig`
- setea `accessToken`, `apiBaseUrl` e `initEndpoint = /api/chat/channels/web`
- carga el script del widget desde CDN placeholder.

## 5. WhatsApp Embedded Signup (partial frontend wiring)

### Start signup

- `POST /api/channels/whatsapp/embedded-signup/start/`
- Request body:

```json
{
  "channel_id": "channel-uuid"
}
```

- Response body:

```json
{
  "authorization_url": "https://www.facebook.com/...",
  "state": "opaque-state"
}
```

### Complete signup

- `POST /api/channels/whatsapp/embedded-signup/complete/`
- Request body:

```json
{
  "code": "authorization-code",
  "state": "opaque-state",
  "channel_id": "channel-uuid"
}
```

- Response body:

```json
{
  "status": "connected",
  "channel_id": "channel-uuid",
  "external_id": "waba_or_phone_ref",
  "business_account_id": "1234567890",
  "phone_number_id": "1098765432"
}
```

Frontend callback route wired:
- `/whatsapp/embedded-signup/callback`

Flow notes:
- Channels form stores pending signup context in `sessionStorage`.
- Callback page calls complete endpoint, then sends `postMessage` to opener with:
  - `type: qc_whatsapp_signup_complete`
  - `success`, `channelId`, `message`, `status`
- Parent form listens for this message and refreshes the channel state.

## Security notes

- Keep all Meta token exchange logic in backend.
- Do not return long-lived secrets to frontend.
- Validate `state` server-side for the embedded signup callback flow.
- `access_token` (embed key) is only for init request to `/api/chat/channels/web`.
- Visitor runtime token returned by backend is used for WebSocket auth.
