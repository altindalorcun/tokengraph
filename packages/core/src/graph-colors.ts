import type { Level } from './levels.js';
import type { ModelFamily } from './model-makers.js';

/**
 * Every colour the graph can paint, in one module. The React grid and the SVG endpoint both read
 * from here: two implementations of the same ramp drift within a week, and the endpoint renders
 * outside the browser where the stylesheet's tokens do not exist.
 */

export type ColorMode = 'single' | 'per-model';
export type Theme = 'light' | 'dark';

export type Ramp = readonly [string, string, string, string, string, string];

/** The single-colour ramp, in the brand red. Level 0 is "no activity"; 1-5 climb with volume. */
export const GRAPH_RAMP_DARK: Ramp = ['#292524', '#681f1e', '#991b1b', '#b91c1c', '#dc2626', '#f87171'];

/** Inverted for a light surface: pale means little, dark means a lot. */
export const GRAPH_RAMP_LIGHT: Ramp = ['#ebe9e6', '#eeadaa', '#ea8c8a', '#ef4444', '#dc2626', '#991b1b'];

/** The Less -> More scale in by-model mode: no hue, because there each day takes its family's. Level 0 is overridden by the surface. */
export const NEUTRAL_RAMP_DARK: Ramp = ['#292524', '#464c53', '#5c626a', '#767d87', '#9ba2ab', '#c9ced4'];
export const NEUTRAL_RAMP_LIGHT: Ramp = ['#ebe9e6', '#b3b9bf', '#9aa0a9', '#878e97', '#6b727b', '#3d434b'];

/** Claude's own orange: the Claude family keeps it so a red day never reads as Claude. */
export const CLAUDE_RAMP_DARK: Ramp = ['#292524', '#662c11', '#9a3412', '#c2410c', '#ea580c', '#fb923c'];
export const CLAUDE_RAMP_LIGHT: Ramp = ['#ebe9e6', '#ebb68c', '#e4975b', '#f97316', '#ea580c', '#9a3412'];

/**
 * One hue per model family. The first eight hues are published (users' README graphs use them) and
 * never change. Thirteen hues cannot all be told apart: the dataviz validator, run over the legend
 * swatches (step 4 of each ramp, all pairs), already fails for the original eight (violet and blue
 * collapse under deuteranopia), and the five newer hues do not make that worst pair worse. Their
 * own separation is limited (validator, normal vision; closest pairs): dark 9.2 (Mistral red vs
 * Claude orange), light 7.6 (Grok emerald vs GLM green). Where separation had to give, it gave
 * away from the common families: every new hue is at least 9 (dark) / 13 (light) from Claude, GPT
 * and Gemini under normal vision and at least 6 under colour-vision deficiency. The weakest pairs
 * are among rarer families (Grok vs GLM/DeepSeek/Llama, Mistral vs Qwen, Composer vs Llama under
 * CVD). Hue is never the only channel (the legend carries logos and names, each cell's `data-tip`
 * text names its family).
 *
 * The quiet end must stay visible: a level-1 cell (a user's lowest quarter of active days) is at
 * least 13 OKLab ΔE×100 from the empty cell of its surface (`DISPLAY_SURFACES`), about what GitHub's
 * own first step gives, and every level is further from it than the one below. Levels 1-3 that fell
 * short were moved toward the ramp's top colour, which keeps the hue; the tops and legend swatches
 * stayed, except dark Other and light MiniMax, whose step 4 had to move to stay above step 3.
 */
export const FAMILY_RAMPS: Record<ModelFamily, Ramp> = {
  claude: CLAUDE_RAMP_DARK,
  gpt: ['#292524', '#253f76', '#1e40af', '#1d4ed8', '#2563eb', '#60a5fa'],
  gemini: ['#292524', '#2e1065', '#5b21b6', '#6d28d9', '#7c3aed', '#a78bfa'],
  deepseek: ['#292524', '#0c534e', '#146c65', '#128077', '#0d9488', '#2dd4bf'],
  qwen: ['#292524', '#641535', '#9d174d', '#be185d', '#db2777', '#f472b6'],
  glm: ['#292524', '#11502a', '#186a37', '#15803d', '#16a34a', '#4ade80'],
  kimi: ['#292524', '#5f3a0a', '#854d0e', '#a16207', '#ca8a04', '#facc15'],
  grok: ['#292524', '#245344', '#1d6c52', '#059669', '#34d399', '#a7f3d0'],
  composer: ['#292524', '#4a044e', '#86198f', '#c026d3', '#e879f9', '#f5d0fe'],
  mistral: ['#292524', '#681f1e', '#991b1b', '#dc2626', '#f87171', '#fecaca'],
  llama: ['#292524', '#1d4c69', '#14628e', '#0284c7', '#38bdf8', '#7dd3fc'],
  minimax: ['#292524', '#374d1d', '#3f6212', '#65a30d', '#a3e635', '#d9f99d'],
  other: ['#292524', '#404c5d', '#546275', '#667386', '#7d8ba0', '#cbd5e1'],
};

