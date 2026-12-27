# Interior Designer AI

Upload a photo of a room, choose a style and what you want to change, and get:

- a redesigned picture of the **same room**, with its walls, windows and doors where they were
- a **priced list** of the real UK products in it, with quantities worked out from the room's size
- a **labour estimate** for the work, from published UK price guides

![The sample room after its redesign](public/sample/after.jpg)

*The sample room is a 3D render, not AI output.*

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. With no settings filled in you can plan and price a room and try the sample. Two services switch on the rest.

### 1. Gemini, for the redesigns

1. Create a key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey), in a Google project with billing turned on. Image models have no free tier.
2. Put it in `.env.local` as `GEMINI_API_KEY`.

A 2K picture cost about $0.05 when this was written, and a redesign makes one or two, plus a small charge for the layout check. See [Google's prices](https://ai.google.dev/gemini-api/docs/pricing), and set a spending limit on the Google project.

### 2. Supabase, for accounts and saved rooms

1. Create a project at [supabase.com](https://supabase.com).
2. Create the tables, storage and access rules:
   ```bash
   npx supabase login
   npx supabase link
   npx supabase db push
   ```
3. Copy the project URL, publishable key and secret key into `.env.local`.
4. Under **Authentication > URL Configuration**, set the site URL and add `<your site>/auth/callback` to the redirect URLs.
5. Before launch, set up your own email sender under **Authentication > Emails**. Supabase's built-in one is only for testing.

## Settings

| Name | Needed for | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | Redesigns | Secret |
| `NEXT_PUBLIC_SUPABASE_URL` | Accounts | Set before building |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Accounts | Set before building |
| `SUPABASE_SECRET_KEY` | Counting redesigns | Secret |
| `ACCESS_CODE` | Optional | Visitors must enter it to make a redesign. Use it until launch |
| `DESIGNS_PER_HOUR` | Optional | Per visitor. Default 10 |
| `DESIGNS_PER_DAY` | Optional | Whole site. Default 100. Needs Supabase |
| `GEMINI_IMAGE_MODEL`, `GEMINI_CHECK_MODEL` | Optional | To change models |

This repository is public. Keep keys in `.env.local` or your host's settings, never in a commit.

## Put it online

Any host that runs Next.js works. On [Vercel](https://vercel.com/new), import this repository, add the settings above and deploy. A redesign can take minutes, so the host must allow long requests: the code asks for up to 300 seconds.

## How it works

1. The browser trims the photo to a shape the image model can return, so before and after line up.
2. The server re-encodes the photo, which removes location data, and sends it to Gemini with the chosen products described in words and an instruction to leave the structure alone.
3. A second model compares the two pictures. If a wall, window or door moved, the site tries once more, then tells the visitor what it found.
4. The estimate is plain arithmetic, not AI: room size, product coverage, 10% waste and whole packs, plus labour ranges.

| Where | What |
| --- | --- |
| `src/lib/catalogue.ts` | Products, prices, links, and the date each price was read |
| `src/lib/plan.ts` | Room types, styles, and how products are chosen |
| `src/lib/estimate.ts` | Quantities, labour rates and assumptions |
| `src/lib/prompt.ts` | What the image model is told |
| `src/app/api/design/route.ts` | The redesign itself |
| `supabase/migrations` | Tables, storage and access rules |

## Good to know

- **Prices are not live.** They were read from retailers' websites between October and December 2026. Each product has a `checked` date. Check with each retailer before using its data commercially.
- **Estimates are for planning.** They are not quotes, and leave out delivery, repairs, plastering and moving pipes or wiring.
- **Products are drawn from a description.** The picture shows something very like the product, not an exact copy.
- **Kitchens are a refresh.** Worktops, tiles, tap, floor and paint are covered. New cabinets are not.

## Tests

```bash
npm test
npm run typecheck
```

The database tests are skipped unless you point them at a local Supabase. `tests/database.test.ts` explains how.

## Later: builders and brands

The pieces a directory would need are already separate: every product names its supplier, and every labour line names a trade, so a finished estimate can be matched to builders by trade.

## Licence

Copyright (c) 2026 Amay Kiran. All rights reserved. See [LICENCE](LICENCE).
