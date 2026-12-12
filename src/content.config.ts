import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import { projectStats } from './lib/project-stats';

// strictObject everywhere: an unexpected key (e.g. `phone`) fails the build.

const link = z.strictObject({ label: z.string(), url: z.url() });

const profile = defineCollection({
  loader: file('src/content/profile.yaml'),
  schema: z.strictObject({
    name: z.string(),
    /** Text after the amber ~ in the header logo, e.g. `/home` for `~/home`. */
    logoText: z.string().min(1),
    title: z.string(),
    tagline: z.string(),
    openToRemote: z.boolean(),
    openToRelocate: z.boolean(),
    timezone: z.string(),
    email: z.email(),
    socials: z.array(
      z.strictObject({
        name: z.string(),
        url: z.url(),
        icon: z.string(),
        /** Shown beside the name on Contact, e.g. "@amit9838". */
        handle: z.string(),
        inHeader: z.boolean().default(false),
      }),
    ),
  }),
});

const brand = defineCollection({
  loader: file('src/content/brand.yaml'),
  schema: z.strictObject({
    name: z.string(),
    /** Small label above the headline. */
    eyebrow: z.string(),
    headline: z.string(),
    intro: z.string(),
    /** First-person note in the "Behind Aquilox" section. */
    about: z.string(),
    portfolio: z.url(),
    /** Apps being built, shown without links. */
    upcoming: z.array(z.strictObject({ name: z.string(), desc: z.string(), status: z.string() })),
  }),
});

const projects = defineCollection({
  loader: projectStats(file('src/content/projects.yaml')),
  schema: ({ image }) =>
    z.strictObject({
      name: z.string(),
      /** App icon shown beside the name on flagship cards. */
      icon: image().optional(),
      tier: z.enum(['flagship', 'showcase', 'compact']),
      order: z.number(),
      desc: z.string(),
      /** Where it runs, e.g. "Web" or "Android". Shown on showcase sections. */
      platform: z.string().optional(),
      /** Cost and licence, e.g. "Free · Open source". */
      price: z.string().optional(),
      /** Not released yet: the showcase section shows a "Coming soon" tag. */
      comingSoon: z.boolean().default(false),
      /** Short feature bullets for flagship and showcase sections. */
      features: z.array(z.string()).optional(),
      /** Colour set for a showcase section (tokens in global.css). */
      hue: z.enum(['blue', 'green', 'gold', 'copper']).optional(),
      /** Where to get it, e.g. ["Flathub", "Snap Store"]. */
      availableOn: z.array(z.string()).optional(),
      /** Screenshot for the app's panel; without one the panel shows the icon or name. */
      screenshot: image().optional(),
      /** Optional screenshot shown instead of `screenshot` in the light theme. */
      screenshotLight: image().optional(),
      stack: z.array(z.string()).default([]),
      links: z.array(link).min(1),
      repo: z
        .string()
        .regex(/^[\w.-]+\/[\w.-]+$/)
        .optional(), // owner/name
      stars: z.number().int().nonnegative().optional(), // fallback; replaced at build time
      forks: z.number().int().nonnegative().optional(),
      /** Flathub app ID: `downloads` is refreshed from Flathub at build time. */
      flathub: z.string().optional(),
      downloads: z.number().int().nonnegative().optional(), // fallback
      /** Number of distinct Linux distros packaging it (Repology: one per distro, not per release). */
      distros: z.number().int().positive().optional(),
      /** A short verbatim quote from a review. */
      quote: z
        .strictObject({ text: z.string().max(160), source: z.string(), url: z.url() })
        .optional(),
      /** Outlets that covered the project. */
      featuredBy: z
        .array(
          z.strictObject({
            name: z.string(),
            url: z.url(),
            /** Iconify name, e.g. `simple-icons:youtube`. */
            icon: z.string(),
            /** Brand colour of the icon and underline. */
            color: z.enum(['red', 'orange', 'teal']),
          }),
        )
        .optional(),
      /** A claim shown on the card, backed by a screenshot that opens in a dialog. */
      evidence: z
        .strictObject({
          text: z.string(),
          button: z.string(),
          image: image(),
          alt: z.string(),
          caption: z.string(),
        })
        .optional(),
    }),
});

export const collections = { profile, brand, projects };
