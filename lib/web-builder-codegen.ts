import {
  FONT_FAMILIES,
  type WebAnimationPreset,
  type WebClipShape,
  type WebElement,
  type WebElementKind,
  type WebElementStyle,
  type WebGradientType,
  type WebHoverEffect,
  type WebPageConfig,
  type WebPatternPreset,
  type WebShadowPreset,
  type WebTextShadowPreset,
} from "@/lib/web-builder-types";

export type GeneratedWebFiles = {
  html: string;
  css: string;
  js: string;
  combinedHtml: string;
};

export function supportsGradientText(kind: WebElementKind): boolean {
  return kind === "heading" || kind === "paragraph" || kind === "badge" || kind === "link";
}

export function normalizeVideoEmbedUrl(raw?: string): string {
  const url = (raw || "").trim();
  if (!url) return "";
  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytWatch) return `https://www.youtube.com/embed/${ytWatch[1]}`;
  return url;
}

export function parseTableRows(raw: string): { headers: string[]; rows: string[][] } {
  const lines = (raw || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { headers: ["Cột 1", "Cột 2"], rows: [["Dữ liệu 1", "Dữ liệu 2"]] };
  }
  const parsed = lines.map((line) => line.split("|").map((cell) => cell.trim()));
  return {
    headers: parsed[0],
    rows: parsed.slice(1),
  };
}

