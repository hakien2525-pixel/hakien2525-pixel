import { renderIcon } from './icons.mjs';
import { textToPixelCoords } from './pixel-font.mjs';
import { buildFontCss, buildWaveKeyframes, esc, mulberry32, shortHash, wrapSvg, wrapText } from './svg-utils.mjs';

function sampleBadge(palette, x, y) {
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="6" fill="${palette.accentSoft}" stroke="${palette.border}" stroke-width="1" />
    <rect x="8" y="7" width="8" height="8" rx="2" fill="${palette.accent}" />
    <text x="22" y="15" font-size="10.5" font-weight="700" fill="${palette.secondary}">Sample data</text>
  </g>`;
}

export async function renderHeaderCard({ config, avatarGrid, palette, mode }) {
  const width = 1280;
  const height = 420;
  const isDark = mode === 'dark';

  // 40x40 face grid on the left
  const faceX = 42;
  const faceY = 40;
  const facePitch = 8.5;
  const faceSq = 7;
  const faceRects = [];

  for (let row = 0; row < avatarGrid.length; row++) {
    for (let col = 0; col < avatarGrid[row].length; col++) {
      const rawShade = avatarGrid[row][col];
      const shadeIdx = rawShade === 0 ? 0 : (isDark ? 7 - rawShade : rawShade);
      const fill = palette.face[shadeIdx];
      const wave = Math.min(15, Math.floor(((row + col) / 78) * 15));
      const x = (faceX + col * facePitch).toFixed(1);
      const y = (faceY + row * facePitch).toFixed(1);
      faceRects.push(`<rect class="hw${wave}" x="${x}" y="${y}" width="${faceSq}" height="${faceSq}" rx="1.8" fill="${fill}" />`);
    }
  }

  // Right side: contribution grid -> pixel name "HA KIEN"
  const gridCols = 44;
  const gridRows = 11;
  const gridX = 424;
  const gridY = 84;
  const gridPitch = 18;
  const gridSq = 14;

  const rand = mulberry32(25250399);
  const bgRects = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const rnd = rand();
      const lvl = rnd < 0.65 ? 0 : 1;
      const wave = Math.min(11, Math.floor((c / (gridCols - 1)) * 11));
      const x = gridX + c * gridPitch;
      const y = gridY + r * gridPitch;
      bgRects.push(`<rect class="bgw${wave}" x="${x}" y="${y}" width="${gridSq}" height="${gridSq}" rx="3" fill="${palette.squares[lvl]}" />`);
    }
  }

  const pixelName = textToPixelCoords(config.headerName || 'HA KIEN');
  const offsetCol = Math.max(0, Math.floor((gridCols - pixelName.width) / 2));
  const offsetRow = Math.max(0, Math.floor((gridRows - pixelName.height) / 2));
  const nameFill = isDark ? '#FFFFFF' : palette.accent;
  const sweepFill = isDark ? '#C4B5FD' : '#A78BFA';

  const nameRects = [];
  const sweepRects = [];
  const maxCol = Math.max(1, pixelName.width - 1);

  for (const pt of pixelName.coords) {
    const c = offsetCol + pt.col;
    const r = offsetRow + pt.row;
    const x = gridX + c * gridPitch;
    const y = gridY + r * gridPitch;
    const wave = Math.min(15, Math.floor((pt.col / maxCol) * 15));
    nameRects.push(`<rect class="nw${wave}" x="${x}" y="${y}" width="${gridSq}" height="${gridSq}" rx="3" fill="${nameFill}" />`);
    sweepRects.push(`<rect class="sw${wave}" x="${x}" y="${y}" width="${gridSq}" height="${gridSq}" rx="3" fill="${sweepFill}" />`);
  }

  const topTag = `@${config.username}`;
  const badgeText = 'PURPLE & WHITE';
  const roleText = config.role;
  const locText = `${config.location}  ·  Lac Hong University`;

  // Extra decorative square bar
  const accentBar = Array.from({ length: 12 }, (_, i) => {
    const lvl = i < 4 ? 4 : i < 8 ? 3 : 2;
    return `<rect class="hw${i % 16}" x="${424 + i * 16}" y="370" width="11" height="11" rx="2.5" fill="${palette.squares[lvl]}" />`;
  }).join('\n    ');

  const faceCss = buildWaveKeyframes('hw', 16, { startPct: 1.5, spanPct: 14, holdEndPct: 86, fromTransform: 'scale(0.55)', fromOpacity: 0.1 });
  const bgCss = buildWaveKeyframes('bgw', 12, { startPct: 1, spanPct: 10, holdEndPct: 86, fromTransform: 'scale(0.75)', fromOpacity: 0.25 });

  const nameCssLines = [];
  for (let i = 0; i < 16; i++) {
    const t0 = 13 + (i / 15) * 14;
    const t1 = t0 + 3;
    const t2 = 85 + (i / 15) * 3;
    const t3 = t2 + 4.5;
    nameCssLines.push(
      `@keyframes nw${i} { 0%, ${t0.toFixed(1)}% { opacity: 0; transform: scale(0.55); } ${t1.toFixed(1)}%, ${t2.toFixed(1)}% { opacity: 1; transform: scale(1); } ${t3.toFixed(1)}%, 100% { opacity: 0; transform: scale(0.55); } }`,
      `.nw${i} { transform-box: fill-box; transform-origin: center; animation: nw${i} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`
    );

    const s0 = 33 + (i / 15) * 14;
    const s1 = s0 + 2.5;
    const s2 = s1 + 4;
    nameCssLines.push(
      `@keyframes sw${i} { 0%, ${s0.toFixed(1)}% { opacity: 0; } ${s1.toFixed(1)}% { opacity: 0.85; } ${s2.toFixed(1)}%, 100% { opacity: 0; } }`,
      `.sw${i} { animation: sw${i} 12s ease-in-out infinite; }`
    );
  }

  const fontCss = await buildFontCss(topTag + badgeText + roleText + locText);
  const body = `
  <rect x="30" y="28" width="364" height="364" rx="14" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
  <g>${faceRects.join('')}</g>

  <text x="424" y="64" font-size="13" font-weight="700" fill="${palette.accent}">${esc(topTag)}</text>
  <g transform="translate(1078, 46)">
    <rect x="0" y="0" width="138" height="24" rx="6" fill="${palette.accentSoft}" stroke="${palette.border}" stroke-width="1" />
    <rect x="10" y="7" width="10" height="10" rx="2.5" fill="${palette.accent}" />
    <text x="27" y="16" font-size="11" font-weight="700" fill="${palette.text}">${esc(badgeText)}</text>
  </g>

  <g>${bgRects.join('')}</g>
  <g>${nameRects.join('')}</g>
  <g opacity="0">${sweepRects.join('')}</g>

  <text x="424" y="316" font-size="22" font-weight="700" fill="${palette.text}">${esc(roleText)}</text>
  <g transform="translate(424, 333)">
    <rect x="0" y="3" width="10" height="10" rx="2.5" fill="${palette.accent}" />
    <text x="18" y="13" font-size="14" font-weight="400" fill="${palette.secondary}">${esc(locText)}</text>
  </g>
  <g>
    ${accentBar}
  </g>`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - GitHub Profile Header`,
    fontCss,
    extraCss: [faceCss, bgCss, nameCssLines.join('\n')].join('\n'),
    body,
    palette,
  });
}