/** The same hues inverted for a light surface (pale means little). The README graph and the terminal view both read these. */
export const FAMILY_RAMPS_LIGHT: Record<ModelFamily, Ramp> = {
  claude: CLAUDE_RAMP_LIGHT,
  gpt: ['#e7e5e4', '#a6bce1', '#7aa9e6', '#3b82f6', '#1d4ed8', '#1e3a8a'],
  gemini: ['#e7e5e4', '#beb5e5', '#ac9aea', '#8b5cf6', '#6d28d9', '#4c1d95'],
  deepseek: ['#e7e5e4', '#96c6be', '#48bdac', '#16ab9b', '#0f766e', '#134e4a'],
  qwen: ['#e7e5e4', '#ddadbe', '#e08ab3', '#ec4899', '#be185d', '#831843'],
  glm: ['#e7e5e4', '#a0c7ac', '#66c287', '#22c55e', '#15803d', '#14532d'],
  kimi: ['#e7e5e4', '#d3bd8b', '#d0ab36', '#c48e12', '#a16207', '#713f12'],
  grok: ['#e7e5e4', '#9ac8b3', '#56c198', '#10b981', '#059669', '#064e3b'],
  composer: ['#e7e5e4', '#d4afd8', '#d78fe1', '#d946ef', '#a21caf', '#701a75'],
  mistral: ['#e7e5e4', '#e0afac', '#e58c8b', '#ef4444', '#b91c1c', '#7f1d1d'],
  llama: ['#e7e5e4', '#a1bed2', '#62b0d8', '#0ea5e9', '#0284c7', '#0c4a6e'],
  minimax: ['#e7e5e4', '#b4cf8f', '#96bd5f', '#7cb624', '#5c9211', '#4d7c0f'],
  other: ['#e7e5e4', '#b1b9c5', '#95a1b0', '#808fa4', '#64748b', '#334155'],
};

/** Each family's brightest dark-ramp colour, for callers that need one representative colour. */
export const FAMILY_HUES: Record<ModelFamily, string> = {
  claude: FAMILY_RAMPS.claude[5],
  gpt: FAMILY_RAMPS.gpt[5],
  gemini: FAMILY_RAMPS.gemini[5],
  deepseek: FAMILY_RAMPS.deepseek[5],
  qwen: FAMILY_RAMPS.qwen[5],
  glm: FAMILY_RAMPS.glm[5],
  kimi: FAMILY_RAMPS.kimi[5],
  grok: FAMILY_RAMPS.grok[5],
  composer: FAMILY_RAMPS.composer[5],
  mistral: FAMILY_RAMPS.mistral[5],
  llama: FAMILY_RAMPS.llama[5],
  minimax: FAMILY_RAMPS.minimax[5],
  other: FAMILY_RAMPS.other[5],
};

/**
 * The graph screen per theme: surface, inks and the empty-cell colour. `renderGraphSvg` and the
 * terminal view read these values, so they stay one design. `ring` and `shade` are the screen's
 * hairline and inset top shadow.
 */
export interface DisplaySurface {
  background: string;
  ink: string;
  muted: string;
  /** Level 0, an idle day. */
  empty: string;
  /** The 1px inset hairline. */
  ring: string;
  /** The inset shadow along the top edge. */
  shade: string;
}

export const DISPLAY_SURFACES: Record<Theme, DisplaySurface> = {
  light: {
    background: '#ffffff',
    ink: '#1b1f24',
    muted: '#59606a',
    empty: '#e3e6ea',
    ring: 'rgb(0 0 0 / 0.06)',
    shade: 'rgb(0 0 0 / 0.08)',
  },
  dark: {
    background: '#0b0c0e',
    ink: '#eef0f2',
    muted: '#a3aab3',
    empty: '#22282a',
    ring: 'rgb(255 255 255 / 0.04)',
    shade: 'rgb(0 0 0 / 0.5)',
  },
};

export const COLOR_MODES: readonly ColorMode[] = ['single', 'per-model'];

/** Anything unrecognised falls back to single hue, which is the default and always readable. */
export function parseColorMode(value: unknown): ColorMode {
  return value === 'per-model' ? 'per-model' : 'single';
}

export interface CellColorOptions {
  colorMode?: ColorMode;
  theme?: Theme;
  /** The model family that burned the most tokens that day; ignored in single-hue mode. */
  family?: ModelFamily | null;
  /** Overrides level 0, for a surface whose idle colour is not the ramp's own (see DISPLAY_SURFACES). */
  empty?: string;
}

export function cellColor(level: Level, options: CellColorOptions = {}): string {
  const { colorMode = 'single', theme = 'dark', family = null, empty } = options;
  const ramp = theme === 'light' ? GRAPH_RAMP_LIGHT : GRAPH_RAMP_DARK;
  if (level === 0) return empty ?? ramp[0];
  if (colorMode === 'per-model' && family) return (theme === 'light' ? FAMILY_RAMPS_LIGHT : FAMILY_RAMPS)[family][level];
  return ramp[level];
}

/** The intensity legend, Less to More, minus the empty step the design leaves out of the swatches. */
export function legendRamp(theme: Theme = 'dark', colorMode: ColorMode = 'single'): readonly string[] {
  if (colorMode === 'per-model') return theme === 'light' ? NEUTRAL_RAMP_LIGHT : NEUTRAL_RAMP_DARK;
  return theme === 'light' ? GRAPH_RAMP_LIGHT : GRAPH_RAMP_DARK;
}