export function hexToRgba(hex: string, alphaPercent: number): string {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(alphaPercent) ? alphaPercent : 22));
  const alpha = (clamped / 100).toFixed(2);
  const raw = (hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const r = parseInt(raw[0] + raw[0], 16);
    const g = parseInt(raw[1] + raw[1], 16);
    const b = parseInt(raw[2] + raw[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(15, 23, 42, ${alpha})`;
}

export function resolveGradientCss(opts: {
  gradientType?: WebGradientType;
  gradientAngle?: number;
  backgroundColor: string;
  useMidColor?: boolean;
  gradientColorMid?: string;
  gradientColor2: string;
}): string {
  const c1 = opts.backgroundColor || "#2563eb";
  const c2 = opts.gradientColor2 || "#7c3aed";
  const stops =
    opts.useMidColor && opts.gradientColorMid
      ? `${c1}, ${opts.gradientColorMid}, ${c2}`
      : `${c1}, ${c2}`;
  const angle = Number.isFinite(opts.gradientAngle) ? Math.round(opts.gradientAngle!) : 135;
  const type = opts.gradientType ?? "linear";

  if (type === "radial") {
    return `radial-gradient(circle, ${stops})`;
  }
  if (type === "conic") {
    return `conic-gradient(from ${angle}deg, ${stops}, ${c1})`;
  }
  return `linear-gradient(${angle}deg, ${stops})`;
}

export function resolvePatternCss(
  pattern?: WebPatternPreset,
): { backgroundImage: string; backgroundSize?: string } | null {
  switch (pattern) {
    case "dots":
      return {
        backgroundImage: "radial-gradient(rgba(15, 23, 42, 0.16) 1.25px, transparent 1.25px)",
        backgroundSize: "18px 18px",
      };
    case "dotsLg":
      return {
        backgroundImage: "radial-gradient(rgba(37, 99, 235, 0.22) 2.5px, transparent 2.5px)",
        backgroundSize: "26px 26px",
      };
    case "grid":
      return {
        backgroundImage:
          "linear-gradient(rgba(15, 23, 42, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.08) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      };
    case "gridFine":
      return {
        backgroundImage:
          "linear-gradient(rgba(59, 130, 246, 0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.09) 1px, transparent 1px)",
        backgroundSize: "14px 14px",
      };
    case "diagonal":
      return {
        backgroundImage:
          "repeating-linear-gradient(45deg, rgba(15, 23, 42, 0.08) 0 2px, transparent 2px 14px)",
      };
    case "stripes":
      return {
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(15, 23, 42, 0.07) 0 4px, transparent 4px 16px)",
      };
    case "checker":
      return {
        backgroundImage:
          "conic-gradient(rgba(15, 23, 42, 0.07) 90deg, transparent 90deg 180deg, rgba(15, 23, 42, 0.07) 180deg 270deg, transparent 270deg)",
        backgroundSize: "24px 24px",
      };
    case "diamondGrid":
      return {
        backgroundImage:
          "repeating-linear-gradient(45deg, rgba(99, 102, 241, 0.11) 0 1px, transparent 1px 16px), repeating-linear-gradient(-45deg, rgba(99, 102, 241, 0.11) 0 1px, transparent 1px 16px)",
      };
    case "meshAurora":
      return {
        backgroundImage:
          "radial-gradient(at 15% 20%, rgba(56, 189, 248, 0.45) 0px, transparent 55%), radial-gradient(at 85% 15%, rgba(168, 85, 247, 0.45) 0px, transparent 52%), radial-gradient(at 50% 90%, rgba(16, 185, 129, 0.35) 0px, transparent 55%)",
      };
    case "meshSunset":
      return {
        backgroundImage:
          "radial-gradient(at 20% 25%, rgba(251, 146, 60, 0.48) 0px, transparent 55%), radial-gradient(at 82% 20%, rgba(236, 72, 153, 0.44) 0px, transparent 52%), radial-gradient(at 55% 88%, rgba(139, 92, 246, 0.38) 0px, transparent 55%)",
      };
    case "meshCyber":
      return {
        backgroundImage:
          "radial-gradient(at 14% 18%, rgba(0, 245, 212, 0.28) 0px, transparent 48%), radial-gradient(at 86% 24%, rgba(236, 72, 153, 0.32) 0px, transparent 50%), radial-gradient(at 48% 88%, rgba(59, 130, 246, 0.32) 0px, transparent 52%)",
      };
    default:
      return null;
  }
}

export type SurfaceBackgroundResult = {
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundSize?: string;
};

export function resolveSurfaceBackground(opts: {
  transparentBg?: boolean;
  backgroundColor: string;
  useGradient: boolean;
  gradientType?: WebGradientType;
  useMidColor?: boolean;
  gradientColorMid?: string;
  gradientColor2: string;
  gradientAngle?: number;
  pattern?: WebPatternPreset;
  isGradientFlow?: boolean;
}): SurfaceBackgroundResult {
  if (opts.transparentBg) {
    return { backgroundColor: "transparent" };
  }

  const pattern = resolvePatternCss(opts.pattern);
  const grad = opts.useGradient ? resolveGradientCss(opts) : null;

  if (pattern && grad) {
    const patternLayers = pattern.backgroundImage.split(",").length;
    const baseSize = opts.isGradientFlow ? "240% 240%" : "100% 100%";
    if (pattern.backgroundSize) {
      const sizes = Array(patternLayers).fill(pattern.backgroundSize);
      sizes.push(baseSize);
      return {
        backgroundColor: opts.backgroundColor,
        backgroundImage: `${pattern.backgroundImage}, ${grad}`,
        backgroundSize: sizes.join(", "),
      };
    }
    return {
      backgroundColor: opts.backgroundColor,
      backgroundImage: `${pattern.backgroundImage}, ${grad}`,
      ...(opts.isGradientFlow ? { backgroundSize: baseSize } : {}),
    };
  }

  if (pattern) {
    return {
      backgroundColor: opts.backgroundColor,
      backgroundImage: pattern.backgroundImage,
      ...(pattern.backgroundSize ? { backgroundSize: pattern.backgroundSize } : {}),
    };
  }

  if (grad) {
    return {
      backgroundImage: grad,
      ...(opts.isGradientFlow ? { backgroundSize: "240% 240%" } : {}),
    };
  }

  return { backgroundColor: opts.backgroundColor };
}

export function resolveBackgroundCss(
  el: Pick<WebElementStyle, "transparentBg" | "useGradient" | "backgroundColor" | "gradientColor2" | "gradientAngle"> &
    Partial<Pick<WebElementStyle, "gradientType" | "useMidColor" | "gradientColorMid">>,
): string {
  if (el.transparentBg) return "transparent";
  if (el.useGradient) return resolveGradientCss(el);
  return el.backgroundColor;
}

export function resolvePageBackgroundCss(page: WebPageConfig): string {
  if (page.useGradient) {
    return resolveGradientCss({
      gradientType: page.gradientType,
      gradientAngle: page.gradientAngle,
      backgroundColor: page.backgroundColor,
      useMidColor: page.useMidColor,
      gradientColorMid: page.gradientColorMid,
      gradientColor2: page.gradientColor2,
    });
  }
  return page.backgroundColor;
}

export function resolveShadowCss(
  preset: WebShadowPreset,
  accentColor = "#2563eb",
  borderColor?: string,
): string {
  switch (preset) {
    case "xs":
      return "0 1px 3px rgba(15, 23, 42, 0.12), 0 1px 2px rgba(15, 23, 42, 0.08)";
    case "soft":
      return "0 4px 14px rgba(15, 23, 42, 0.10)";
    case "medium":
      return "0 10px 26px -4px rgba(15, 23, 42, 0.16), 0 4px 10px -2px rgba(15, 23, 42, 0.08)";
    case "elevated":
      return "0 16px 36px -6px rgba(15, 23, 42, 0.22), 0 6px 14px -4px rgba(15, 23, 42, 0.10)";
    case "strong":
      return "0 24px 52px -8px rgba(15, 23, 42, 0.30), 0 10px 22px -6px rgba(15, 23, 42, 0.16)";
    case "float":
      return "0 24px 36px -14px rgba(15, 23, 42, 0.36)";
    case "doubleLayer":
      return "0 2px 6px rgba(15, 23, 42, 0.06), 0 16px 32px -8px rgba(15, 23, 42, 0.14)";
    case "deep3d":
      return "0 30px 60px -12px rgba(15, 23, 42, 0.38), 0 18px 36px -18px rgba(15, 23, 42, 0.30)";
    case "pillow":
      return "0 10px 25px rgba(15, 23, 42, 0.14), inset 0 2px 4px rgba(255, 255, 255, 0.72), inset 0 -4px 10px rgba(15, 23, 42, 0.10)";
    case "glassEdge":
      return "0 14px 34px -8px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.75), inset 0 -1px 0 rgba(255, 255, 255, 0.25)";
    case "spotlight":
      return `0 22px 40px -10px ${hexToRgba(accentColor, 58)}, 0 6px 16px -4px rgba(15, 23, 42, 0.18)`;
    case "glow":
      return `0 0 26px ${hexToRgba(accentColor, 55)}, 0 8px 20px ${hexToRgba(accentColor, 32)}`;
    case "neonBlue":
      return "0 0 12px rgba(56, 189, 248, 0.72), 0 0 28px rgba(37, 99, 235, 0.55)";
    case "neonPink":
      return "0 0 12px rgba(244, 114, 182, 0.75), 0 0 28px rgba(219, 39, 119, 0.55)";
    case "neonGreen":
      return "0 0 12px rgba(52, 211, 153, 0.72), 0 0 28px rgba(16, 185, 129, 0.52)";
    case "neonPurple":
      return "0 0 14px rgba(192, 132, 252, 0.78), 0 0 32px rgba(124, 58, 237, 0.58)";
    case "neonGold":
      return "0 0 14px rgba(250, 204, 21, 0.72), 0 0 30px rgba(217, 119, 6, 0.48)";
    case "neonRed":
      return "0 0 14px rgba(248, 113, 113, 0.75), 0 0 30px rgba(220, 38, 38, 0.55)";
    case "retro":
      return "5px 5px 0px #0f172a";
    case "retroColor":
      return `6px 6px 0px ${borderColor || accentColor}`;
    case "brutalBlue":
      return "6px 6px 0px #1d4ed8";
    case "brutalPink":
      return "6px 6px 0px #db2777";
    case "inner":
      return "inset 0 4px 14px rgba(15, 23, 42, 0.22), inset 0 1px 3px rgba(15, 23, 42, 0.14)";
    case "neumorph":
      return "8px 8px 18px rgba(15, 23, 42, 0.14), -8px -8px 18px rgba(255, 255, 255, 0.92)";
    case "clay":
      return "0 18px 34px -8px rgba(37, 99, 235, 0.34), inset 0 -6px 12px rgba(15, 23, 42, 0.18), inset 0 6px 12px rgba(255, 255, 255, 0.48)";
    default:
      return "none";
  }
}

export function resolveElementShadowCss(
  s: Pick<WebElementStyle, "shadow" | "backgroundColor" | "borderColor"> &
    Partial<
      Pick<
        WebElementStyle,
        | "useCustomShadow"
        | "shadowX"
        | "shadowY"
        | "shadowBlur"
        | "shadowSpread"
        | "shadowColor"
        | "shadowAlpha"
        | "shadowInset"
      >
    >,
): string {
  if (s.useCustomShadow) {
    const insetPrefix = s.shadowInset ? "inset " : "";
    const x = Math.round(s.shadowX ?? 0);
    const y = Math.round(s.shadowY ?? 10);
    const blur = Math.max(0, Math.round(s.shadowBlur ?? 24));
    const spread = Math.round(s.shadowSpread ?? 0);
    const rgba = hexToRgba(s.shadowColor ?? "#0f172a", s.shadowAlpha ?? 22);
    return `${insetPrefix}${x}px ${y}px ${blur}px ${spread}px ${rgba}`;
  }
  return resolveShadowCss(s.shadow, s.backgroundColor, s.borderColor);
}

export function resolveTextShadowCss(preset?: WebTextShadowPreset): string {
  switch (preset) {
    case "soft":
      return "0 2px 6px rgba(15, 23, 42, 0.24)";
    case "strong":
      return "0 4px 14px rgba(15, 23, 42, 0.45)";
    case "depth3d":
      return "1px 1px 0 rgba(15, 23, 42, 0.22), 2px 2px 0 rgba(15, 23, 42, 0.18), 3px 3px 0 rgba(15, 23, 42, 0.14), 4px 6px 12px rgba(15, 23, 42, 0.26)";
    case "longShadow":
      return "1px 1px 0 rgba(15,23,42,0.18), 2px 2px 0 rgba(15,23,42,0.16), 3px 3px 0 rgba(15,23,42,0.14), 4px 4px 0 rgba(15,23,42,0.12), 5px 5px 0 rgba(15,23,42,0.10), 6px 6px 0 rgba(15,23,42,0.08)";
    case "outlineDark":
      return "-1px -1px 0 #0f172a, 1px -1px 0 #0f172a, -1px 1px 0 #0f172a, 1px 1px 0 #0f172a";
    case "outlineWhite":
      return "-1px -1px 0 #ffffff, 1px -1px 0 #ffffff, -1px 1px 0 #ffffff, 1px 1px 0 #ffffff, 0 2px 8px rgba(15,23,42,0.22)";
    case "neonBlue":
      return "0 0 8px rgba(56, 189, 248, 0.85), 0 0 20px rgba(37, 99, 235, 0.65)";
    case "neonPink":
      return "0 0 8px rgba(244, 114, 182, 0.85), 0 0 20px rgba(219, 39, 119, 0.65)";
    case "neonGreen":
      return "0 0 8px rgba(52, 211, 153, 0.85), 0 0 20px rgba(16, 185, 129, 0.62)";
    case "neonGold":
      return "0 0 8px rgba(250, 204, 21, 0.85), 0 0 20px rgba(217, 119, 6, 0.58)";
    case "retro":
      return "3px 3px 0px #0f172a";
    default:
      return "none";
  }
}

export function resolveBorderRadiusCss(
  s: Pick<WebElementStyle, "borderRadius"> &
    Partial<Pick<WebElementStyle, "customCorners" | "radiusTL" | "radiusTR" | "radiusBR" | "radiusBL">>,
): string | null {
  if (s.customCorners) {
    const tl = Math.max(0, Math.round(s.radiusTL ?? 0));
    const tr = Math.max(0, Math.round(s.radiusTR ?? 0));
    const br = Math.max(0, Math.round(s.radiusBR ?? 0));
    const bl = Math.max(0, Math.round(s.radiusBL ?? 0));
    if (tl === 0 && tr === 0 && br === 0 && bl === 0) return null;
    return `${tl}px ${tr}px ${br}px ${bl}px`;
  }
  return s.borderRadius > 0 ? `${Math.round(s.borderRadius)}px` : null;
}

export function resolveClipPathCss(shape: WebClipShape): string | null {
  switch (shape) {
    case "circle":
      return "circle(50% at 50% 50%)";
    case "triangle":
      return "polygon(50% 4%, 4% 96%, 96% 96%)";
    case "triangleDown":
      return "polygon(4% 4%, 96% 4%, 50% 96%)";
    case "diamond":
      return "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
    case "pentagon":
      return "polygon(50% 2%, 98% 38%, 80% 96%, 20% 96%, 2% 38%)";
    case "hexagon":
      return "polygon(25% 4%, 75% 4%, 98% 50%, 75% 96%, 25% 96%, 2% 50%)";
    case "octagon":
      return "polygon(30% 2%, 70% 2%, 98% 30%, 98% 70%, 70% 98%, 30% 98%, 2% 70%, 2% 30%)";
    case "star":
      return "polygon(50% 2%, 61% 36%, 98% 36%, 68% 58%, 79% 93%, 50% 72%, 21% 93%, 32% 58%, 2% 36%, 39% 36%)";
    case "arrowRight":
      return "polygon(0% 22%, 66% 22%, 66% 4%, 100% 50%, 66% 96%, 66% 78%, 0% 78%)";
    case "arrowLeft":
      return "polygon(34% 4%, 34% 22%, 100% 22%, 100% 78%, 34% 78%, 34% 96%, 0% 50%)";
    case "chevronRight":
      return "polygon(0% 0%, 78% 0%, 100% 50%, 78% 100%, 0% 100%, 22% 50%)";
    case "parallelogram":
      return "polygon(16% 0%, 100% 0%, 84% 100%, 0% 100%)";
    case "trapezoid":
      return "polygon(14% 0%, 86% 0%, 100% 100%, 0% 100%)";
    case "message":
      return "polygon(0% 0%, 100% 0%, 100% 78%, 62% 78%, 50% 100%, 38% 78%, 0% 78%)";
    case "bevel":
      return "polygon(14% 0%, 86% 0%, 100% 14%, 100% 86%, 86% 100%, 14% 100%, 0% 86%, 0% 14%)";
    case "ribbon":
      return "polygon(0% 0%, 100% 0%, 90% 50%, 100% 100%, 0% 100%, 10% 50%)";
    case "cross":
      return "polygon(34% 0%, 66% 0%, 66% 34%, 100% 34%, 100% 66%, 66% 66%, 66% 100%, 34% 100%, 34% 66%, 0% 66%, 0% 34%, 34% 34%)";
    case "ticket":
      return "polygon(0% 0%, 100% 0%, 100% 36%, 92% 50%, 100% 64%, 100% 100%, 0% 100%, 0% 64%, 8% 50%, 0% 36%)";
    case "shield":
      return "polygon(50% 0%, 96% 14%, 92% 62%, 50% 100%, 8% 62%, 4% 14%)";
    default:
      return null;
  }
}

export function resolveFilterCss(
  s: Partial<
    Pick<
      WebElementStyle,
      | "blur"
      | "brightness"
      | "contrast"
      | "saturate"
      | "grayscale"
      | "hueRotate"
      | "sepia"
      | "useDropShadow"
      | "shadowX"
      | "shadowY"
      | "shadowBlur"
      | "shadowColor"
      | "shadowAlpha"
    >
  >,
): string | null {
  const parts: string[] = [];
  if ((s.blur ?? 0) > 0) parts.push(`blur(${s.blur}px)`);
  if (s.brightness !== undefined && s.brightness !== 100) parts.push(`brightness(${s.brightness}%)`);
  if (s.contrast !== undefined && s.contrast !== 100) parts.push(`contrast(${s.contrast}%)`);
  if (s.saturate !== undefined && s.saturate !== 100) parts.push(`saturate(${s.saturate}%)`);
  if ((s.grayscale ?? 0) > 0) parts.push(`grayscale(${s.grayscale}%)`);
  if ((s.hueRotate ?? 0) !== 0) parts.push(`hue-rotate(${s.hueRotate}deg)`);
  if ((s.sepia ?? 0) > 0) parts.push(`sepia(${s.sepia}%)`);
  if (s.useDropShadow) {
    const dx = Math.round(s.shadowX ?? 0);
    const dy = Math.round(s.shadowY ?? 10);
    const db = Math.max(0, Math.round(s.shadowBlur ?? 18));
    const dc = hexToRgba(s.shadowColor ?? "#0f172a", Math.max(18, s.shadowAlpha ?? 32));
    parts.push(`drop-shadow(${dx}px ${dy}px ${db}px ${dc})`);
  }
  return parts.length ? parts.join(" ") : null;
}

export function resolveTransformCss(
  s: Partial<Pick<WebElementStyle, "perspective" | "rotateX" | "rotateY" | "rotation" | "skewX" | "skewY">>,
): string | null {
  const parts: string[] = [];
  const has3d = Boolean(s.rotateX || s.rotateY);
  if (s.perspective || has3d) {
    parts.push(`perspective(${s.perspective && s.perspective > 0 ? s.perspective : 800}px)`);
  }
  if (s.rotateX) parts.push(`rotateX(${s.rotateX}deg)`);
  if (s.rotateY) parts.push(`rotateY(${s.rotateY}deg)`);
  if (s.rotation) parts.push(`rotate(${s.rotation}deg)`);
  if (s.skewX) parts.push(`skewX(${s.skewX}deg)`);
  if (s.skewY) parts.push(`skewY(${s.skewY}deg)`);
  return parts.length ? parts.join(" ") : null;
}

export function resolveAnimationCss(preset: WebAnimationPreset, durationSec?: number): string | null {
  const d =
    durationSec && Number.isFinite(durationSec) && durationSec > 0
      ? Number(durationSec.toFixed(1))
      : null;

  switch (preset) {
    case "pulse":
      return `wbPulse ${d ?? 2}s ease-in-out infinite`;
    case "float":
      return `wbFloat ${d ?? 3}s ease-in-out infinite`;
    case "bounce":
      return `wbBounce ${d ?? 1.8}s ease-in-out infinite`;
    case "heartbeat":
      return `wbHeartbeat ${d ?? 1.5}s ease-in-out infinite`;
    case "swing":
      return `wbSwing ${d ?? 2.2}s ease-in-out infinite`;
    case "shake":
      return `wbShake ${d ?? 1.4}s ease-in-out infinite`;
    case "tada":
      return `wbTada ${d ?? 1.8}s ease-in-out infinite`;
    case "rubberBand":
      return `wbRubberBand ${d ?? 1.8}s ease-in-out infinite`;
    case "spinSlow":
      return `wbSpinSlow ${d ?? 8}s linear infinite`;
    case "flipY":
      return `wbFlipY ${d ?? 3.6}s ease-in-out infinite`;
    case "gradientFlow":
      return `wbGradientFlow ${d ?? 4.5}s ease infinite`;
    case "glowPulse":
      return `wbGlowPulse ${d ?? 2.2}s ease-in-out infinite`;
    case "kenBurns":
      return `wbKenBurns ${d ?? 7}s ease-in-out infinite alternate`;
    case "fadeIn":
      return `wbFadeIn ${d ?? 0.8}s ease-out both`;
    case "slideInLeft":
      return `wbSlideInLeft ${d ?? 0.7}s ease-out both`;
    case "slideInUp":
      return `wbSlideInUp ${d ?? 0.7}s ease-out both`;
    case "zoomIn":
      return `wbZoomIn ${d ?? 0.6}s ease-out both`;
    default:
      return null;
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizeDomId(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^A-Za-z0-9_-]/g, "_");
  if (!cleaned) return fallback;
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `el_${cleaned}`;
}

const JS_RESERVED = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default",
  "delete", "do", "else", "export", "extends", "false", "finally", "for", "function",
  "if", "import", "in", "instanceof", "let", "new", "null", "return", "super",
  "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with", "yield",
]);

function toJsVarName(domId: string): string {
  const safe = domId.replace(/[^A-Za-z0-9_$]/g, "_");
  const prefixed = /^[A-Za-z_$]/.test(safe) ? safe : `el_${safe}`;
  return JS_RESERVED.has(prefixed) ? `el_${prefixed}` : prefixed;
}

function jsString(raw: string): string {
  return JSON.stringify(raw ?? "");
}

function collectGoogleFontTags(elements: WebElement[]): string {
  const specs = new Set<string>();
  for (const el of elements) {
    const match = FONT_FAMILIES.find((f) => f.value === el.style.fontFamily);
    if (match?.googleFont) specs.add(match.googleFont);
  }
  if (specs.size === 0) return "";
  const query = [...specs].map((s) => `family=${s}`).join("&");
  return `  <link rel="preconnect" href="https://fonts.googleapis.com" />\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?${query}&display=swap" />`;
}

function buildHoverCss(
  selector: string,
  effect: WebHoverEffect,
  baseTransform: string | null,
  baseFilter: string | null,
): string {
  const t = baseTransform ? `${baseTransform} ` : "";
  const f = baseFilter ? `${baseFilter} ` : "";
  switch (effect) {
    case "scale":
      return `${selector}:hover {\n  transform: ${t}scale(1.05);\n}`;
    case "scaleLg":
      return `${selector}:hover {\n  transform: ${t}scale(1.10);\n}`;
    case "shrink":
      return `${selector}:hover {\n  transform: ${t}scale(0.96);\n}`;
    case "lift":
      return `${selector}:hover {\n  transform: ${t}translateY(-5px);\n  box-shadow: 0 16px 32px -6px rgba(15, 23, 42, 0.24);\n}`;
    case "liftHigh":
      return `${selector}:hover {\n  transform: ${t}translateY(-9px) scale(1.015);\n  box-shadow: 0 26px 50px -10px rgba(15, 23, 42, 0.34);\n}`;
    case "pop3d":
      return `${selector}:hover {\n  transform: ${t}translateY(-8px) scale(1.05);\n  box-shadow: 0 28px 54px -10px rgba(37, 99, 235, 0.36);\n}`;
    case "flip3d":
      return `${selector}:hover {\n  transform: perspective(900px) rotateX(6deg) rotateY(-8deg) translateY(-4px);\n}`;
    case "sinkShadow":
      return `${selector}:hover {\n  transform: ${t}translate(3px, 3px);\n  box-shadow: 1px 1px 0px #0f172a;\n}`;
    case "slideRight":
      return `${selector}:hover {\n  transform: ${t}translateX(6px);\n}`;
    case "glow":
      return `${selector}:hover {\n  box-shadow: 0 0 28px rgba(37, 99, 235, 0.62), 0 0 12px rgba(56, 189, 248, 0.55);\n}`;
    case "borderGlow":
      return `${selector}:hover {\n  border-color: #38bdf8;\n  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.35), 0 14px 32px rgba(37, 99, 235, 0.30);\n}`;
    case "neonPulse":
      return `${selector}:hover {\n  transform: ${t}scale(1.03);\n  box-shadow: 0 0 18px rgba(56, 189, 248, 0.9), 0 0 42px rgba(168, 85, 247, 0.72);\n}`;
    case "shine":
      return `${selector}:hover {\n  filter: ${f}brightness(1.18) contrast(1.06) saturate(1.18);\n  transform: ${t}translateY(-2px);\n}`;
    case "tilt":
      return `${selector}:hover {\n  transform: ${t}rotate(-2.5deg) scale(1.03);\n}`;
    case "fade":
      return `${selector}:hover {\n  opacity: 0.72;\n}`;
    case "wiggle":
      return `${selector}:hover {\n  animation: wbWiggle 0.45s ease-in-out;\n}`;
    case "brighten":
      return `${selector}:hover {\n  filter: ${f}brightness(1.14) saturate(1.1);\n}`;
    default:
      return "";
  }
}

export function generateWebBuilderCode(
  elements: WebElement[],
  page: WebPageConfig,
): GeneratedWebFiles {
  const visibleElements = [...elements]
    .filter((el) => el.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  const usedIds = new Set<string>();
  const resolvedIds = new Map<string, string>();
  visibleElements.forEach((el, idx) => {
    const base = sanitizeDomId(el.domId, `el_${idx + 1}`);
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}_${suffix++}`;
    }
    usedIds.add(candidate);
    resolvedIds.set(el.id, candidate);
  });

  // ─── 1. Build HTML body elements ───────────────────────────
  const htmlLines: string[] = [];
  for (const el of visibleElements) {
    const domId = resolvedIds.get(el.id)!;
    const escapedText = escapeHtml(el.text);
    const escapedSub = escapeHtml(el.subText ?? "");
    const escapedPlaceholder = escapeHtml(el.placeholder ?? "");

    switch (el.kind) {
      case "heading":
        htmlLines.push(`    <h1 id="${domId}" class="wb-item wb-heading">${escapedText}</h1>`);
        break;
      case "paragraph":
        htmlLines.push(`    <p id="${domId}" class="wb-item wb-paragraph">${escapedText}</p>`);
        break;
      case "badge":
        htmlLines.push(`    <span id="${domId}" class="wb-item wb-badge">${escapedText}</span>`);
        break;
      case "link":
        htmlLines.push(
          `    <a id="${domId}" class="wb-item wb-link" href="${escapeHtml(el.href || "#")}">${escapedText}</a>`,
        );
        break;
      case "list": {
        const items = (el.text || "Mục 1\nMục 2")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => `      <li>${escapeHtml(l)}</li>`)
          .join("\n");
        htmlLines.push(`    <ul id="${domId}" class="wb-item wb-list">\n${items}\n    </ul>`);
        break;
      }
      case "button":
        htmlLines.push(`    <button id="${domId}" type="button" class="wb-item wb-button">${escapedText}</button>`);
        break;
      case "input":
        htmlLines.push(
          `    <input id="${domId}" type="text" class="wb-item wb-input" placeholder="${escapedPlaceholder}" value="${escapedText}" />`,
        );
        break;
      case "textarea":
        htmlLines.push(
          `    <textarea id="${domId}" class="wb-item wb-textarea" placeholder="${escapedPlaceholder}">${escapedText}</textarea>`,
        );
        break;
      case "select": {
        const opts = (el.options?.length ? el.options : ["Lựa chọn 1", "Lựa chọn 2"])
          .map((opt) => `      <option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`)
          .join("\n");
        htmlLines.push(`    <select id="${domId}" class="wb-item wb-select">\n${opts}\n    </select>`);
        break;
      }
      case "checkbox":
        htmlLines.push(
          `    <label id="${domId}" class="wb-item wb-checkbox">\n      <input id="${domId}_input" type="checkbox" />\n      <span>${escapedText}</span>\n    </label>`,
        );
        break;
      case "image":
        htmlLines.push(
          `    <img id="${domId}" class="wb-item wb-image" src="${escapeHtml(el.imageUrl || "")}" alt="${escapedText || "Hình ảnh"}" />`,
        );
        break;
      case "avatar":
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-avatar">\n      <img src="${escapeHtml(el.imageUrl || "")}" alt="${escapedText || "Avatar"}" />\n      <span class="wb-avatar-dot" style="background: ${escapeHtml(el.accentColor || "#22c55e")};"></span>\n    </div>`,
        );
        break;
      case "video": {
        const embedUrl = normalizeVideoEmbedUrl(el.href);
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-video">\n      <iframe src="${escapeHtml(embedUrl)}" title="${escapedText || "Video"}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>\n    </div>`,
        );
        break;
      }
      case "iconBox":
        htmlLines.push(`    <div id="${domId}" class="wb-item wb-icon-box">${escapedText}</div>`);
        break;
      case "card":
        htmlLines.push(
          `    <article id="${domId}" class="wb-item wb-card">\n      <h3>${escapedText}</h3>\n      <p>${escapedSub}</p>\n    </article>`,
        );
        break;
      case "navbar": {
        const navLinks = (el.subText || "Trang chủ | Giới thiệu | Liên hệ")
          .split("|")
          .map((item) => item.trim())
          .filter(Boolean)
          .map((item) => `        <a href="#">${escapeHtml(item)}</a>`)
          .join("\n");
        htmlLines.push(
          `    <nav id="${domId}" class="wb-item wb-navbar">\n      <strong class="wb-nav-brand">${escapedText}</strong>\n      <div class="wb-nav-links">\n${navLinks}\n      </div>\n    </nav>`,
        );
        break;
      }
      case "stat":
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-stat">\n      <span class="wb-stat-label">${escapedSub}</span>\n      <strong class="wb-stat-value">${escapedText}</strong>\n      <span class="wb-stat-trend" style="color: ${escapeHtml(el.accentColor || "#10b981")};">${escapedPlaceholder}</span>\n    </div>`,
        );
        break;
      case "progress": {
        const pct = Math.max(0, Math.min(100, Math.round(el.progressValue ?? 75)));
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-progress">\n      <div class="wb-progress-head">\n        <span>${escapedText}</span>\n        <strong>${pct}%</strong>\n      </div>\n      <div class="wb-progress-track">\n        <div class="wb-progress-fill" style="width: ${pct}%; background: ${escapeHtml(el.accentColor || "#2563eb")};"></div>\n      </div>\n    </div>`,
        );
        break;
      }
      case "alert":
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-alert" style="border-left: 5px solid ${escapeHtml(el.accentColor || "#2563eb")};">\n      <strong>${escapedText}</strong>\n      <p>${escapedSub}</p>\n    </div>`,
        );
        break;
      case "table": {
        const { headers, rows } = parseTableRows(el.text);
        const ths = headers.map((h) => `          <th>${escapeHtml(h)}</th>`).join("\n");
        const trs = rows
          .map(
            (r) =>
              `        <tr>\n${r.map((c) => `          <td>${escapeHtml(c)}</td>`).join("\n")}\n        </tr>`,
          )
          .join("\n");
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-table-wrap">\n      <table class="wb-table">\n        <thead>\n          <tr>\n${ths}\n          </tr>\n        </thead>\n        <tbody>\n${trs}\n        </tbody>\n      </table>\n    </div>`,
        );
        break;
      }
      case "divider":
        htmlLines.push(`    <hr id="${domId}" class="wb-item wb-divider" />`);
        break;
      case "box":
      case "circle":
      case "triangle":
      case "star":
        htmlLines.push(
          `    <div id="${domId}" class="wb-item wb-shape wb-${el.kind}">${escapedText}</div>`,
        );
        break;
    }
  }

  const pageTitle = escapeHtml(page.title.trim() || "Trang web của tôi");
  const googleFontsLink = collectGoogleFontTags(visibleElements);
  const headExtras = googleFontsLink ? `${googleFontsLink}\n` : "";

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
${headExtras}  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="page-canvas">
${htmlLines.length ? htmlLines.join("\n") : "    <!-- Kéo thả thành phần để tạo nội dung HTML -->"}
  </main>

  <script src="script.js"></script>
