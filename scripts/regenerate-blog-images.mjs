#!/usr/bin/env node
/**
 * Regenerate blog hero images using Gemini AI.
 * Maps each blog post to a castle-specific scene prompt based on its category/title.
 * Saves to public/images/blog/{slug}.webp and updates blogPosts.ts
 *
 * Usage: GEMINI_API_KEY=xxx node scripts/regenerate-blog-images.mjs
 *   or:  node scripts/regenerate-blog-images.mjs  (reads from agents/.env)
 */

import fs from 'fs';
import path from 'path';
import { generateImage, loadApiKey } from './gemini-image.mjs';

const API_KEY = process.env.GEMINI_API_KEY || loadApiKey();
if (!API_KEY) { console.error('No GEMINI_API_KEY found'); process.exit(1); }

const PROJECT_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BLOG_DATA = path.join(PROJECT_ROOT, 'src/data/blogPosts.ts');
const IMAGE_DIR = path.join(PROJECT_ROOT, 'public/images/blog');

const STYLE = 'Professional editorial travel photography, 16:9 landscape ratio, warm golden-hour lighting, luxury hospitality aesthetic, sharp focus, high-end magazine quality. British castle architecture.';

const PROMPT_MAP = {
  wedding: (title) => `A grand British castle wedding scene: elegantly dressed couple in a castle courtyard with towers and stone archways draped in white flowers and soft candlelight. ${STYLE}`,
  hen: (title) => `A group of women celebrating in a luxurious castle great hall with champagne, festive decorations, stone walls and chandelier lighting. ${STYLE}`,
  stag: (title) => `A group of men enjoying whisky in a castle library with leather armchairs, roaring fireplace, wood panelling and antique portraits. ${STYLE}`,
  scottish: (title) => `A dramatic Scottish Highland castle perched beside a misty loch at golden hour, rugged mountains in the background, heather in the foreground. ${STYLE}`,
  wales: (title) => `A historic Welsh castle surrounded by green valleys and mountains, stone towers against a dramatic sky, sheep grazing in the foreground. ${STYLE}`,
  lake_district: (title) => `An elegant castle nestled among the Lake District fells, reflected in a still lake at sunset, English countryside. ${STYLE}`,
  yorkshire: (title) => `A stately Yorkshire castle amid rolling green hills and dry stone walls, warm afternoon light, quintessentially English. ${STYLE}`,
  cornwall: (title) => `A castle perched on Cornish cliffs overlooking the Atlantic ocean, dramatic waves, golden sunset light. ${STYLE}`,
  dog: (title) => `A happy dog on the manicured grounds of a British castle, castle towers in the background, sunny day, lush green lawns. ${STYLE}`,
  hot_tub: (title) => `A luxury hot tub on a castle terrace at dusk, castle turrets silhouetted against a purple sunset sky, steam rising, fairy lights. ${STYLE}`,
  budget: (title) => `A charming small British tower house castle at sunset, cozy and inviting with warm window light, wildflower garden, affordable luxury feel. ${STYLE}`,
  luxury: (title) => `An opulent castle interior with grand four-poster bed, silk drapes, antique furniture, crystal chandelier, roaring fireplace, fresh flowers. ${STYLE}`,
  christmas: (title) => `A British castle decorated for Christmas with wreaths, garlands, snow on the turrets, warm candlelight from windows, a grand Christmas tree visible inside. ${STYLE}`,
  new_year: (title) => `A castle lit up at night with fireworks above the towers, festive atmosphere, stars in the sky, elegant celebration. ${STYLE}`,
  family: (title) => `A family exploring the grounds of a beautiful British castle, children running on the lawn, castle towers in the background, sunny day. ${STYLE}`,
  romantic: (title) => `A romantic castle tower room with four-poster bed, candlelight, roses, view through a stone window of moonlit countryside. ${STYLE}`,
  spa: (title) => `A luxury spa treatment room inside a castle, stone walls, soft lighting, plush towels, wellness atmosphere with historic elegance. ${STYLE}`,
  group: (title) => `A long dining table set for a feast in a castle great hall, candelabras, historic tapestries, stone arches, warm ambient lighting. ${STYLE}`,
  history: (title) => `An ancient British castle ruin dramatically lit at twilight, centuries of history visible in the weathered stone, atmospheric mist. ${STYLE}`,
  packing: (title) => `A packed vintage leather suitcase open in a castle bedroom, castle window view in the background, warm tones, travel preparation. ${STYLE}`,
  comparison: (title) => `Split view of a grand castle exterior and a modern luxury hotel side by side, contrasting historic grandeur with contemporary elegance. ${STYLE}`,
  summer: (title) => `A British castle with extensive grounds in full summer, archery range, gardens in bloom, guests enjoying outdoor activities, blue sky. ${STYLE}`,
  airbnb: (title) => `A beautifully restored castle interior available for rent, modern comfort meets medieval architecture, cozy living room with stone fireplace. ${STYLE}`,
  generic: (title) => `A majestic British castle at golden hour with dramatic sky, surrounded by lush grounds, towers and battlements, luxury heritage travel aesthetic. ${STYLE}`,
};

