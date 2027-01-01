# Security and bug audit — 2026-12

Branch `security/audit-fixes`. Scope: database migrations and RLS, edge
functions, the admin panel's Netlify functions, client code, failing tests,
and every TypeScript error in the app.

**Deploy order:**

1. `npx supabase db push --include-all` (check with `--dry-run` first): the
   admin migrations are dated earlier than the newest ones on `dev`.
2. `npm run functions:deploy`: deploys every function, including `notify`,
   `on-profile-delete`, `create-request` and the new `weekly-report`.
3. Deploy the admin panel on Netlify (`admin/README.md`). Its login needs the
   `admin_login_attempts` and `admin_ip_bans` tables from step 1 and **refuses
   all logins (503) until they exist**.

**Moderation** (admin panel → Moderálás) needs
`20261218140000_moderation.sql` too. Optional: set `ADMIN_PANEL_URL` on the
Supabase functions, so report alert emails link to the moderation page.

## Fixed

| Sev | Issue | Where | Fix |
|---|---|---|---|
| High | Any signed-in user could ask about another user: whether they are in a group chat (`is_group_chat_member`), how many contacts they have (`count_user_contacts`), and whether they run a biznisz (`user_has_buziness`). | SQL helpers | They answer only for the caller (`= auth.uid()`). Verified on a scratch Postgres. |
| High | Admin login: one shared password and unlimited guesses. | `admin/netlify/functions/login.ts` | Permanent IP ban after 10 failed attempts in 15 minutes (lifted on the Biztonság page), and 429 + `Retry-After` for everyone after 30 in total. `ADMIN_IP_ALLOWLIST` skips both. If the counter can't be read, login fails closed. |
| Medium | Deleting an account left the user's files in storage. Only one bucket was cleaned, without paging or subfolders. | `on-profile-delete` | Walks every per-user bucket (avatars, messageImages, buzinessImages, requests, comments) recursively, with paging; checks the user id format. |
| Medium | Blocked users still received recommendation and comment notifications from the person they blocked (or who blocked them). | `notify` | A block in either direction skips the notification. |
| Medium | In-app messages and newsletters accepted any link scheme (`javascript:`, `intent:`, …) from the admin panel, and the email CTA wasn't escaped. | admin functions, `InAppMessageDialog`, `_shared/email.ts` | Only app paths, `https?:`, `mailto:` and `tel:` (newsletter CTA: `https:` only) are accepted on save and again on open. The CTA is HTML-escaped. |
| Medium | Login redirect: a target holding a tab or newline (`/\t/evil.example`) becomes `//evil.example` once a browser strips it. | `lib/auth/loginRedirect.ts` | Whitespace and control characters are refused. |
| Medium | Sign-out paths cleared different parts of the persisted store. An expired session or a deleted account left comments, the unsent request draft and the last route on the device for the next user. | `_layout`, `useLogout`, account deletion | All of them call `clearSignedInState`. |
| Low | `send_notification_on_new_event` posted to a removed `push` function. | trigger | Dropped. |
| Bug | The "Őket jelölted megbízhatónak" list was always empty. Its embed selected `profiles(*)`, which includes ungranted columns, so Postgres refused the whole query. | `SavedProfiles` | Selects only the granted columns. |
| Bug | One malformed `images` entry crashed a biznisz page for everyone who opened it. | `getImagesUrlFromSupabase` | Bad entries are skipped. |
| Bug | Web contacts typed with `https://` became `https://https://…`. Instagram/Facebook didn't accept `@handle` or full URLs. | `getLinkForContact` | Normalised. |
| Bug | Withdrawing a recommendation or deleting a biznisz showed success even when the database refused. | Recommend buttons, `BuzinessItem` | The error is shown and the state is kept. |
| Bug | My/saved biznisz lists downloaded every listing's embedding vector. | `useMyBuzinesses`, `SavedBuzinesses` | Shared explicit column list. |
| Bug | A group-chat push with only a GIF/picture could have an empty body. The tutorial overlay could crash on a missing step. The saved-biznisz snack linked a non-existent route. | various | Fixed. |

**Tests:** 4 failing suites (9 tests) fixed. They had gone stale after
intentional UI changes. New tests cover links, image parsing and redirect
sanitising. **90 suites / 745 tests pass.** The `jest.edge.config.js`
integration suites need a running Supabase stack and were not run.

