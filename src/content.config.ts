import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const authors = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/authors' }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    bio: z.string(),
    location: z.string(),
    credentials: z.array(z.string()),
    isOrganizationDesk: z.boolean().default(true),
  }),
});

const destinations = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/destinations' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    state: z.string(),
    region: z.string(),
    tagline: z.string(),
    guideSlug: z.string(),
    elevationBaseM: z.number(),
    elevationTopM: z.number(),
    skiableRuns: z.string(),
    difficultyScore: z.number().min(1).max(5),
    beginnerFriendliness: z.number().min(1).max(5),
    snowReliability: z.number().min(1).max(5),
    crowdLevel: z.enum(['Low', 'Moderate', 'High', 'Peak']),
    bestWindow: z.string(),
    seasonMonths: z.object({
      dec: z.enum(['thin', 'good', 'peak', 'slush', 'closed']),
      jan: z.enum(['thin', 'good', 'peak', 'slush', 'closed']),
      feb: z.enum(['thin', 'good', 'peak', 'slush', 'closed']),
      mar: z.enum(['thin', 'good', 'peak', 'slush', 'closed']),
      apr: z.enum(['thin', 'good', 'peak', 'slush', 'closed']),
    }),
    avgBudget6DayInr: z.number(),
    nearestAirport: z.string(),
    roadAccess: z.string(),
    liftInfrastructure: z.string(),
    govtInstitute: z.string().optional(),
    pros: z.array(z.string()).min(2),
    cons: z.array(z.string()).min(2),
    skipIf: z.string(),
    elevationStages: z.array(
      z.object({
        label: z.string(),
        elevationM: z.number(),
        terrain: z.string(),
      })
    ),
    lastVerified: z.string(),
    heroImage: z.string().optional(),
  }),
});

const operators = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/operators' }),
  schema: z.object({
    name: z.string(),
    category: z.enum(['government-institute', 'tourism-board', 'private-operator']),
    locations: z.array(z.string()),
    website: z.string().url(),
    isAffiliate: z.boolean().default(false),
    priceBandInr: z.string(),
    bestFor: z.string(),
    notes: z.string(),
    bookingLeadTime: z.string(),
  }),
});

const conditions = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/conditions' }),
  schema: z.object({
    id: z.string(),
    destination: z.string(),
    title: z.string(),
    status: z.enum(['open', 'caution', 'closed', 'booking-open']),
    category: z.enum(['snow', 'lift', 'road', 'permit', 'course']),
    summary: z.string(),
    sourceLabel: z.string(),
    sourceUrl: z.string().url(),
    checkedAt: z.string(),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    slug: z.string(),
    wpId: z.number().optional(),
    pillar: z.enum(['destination', 'guide', 'compare', 'course', 'field-report']),
    topic: z.enum(['skiing', 'trekking', 'paragliding', 'gear']).default('skiing'),
    destinations: z.array(z.enum(['gulmarg', 'auli', 'solang', 'kufri'])).default([]),
    author: z.string().default('travinfo-field-desk'),
    publishedAt: z.string(),
    updatedAt: z.string(),
    lastFieldVerified: z.string(),
    confidence: z.enum(['field-tested', 'operator-verified', 'desk-researched']),
    readingMinutes: z.number(),
    wordCount: z.number(),
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    featured: z.boolean().default(false),
    quickAnswer: z.object({
      summary: z.string(),
      budgetInr: z.string().optional(),
      bestWindow: z.string().optional(),
      difficulty: z.string().optional(),
      skipIf: z.string(),
    }),
    pros: z.array(z.string()).optional(),
    cons: z.array(z.string()).optional(),
    sources: z.array(
      z.object({
        label: z.string(),
        url: z.string().url(),
        checkedAt: z.string(),
      })
    ).default([]),
    faqs: z.array(
      z.object({
        q: z.string(),
        a: z.string(),
      })
    ).default([]),
    embedTool: z
      .enum(['cost-calculator', 'packing-checklist', 'compare-matrix', 'resort-quiz', 'season-heatmap'])
      .optional(),
    mergedFrom: z.array(z.string()).default([]),
  }),
});

export const collections = {
  authors,
  destinations,
  operators,
  conditions,
  guides,
};