</body>
</html>`;

  // ─── 2. Build CSS ──────────────────────────────────────────
  const pageSurface = resolveSurfaceBackground({
    transparentBg: false,
    backgroundColor: page.backgroundColor,
    useGradient: page.useGradient,
    gradientType: page.gradientType,
    useMidColor: page.useMidColor,
    gradientColorMid: page.gradientColorMid,
    gradientColor2: page.gradientColor2,
    gradientAngle: page.gradientAngle,
    pattern: page.pattern,
  });
  const pageSurfaceLines: string[] = [];
  if (pageSurface.backgroundColor) pageSurfaceLines.push(`  background-color: ${pageSurface.backgroundColor};`);
  if (pageSurface.backgroundImage) pageSurfaceLines.push(`  background-image: ${pageSurface.backgroundImage};`);
  if (pageSurface.backgroundSize) pageSurfaceLines.push(`  background-size: ${pageSurface.backgroundSize};`);

  const cssBlocks: string[] = [
    `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  min-height: 100vh;
  background: #f1f5f9;
  font-family: 'Inter', 'Segoe UI', Arial, sans-serif;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 24px;
}

.page-canvas {
  position: relative;
  width: ${page.width}px;
  min-height: ${page.height}px;
${pageSurfaceLines.join("\n")}
  border-radius: 16px;
  box-shadow: 0 12px 36px rgba(15, 23, 42, 0.10);
  overflow: hidden;
}

