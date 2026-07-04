# Leonida State Website

Official community hub for **Leonida State** — a dark-themed Next.js site for Discord auth, applications, rosters, member profiles, staff tools, and pre-launch community content.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **Supabase** (Postgres + storage)
- **Discord OAuth** + JWT sessions

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy env vars into `.env.local` (Supabase, Discord OAuth, bot token, guild ID, role IDs, site URL). See existing deployment docs or `.env.example` if present.

3. Run database migrations:

   ```bash
   npm run db:migrate
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000)

## Public pages

| Route | Purpose |
|-------|---------|
| `/` | Homepage — updates, events, community stats, spotlights |
| `/about` | About the community |
| `/lore` | World & setting overview |
| `/rules` | Official RP rules |
| `/updates` | Community news |
| `/events` | Upcoming community events |
| `/gallery` | Media gallery |
| `/members` | Member directory |
| `/roster` | Department rosters |
| `/applications` | Open application types |
| `/profile/[id]` | Member profiles |
| `/faq`, `/contact`, `/terms`, `/privacy` | Info & legal |

## Staff & admin

| Route | Purpose |
|-------|---------|
| `/staff` | Staff portal hub |
| `/reviewboard` | Application review queue |
| `/roster/edit` | Edit rosters |
| `/admin` | Admin hub |
| `/admin/settings` | Branding, announcements, featured members |
| `/admin/events` | Add, edit, and remove community events |
| `/admin/gallery` | Upload gallery images |
| `/admin/webhooks`, `/permissions`, `/errors`, `/analytics` | System tooling |

## Sentinel bot integration

Application Accept/Deny buttons are handled by **Sentinel** via `/api/bot/applications/decision`. The website posts submissions; the bot processes review actions.

## Customization

- **Static rules**: `src/lib/site-rules.ts`
- **Seed updates**: `src/lib/site-updates.ts`
- **Community events**: managed in Admin → Events (DB-backed)
- **World/lore copy**: `src/lib/community-lore.ts`
- **Site branding defaults**: `src/lib/site-config.ts` + admin Settings

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run db:migrate` — apply Supabase migrations