function getPromptForPost(post) {
  const t = (post.title + ' ' + post.slug + ' ' + post.category).toLowerCase();
  if (t.includes('wedding') && !t.includes('hen') && !t.includes('stag')) return PROMPT_MAP.wedding(post.title);
  if (t.includes('hen party') || t.includes('hen do')) return PROMPT_MAP.hen(post.title);
  if (t.includes('stag')) return PROMPT_MAP.stag(post.title);
  if (t.includes('dog') || t.includes('pet')) return PROMPT_MAP.dog(post.title);
  if (t.includes('hot tub')) return PROMPT_MAP.hot_tub(post.title);
  if (t.includes('christmas') || t.includes('festive')) return PROMPT_MAP.christmas(post.title);
  if (t.includes('new year')) return PROMPT_MAP.new_year(post.title);
  if (t.includes('spa')) return PROMPT_MAP.spa(post.title);
  if (t.includes('romantic') || t.includes('couples')) return PROMPT_MAP.romantic(post.title);
  if (t.includes('family') || t.includes('kid')) return PROMPT_MAP.family(post.title);
  if (t.includes('group') || t.includes('large')) return PROMPT_MAP.group(post.title);
  if (t.includes('budget') || t.includes('cheap') || t.includes('under £')) return PROMPT_MAP.budget(post.title);
  if (t.includes('luxury') || t.includes('5 star') || t.includes('five star')) return PROMPT_MAP.luxury(post.title);
  if (t.includes('scotland') || t.includes('scottish') || t.includes('highland')) return PROMPT_MAP.scottish(post.title);
  if (t.includes('wales') || t.includes('welsh') || t.includes('pembrokeshire')) return PROMPT_MAP.wales(post.title);
  if (t.includes('lake district') || t.includes('cumbria')) return PROMPT_MAP.lake_district(post.title);
  if (t.includes('yorkshire')) return PROMPT_MAP.yorkshire(post.title);
  if (t.includes('cornwall') || t.includes('devon')) return PROMPT_MAP.cornwall(post.title);
  if (t.includes('summer') || t.includes('outdoor')) return PROMPT_MAP.summer(post.title);
  if (t.includes('packing')) return PROMPT_MAP.packing(post.title);
  if (t.includes('history')) return PROMPT_MAP.history(post.title);
  if (t.includes('airbnb')) return PROMPT_MAP.airbnb(post.title);
  if (t.includes('vs') || t.includes('comparison')) return PROMPT_MAP.comparison(post.title);
  return PROMPT_MAP.generic(post.title);
}

function extractBlogPosts(tsContent) {
  const posts = [];
  const regex = /\{\s*slug:\s*'([^']+)',\s*title:\s*'([^']*(?:\\.[^']*)*)',[\s\S]*?category:\s*'([^']+)',[\s\S]*?image:\s*'([^']+)'/g;
  let match;
  while ((match = regex.exec(tsContent)) !== null) {
    posts.push({ slug: match[1], title: match[2].replace(/\\'/g, "'"), category: match[3], image: match[4] });
  }
  return posts;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  if (!fs.existsSync(IMAGE_DIR)) fs.mkdirSync(IMAGE_DIR, { recursive: true });

  const tsContent = fs.readFileSync(BLOG_DATA, 'utf-8');
  const posts = extractBlogPosts(tsContent);
  console.log(`Found ${posts.length} blog posts to process.\n`);

  let updated = tsContent;
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const outputPath = path.join(IMAGE_DIR, `${post.slug}.png`);
    const localRef = `/images/blog/${post.slug}.png`;

    if (fs.existsSync(outputPath)) {
      console.log(`[${i + 1}/${posts.length}] SKIP (exists): ${post.slug}`);
      updated = updated.replace(post.image, localRef);
      successCount++;
      continue;
    }

    const prompt = getPromptForPost(post);
    console.log(`[${i + 1}/${posts.length}] Generating: ${post.slug}`);
    console.log(`  Category: ${post.category} | Prompt type: ${prompt.slice(0, 60)}...`);

    const result = await generateImage(prompt, outputPath, API_KEY);

    if (result.success) {
      console.log(`  OK (${result.model}, ${(result.size / 1024).toFixed(0)}KB)`);
      updated = updated.replace(post.image, localRef);
      successCount++;
    } else {
      console.log(`  FAILED: ${result.error}`);
      failCount++;
    }

    // Rate limit: 10 requests/min on free tier
    if (i < posts.length - 1) await sleep(7000);
  }

  fs.writeFileSync(BLOG_DATA, updated, 'utf-8');
  console.log(`\nDone! ${successCount} generated, ${failCount} failed.`);
  console.log(`Updated: ${BLOG_DATA}`);
}

main().catch(err => { console.error(err); process.exit(1); });
