# Cloud backup setup (Supabase)

Cloud backup is optional. Without it DayPrior works exactly as before. With it, every change on your phone is copied to your own private Supabase project about 10 seconds later. You sign in with an email and password, so a lost or reset phone can be restored.

Time needed: about 15 minutes, once. Cost: free plan.

## 1. Create the Supabase project

1. Go to **supabase.com** → **Start your project** → sign in with GitHub.
2. **New project**:
   - Name: `dayprior`
   - Database password: click **Generate a password** and save it in your password manager (DayPrior never needs it).
   - Region: **Southeast Asia (Singapore)**.
3. Click **Create new project** and wait about 2 minutes.

## 2. Create the backup table

1. In the left menu open **SQL Editor** → **New query**.
2. Open `supabase/setup.sql` from this project, copy everything, paste it in, and click **Run**.
3. You should see "Success. No rows returned".

This creates one table, `backups`, with Row Level Security switched on, so each signed-in person can only read and write their own rows.

## 3. Email sign-in settings

DayPrior signs in with **email + password** (a sign-in link would open in Safari instead of the Home Screen app, and the free plan does not allow editing the email templates). You don't need to change any email templates.

1. Left menu → **Authentication** → **Sign In / Providers**.
2. Make sure **Email** is enabled.
3. Turn **off** **Confirm email**, then **Save**. (With it off, creating your account needs no email at all. Leaving it on also works: you'd tap a confirmation link in an email once, then sign in.)
4. Leave **Allow new users to sign up** on for now — you'll turn it off in step 5.

## 4. Connect Vercel to Supabase

**If you connected Supabase through Vercel's Supabase integration** (Vercel → Storage / Integrations), you don't need to do anything here: it already created `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and DayPrior reads those automatically. Just redeploy (Deployments → newest → ⋯ → **Redeploy**) after uploading this version.

**Otherwise**, add them yourself:

1. In Supabase: **Project Settings** → **API Keys** (or **Data API**). Copy the **Project URL** and the **publishable** (or **anon public**) key.
2. In Vercel: **dayprior** project → **Settings** → **Environment Variables** → **Create New**, and add `VITE_SUPABASE_URL` = Project URL and `VITE_SUPABASE_ANON_KEY` = publishable/anon key.
3. **Deployments** → newest → **⋯** → **Redeploy**.

Only the URL and the publishable/anon key ever reach the app. Secret keys (service role, secret key, Postgres password) are never included — don't rename them or add a `VITE_`/`NEXT_PUBLIC_` prefix to them.

## 5. Create your account on your iPhone

1. Fully close DayPrior and reopen it from the Home Screen. Accept "A new version is ready → Update" if it appears.
2. **Settings → Cloud backup → Create account**. Enter your email and let the iPhone suggest a strong password (it saves it in Passwords for you). Tap **Create account**.
3. Your tasks are uploaded; "Last cloud backup" shows the time.
4. Back in Supabase: **Authentication → Sign In / Providers** → turn **off** **Allow new users to sign up** → **Save**. Now nobody else can create an account on your project.

On a new phone later: Settings → Cloud backup → **Sign in** with the same email and password → **Restore from cloud**.

## How it behaves

- **Automatic backup** copies changes about 10 seconds after you make them, and straight away when you leave the app. Offline changes are copied when you're back online.
- It is **one-way**: phone → cloud. Use **Restore from cloud** to copy the other way (e.g. on a new phone). Restore always asks first.
- **Safety:** if this phone has no tasks (new phone, or the app was reinstalled) or far fewer than the cloud, automatic backup pauses and asks whether to restore or keep the phone's data, so an empty phone can never wipe your cloud copy.
- Free Supabase projects pause after about a week without any activity. Daily use keeps it awake; if it pauses, open supabase.com and click **Restore project**. No data is lost.
- Keep making an occasional file backup too (Settings → Back up now) — it is a copy you hold yourself.
