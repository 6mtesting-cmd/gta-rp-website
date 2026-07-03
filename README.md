# Leonida State Website

A dark-themed website for the Leonida State roleplay server with a moderator application form. Applications post to Discord with **Accept**, **Deny**, and **Under Review** buttons handled by **Sentinel** (your existing bot on the Desktop).

## Setup

1. **Install website dependencies**:

   ```bash
   cd C:\Users\Joe\Desktop\gta-rp-website
   npm install
   ```

2. **Configure `.env.local`** on the website:

   Use the **same bot token as Sentinel** (`DISCORD_TOKEN` from `Desktop\Sentinel\.env`):

   ```env
   DISCORD_BOT_TOKEN=same_token_as_sentinel
   DISCORD_APPLICATION_CHANNEL_ID=1467686586949828780
   DISCORD_STAFF_NOTIFY_ROLE_ID=1399255611182551221
   DISCORD_REVIEWER_ROLE_IDS=1399255537044029470,1468060196394762453,1510239155270062101,1399255611182551221
   ```

3. **Run Sentinel** (handles review buttons):

   ```bash
   cd C:\Users\Joe\Desktop\Sentinel
   run.bat
   ```

   Or double-click `run.bat` on your Desktop Sentinel folder.

4. **Run the website** (separate terminal):

   ```bash
   cd C:\Users\Joe\Desktop\gta-rp-website
   npm.cmd run dev
   ```

   Open [http://localhost:3000](http://localhost:3000)

   **Both Sentinel and the website must be running** — the website posts applications; Sentinel handles button clicks.

## Review buttons

- **Accept** — green embed, DMs applicant
- **Deny** — red embed, DMs applicant
- **Under Review** — yellow embed, DMs applicant

Only members with one of the roles in `STAFF_REVIEWER_ROLE_IDS` (Sentinel `.env`) can click the buttons.

Button handler code: `Desktop\Sentinel\staff\applications_cog.py`

## Pages

- `/` — Homepage
- `/apply/staff` — Moderator application form

## Customization

- **Scenario questions**: `src/lib/scenario-questions.ts`
- **Discord embed/buttons**: `src/lib/discord-application.ts`
- **Button click handler**: `Desktop\Sentinel\staff\applications_cog.py`
