#!/usr/bin/env node

// GitHub Pages serves unknown paths through 404.html, so link crawlers (WeChat, Slack, X)
// see a "Page Not Found" title for SPA routes. For pages that get shared, write a copy of
// the built index.html at <route>/index.html with that page's own title and share meta.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(__dirname, '..', 'docs');
const SITE_URL = 'https://www.jiabinlu.com';

const PAGES = [
  {
    route: 'services',
    title: 'AI 落地与商业咨询 · 硅谷风哥 Jiabin Lu',
    description:
      '面向中小企业老板和团队的 AI 落地与商业咨询：45 分钟 ¥888，90 分钟 ¥1588，帮你看清 AI 该不该做、从哪个环节切进去、怎么做才不白花钱。前 Amazon、Apple 工程师，现在领导 Amplitude 的 GTM 转型和 AI 落地。',
    image: `${SITE_URL}/profile.jpg`,
  },
  // Career coaching page hidden for now (not offered yet).
  // {
  //   route: 'career',
  //   title: 'Senior / Staff / 一线经理面试辅导 · 硅谷风哥 Jiabin Lu',
  //   description:
  //     '面向科技行业华人的 Senior / Staff / 一线经理面试辅导：活干得漂亮，也要讲得出来。一对一改简历、打磨 3 个行为面试故事、英文模拟面试。30 分钟面试诊断 $49，四次套餐 $899。',
  //   image: `${SITE_URL}/profile.jpg`,
  // },
];

const escapeAttr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function setMeta(html, attr, key, value) {
  const pattern = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`meta ${attr}="${key}" not found in index.html`);
  return html.replace(pattern, `$1${escapeAttr(value)}$2`);
}

const base = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');

for (const page of PAGES) {
  const url = `${SITE_URL}/${page.route}`;
  let html = base.replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(page.title)}</title>`);
  html = setMeta(html, 'name', 'title', page.title);
  html = setMeta(html, 'name', 'description', page.description);
  for (const prefix of ['og', 'twitter']) {
    html = setMeta(html, 'property', `${prefix}:url`, url);
    html = setMeta(html, 'property', `${prefix}:title`, page.title);
    html = setMeta(html, 'property', `${prefix}:description`, page.description);
    html = setMeta(html, 'property', `${prefix}:image`, page.image);
  }

  const outDir = path.join(DOCS_DIR, page.route);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  console.log(`✅ Page shell: /${page.route}/index.html`);
}