export async function renderAboutCard({ config, palette }) {
  const width = 1280;
  const height = 310;
  const commits = (config.about || []).slice(0, 4);

  const headerText = '$ git log --graph --oneline -n 4';
  const branchBadge = 'main';
  let allText = headerText + branchBadge + 'HEAD -> main';

  const rowStartY = 98;
  const rowGap = 52;
  const lineLen = Math.max(1, (commits.length - 1) * rowGap);

  const rows = commits.map((item, idx) => {
    const hash = shortHash(`${item.date}:${item.message}`);
    const isHead = idx === 0;
    const y = rowStartY + idx * rowGap;
    allText += hash + item.message + item.date;

    const headPill = isHead
      ? `<g transform="translate(178, ${y - 14})">
          <rect x="0" y="0" width="102" height="22" rx="6" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-width="1" />
          <text x="51" y="15" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.accent}">HEAD -&gt; main</text>
        </g>`
      : '';
    const msgX = isHead ? 294 : 178;

    return `<g class="ab${idx}">
      <rect x="44" y="${y - 9}" width="12" height="12" rx="3" fill="${isHead ? palette.accent : palette.squares[3]}" stroke="${palette.card}" stroke-width="2" />
      <text x="78" y="${y + 2}" font-size="14" font-weight="700" fill="${palette.accent}">${hash}</text>
      ${headPill}
      <text x="${msgX}" y="${y + 2}" font-size="15" font-weight="400" fill="${palette.text}">${esc(item.message)}</text>
      <rect x="1156" y="${y - 13}" width="84" height="22" rx="6" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
      <text x="1198" y="${y + 2}" text-anchor="middle" font-size="12" font-weight="700" fill="${palette.secondary}">${esc(item.date)}</text>
    </g>`;
  }).join('\n');

  const waveCss = buildWaveKeyframes('ab', Math.max(1, commits.length), {
    startPct: 4,
    spanPct: 16,
    holdEndPct: 86,
    fromTransform: 'translateX(-14px)',
    fromOpacity: 0,
  });

  const branchCss = `
@keyframes drawBranch {
  0%, 3% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
  20%, 86% { stroke-dashoffset: 0; opacity: 1; }
  92%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
}
.branchLine {
  stroke-dasharray: ${lineLen};
  stroke-dashoffset: 0;
  animation: drawBranch 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}`;

  const fontCss = await buildFontCss(allText);
  const body = `
  <rect x="30" y="24" width="1220" height="44" rx="10" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1" />
  <rect x="46" y="40" width="12" height="12" rx="3" fill="${palette.accent}" />
  <text x="70" y="51" font-size="14" font-weight="700" fill="${palette.text}">${esc(headerText)}</text>
  <rect x="1172" y="34" width="62" height="24" rx="6" fill="${palette.accentSoft}" stroke="${palette.border}" stroke-width="1" />
  <text x="1203" y="50" text-anchor="middle" font-size="12" font-weight="700" fill="${palette.accent}">${branchBadge}</text>

  <line class="branchLine" x1="50" y1="${rowStartY - 3}" x2="50" y2="${rowStartY - 3 + lineLen}" stroke="${palette.squares[3]}" stroke-width="3" stroke-linecap="round" />
  ${rows}`;

  return wrapSvg({
    width,
    height,
    title: `About ${config.headerName} - Git Log`,
    fontCss,
    extraCss: waveCss + branchCss,
    body,
    palette,
  });
}