.wb-item {
  position: absolute;
  transition: transform 0.24s ease, box-shadow 0.24s ease, opacity 0.24s ease, filter 0.24s ease, border-color 0.24s ease;
}

.wb-badge,
.wb-button,
.wb-shape,
.wb-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
}

.wb-button {
  cursor: pointer;
}

.wb-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wb-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.wb-avatar {
  overflow: visible;
}

.wb-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
  display: block;
}

.wb-avatar-dot {
  position: absolute;
  right: 4%;
  bottom: 4%;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 3px solid #ffffff;
}

.wb-video {
  overflow: hidden;
}

.wb-video iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}

.wb-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wb-card p {
  font-size: 0.8em;
  font-weight: 400;
  opacity: 0.78;
  line-height: 1.55;
}

.wb-stat {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

.wb-stat-label {
  font-size: 12.5px;
  font-weight: 600;
  opacity: 0.72;
}

.wb-stat-value {
  line-height: 1.15;
}

.wb-stat-trend {
  font-size: 12px;
  font-weight: 700;
}

.wb-progress {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
}

.wb-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wb-progress-track {
  width: 100%;
  height: 12px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  overflow: hidden;
}

.wb-progress-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s ease;
}

.wb-alert {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

.wb-alert p {
  font-size: 0.88em;
  font-weight: 400;
  opacity: 0.86;
  line-height: 1.45;
}

.wb-table-wrap {
  overflow: hidden;
}

.wb-table {
  width: 100%;
  height: 100%;
  border-collapse: collapse;
  font-size: inherit;
}

.wb-table th {
  background: rgba(37, 99, 235, 0.10);
  text-align: left;
  font-weight: 800;
  padding: 9px 12px;
  border-bottom: 1.5px solid rgba(148, 163, 184, 0.35);
}

.wb-table td {
  padding: 8px 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.22);
}

