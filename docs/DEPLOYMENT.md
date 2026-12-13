# Deployment Guide (Vercel & Supabase)

## 1. Vercel Frontend Deployment

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository into **Vercel** (`Framework Preset: Vite`).
3. Build command: `npm run build` | Output directory: `dist`.
4. Add environment variables in Vercel Project Settings (optional for guest play, required for online multiplayer/cloud sync):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

## 2. Supabase Backend Setup

1. Create a new Supabase project.
2. Run the SQL migration in `supabase/migrations/001_initial_schema.sql` inside the Supabase SQL Editor.
3. Deploy the authoritative cooperative action validator:
   ```bash
   supabase functions deploy validate-coop-action
   ```
4. Enable Realtime Broadcast & Presence in your Supabase project settings.