export async function renderStackCard({ config, palette }) {
  const width = 1280;
  const height = 340;
  const tools = (config.stack || []).slice(0, 16);

  const title = 'TECH STACK';
  const subtitle = `${tools.length} tools · 2 x 8 square grid`;
  let allText = title + subtitle + tools.map((t) => t.name).join('');

  const cols = 8;
  const tileW = 138;
  const tileH = 104;
  const gap = 14;
  const startX = 39;
  const startY = 86;

  const tiles = tools.map((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const iconSvg = renderIcon(tool.icon, x + (tileW - 32) / 2, y + 20, 32, idx % 2 === 0 ? palette.accent : palette.text);
    const sqDot = `<rect x="${x + 10}" y="${y + 10}" width="7" height="7" rx="1.8" fill="${palette.squares[(idx % 4) + 1]}" />`;

    return `<g class="st${idx}">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.2" />
      ${sqDot}
      ${iconSvg}
      <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.text}">${esc(tool.name)}</text>
    </g>`;
  }).join('\n');

  const waveCss = buildWaveKeyframes('st', Math.max(1, tools.length), {
    startPct: 2,
    spanPct: 20,
    holdEndPct: 85,
    fromTransform: 'scaleX(0.18) scaleY(0.86)',
    fromOpacity: 0,
  });

  const fontCss = await buildFontCss(allText);
  const body = `
  <rect x="39" y="34" width="14" height="14" rx="3.5" fill="${palette.accent}" />
  <text x="64" y="47" font-size="17" font-weight="700" fill="${palette.text}">${title}</text>
  <text x="1241" y="47" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondary}">${esc(subtitle)}</text>
  ${tiles}`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - Tech Stack`,
    fontCss,
    extraCss: waveCss,
    body,
    palette,
  });
}

export async function renderStatsCard({ config, data, isSample, palette }) {
  const width = 630;
  const height = 380;
  const stats = data.stats;

  const items = [
    { label: 'Commits', value: stats.commits, ref: 800, shade: 4 },
    { label: 'PRs', value: stats.prs, ref: 80, shade: 3 },
    { label: 'Issues', value: stats.issues, ref: 80, shade: 2 },
    { label: 'Stars', value: stats.stars, ref: 80, shade: 4 },
    { label: 'Repos', value: stats.repos, ref: 40, shade: 3 },
  ];

  const title = 'GITHUB STATS';
  const followersText = `Followers: ${data.followers}`;
  let allText = title + followersText + (isSample ? 'Sample data' : '') + items.map((i) => `${i.label}${i.value}`).join('');

  const maxBlocks = 11;
  const blockW = 62;
  const blockH = 14;
  const blockGap = 4;
  const baselineY = 318;
  const colPitch = 108;
  const startX = 67;

  const blocksSvg = [];
  const labelSvg = [];

  items.forEach((item, colIdx) => {
    const cx = startX + colIdx * colPitch;
    const count = item.value === 0
      ? 1
      : Math.min(maxBlocks, Math.max(2, Math.round((Math.log10(item.value + 1) / Math.log10(item.ref + 1)) * maxBlocks)));

    for (let b = 0; b < count; b++) {
      const y = baselineY - (b + 1) * (blockH + blockGap);
      const wave = Math.min(13, colIdx + b);
      const shadeIdx = b === count - 1 ? 4 : Math.min(4, Math.max(1, item.shade - (b % 2)));
      blocksSvg.push(`<rect class="sb${wave}" x="${cx}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[shadeIdx]}" />`);
    }

    const topY = baselineY - count * (blockH + blockGap) - 10;
    const numWave = Math.min(13, colIdx + count);
    labelSvg.push(`<text class="sb${numWave}" x="${cx + blockW / 2}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}">${item.value}</text>`);
    labelSvg.push(`<text x="${cx + blockW / 2}" y="344" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.secondary}">${item.label}</text>`);
  });

  const waveCss = buildWaveKeyframes('sb', 14, {
    startPct: 2,
    spanPct: 20,
    holdEndPct: 85,
    fromTransform: 'translateY(-24px) scale(0.88)',
    fromOpacity: 0,
  });

  const fontCss = await buildFontCss(allText);
  const topRight = isSample
    ? sampleBadge(palette, 498, 28)
    : `<text x="594" y="45" text-anchor="end" font-size="12.5" font-weight="700" fill="${palette.secondary}">${esc(followersText)}</text>`;

  const body = `
  <rect x="36" y="32" width="14" height="14" rx="3.5" fill="${palette.accent}" />
  <text x="60" y="45" font-size="16.5" font-weight="700" fill="${palette.text}">${title}</text>
  ${topRight}
  <line x1="44" y1="${baselineY + 4}" x2="586" y2="${baselineY + 4}" stroke="${palette.border}" stroke-width="1.5" />
  ${blocksSvg.join('\n  ')}
  ${labelSvg.join('\n  ')}`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - GitHub Stats`,
    fontCss,
    extraCss: waveCss,
    body,
    palette,
  });
}

function allocatePercentages(languages) {
  const top = languages.slice(0, 4);
  const restSize = languages.slice(4).reduce((s, l) => s + l.size, 0);
  const buckets = [...top];
  if (restSize > 0) buckets.push({ name: 'Other', size: restSize });

  const total = buckets.reduce((s, b) => s + b.size, 0) || 1;
  const raw = buckets.map((b) => {
    const exact = (b.size / total) * 100;
    const floor = Math.floor(exact);
    return { name: b.name, pct: floor, rem: exact - floor };
  });

  let remainder = 100 - raw.reduce((s, r) => s + r.pct, 0);
  const order = raw.map((_, i) => i).sort((a, b) => raw[b].rem - raw[a].rem);
  for (let i = 0; i < remainder; i++) {
    raw[order[i % order.length]].pct += 1;
  }

  return raw.filter((r) => r.pct > 0);
}

export async function renderLanguagesCard({ config, data, isSample, palette }) {
  const width = 630;
  const height = 380;
  const title = 'TOP LANGUAGES';
  const langs = allocatePercentages(data.languages || []);
  let allText = title + (isSample ? 'Sample data' : '') + langs.map((l) => `${l.name}${l.pct}%`).join('');

  // Flatten 100 squares
  const cells = [];
  langs.forEach((lang, lIdx) => {
    const color = palette.languages[lIdx % palette.languages.length];
    for (let k = 0; k < lang.pct; k++) cells.push(color);
  });
  while (cells.length < 100) cells.push(palette.squares[0]);

  const gridX = 36;
  const gridY = 92;
  const sq = 20;
  const pitch = 24;
  const gridRects = [];

  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const x = gridX + col * pitch;
    const y = gridY + row * pitch;
    const wave = Math.min(19, Math.floor((i / 99) * 19));
    gridRects.push(`<rect class="lg${wave}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cells[i]}" />`);
  }

  const legend = langs.map((lang, idx) => {
    const color = palette.languages[idx % palette.languages.length];
    const y = 104 + idx * 46;
    const barW = Math.max(8, Math.round((lang.pct / 100) * 260));
    const wave = Math.min(19, idx * 4);
    return `<g class="lg${wave}">
      <rect x="314" y="${y}" width="14" height="14" rx="3.5" fill="${color}" />
      <text x="338" y="${y + 12}" font-size="14" font-weight="700" fill="${palette.text}">${esc(lang.name)}</text>
      <text x="588" y="${y + 12}" text-anchor="end" font-size="13.5" font-weight="700" fill="${palette.secondary}">${lang.pct}%</text>
      <rect x="314" y="${y + 22}" width="274" height="6" rx="3" fill="${palette.squares[0]}" />
      <rect x="314" y="${y + 22}" width="${barW}" height="6" rx="3" fill="${color}" />
    </g>`;
  }).join('\n  ');

  const waveCss = buildWaveKeyframes('lg', 20, {
    startPct: 2,
    spanPct: 20,
    holdEndPct: 85,
    fromTransform: 'scale(0.6)',
    fromOpacity: 0.1,
  });

  const fontCss = await buildFontCss(allText);
  const topRight = isSample ? sampleBadge(palette, 498, 28) : '';

  const body = `
  <rect x="36" y="32" width="14" height="14" rx="3.5" fill="${palette.accent}" />
  <text x="60" y="45" font-size="16.5" font-weight="700" fill="${palette.text}">${title}</text>
  ${topRight}
  ${gridRects.join('\n  ')}
  ${legend}`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - Top Languages`,
    fontCss,
    extraCss: waveCss,
    body,
    palette,
  });
}

