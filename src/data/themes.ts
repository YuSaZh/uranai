import type { BuiltInThemeId, ThemeId, ThemePreset } from "@/types/tarot";
import { getCustomClothById, getCustomCloths } from "@/lib/custom-assets";

export const DEFAULT_THEME_ID: BuiltInThemeId = "celestial-velvet";

export const THEMES: ThemePreset[] = [
  {
    id: "celestial-velvet",
    nameZh: "星夜黑丝绒",
    nameEn: "Celestial Velvet",
    clothNameZh: "黑曜星盘绒布",
    tagline: "深邃黑曜与古典烫金，在静谧穹顶下凝望命运轨迹",
    isLight: false,
    swatches: ["#09090f", "#1a1828", "#d4af37", "#f5efe2"],
    cssVars: {
      "--bg-base": "#09090f",
      "--bg-surface": "#12111c",
      "--bg-elevated": "#1a1828",
      "--bg-glass": "rgba(18, 17, 28, 0.74)",
      "--text-primary": "#f5efe2",
      "--text-secondary": "#c8bea8",
      "--text-muted": "#8a8172",
      "--accent": "#d4af37",
      "--accent-strong": "#f0d27a",
      "--accent-soft": "rgba(212, 175, 55, 0.16)",
      "--border-subtle": "rgba(245, 239, 226, 0.09)",
      "--border-accent": "rgba(212, 175, 55, 0.38)",
      "--cloth-gradient":
        "radial-gradient(ellipse at 50% 24%, #1f1a36 0%, #110f1d 52%, #07070c 100%)",
      "--cloth-glow": "rgba(212, 175, 55, 0.15)",
    },
    particleColor: "#e8cb72",
    particleSecondary: "#9d86d8",
    particleStyle: "stardust",
    cardEdgeColor: "#c9a242",
    foilGradient:
      "linear-gradient(135deg, #b88a28 0%, #f5df94 38%, #c99b32 68%, #fae8a8 100%)",
  },
  {
    id: "emerald-salon",
    nameZh: "祖母绿秘境",
    nameEn: "Emerald Salon",
    clothNameZh: "祖母绿复古天鹅绒",
    tagline: "维多利亚沙龙的幽绿丝绒与黄铜烛火，典雅而温润",
    isLight: false,
    swatches: ["#061310", "#13392e", "#d6b15c", "#3db88c"],
    cssVars: {
      "--bg-base": "#061310",
      "--bg-surface": "#0b1e19",
      "--bg-elevated": "#122b24",
      "--bg-glass": "rgba(11, 30, 25, 0.76)",
      "--text-primary": "#eff3eb",
      "--text-secondary": "#b8cbc2",
      "--text-muted": "#758f85",
      "--accent": "#d6b15c",
      "--accent-strong": "#f2d88f",
      "--accent-soft": "rgba(214, 177, 92, 0.16)",
      "--border-subtle": "rgba(239, 243, 235, 0.09)",
      "--border-accent": "rgba(214, 177, 92, 0.4)",
      "--cloth-gradient":
        "radial-gradient(ellipse at 50% 26%, #143d31 0%, #0a201a 55%, #05100d 100%)",
      "--cloth-glow": "rgba(61, 184, 140, 0.14)",
    },
    particleColor: "#e8cc7c",
    particleSecondary: "#52c99e",
    particleStyle: "firefly",
    cardEdgeColor: "#c7a14a",
    foilGradient:
      "linear-gradient(135deg, #aa8530 0%, #f3dd9a 40%, #c49c42 70%, #86d7b8 100%)",
  },
  {
    id: "astral-nebula",
    nameZh: "星云极光",
    nameEn: "Astral Nebula",
    clothNameZh: "星界极光琉璃布",
    tagline: "靛紫星云与冰青极光交织的琉璃灵境，澄澈空灵",
    isLight: false,
    swatches: ["#070816", "#23194d", "#a78bfa", "#67e8f9"],
    cssVars: {
      "--bg-base": "#070816",
      "--bg-surface": "#10122a",
      "--bg-elevated": "#181b3d",
      "--bg-glass": "rgba(18, 20, 48, 0.68)",
      "--text-primary": "#eef2ff",
      "--text-secondary": "#b6c1e6",
      "--text-muted": "#7883ab",
      "--accent": "#a78bfa",
      "--accent-strong": "#67e8f9",
      "--accent-soft": "rgba(167, 139, 250, 0.18)",
      "--border-subtle": "rgba(224, 231, 255, 0.11)",
      "--border-accent": "rgba(103, 232, 249, 0.36)",
      "--cloth-gradient":
        "radial-gradient(ellipse at 28% 18%, rgba(124, 58, 237, 0.36) 0%, transparent 56%), radial-gradient(ellipse at 76% 74%, rgba(34, 211, 238, 0.2) 0%, transparent 56%), linear-gradient(180deg, #0c0d24 0%, #060714 100%)",
      "--cloth-glow": "rgba(139, 92, 246, 0.22)",
    },
    particleColor: "#7ee8fa",
    particleSecondary: "#c4b5fd",
    particleStyle: "aurora",
    cardEdgeColor: "#9f85f7",
    foilGradient:
      "linear-gradient(135deg, #818cf8 0%, #c084fc 38%, #67e8f9 72%, #e0e7ff 100%)",
  },
  {
    id: "parchment-linen",
    nameZh: "羊皮纸亚麻",
    nameEn: "Parchment Linen",
    clothNameZh: "手织原色亚麻布",
    tagline: "暖调羊皮纸与古典手抄本质感，午后日光里的温柔占卜",
    isLight: true,
    swatches: ["#f5efe3", "#e4d7c1", "#9e6f2c", "#2b2218"],
    cssVars: {
      "--bg-base": "#f5efe3",
      "--bg-surface": "#fbf7ef",
      "--bg-elevated": "#efe5d3",
      "--bg-glass": "rgba(251, 247, 239, 0.82)",
      "--text-primary": "#2b2218",
      "--text-secondary": "#5c4d3c",
      "--text-muted": "#8c7a65",
      "--accent": "#9e6f2c",
      "--accent-strong": "#7d5218",
      "--accent-soft": "rgba(158, 111, 44, 0.13)",
      "--border-subtle": "rgba(43, 34, 24, 0.1)",
      "--border-accent": "rgba(158, 111, 44, 0.36)",
      "--cloth-gradient":
        "radial-gradient(ellipse at 50% 24%, #faf5ea 0%, #efe6d5 58%, #e4d7c1 100%)",
      "--cloth-glow": "rgba(181, 134, 62, 0.14)",
    },
    particleColor: "#b5863e",
    particleSecondary: "#d4b685",
    particleStyle: "linen-motes",
    cardEdgeColor: "#a67a36",
    foilGradient:
      "linear-gradient(135deg, #8b5e20 0%, #d4ab62 42%, #9e6f2c 74%, #e8cc93 100%)",
  },
  {
    id: "lunar-ink",
    nameZh: "月影玄墨",
    nameEn: "Lunar Ink",
    clothNameZh: "玄墨朱印织锦",
    tagline: "极简东方水墨与一抹朱砂印泥，留白处见微知著",
    isLight: false,
    swatches: ["#0b0b0c", "#1e1e21", "#c84b3c", "#eceae4"],
    cssVars: {
      "--bg-base": "#0b0b0c",
      "--bg-surface": "#141416",
      "--bg-elevated": "#1e1e21",
      "--bg-glass": "rgba(20, 20, 22, 0.78)",
      "--text-primary": "#eceae4",
      "--text-secondary": "#b4b0a8",
      "--text-muted": "#78756e",
      "--accent": "#c84b3c",
      "--accent-strong": "#e56958",
      "--accent-soft": "rgba(200, 75, 60, 0.16)",
      "--border-subtle": "rgba(236, 234, 228, 0.09)",
      "--border-accent": "rgba(200, 75, 60, 0.42)",
      "--cloth-gradient":
        "radial-gradient(ellipse at 50% 25%, #1e1d20 0%, #111113 55%, #080809 100%)",
      "--cloth-glow": "rgba(200, 75, 60, 0.14)",
    },
    particleColor: "#d9d4c8",
    particleSecondary: "#c84b3c",
    particleStyle: "ink-mist",
    cardEdgeColor: "#b84336",
    foilGradient:
      "linear-gradient(135deg, #9f3529 0%, #e47261 38%, #c7b8a3 72%, #f0ebe1 100%)",
  },
];

export function getAllThemes(): ThemePreset[] {
  return [...THEMES, ...getCustomCloths()];
}

export function getThemeById(id: ThemeId): ThemePreset {
  return (
    THEMES.find((theme) => theme.id === id) ??
    getCustomClothById(id) ??
    THEMES[0]
  );
}
