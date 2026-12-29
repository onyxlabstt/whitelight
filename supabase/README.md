# WhiteLight backend

A copy of what runs in the live Supabase project, taken on 29 December 2026 (v1.98.2).

- `migrations/`: every database change in order: tables, access rules, and the functions the app calls.
- `functions/`: the four server functions: `notify`, `license`, `gumroad-ping` and `cleanup`.
- `config.toml`: local settings, including which functions need a signed-in user.

Pushing to GitHub does not change the live backend. Changes still have to be applied to Supabase.
For each change, add a new migration file. Never edit one that has already run.

## Left out on purpose

This repository is public, so two things in the live migration history are not here:

- `push_notifications`: the private push key (`vapid_private`). The live key is in the `app_secrets` table.
  A new database needs its own value there, or notifications won't send.
- `v195_plans`: a one-off update that made one specific team free for life.

Never commit keys, tokens or lifter data.

## Not covered by these files

- The `clips` bucket limit is 50 MB in the live project. It was changed outside the migrations, which say 100 MB.
- Login, email and CAPTCHA settings are only in the Supabase dashboard.