.wb-navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.wb-nav-links {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 0.88em;
  font-weight: 500;
}

.wb-nav-links a {
  color: inherit;
  text-decoration: none;
  opacity: 0.88;
}

.wb-nav-links a:hover {
  opacity: 1;
  text-decoration: underline;
}

.wb-divider {
  border: none;
}

.wb-hidden {
  display: none !important;
}

.wb-highlight {
  outline: 3px solid #f59e0b !important;
  box-shadow: 0 0 28px rgba(245, 158, 11, 0.55) !important;
  transform: scale(1.03);
}`,
  ];

  const neededKeyframes = new Set<string>();

  for (const el of visibleElements) {
    const domId = resolvedIds.get(el.id)!;
    const s = el.style;
    const useGradText = Boolean(s.gradientText && supportsGradientText(el.kind));
    const isGradientFlow = s.animation === "gradientFlow";

    const rules: string[] = [
      `  left: ${Math.round(el.x)}px;`,
      `  top: ${Math.round(el.y)}px;`,
      `  width: ${Math.round(el.width)}px;`,
      `  height: ${Math.round(el.height)}px;`,
      `  z-index: ${el.zIndex};`,
    ];

    if (useGradText) {
      rules.push(`  background-image: ${resolveGradientCss(s)};`);
      if (isGradientFlow) rules.push(`  background-size: 240% 240%;`);
      rules.push(`  -webkit-background-clip: text;`);
      rules.push(`  background-clip: text;`);
      rules.push(`  color: transparent;`);
      rules.push(`  -webkit-text-fill-color: transparent;`);
    } else if (el.kind !== "image" || !s.transparentBg) {
      const surface = resolveSurfaceBackground({
        transparentBg: s.transparentBg,
        backgroundColor: s.backgroundColor,
        useGradient: s.useGradient,
        gradientType: s.gradientType,
        useMidColor: s.useMidColor,
        gradientColorMid: s.gradientColorMid,
        gradientColor2: s.gradientColor2,
        gradientAngle: s.gradientAngle,
        pattern: s.pattern,
        isGradientFlow,
      });
      if (surface.backgroundColor) rules.push(`  background-color: ${surface.backgroundColor};`);
      if (surface.backgroundImage) rules.push(`  background-image: ${surface.backgroundImage};`);
      if (surface.backgroundSize) rules.push(`  background-size: ${surface.backgroundSize};`);
    }

    if (el.kind !== "image" && el.kind !== "avatar" && el.kind !== "divider" && el.kind !== "video") {
      if (!useGradText) {
        rules.push(`  color: ${s.color};`);
      }
      rules.push(`  font-family: ${s.fontFamily};`);
      rules.push(`  font-size: ${s.fontSize}px;`);
      rules.push(`  font-weight: ${s.fontWeight};`);
      rules.push(`  text-align: ${s.textAlign};`);
      rules.push(`  line-height: ${s.lineHeight};`);
      if (s.letterSpacing !== 0) rules.push(`  letter-spacing: ${s.letterSpacing}px;`);
      if (s.italic) rules.push(`  font-style: italic;`);
      if (s.underline) rules.push(`  text-decoration: underline;`);
      else if (el.kind === "link") rules.push(`  text-decoration: none;`);
      if (s.uppercase) rules.push(`  text-transform: uppercase;`);
      const textShadow = resolveTextShadowCss(s.textShadow);
      if (textShadow !== "none") rules.push(`  text-shadow: ${textShadow};`);
      if (s.textStrokeWidth > 0) {
        rules.push(`  -webkit-text-stroke: ${s.textStrokeWidth}px ${s.textStrokeColor};`);
      }
      if (s.padding > 0 && el.kind !== "table") rules.push(`  padding: ${s.padding}px;`);
    }

    if (el.kind === "image") {
      rules.push(`  object-fit: ${s.objectFit};`);
    }
    if (s.opacity < 100) {
      rules.push(`  opacity: ${(s.opacity / 100).toFixed(2)};`);
    }
    if (s.borderWidth > 0) {
      rules.push(`  border: ${s.borderWidth}px ${s.borderStyle} ${s.borderColor};`);
    } else if (el.kind === "button" || el.kind === "input" || el.kind === "textarea" || el.kind === "select") {
      rules.push(`  border: none;`);
    }

    const radiusCss = resolveBorderRadiusCss(s);
    if (radiusCss) {
      rules.push(`  border-radius: ${radiusCss};`);
    }

    const shadow = resolveElementShadowCss(s);
    if (shadow !== "none") {
      rules.push(`  box-shadow: ${shadow};`);
    }

    const clipPath = resolveClipPathCss(s.clipShape);
    if (clipPath) {
      rules.push(`  clip-path: ${clipPath};`);
    }

    const transformCss = resolveTransformCss(s);
    if (transformCss) {
      rules.push(`  transform: ${transformCss};`);
    }

    const filterCss = resolveFilterCss(s);
    if (filterCss) {
      rules.push(`  filter: ${filterCss};`);
    }

    if (s.backdropBlur > 0) {
      rules.push(`  -webkit-backdrop-filter: blur(${s.backdropBlur}px);`);
      rules.push(`  backdrop-filter: blur(${s.backdropBlur}px);`);
    }

    if (s.blendMode && s.blendMode !== "normal") {
      rules.push(`  mix-blend-mode: ${s.blendMode};`);
    }

    const anim = resolveAnimationCss(s.animation, s.animationDuration);
    if (anim) {
      rules.push(`  animation: ${anim};`);
      neededKeyframes.add(s.animation);
    }

    if (s.cursor && s.cursor !== "default") {
      rules.push(`  cursor: ${s.cursor};`);
    } else if (el.jsAction.type !== "none") {
      rules.push(`  cursor: pointer;`);
    }

    cssBlocks.push(`/* ${el.name} */\n#${domId} {\n${rules.join("\n")}\n}`);

    const hoverCss = buildHoverCss(`#${domId}`, s.hoverEffect, transformCss, filterCss);
    if (hoverCss) {
      cssBlocks.push(hoverCss);
      if (s.hoverEffect === "wiggle") neededKeyframes.add("wiggle");
    }
  }

  const keyframeDefs: Record<string, string> = {
    pulse: `@keyframes wbPulse {\n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.05); }\n}`,
    float: `@keyframes wbFloat {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-9px); }\n}`,
    bounce: `@keyframes wbBounce {\n  0%, 100% { transform: translateY(0); }\n  40% { transform: translateY(-14px); }\n  60% { transform: translateY(-5px); }\n}`,
    fadeIn: `@keyframes wbFadeIn {\n  from { opacity: 0; transform: translateY(12px); }\n  to { opacity: 1; transform: translateY(0); }\n}`,
    swing: `@keyframes wbSwing {\n  0%, 100% { transform: rotate(0deg); }\n  25% { transform: rotate(6deg); }\n  75% { transform: rotate(-6deg); }\n}`,
    spinSlow: `@keyframes wbSpinSlow {\n  from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }\n}`,
    heartbeat: `@keyframes wbHeartbeat {\n  0%, 100% { transform: scale(1); }\n  14% { transform: scale(1.1); }\n  28% { transform: scale(1); }\n  42% { transform: scale(1.1); }\n  70% { transform: scale(1); }\n}`,
    shake: `@keyframes wbShake {\n  0%, 100% { transform: translateX(0); }\n  20%, 60% { transform: translateX(-5px); }\n  40%, 80% { transform: translateX(5px); }\n}`,
    tada: `@keyframes wbTada {\n  0%, 100% { transform: scale(1) rotate(0deg); }\n  15%, 25% { transform: scale(0.94) rotate(-3deg); }\n  35%, 55%, 75% { transform: scale(1.06) rotate(3deg); }\n  45%, 65% { transform: scale(1.06) rotate(-3deg); }\n}`,
    rubberBand: `@keyframes wbRubberBand {\n  0%, 100% { transform: scale3d(1, 1, 1); }\n  30% { transform: scale3d(1.14, 0.88, 1); }\n  45% { transform: scale3d(0.92, 1.08, 1); }\n  60% { transform: scale3d(1.06, 0.95, 1); }\n}`,
    flipY: `@keyframes wbFlipY {\n  0%, 100% { transform: perspective(900px) rotateY(0deg); }\n  50% { transform: perspective(900px) rotateY(180deg); }\n}`,
    gradientFlow: `@keyframes wbGradientFlow {\n  0% { background-position: 0% 50%; }\n  50% { background-position: 100% 50%; }\n  100% { background-position: 0% 50%; }\n}`,
    glowPulse: `@keyframes wbGlowPulse {\n  0%, 100% { filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.45)); }\n  50% { filter: drop-shadow(0 0 22px rgba(168, 85, 247, 0.85)); }\n}`,
    kenBurns: `@keyframes wbKenBurns {\n  from { transform: scale(1); }\n  to { transform: scale(1.08); }\n}`,
    slideInLeft: `@keyframes wbSlideInLeft {\n  from { opacity: 0; transform: translateX(-28px); }\n  to { opacity: 1; transform: translateX(0); }\n}`,
    slideInUp: `@keyframes wbSlideInUp {\n  from { opacity: 0; transform: translateY(28px); }\n  to { opacity: 1; transform: translateY(0); }\n}`,
    zoomIn: `@keyframes wbZoomIn {\n  from { opacity: 0; transform: scale(0.84); }\n  to { opacity: 1; transform: scale(1); }\n}`,
    wiggle: `@keyframes wbWiggle {\n  0%, 100% { transform: rotate(0deg); }\n  25% { transform: rotate(-3.5deg); }\n  75% { transform: rotate(3.5deg); }\n}`,
  };

  for (const key of neededKeyframes) {
    if (keyframeDefs[key]) cssBlocks.push(keyframeDefs[key]);
  }

  const css = cssBlocks.join("\n\n");

  // ─── 3. Build Vanilla JavaScript ───────────────────────────
  const jsRefs: string[] = [];
  const jsListeners: string[] = [];

  for (const el of visibleElements) {
    const domId = resolvedIds.get(el.id)!;
    const jsVar = toJsVarName(domId);
    const interactiveKind =
      el.kind === "button" ||
      el.kind === "input" ||
      el.kind === "textarea" ||
      el.kind === "select" ||
      el.kind === "checkbox" ||
      el.jsAction.type !== "none";

    if (interactiveKind) {
      jsRefs.push(`  const ${jsVar} = document.getElementById(${jsString(domId)});`);
    }

    if (el.jsAction.type === "alert") {
      jsListeners.push(
        `  // Sự kiện click cho ${el.name}\n  ${jsVar}?.addEventListener("click", () => {\n    alert(${jsString(el.jsAction.message || "Xin chào!")});\n  });`,
      );
    } else if (el.jsAction.type === "changeText") {
      const targetId = sanitizeDomId(el.jsAction.targetId, domId);
      jsListeners.push(
        `  // Đổi nội dung phần tử #${targetId} khi bấm ${el.name}\n  ${jsVar}?.addEventListener("click", () => {\n    const target = document.getElementById(${jsString(targetId)});\n    if (target) target.textContent = ${jsString(el.jsAction.newValue || "Đã cập nhật!")};\n  });`,
      );
    } else if (el.jsAction.type === "promptChange") {
      const targetId = sanitizeDomId(el.jsAction.targetId, domId);
      jsListeners.push(
        `  // Hỏi người dùng nhập nội dung mới cho #${targetId}\n  ${jsVar}?.addEventListener("click", () => {\n    const nextText = prompt(${jsString(el.jsAction.message || "Nhập nội dung mới:")});\n    if (nextText !== null && nextText.trim()) {\n      const target = document.getElementById(${jsString(targetId)});\n      if (target) target.textContent = nextText.trim();\n    }\n  });`,
      );
    } else if (el.jsAction.type === "toggleElement") {
      const targetId = sanitizeDomId(el.jsAction.targetId, domId);
      jsListeners.push(
        `  // Ẩn / hiện phần tử #${targetId} khi bấm ${el.name}\n  ${jsVar}?.addEventListener("click", () => {\n    const target = document.getElementById(${jsString(targetId)});\n    if (target) target.classList.toggle("wb-hidden");\n  });`,
      );
    } else if (el.jsAction.type === "toggleHighlight") {
      const targetId = sanitizeDomId(el.jsAction.targetId, domId);
      jsListeners.push(
        `  // Bật / tắt viền nổi bật cho #${targetId}\n  ${jsVar}?.addEventListener("click", () => {\n    const target = document.getElementById(${jsString(targetId)});\n    if (target) target.classList.toggle("wb-highlight");\n  });`,
      );
    } else if (el.jsAction.type === "changeBg") {
      const targetId = el.jsAction.targetId ? sanitizeDomId(el.jsAction.targetId, "") : "";
      const colorVal = el.jsAction.newValue || "#dbeafe";
      if (targetId) {
        jsListeners.push(
          `  // Đổi màu nền phần tử #${targetId}\n  ${jsVar}?.addEventListener("click", () => {\n    const target = document.getElementById(${jsString(targetId)});\n    if (target) target.style.background = ${jsString(colorVal)};\n  });`,
        );
      } else {
        jsListeners.push(
          `  // Đổi màu nền trang web\n  ${jsVar}?.addEventListener("click", () => {\n    const canvas = document.querySelector(".page-canvas");\n    if (canvas) canvas.style.background = ${jsString(colorVal)};\n  });`,
        );
      }
    } else if (el.jsAction.type === "counter") {
      const baseLabel = (el.text || "Lượt bấm: 0").replace(/\d+\s*$/, "").trim() || "Lượt bấm:";
      jsListeners.push(
        `  // Bộ đếm tăng dần cho ${el.name}\n  let ${jsVar}Count = 0;\n  ${jsVar}?.addEventListener("click", () => {\n    ${jsVar}Count += 1;\n    ${jsVar}.textContent = ${jsString(`${baseLabel} `)} + ${jsVar}Count;\n  });`,
      );
    } else if (el.jsAction.type === "copyText") {
      const textToCopy = el.jsAction.newValue || el.text || "Nội dung sao chép";
      jsListeners.push(
        `  // Sao chép nội dung vào Clipboard khi bấm ${el.name}\n  ${jsVar}?.addEventListener("click", async () => {\n    try {\n      await navigator.clipboard.writeText(${jsString(textToCopy)});\n    } catch {}\n    alert(${jsString(el.jsAction.message || "Đã sao chép vào bộ nhớ tạm!")});\n  });`,
      );
    } else if (el.jsAction.type === "openUrl") {
      const urlVal = el.jsAction.newValue || "https://google.com";
      jsListeners.push(
        `  // Mở liên kết web mới khi bấm ${el.name}\n  ${jsVar}?.addEventListener("click", () => {\n    window.open(${jsString(urlVal)}, "_blank", "noopener,noreferrer");\n  });`,
      );
    } else if (el.jsAction.type === "custom" && el.jsAction.customCode.trim()) {
      const indented = el.jsAction.customCode
        .trim()
        .split("\n")
        .map((line) => `    ${line}`)
        .join("\n");
      jsListeners.push(
        `  // Mã JavaScript tùy chỉnh cho ${el.name}\n  ${jsVar}?.addEventListener("click", () => {\n${indented}\n  });`,
      );
    } else if (el.kind === "button") {
      jsListeners.push(
        `  // Viết logic JavaScript cho ${el.name} tại đây\n  ${jsVar}?.addEventListener("click", () => {\n    console.log(${jsString(`Đã bấm ${el.name}`)});\n  });`,
      );
    }
  }

  const js = `// Mã JavaScript tự động sinh từ Thiết kế Web Studio
document.addEventListener("DOMContentLoaded", () => {
${jsRefs.length ? jsRefs.join("\n") : "  // Tham chiếu các phần tử DOM tại đây, ví dụ:\n  // const el = document.getElementById('heading1');"}

${jsListeners.length ? jsListeners.join("\n\n") : "  // Thêm sự kiện tương tác JavaScript của bạn tại đây"}
});`;

  const combinedHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
${headExtras}  <style>
${css}
  </style>
</head>
<body>
  <main class="page-canvas">
${htmlLines.length ? htmlLines.join("\n") : ""}
  </main>

  <script>
${js}
  </script>
</body>
</html>`;

  return { html, css, js, combinedHtml };
}
