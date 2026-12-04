# Cloud backup setup (Supabase)

Cloud backup is optional. Without it DayPrior works exactly as before. With it, every change on your phone is copied to your own private Supabase project about 10 seconds later, so a lost or reset phone can be restored.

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

## 3. Turn on the 6-digit email code

On iPhone, a sign-in *link* would open in Safari instead of DayPrior, so DayPrior uses a code you type in.

1. Left menu → **Authentication** → **Emails** (or **Email Templates**).
2. Open the **Magic Link** template.
3. Replace its message with:

   ```html
   <h2>Your DayPrior sign-in code</h2>
   <p>Enter this code in DayPrior: <strong>{{ .Token }}</strong></p>
   <p>It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
   ```

4. Save. Do the same for the **Confirm signup** template (used the very first time you sign in).

Optional but recommended: **Authentication → Sign In / Providers → Email** — after your own first sign-in, turn off **Allow new users to sign up**, so nobody else can create an account on your project.

## 4. Give Vercel the project's address and key

1. In Supabase: **Project Settings** (gear icon) → **API** (or **Data API** / **API Keys**). Copy:
   - **Project URL** (looks like `https://abcd1234.supabase.co`)
   - **anon public** key (a long text starting with `eyJ…`, or a key starting with `sb_publishable_`)
2. In Vercel: open the **dayprior** project → **Settings** → **Environment Variables**. Add:
   - Name `VITE_SUPABASE_URL`, value = the Project URL
   - Name `VITE_SUPABASE_ANON_KEY`, value = the anon / publishable key
3. **Deployments** tab → the newest deployment → **⋯** → **Redeploy**.

The anon key is meant to be public — it only works together with the Row Level Security rules from step 2. **Never** use the `service_role` / secret key in DayPrior.

## 5. Sign in on your iPhone

1. Fully close DayPrior and reopen it from the Home Screen. Accept "A new version is ready → Update" if it appears.
2. **Settings → Cloud backup** → enter your email → **Send code**.
3. Type the 6-digit code from the email → **Sign in**.
4. Your tasks are uploaded. "Last cloud backup" shows the time.

## How it behaves

- **Automatic backup** copies changes about 10 seconds after you make them, and straight away when you leave the app. Offline changes are copied when you're back online.
- It is **one-way**: phone → cloud. Use **Restore from cloud** to copy the other way (e.g. on a new phone). Restore always asks first.
- **Safety:** if this phone has no tasks (new phone, or the app was reinstalled) or far fewer than the cloud, automatic backup pauses and asks whether to restore or keep the phone's data, so an empty phone can never wipe your cloud copy.
- Free Supabase projects pause after about a week without any activity. Daily use keeps it awake; if it pauses, open supabase.com and click **Restore project**. No data is lost.
- Keep making an occasional file backup too (Settings → Back up now) — it is a copy you hold yourself.
