# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

School bus fleet management system for Dammam (بورصة الدمام للنقل المدرسي). Arabic RTL interface supporting three user roles: `admin`, `school_manager`, and `driver`.

## Development Commands

```bash
npm run dev        # Start dev server on port 8080
npm run build      # Production build to dist/
npm run build:dev  # Development build
npm run lint       # ESLint for TypeScript/React files
npm run preview    # Preview production build
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite (with SWC)
- **Styling**: Tailwind CSS with shadcn/ui components (slate theme, CSS variables)
- **Backend**: Supabase (Auth, PostgreSQL, Storage, Edge Functions)
- **Data**: TanStack Query for server state
- **Routing**: React Router DOM v6
- **Maps**: Mapbox GL

## Architecture

### Source Structure

```
src/
├── components/
│   ├── ui/           # shadcn/ui primitives (Button, Dialog, etc.)
│   ├── dashboard/    # Feature components (AdminDashboard, DriversManagement, etc.)
│   └── layout/       # Sidebar, TopBar
├── hooks/            # Custom hooks (useBiometricAuth, useGeolocation, use-toast)
├── integrations/
│   └── supabase/     # client.ts (Supabase client), types.ts (generated DB types)
├── pages/            # Route components (Index, Auth, Dashboard, DynamicPage)
└── lib/              # Utilities (cn helper from class-variance-authority)
```

### Supabase Configuration

- **Edge Functions**: `supabase/functions/` - `verify-face` (AI face comparison via Lovable API), `get-mapbox-token`
- **Migrations**: `supabase/migrations/` - SQL migration files
- **Config**: `supabase/config.toml` - Project ID reference

### Database Schema (Key Tables)

- `schools` - School entities with manager assignments
- `drivers` - Driver profiles with face/biometric verification status
- `buses` - Fleet vehicles with GPS coordinates and school/driver assignments
- `trips` - Trip records with route data, stops, and speed metrics
- `user_roles` - Role assignments (enum: admin, school_manager, driver)
- `driver_biometrics` - WebAuthn credentials per device
- `face_verification_logs` - Face verification audit trail

### Authentication & Authorization

- Supabase Auth with role-based access via `user_roles` table
- Dashboard renders different views based on role (see `Dashboard.tsx` switch)
- Drivers require approval (`approval_status` field) before full access
- Driver verification: WebAuthn biometrics OR face comparison via edge function

## Code Patterns

### Import Aliases

Use `@/` prefix for imports (configured in `vite.config.ts` and `tsconfig.json`):
```typescript
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
```

### Adding shadcn/ui Components

```bash
npx shadcn@latest add <component-name>
```

### Environment Variables

Required in `.env`:
```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Edge functions require secrets configured in Supabase dashboard:
- `LOVABLE_API_KEY` - For face verification
- `MAPBOX_PUBLIC_TOKEN` - For map token endpoint

## Deployment

- Build output goes to `dist/`
- `.htaccess` configured for Apache hosting (Hostinger)
- Uses client-side routing - all routes redirect to index.html
