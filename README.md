# TapConnet • private pilot

This is the source for one React web app and one Express API served from the same origin. It needs Node 24 and PostgreSQL. Start with invented contacts. No database, secrets, login or paid service is included.

## Deploy on Render

1. Extract the ZIP. Put the contents of this directory in a **private** GitHub repository. Check that package.json, package-lock.json, render.yaml, src and public are at the repository root. Never upload .env or node_modules.
2. In Render choose **New → Blueprint** and connect the repository. Review the Singapore region, database and web service plans before applying. Change the region on both resources together if needed.
3. Set INVITE_CODE to a long random string in the Render prompt. Keep this separate from account passwords. Give it only to testers. If the variable is absent or empty, registration is public. Rotate it to stop new registrations with an old code.
4. Apply the Blueprint. The web service uses the private database URL automatically and creates its tables at boot. Wait for /healthz to return {"ok":true}. Use the HTTPS URL for the app. Use a Web Service, not a Static Site.
5. Open the site and select **New to TapConnet? Create account**. Add a contact, reload, sign out and sign back in. In another browser use a second account and confirm its People list is empty. Settings → Data has a sample dataset option that replaces existing records. Use a separate test account.
6. Optional AI setup is below. Do not put keys in the repository, frontend bundle or chat.

**Storage warning** The included free Render database is temporary. Render states it expires after 30 days and has no backups. For ongoing use choose a persistent paid database with backups or connect an existing managed PostgreSQL database. Confirm restore procedures before collecting real customer details. The free web service can sleep. If a free resource is unavailable, review the plan and price before selecting a replacement.

[Blueprint reference](https://render.com/docs/blueprint-spec) · [Free service restrictions](https://render.com/docs/free)

## Existing database or another Node host

Create a PostgreSQL database and a dedicated role that can create the app tables. Set DATABASE_URL with the provider's connection string. Use a private connection or verified TLS per your database provider. The app listens on PORT and binds to all interfaces. Terminate HTTPS at your host. Set NODE_ENV=production and INVITE_CODE. APP_ORIGIN can pin the exact public origin including https and without a trailing slash. Leave it unset to use the request host. Use one instance. On Render the app trusts one proxy hop. Review the trusted proxy arrangement elsewhere.

Build with `npm ci --include=dev && npm run build`, run with `npm start`, check `/healthz`. Never expose the development server to the internet.

## Run locally on Windows

Use Node 24 and a running PostgreSQL database named tapconnet. Open the extracted directory in PowerShell.

```powershell
Copy-Item .env.example .env
notepad .env
npm ci --include=dev
npm run dev
```

Put your local DATABASE_URL into .env before starting. URL-encode special characters in the password. Visit http://localhost:3000. For a local production build, set APP_ORIGIN=http://localhost:3000 in .env, use localhost in Chromium, run npm run build and npm start. Production cookies require a secure context. Use HTTPS everywhere outside localhost.

## AI and privacy

The bubble opens from every page and keeps chat in memory until refresh. With no key, it searches local contact names, companies and skills. It does not generate AI answers in this mode. To use Gemini set both GEMINI_API_KEY and GEMINI_MODEL on the server, using a model identifier enabled for your account that supports images and structured JSON. Restart and check Settings → Account. Test a prompt and a synthetic business card before inviting testers. No Gemini credentials were available for end-to-end testing.

Requests can send contacts, phone numbers, relationship context, project information, journal text or uploaded card images to Google depending on the feature used. Get appropriate permissions and review the provider's terms, data handling and billing. Only the server uses the key. Treat suggestions as drafts. The pitch's simulated voice recording and automatic outreach are not implemented here.

## Data and account behaviour

- New accounts start empty. To migrate earlier browser data, export JSON from your original browser, then import your own trusted backup through Settings → Data. Export the destination first. Import checks basic structure only. CSV is for reporting. Store exports privately.
- Authentication uses a unique email as a login identifier, salted scrypt hashes and revocable server sessions. Tokens are hashed in PostgreSQL. Sessions last seven days. Change password signs out all devices. Email ownership verification, forgot-password email and MFA are not implemented. Keep pilot registration restricted. Editing a profile email changes the contact card, not the account login.
- Accounts have separate JSONB workspaces. Saves are debounced and version checked. Wait for the saving indicator to disappear before leaving. On conflict export your pending changes, reload and reconcile manually. Do not edit concurrently. Workspace requests are capped at 12 MiB, import files at 10 MB. This is not live collaboration. Large workspaces should move to indexed per-record tables, pagination and incremental writes before scale testing.
- Theme and planner display preferences can stay on the device. Contacts and reminder data live in the database. Notifications depend on browser permission and an open tab. This release does not include a background delivery worker.
- Before open registration add verified email and recovery, shared rate limiting for multiple instances, monitoring, data retention and deletion procedures, backups and restore drills. Review access controls, AI consent and provider spend limits. Load test realistic contact volumes. No independent security assessment was performed.

## Checks

Run `npm run lint` and `npm run build`. For integration tests start the app with a **disposable** database. In a second shell set TEST_URL to its origin and set INVITE_CODE if used, then run `npm test`. Default test URL is http://localhost:3167. Tests create two accounts. They check access control, origin checks, data isolation, concurrent saves, persistence, password changes and logout.

If sign-up fails, check the invite code, the exact origin, database connectivity and the 12-character password minimum. If /healthz fails, check DATABASE_URL and database permissions. For model errors confirm both Gemini settings and provider quota.
