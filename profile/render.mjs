import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildAvatarGrid } from './lib/avatar-grid.mjs';
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');
const PREVIEW_PATH = path.join(__dirname, 'preview.html');

function buildSampleData(config) {
  const weeks = [];
  const baseDate = new Date('2025-12-21T00:00:00Z');
  let seed = 42;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let totalContributions = 0;
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(baseDate.getTime() + (w * 7 + d) * 86400000);
      const dateStr = dt.toISOString().slice(0, 10);
      const isStreakBand = w >= 24 && w <= 26 && !(w === 24 && d < 2) && !(w === 26 && d > 4);
      const r = nextRand();
      const count = isStreakBand ? 4 + Math.floor(r * 6) : r < 0.45 ? 0 : r < 0.72 ? 2 : r < 0.9 ? 5 : 9;
      const level =
        count === 0 ? 'NONE' :
        count <= 2 ? 'FIRST_QUARTILE' :
        count <= 5 ? 'SECOND_QUARTILE' :
        count <= 7 ? 'THIRD_QUARTILE' : 'FOURTH_QUARTILE';
      totalContributions += count;
      days.push({ date: dateStr, contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays: days });
  }

  const longestDates = [];
  for (let w = 24; w <= 26; w++) {
    for (let d = 0; d < 7; d++) {
      if (!(w === 24 && d < 2) && !(w === 26 && d > 4)) {
        longestDates.push(weeks[w].contributionDays[d].date);
      }
    }
  }

  return {
    username: config.username,
    followers: 12,
    stats: {
      commits: 248,
      prs: 18,
      issues: 14,
      stars: 27,
      repos: 15,
    },
    languages: [
      { name: 'TypeScript', size: 520000 },
      { name: 'Python', size: 210000 },
      { name: 'JavaScript', size: 120000 },
      { name: 'HTML', size: 90000 },
      { name: 'CSS', size: 60000 },
    ],
    calendar: {
      totalContributions,
      weeks,
      currentStreak: 5,
      currentStreakStart: '2026-12-16',
      currentStreakEnd: '2026-12-20',
      longestStreak: longestDates.length,
      longestStreakStart: longestDates[0],
      longestStreakEnd: longestDates.at(-1),
      longestStreakDates: longestDates,
    },
  };
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
    <img src="profile/cards/${name}-light.svg" alt="${alt}" width="${widthAttr}" />
  </picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectPair1 = projects.slice(0, 2).map((p, i) =>
    `  <a href="${p.url}">\n    ${pictureTag(`project-${i + 1}`, `${p.name} project card`, '49%')}\n  </a>`
  ).join('\n');

  const projectPair2 = projects.slice(2, 4).map((p, i) =>
    `  <a href="${p.url}">\n    ${pictureTag(`project-${i + 3}`, `${p.name} project card`, '49%')}\n  </a>`
  ).join('\n');

  const linkRow = links.map((l, i) =>
    `  <a href="${l.url}">\n    ${pictureTag(`link-${i + 1}`, `${l.label} link card`, '23%')}\n  </a>`
  ).join('\n');

  return `<p align="center">
  ${pictureTag('header', `${config.headerName} profile header`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.headerName} git log`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `${config.headerName} tech stack`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `${config.headerName} GitHub stats`, '49%')}
  ${pictureTag('languages', `${config.headerName} top languages`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `${config.headerName} contribution streak`, '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured projects heading', '100%')}
</p>

<p align="center">
${projectPair1}
</p>

<p align="center">
${projectPair2}
</p>