function levelToShade(level, count) {
  if (count === 0 || level === 'NONE') return 0;
  if (level === 'FIRST_QUARTILE') return 1;
  if (level === 'SECOND_QUARTILE') return 2;
  if (level === 'THIRD_QUARTILE') return 3;
  return 4;
}

export async function renderStreakCard({ config, data, isSample, palette, mode }) {
  const width = 1280;
  const height = 344;
  const cal = data.calendar;
  const weeks = (cal.weeks || []).slice(-53);
  const streakSet = new Set(cal.longestStreakDates || []);
  const streakList = cal.longestStreakDates || [];

  const title = 'CONTRIBUTION STREAK';
  const sub = `@${config.username}`;
  const cards = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: String(cal.totalContributions),
      range: weeks.length > 0
        ? `${weeks[0].contributionDays[0]?.date || ''} -> ${weeks[weeks.length - 1].contributionDays.at(-1)?.date || ''}`
        : 'Past year',
    },
    {
      label: 'CURRENT STREAK',
      value: `${cal.currentStreak} days`,
      range: cal.currentStreakStart ? `${cal.currentStreakStart} -> ${cal.currentStreakEnd}` : 'No active streak',
    },
    {
      label: 'LONGEST STREAK',
      value: `${cal.longestStreak} days`,
      range: cal.longestStreakStart ? `${cal.longestStreakStart} -> ${cal.longestStreakEnd}` : 'N/A',
    },
  ];

  let allText = title + sub + (isSample ? 'Sample data' : '') + cards.map((c) => c.label + c.value + c.range).join('');

  const startX = 36;
  const startY = 74;
  const pitch = 22.8;
  const sq = 18;
  const gridRects = [];
  const streakRects = [];
  const streakHighlight = mode === 'dark' ? '#FFFFFF' : palette.accent;
  const streakStroke = mode === 'dark' ? palette.accent : '#1E1035';

  weeks.forEach((week, wIdx) => {
    const wave = Math.min(15, Math.floor((wIdx / Math.max(1, weeks.length - 1)) * 15));
    (week.contributionDays || []).forEach((day, dIdx) => {
      const x = (startX + wIdx * pitch).toFixed(1);
      const y = (startY + dIdx * pitch).toFixed(1);
      const shade = levelToShade(day.contributionLevel, day.contributionCount);
      gridRects.push(`<rect class="yw${wave}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[shade]}" />`);

      if (streakSet.has(day.date)) {
        const sIdx = streakList.indexOf(day.date);
        const sWave = Math.min(15, Math.floor((sIdx / Math.max(1, streakList.length - 1)) * 15));
        streakRects.push(`<rect class="ls${sWave}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${streakHighlight}" stroke="${streakStroke}" stroke-width="1.5" />`);
      }
    });
  });

  const baseCss = buildWaveKeyframes('yw', 16, {
    startPct: 1.5,
    spanPct: 15,
    holdEndPct: 86,
    fromTransform: 'scale(0.65)',
    fromOpacity: 0.15,
  });

  const streakCssLines = [];
  for (let i = 0; i < 16; i++) {
    const t0 = 18 + (i / 15) * 16;
    const t1 = t0 + 2.5;
    const t2 = 86 + (i / 15) * 3;
    const t3 = t2 + 4;
    streakCssLines.push(
      `@keyframes ls${i} { 0%, ${t0.toFixed(1)}% { opacity: 0; transform: scale(0.5); } ${t1.toFixed(1)}%, ${t2.toFixed(1)}% { opacity: 1; transform: scale(1.06); } ${t3.toFixed(1)}%, 100% { opacity: 0; transform: scale(0.5); } }`,
      `.ls${i} { transform-box: fill-box; transform-origin: center; animation: ls${i} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`
    );
  }

  const statBoxes = cards.map((c, idx) => {
    const x = 36 + idx * 410;
    return `<g transform="translate(${x}, 248)">
      <rect x="0" y="0" width="388" height="72" rx="12" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.2" />
      <text x="18" y="24" font-size="11.5" font-weight="700" fill="${palette.secondary}">${esc(c.label)}</text>
      <text x="18" y="54" font-size="22" font-weight="700" fill="${idx === 2 ? palette.accent : palette.text}">${esc(c.value)}</text>
      <text x="370" y="54" text-anchor="end" font-size="11.5" font-weight="400" fill="${palette.secondary}">${esc(c.range)}</text>
    </g>`;
  }).join('\n  ');

  const fontCss = await buildFontCss(allText);
  const topRight = isSample
    ? sampleBadge(palette, 1148, 22)
    : `<text x="1244" y="42" text-anchor="end" font-size="13" font-weight="700" fill="${palette.secondary}">${esc(sub)}</text>`;

  const body = `
  <rect x="36" y="28" width="14" height="14" rx="3.5" fill="${palette.accent}" />
  <text x="60" y="41" font-size="17" font-weight="700" fill="${palette.text}">${title}</text>
  ${topRight}
  ${gridRects.join('\n  ')}
  ${streakRects.join('\n  ')}
  ${statBoxes}`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - Contribution Streak`,
    fontCss,
    extraCss: baseCss + streakCssLines.join('\n'),
    body,
    palette,
  });
}

export async function renderProjectsHeadingCard({ config, palette }) {
  const width = 1280;
  const height = 80;
  const title = 'FEATURED PROJECTS';
  const sub = '4 repositories · click any card to inspect';
  const fontCss = await buildFontCss(title + sub);

  const sqs = [0, 1, 2, 3, 4].map((i) =>
    `<rect class="ph${i}" x="${1118 + i * 24}" y="31" width="16" height="16" rx="4" fill="${palette.squares[i]}" />`
  ).join('\n  ');

  const waveCss = buildWaveKeyframes('ph', 5, { startPct: 2, spanPct: 12, holdEndPct: 86 });
  const body = `
  <rect x="36" y="32" width="16" height="16" rx="4" fill="${palette.accent}" />
  <text x="64" y="46" font-size="18" font-weight="700" fill="${palette.text}">${title}</text>
  <text x="278" y="46" font-size="13.5" font-weight="400" fill="${palette.secondary}">${esc(sub)}</text>
  ${sqs}`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - Featured Projects`,
    fontCss,
    extraCss: waveCss,
    body,
    palette,
  });
}

