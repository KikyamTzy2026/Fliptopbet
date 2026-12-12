# BET by Mark Balen — FlipTop Battle Predictions

Next.js 14 (App Router) + TypeScript + Tailwind + Supabase. Predict FlipTop battle winners with **virtual points only** (no real money).

Features: email/password sign-up and login, upcoming battles with odds, one prediction per battle, 1,000 starting points, dashboard, leaderboard, and a secured admin panel (create, lock, settle, cancel/refund, manage players).

## 1. Supabase
1. Create a project at https://supabase.com.
2. SQL Editor → paste all of `supabase/schema.sql` → Run. It creates the tables, row-level security, game functions and seeds the *Loonie vs Mhot (Ahon 17)* battle.
3. Authentication → URL Configuration: set **Site URL** to your Vercel URL (and `http://localhost:3000` for local dev) and add `<site>/auth/callback` to Redirect URLs.
4. Optional: Authentication → Providers → Email → turn off "Confirm email" for instant sign-up.
5. Project Settings → API: copy the project URL and the `anon` public key.

## 2. Run locally
```bash
cp .env.example .env.local   # fill in the two values
npm install
npm run dev                  # http://localhost:3000
npm run build                # production build check
```

## 3. Make yourself admin
Register in the app, then run in the SQL Editor:
```sql
update public.profiles set is_admin = true where lower(username) = lower('YOUR_USERNAME');
```
The Admin link appears in the header. After that, admins can promote others in the panel.

## 4. Deploy to Vercel
1. Push this folder to a GitHub repo.
2. Vercel → Add New → Project → import the repo (framework is auto-detected, `vercel.json` included).
3. Add env vars `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then Deploy.
4. Put the Vercel URL in Supabase Site URL / Redirect URLs (step 1.3).

One-click button (replace `YOUR_GITHUB/REPO`):
`https://vercel.com/new/clone?repository-url=https://github.com/YOUR_GITHUB/REPO&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY`

## How points work
- Odds are multipliers (poster: Loonie 1.60, Mhot 2.00). Stake is deducted when you predict.
- Win: you receive `floor(stake × odds)`. Loss: stake is gone. Cancelled battle: stake refunded.
- The odds are saved on your prediction, so later odds edits never change it.

## Security
- Browsers only use the anon key. No service-role key anywhere.
- Row-level security: players can't write `profiles` or `predictions`; points move only through `SECURITY DEFINER` functions (`place_prediction`, `settle_battle`, `cancel_battle`).
- Admin actions are checked in the database with `is_admin()`, not just hidden in the UI. Middleware also protects `/dashboard` and `/admin`.
- A DB trigger blocks settling a battle by direct edit and freezes closed battles.

Fan-made; not affiliated with FlipTop.
