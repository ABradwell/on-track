# Setting up on-track

The app runs without any of this, on placeholder data, so you can work on the
money engine and the skill tree before the backend exists. Everything below is
needed for real accounts and persistence.

## 1. Supabase project

Create a free project at [supabase.com](https://supabase.com). From
**Project Settings → API**, note the project URL and the `anon` publishable key.

Apply the schema:

```bash
pnpm dlx supabase link --project-ref <your-project-ref>
pnpm dlx supabase db push
```

The migration in `supabase/migrations` enables Row Level Security on every table
and creates the trigger that makes a profile on first sign-in.

To verify RLS is doing its job, sign in as both accounts and confirm each sees
only its own goals. The migration has been tested against Postgres 16 with a
stubbed auth schema, including cross-user read and write attempts.

## 2. Google OAuth clients

You need **two** clients in the same Google Cloud project
([console.cloud.google.com](https://console.cloud.google.com) →
**APIs & Services → Credentials**).

### Web client

Create an **OAuth client ID → Web application**. This is the one whose ID goes
into the app and whose ID _and secret_ go into Supabase. Add this authorised
redirect URI:

```
https://<your-project-ref>.supabase.co/auth/v1/callback
```

### Android client

Create an **OAuth client ID → Android**. It needs:

- **Package name**: `com.abradwell.ontrack` (matches `app.json`)
- **SHA-1 fingerprint**: from your EAS credentials

```bash
pnpm dlx eas credentials --platform android
```

Pick the build profile and read the SHA-1 off the keystore. If you have not
built yet, EAS will offer to generate a keystore first.

> The Android client is required for the native sign-in flow to work, but its ID
> is never referenced in code. The app always passes the **web** client ID as
> `webClientId`, because that is the audience Google issues the ID token
> against and the one Supabase validates. Passing the Android ID produces an
> "invalid audience" rejection that gives no hint at the real cause.

## 3. Enable Google in Supabase

**Authentication → Providers → Google**. Enable it and paste in the **web**
client ID and client secret.

## 4. Local environment

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
```

Fill in the three values. `EXPO_PUBLIC_` variables are embedded in the app
bundle, so only ever put publishable keys there. The Supabase service role key
must never appear in this file.

## 5. Development build

Native Google Sign-In does not work in Expo Go, so a development build is
required from the start rather than something to move to later.

```bash
cd apps/mobile
pnpm dlx eas build --profile development --platform android
```

Install the resulting APK on both phones, then:

```bash
pnpm mobile
```

iOS is kept buildable but is not being built. Putting it on an iPhone beyond a
7-day sideload needs an Apple Developer account for TestFlight.

## Git hooks

`pnpm install` installs the husky hooks. Before every commit, `gitleaks` scans
the staged diff for secrets through `scripts/gitleaks-guard.sh`, so it needs the
binary on PATH:

```bash
brew install gitleaks
```

The hook fails closed. With `gitleaks` missing the commit is refused rather than
waved through unchecked, because a secret gate that silently stops working is
worse than none: you stop watching for the mistake it was meant to catch.

It reads the index rather than the working tree. So `apps/mobile/.env.local` is
never scanned while it stays untracked and ignored, and is scanned the moment
anyone stages it. That is the case worth catching here. The `EXPO_PUBLIC_` keys
in that file are safe to hold, the service role key is not, and nothing about
the file's name distinguishes them.

When a finding is a false positive, mark the line rather than reaching for
`--no-verify`, which skips lint-staged as well: append `gitleaks:allow` as a
comment on the line, or add the fingerprint the hook printed to
`.gitleaksignore`.

## Verifying it works

- Sign in, force-quit the app, and reopen it. The session should restore from
  AsyncStorage without another sign-in.
- Check `profiles` and `player_state` each gained a row for the new user.
- Sign in on the second phone and confirm neither account can see the other's
  goals.

## Tax figures

`packages/core/src/money/tax/2026-27.ts` is seeded from 2025/26 values and
marked `verified: false`. The app shows an "unverified tax year" banner until
someone checks every figure against gov.uk and flips that flag. Do not take
those numbers from memory, a blog, or an LLM. When you correct them, the golden
tests in `computeNetPay.test.ts` need recomputing — that is deliberate, so a
threshold change cannot pass silently.