export async function renderProjectCard({ project, index, palette }) {
  const width = 630;
  const height = 240;
  const descLines = wrapText(project.description, 48).slice(0, 2);
  const tags = (project.tags || []).slice(0, 3);

  let allText = project.name + descLines.join('') + project.language + tags.join('') + '↗';
  const fontCss = await buildFontCss(allText);

  // 3x3 decorative square mosaic top-right
  const mosaic = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const lvl = ((idx + index) % 4) + 1;
      mosaic.push(`<rect class="pm${idx}" x="${534 + c * 16}" y="${28 + r * 16}" width="12" height="12" rx="3" fill="${palette.squares[lvl]}" />`);
    }
  }

  let tagX = 594;
  const tagPills = [...tags].reverse().map((tag) => {
    const w = Math.max(58, tag.length * 8 + 20);
    tagX -= w;
    const el = `<g transform="translate(${tagX}, 178)">
      <rect x="0" y="0" width="${w}" height="26" rx="6" fill="${palette.accentSoft}" stroke="${palette.border}" stroke-width="1" />
      <text x="${w / 2}" y="17" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.accent}">${esc(tag)}</text>
    </g>`;
    tagX -= 8;
    return el;
  }).join('\n  ');

  const descSvg = descLines.map((line, i) =>
    `<text x="36" y="${108 + i * 24}" font-size="14" font-weight="400" fill="${palette.secondary}">${esc(line)}</text>`
  ).join('\n  ');

  const waveCss = buildWaveKeyframes('pm', 9, {
    startPct: 2 + index * 2,
    spanPct: 16,
    holdEndPct: 86,
    fromTransform: 'scale(0.6)',
    fromOpacity: 0.15,
  });

  const body = `
  ${renderIcon('repo', 36, 30, 24, palette.accent)}
  <text x="72" y="49" font-size="19" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
  ${mosaic.join('\n  ')}
  ${descSvg}
  <line x1="36" y1="158" x2="594" y2="158" stroke="${palette.border}" stroke-width="1" />
  <rect x="36" y="185" width="12" height="12" rx="3" fill="${project.languageColor || palette.accent}" />
  <text x="56" y="196" font-size="13.5" font-weight="700" fill="${palette.text}">${esc(project.language)}</text>
  ${tagPills}`;

  return wrapSvg({
    width,
    height,
    title: `${project.name} - Project Card`,
    fontCss,
    extraCss: waveCss,
    body,
    palette,
  });
}