**TypeScript:** the app went from 166 errors to 0. Most were Deno edge
functions checked by the wrong compiler; they are now excluded, like
`social-preview`, and `deno check` remains their checker. The admin project
also type-checks clean with its own compiler.

**Lint:** the remaining findings are style (`quotes` ×894, unused imports) or
React Compiler advisories about patterns that run correctly (refs and setState
in effects). They are not behaviour bugs and were left alone to keep this
diff reviewable.

## Still open (need a decision or the dashboard)

From the September list below, still open:

- Items 1 (PKCE), 2 (`bad_boy` at sign-up), 4 (persisted chat and emotion
  notes on web), 5 (service role key in `private.app_config`), 7
  (dashboard auth settings), 8 (Google API key restrictions) and 11 (full
  CSP).
- Item 3, in part: admin sessions are still stateless 7-day tokens that
  can't be revoked. Rotating `ADMIN_SESSION_SECRET` logs everyone out.

Also open:

- Pin the admin Netlify functions' Node version to a patched release. The
  Node 26 `JSON.parse` CVE affects 26.0.0–26.15.0.
- `newsletter-unsubscribe` logs email addresses.

Items 6 and 10 (the two helper RPCs) are fixed above. Default privileges for
anon were already revoked in `20261003120000`.

---

# Security audit — 2026-09

Scope: npm dependencies, Supabase database (all migrations, RLS, grants,
functions, storage), Supabase edge functions, and client code.

**Deploy note:** the database fixes take effect only after
`npm run db:push`. The edge-function fixes need `npm run functions:deploy`.

## Fixed in this branch

