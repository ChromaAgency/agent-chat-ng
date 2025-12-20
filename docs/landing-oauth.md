# Landing Page & OAuth Authentication

## Overview

This project now includes a beautiful landing page with OAuth authentication integration.

## Features

### Landing Page (`/`)
- Modern, responsive design with gradient backgrounds
- Feature highlights:
  - Smart Agents
  - Multi-Channel support
  - Lightning Fast performance
  - Enterprise Security
  - Team Collaboration
- Call-to-action buttons that redirect to OAuth login
- Professional footer

### OAuth Flow

1. **Landing Page** → User clicks "Sign In" or "Get Started Free"
2. **OAuth Redirect** → User is redirected to `${API_URL}/oauth/login`
3. **OAuth Provider** → User authenticates with the OAuth provider
4. **Callback** → OAuth provider redirects to `/oauth/callback`
5. **Process** → Callback component verifies authentication and sets cookies
6. **Dashboard** → User is redirected to `/app/dashboard`

## Routes

```typescript
/ → Landing page (public)
/oauth/callback → OAuth callback handler (public)
/app → Protected app routes (requires authentication)
  /app/dashboard
  /app/agents
  /app/channels
  /app/chats
```

## Configuration

### Environment Variables

Update your environment files with the OAuth configuration:

**`src/environments/environment.ts`** (Development)
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000', // Your backend API URL
};
```

**`src/environments/environment.prod.ts`** (Production)
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.yourdomain.com', // Your production API URL
};
```

### Backend OAuth Endpoints

Your backend should implement these endpoints:

- `GET /oauth/login` - Initiates OAuth flow
- `POST /oauth/callback` - Handles OAuth provider callback
- `POST /oauth/refresh_token` - Refreshes access token

### Expected Cookie Format

The backend should set these cookies after successful authentication:

- `accessToken` - JWT access token
- `accessTokenExpires` - ISO 8601 timestamp of token expiration

## Components

### LandingComponent
Location: `src/app/features/landing/landing.component.ts`

Features:
- Hero section with CTA
- Feature grid with icons
- Enterprise features showcase
- Footer

### OAuthCallbackComponent
Location: `src/app/features/landing/oauth-callback.component.ts`

Features:
- Loading spinner
- Error handling
- Automatic redirect to dashboard on success

## Authentication Guard

The `isLoggedInGuard` protects all routes under `/app`:
- Checks for valid access token
- Redirects to landing page if not authenticated

## Styling

The landing page uses:
- Tailwind CSS for styling
- Spartan UI components for buttons
- Lucide icons via ng-icons
- Responsive design for all screen sizes

## Next Steps

1. Configure your backend OAuth provider (e.g., Google, GitHub, Auth0)
2. Update the `apiUrl` in environment files
3. Test the OAuth flow end-to-end
4. Customize the landing page copy and branding
5. Add analytics tracking (optional)

## Customization

### Change Brand Name
Search and replace "AgentChat" in `landing.component.ts`

### Update Colors
Modify the Tailwind classes:
- Primary: `indigo-600`
- Secondary: `blue-500`
- Accent: `purple-600`

### Add More Features
Add more feature cards in the features grid section of the template.