export async function renderLinkCard({ link, index, palette }) {
  const width = 300;
  const height = 108;
  const allText = link.label + link.sublabel;
  const fontCss = await buildFontCss(allText);

  const sqDots = [0, 1, 2].map((i) =>
    `<rect class="lk${i}" x="${252 + i * 11}" y="18" width="8" height="8" rx="2" fill="${palette.squares[i + 2]}" />`
  ).join('\n  ');

  const waveCss = buildWaveKeyframes('lk', 3, {
    startPct: 3 + index * 3,
    spanPct: 12,
    holdEndPct: 86,
    fromTransform: 'scale(0.6)',
    fromOpacity: 0.2,
  });

  const body = `
  <rect x="20" y="24" width="60" height="60" rx="12" fill="${palette.accentSoft}" stroke="${palette.border}" stroke-width="1" />
  ${renderIcon(link.icon, 36, 40, 28, palette.accent)}
  <text x="96" y="50" font-size="16" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
  <text x="96" y="72" font-size="12" font-weight="400" fill="${palette.secondary}">${esc(link.sublabel)}</text>
  ${sqDots}`;

  return wrapSvg({
    width,
    height,
    title: `${link.label} - ${link.sublabel}`,
    fontCss,
    extraCss: waveCss,
    body,
    palette,
  });
}

