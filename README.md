# Aquilox

Landing page for **https://aquilox.com**, the studio name for Amit Chaudhary’s apps (Mousam, BrewLens, Ascent, Focal, and Splitly in progress).

A static site built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com), forked from [amit9838/portfolio](https://github.com/amit9838/portfolio) so both sites share one design system. Light and dark themes, almost no JavaScript.

Design based on [Full Stack Developer Personal Website](https://dribbble.com/shots/24357096-Full-Stack-Developer-Personal-Website) by Andrei Hudovich.

## Run it locally

Requires Node.js 22.23 or later.

```sh
npm install
npm run dev        # http://localhost:4321/
```

## Editing content

All text lives in `src/content/` as YAML; pages never contain copy.

| File            | What it holds                                                                              |
| --------------- | ------------------------------------------------------------------------------------------ |
| `brand.yaml`    | Studio name, headline, intro, the “Behind Aquilox” note, portfolio link, apps in the works |
| `profile.yaml`  | Your name, title, email and social links                                                   |
| `projects.yaml` | App cards. `stars`, `forks` and `downloads` refresh from GitHub and Flathub at build time  |

Never add a phone number: the schema rejects unknown fields and `npm run test:private` fails the build if one appears.

After changing the headline or intro, update `scripts/generate-images.mjs` and run `npm run images` to regenerate the link-preview image and icons.

## Checks

`npm run verify` runs lint (design tokens, WCAG contrast), build, the privacy check, Playwright tests (desktop and mobile, both themes) and a link check.

## Deploy to aquilox.com (GitHub Pages)

1. Create a repo (for example `amit9838/aquilox`), push this folder to `main`.
2. **Settings → Pages → Source: GitHub Actions.** The workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`.
3. `public/CNAME` already contains `aquilox.com`. In **Settings → Pages → Custom domain**, enter `aquilox.com` and tick **Enforce HTTPS** once the certificate is issued.
4. At your domain registrar, add DNS records:
   - `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` for `www` → `amit9838.github.io`

DNS can take up to a day to propagate.