<p align="center">
${linkRow}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main footer', '100%')}
</p>
`;
}

function buildPreviewHtml(config) {
  const renderBlock = (mode) => {
    const bg = mode === 'dark' ? '#0D1117' : '#FFFFFF';
    const border = mode === 'dark' ? '#30363D' : '#D0D7DE';
    const text = mode === 'dark' ? '#E6EDF3' : '#1F2328';
    const cardImg = (name, w) => `<img src="cards/${name}-${mode}.svg" alt="${name} ${mode}" style="width:${w};height:auto;display:inline-block;vertical-align:top;" />`;
    const projects = (config.projects || []).slice(0, 4);
    const links = (config.links || []).slice(0, 4);

    return `
    <section style="background:${bg};color:${text};border:1px solid ${border};border-radius:12px;padding:24px;margin-bottom:32px;">
      <div style="font:600 13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;margin-bottom:14px;opacity:0.8;">
        GitHub README Preview · ${mode.toUpperCase()} MODE (896px GitHub README width)
      </div>
      <div style="max-width:896px;margin:0 auto;display:flex;flex-direction:column;gap:12px;">
        <div>${cardImg('header', '100%')}</div>
        <div>${cardImg('about', '100%')}</div>
        <div>${cardImg('stack', '100%')}</div>
        <div style="display:flex;justify-content:space-between;gap:2%;">
          ${cardImg('stats', '49%')}
          ${cardImg('languages', '49%')}
        </div>
        <div>${cardImg('streak', '100%')}</div>
        <div>${cardImg('projects-heading', '100%')}</div>
        <div style="display:flex;justify-content:space-between;gap:2%;">
          <a href="${projects[0].url}" target="_blank" style="width:49%;">${cardImg('project-1', '100%')}</a>
          <a href="${projects[1].url}" target="_blank" style="width:49%;">${cardImg('project-2', '100%')}</a>
        </div>
        <div style="display:flex;justify-content:space-between;gap:2%;">
          <a href="${projects[2].url}" target="_blank" style="width:49%;">${cardImg('project-3', '100%')}</a>
          <a href="${projects[3].url}" target="_blank" style="width:49%;">${cardImg('project-4', '100%')}</a>
        </div>
        <div style="display:flex;justify-content:space-between;gap:2.6%;">
          ${links.map((l, i) => `<a href="${l.url}" target="_blank" style="width:23%;">${cardImg(`link-${i + 1}`, '100%')}</a>`).join('')}
        </div>
        <div>${cardImg('footer', '100%')}</div>
      </div>
    </section>`;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${config.headerName} · GitHub Profile Cards Preview</title>
  <style>
    body { margin: 0; padding: 32px; background: #161124; color: #f5f3ff; font-family: system-ui, -apple-system, sans-serif; }
    .wrap { max-width: 960px; margin: 0 auto; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { margin: 0 0 24px; color: #c4b5fd; font-size: 14px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>${config.headerName} (@${config.username}) — Purple &amp; White SVG Profile Preview</h1>
    <p>Rendered at GitHub's README width (896px) in both Light and Dark mode. Animations loop every 12s.</p>
    ${renderBlock('light')}
    ${renderBlock('dark')}
  </div>
</body>
</html>`;
}

async function validateSvg(svg, fileName) {
  if (!svg.startsWith('<svg ') || !svg.trimEnd().endsWith('</svg>')) {
    throw new Error(`Invalid SVG root tags in ${fileName}`);
  }
  if (/<script\b/i.test(svg)) {
    throw new Error(`Forbidden <script> tag in ${fileName}`);
  }
  if (/:hover/i.test(svg)) {
    throw new Error(`Forbidden :hover rule in ${fileName}`);
  }
  if (/https?:\/\/(?![^"']*w3\.org)/i.test(svg)) {
    throw new Error(`Forbidden external URL in ${fileName}`);
  }
  // Strict XML/SVG validation via sharp/librsvg
  await sharp(Buffer.from(svg)).metadata();
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data = null;
  let isSample = false;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  } catch {
    data = buildSampleData(config);
    isSample = true;
  }

  const avatarPath = path.join(ROOT, config.avatar);
  const avatarGrid = await buildAvatarGrid(avatarPath, 40);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.colors[mode];
    outputs.push([`header-${mode}.svg`, await renderHeaderCard({ config, avatarGrid, palette, mode })]);
    outputs.push([`about-${mode}.svg`, await renderAboutCard({ config, palette })]);
    outputs.push([`stack-${mode}.svg`, await renderStackCard({ config, palette })]);
    outputs.push([`stats-${mode}.svg`, await renderStatsCard({ config, data, isSample, palette })]);
    outputs.push([`languages-${mode}.svg`, await renderLanguagesCard({ config, data, isSample, palette })]);
    outputs.push([`streak-${mode}.svg`, await renderStreakCard({ config, data, isSample, palette, mode })]);
    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeadingCard({ config, palette })]);

    const projects = (config.projects || []).slice(0, 4);
    for (let i = 0; i < projects.length; i++) {
      outputs.push([`project-${i + 1}-${mode}.svg`, await renderProjectCard({ project: projects[i], index: i, palette })]);
    }

    const links = (config.links || []).slice(0, 4);
    for (let i = 0; i < links.length; i++) {
      outputs.push([`link-${i + 1}-${mode}.svg`, await renderLinkCard({ link: links[i], index: i, palette })]);
    }

    outputs.push([`footer-${mode}.svg`, await renderFooterCard({ config, palette })]);
  }

  for (const [name, svg] of outputs) {
    await validateSvg(svg, name);
    await fs.writeFile(path.join(CARDS_DIR, name), svg, 'utf8');
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  await fs.writeFile(PREVIEW_PATH, buildPreviewHtml(config), 'utf8');

  console.log(`Rendered ${outputs.length} valid SVG cards (${isSample ? 'sample data' : 'live GitHub data'}) and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