| Sev | Issue | Where | Fix |
|---|---|---|---|
| Critical | Anyone holding the public anon key could read every user's exact home location, Expo push token, `bad_boy` flag and notification settings. | `20260427130000_fix_profiles_select_grant.sql` granted table-wide SELECT, which undid the column lockdown. | `20260926120000_security_hardening.sql`: column-level SELECT, INSERT and UPDATE grants only. The chat screens no longer `select("*")`. |
| Critical | "hide blocked profiles" was PERMISSIVE, so it was OR'd with the same-world policy. Ghost (`bad_boy`) profiles became visible to everyone, and blocking didn't hide anyone. | `20260608000000_add_blocked_users.sql` | The policy is recreated `AS RESTRICTIVE`. |
| High | A ghosted user could clear their own `bad_boy` flag; UPDATE was granted on every column. | profiles grants | UPDATE is granted only on the user-editable columns. |
| High | New sign-ups never got `bad_boy`, because `handle_new_user` stopped writing it in `20260604120100`. | `handle_new_user` | It persists `bad_boy` again (default `false`). |
| High | `nearest_profiles` returned exact coordinates, accepted an unbounded radius and page size, and ignored blocks. | RPC | Radius capped at 100 km, page size capped at 50, coordinates rounded to about 1 km, distance rounded to 100 m, blocked users excluded. |
| High | `contacts` ignored its `public` flag. | contacts SELECT policy | Rows with `public = false` are visible only to their author. |
| High | Notification emails interpolated user-controlled names, titles and message text as raw HTML, allowing phishing from `info@fifeapp.hu`. | `functions/_shared/email.ts`, `notify` | Added `escapeHtml()` and applied it to every user value. |
| High | The notify rate limit was 3.6 s instead of 60 s, and was keyed on the client-writable `created_at`. Blocked users still triggered notifications. | `functions/notify` | The window now uses server time and excludes the current row by id. Notifications across a block are skipped. |
| Medium | A message could reference another user's image path, which made that image readable by the recipient. | messages INSERT + `messageImages` storage policy | The image folder must equal the message author. |
| Medium | Blocked users could still send messages. | messages INSERT | Added `NOT is_blocked_by("to")`. |
| Medium | `eventResponses` had `FOR ALL USING (true)`, so any user could rewrite anyone's responses. | policy | Owner-only writes. |
| Medium | Business owners could write `embedding` / `embedding_text` directly and rig search ranking. | buziness grants | INSERT and UPDATE are column-limited; embeddings are written only by the service role. |
| Medium | `get_popular_search_queries` exposed every user's raw search text to anon. | RPC | Signed-in users only, `hit_count >= 3`, limit at most 20, LIKE wildcards escaped. |
| Medium | business-search had no cap on query length, and `take: -1` meant LIMIT NULL (the whole table). | `functions/business-search` | Query capped at 200 chars, `take` capped at 500 (the map view's -1 now means 500), `skip` is at least 0, `max_output_tokens` set, and raw DB errors are no longer returned. |
| Medium | create-buziness sent unbounded text to OpenAI. | `functions/create-buziness` | Title capped at 1,000 chars, description at 10,000, `max_output_tokens` set. |
| Medium | The web app sent no security headers (clickjacking). | `netlify.toml` | Added `frame-ancestors 'none'`, X-Frame-Options, nosniff, Referrer-Policy, HSTS and Permissions-Policy. |
| Low | Access and refresh tokens were written to the console. | `app/login/index.tsx` | Removed the log. |
| — | `is_blocked_by` had no fixed `search_path`. | function | `SET search_path = public`. |

### npm

- Ran `npm audit fix` (non-breaking fixes only).
- Moved `netlify-cli` from `dependencies` to `devDependencies` and upgraded it from 17 to 27. It is a deploy tool and never ships in the app.
- Result: **85 → 25** vulnerabilities, and **5 critical → 0**.
- Production-only (`npm audit --omit=dev`): 15 remain, 1 of them high:
  - `image-size` sits inside Metro, the bundler, so it runs only at build time.
  - The moderates are transitive through expo, react-native and expo-router: `uuid` via `xcode`, and `decode-uri-component` via `query-string`. `npm audit` suggests "fixing" these by downgrading expo to 46; ignore that. They will clear with future Expo releases.

## Open follow-ups (not changed here)

1. **Login CSRF / session fixation.** `/login`, `/user/password-reset` and `/csatlakozom/elso-lepesek` call `setSession()` with any tokens in the URL fragment. Move Supabase auth to `flowType: 'pkce'` with `exchangeCodeForSession`.
2. **`bad_boy` is still client-controlled at sign-up.** It comes from `raw_user_meta_data`, so the pledge should be recorded server-side.
3. **Admin panel login** (`admin/netlify/functions/login.ts`):
   - One shared password with no rate limit.
   - Stateless 7-day sessions that can't be revoked.
   - `cta_url` isn't restricted to `https://`.
4. **Sensitive data in browser storage.** On web, redux-persist stores decrypted emotion-log notes (and chat) in localStorage. The emotion encryption key sits next to the ciphertext in `emotion_keys`, so it only protects against other users. The key isn't cleared on logout.
5. **Service role key in a plain table.** It lives in `private.app_config` and is sent through pg_net. Move it to Vault, or use a dedicated webhook secret.
6. **Stale trigger.** Drop `send_notification_on_new_event`; it posts to a `push` function that no longer exists.
7. **Hosted-dashboard auth settings.** `config.toml` only affects local dev. In the dashboard, set:
   - email confirmation on
   - minimum password length of 8 or more
   - email rate limits
   - secure password change
8. **Restrict the Google API keys.** Lock the Firebase/Maps keys in Google Cloud to the package name/SHA-1 and HTTP referrers.
9. **Check the logs** for calls to `get_notification_prefs_for` between `20260404120000` and `20260817120000`. During that window it returned any user's email and push token.
10. **Minor items:**
    - Newsletter unsubscribe tokens fall back to the service role key as their HMAC key and never expire.
    - `count_user_contacts(uuid)` and `user_has_buziness(uuid)` accept any user id.
    - Default privileges give anon and authenticated ALL on new tables.
11. **Full script/style CSP** for the web build. It needs testing with Expo web and the maps SDK.

## How the database fix was verified

The new migration was applied to a scratch Postgres 16 with stub versions of the affected tables, set up in the pre-fix state. Before the fix, anon read every push token and the ghost profiles. After the fix:

- **Anon:** SELECT on `push_token` or `location` → permission denied; SELECT on `full_name` → only normal-world rows.
- **A ghost user:** cannot update `bad_boy`, and sees only its own world.
- **A blocked pair:** they can't see each other or send messages.
- **Messages:** a foreign image path is rejected.
- **Buziness:** writing `embedding` → permission denied.
- **eventResponses:** a write for another user's `user_id` is rejected.
- **Profile upsert:** the upsert `app/user/edit.tsx` performs still works.
- **Anon RPCs:** `nearest_profiles` and `get_popular_search_queries` → permission denied.
