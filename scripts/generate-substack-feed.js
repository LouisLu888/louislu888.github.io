#!/usr/bin/env node

// Full-text RSS feed for Substack's importer (Settings → Import → paste URL).
// rss.xml only carries excerpts; Substack needs the whole post body, with
// absolute image URLs, to bring posts in as archive posts. Importing does not
// email subscribers.
//
// Posts already on Substack are listed in substack-skip.json (slugs, i.e. the
// filename without .md) and left out of the feed.
//
//   node scripts/generate-substack-feed.js   → public/substack-import.xml

import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { fileURLToPath } from 'url';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { BLOG_POST_FILES } from '../src/config/blogPosts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SITE_URL = 'https://www.jiabinlu.com';
const BLOG_POSTS_DIR = path.join(__dirname, '..', 'public', 'blog-posts');
const OUTPUT_FILE = path.join(__dirname, '..', 'public', 'substack-import.xml');
const SKIP_FILE = path.join(__dirname, 'substack-skip.json');

const escapeXml = (text = '') =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

// Site-relative links and images (/images/…) become absolute so Substack can
// fetch them; non-ASCII path segments are percent-encoded.
const absolutize = (html) =>
  html.replace(/(src|href)="(\/[^"]*)"/g, (_, attr, url) => `${attr}="${SITE_URL}${encodeURI(decodeURI(url))}"`);

const toHtml = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeStringify);

function renderPost(slug, { data, content }) {
  const url = `${SITE_URL}/blog/${encodeURI(slug)}`;
  const body = absolutize(String(toHtml.processSync(content)));
  const footer = `<hr><p><em>原文首发于 <a href="${url}">jiabinlu.com</a></em></p>`;
  return `
    <item>
      <title>${escapeXml(data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(data.date).toUTCString()}</pubDate>
      <description>${escapeXml(data.excerpt || '')}</description>
      <content:encoded><![CDATA[${(body + footer).replace(/]]>/g, ']]]]><![CDATA[>')}]]></content:encoded>
    </item>`;
}

const skip = new Set(fs.existsSync(SKIP_FILE) ? JSON.parse(fs.readFileSync(SKIP_FILE, 'utf8')) : []);

const posts = BLOG_POST_FILES.map((file) => ({
  slug: file.replace(/\.md$/, ''),
  ...matter(fs.readFileSync(path.join(BLOG_POSTS_DIR, file), 'utf8')),
}))
  .filter((p) => p.data.published !== false && !skip.has(p.slug))
  .sort((a, b) => new Date(b.data.date) - new Date(a.data.date));

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>卢佳斌 Jiabin Lu</title>
    <link>${SITE_URL}</link>
    <description>Full-text archive of jiabinlu.com for Substack import.</description>
    <language>zh-cn</language>${posts.map((p) => renderPost(p.slug, p)).join('')}
  </channel>
</rss>
`;

fs.writeFileSync(OUTPUT_FILE, feed);
console.log(`✅ ${posts.length} posts → ${path.relative(process.cwd(), OUTPUT_FILE)} (skipped ${skip.size} already on Substack)`);