export async function renderFooterCard({ config, palette }) {
  const width = 1280;
  const height = 140;
  const cmd = '$ git push origin main';
  const doneText = 'Everything up-to-date';
  const fontCss = await buildFontCss(cmd + doneText);

  const totalBars = 38;
  const startX = 36;
  const pitch = 32;
  const sq = 24;
  const bars = [];

  for (let i = 0; i < totalBars; i++) {
    const x = startX + i * pitch;
    const shade = i < 10 ? 1 : i < 22 ? 2 : i < 32 ? 3 : 4;
    const wave = Math.min(19, Math.floor((i / (totalBars - 1)) * 19));
    bars.push(`<rect x="${x}" y="78" width="${sq}" height="${sq}" rx="4.5" fill="${palette.squares[0]}" />`);
    bars.push(`<rect class="ft${wave}" x="${x}" y="78" width="${sq}" height="${sq}" rx="4.5" fill="${palette.squares[shade]}" />`);
  }

  const waveCss = buildWaveKeyframes('ft', 20, {
    startPct: 6,
    spanPct: 24,
    holdEndPct: 86,
    fromTransform: 'scale(0.65)',
    fromOpacity: 0,
  });

  const doneCss = `
@keyframes ftDone {
  0%, 30% { opacity: 0; transform: translateX(8px); }
  35%, 86% { opacity: 1; transform: translateX(0); }
  92%, 100% { opacity: 0; transform: translateX(8px); }
}
.ftDone { animation: ftDone 12s ease-out infinite; }`;

  const body = `
  <rect x="36" y="34" width="12" height="12" rx="3" fill="${palette.accent}" />
  <text x="58" y="45" font-size="15.5" font-weight="700" fill="${palette.text}">${esc(cmd)}</text>
  <g class="ftDone">
    <rect x="1032" y="28" width="212" height="26" rx="6" fill="${palette.accentSoft}" stroke="${palette.border}" stroke-width="1" />
    <text x="1138" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="${palette.accent}">${esc(doneText)}</text>
  </g>
  ${bars.join('\n  ')}`;

  return wrapSvg({
    width,
    height,
    title: `${config.headerName} - Git Push Footer`,
    fontCss,
    extraCss: waveCss + doneCss,
    body,
    palette,
  });
}
