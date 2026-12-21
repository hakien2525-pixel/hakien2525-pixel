import * as si from 'simple-icons';

const SI_MAP = {
  python: si.siPython,
  langchain: si.siLangchain,
  typescript: si.siTypescript,
  react: si.siReact,
  nextdotjs: si.siNextdotjs,
  tailwindcss: si.siTailwindcss,
  django: si.siDjango,
  javascript: si.siJavascript,
  html5: si.siHtml5,
  css: si.siCss,
  postgresql: si.siPostgresql,
  vercel: si.siVercel,
  arduino: si.siArduino,
  cplusplus: si.siCplusplus,
  git: si.siGit,
  github: si.siGithub,
  gmail: si.siGmail,
  instagram: si.siInstagram,
  docker: si.siDocker,
  nodedotjs: si.siNodedotjs,
  vite: si.siVite,
  supabase: si.siSupabase,
};

// Simple line/geometric 24x24 icon fallbacks for icons absent in simple-icons
const CUSTOM_ICONS = {
  openai: (color) =>
    `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
    </g>`,
  globe: (color) =>
    `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="4" width="18" height="14" rx="2"/>
      <path d="M8 21h8M12 18v3M7 9l3 2.5L7 14M12 14h4"/>
    </g>`,
  linkedin: (color) =>
    `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3"/>
      <path d="M8 11v5M8 8v.01M12 16v-5M16 16v-3a2 2 0 0 0-4 0"/>
    </g>`,
  repo: (color) =>
    `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="3" width="16" height="18" rx="2"/>
      <path d="M8 7h8M8 11h5M8 15h3"/>
    </g>`,
};

/**
 * Render an icon centered inside a `size x size` box at `(x, y)`.
 */
export function renderIcon(name, x, y, size, color) {
  const key = String(name || '').toLowerCase();
  const siIcon = SI_MAP[key];
  const scale = size / 24;

  if (siIcon?.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${siIcon.path}" fill="${color}" /></g>`;
  }

  const custom = CUSTOM_ICONS[key] || CUSTOM_ICONS.globe;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${custom(color)}</g>`;
}
