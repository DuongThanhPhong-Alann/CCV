export type WebElementKind =
  | "heading"
  | "paragraph"
  | "badge"
  | "link"
  | "list"
  | "button"
  | "input"
  | "textarea"
  | "select"
  | "checkbox"
  | "image"
  | "avatar"
  | "video"
  | "iconBox"
  | "box"
  | "circle"
  | "triangle"
  | "star"
  | "divider"
  | "card"
  | "navbar"
  | "stat"
  | "progress"
  | "alert"
  | "table";

export type WebGradientType = "linear" | "radial" | "conic";

export type WebPatternPreset =
  | "none"
  | "dots"
  | "dotsLg"
  | "grid"
  | "gridFine"
  | "diagonal"
  | "stripes"
  | "checker"
  | "diamondGrid"
  | "meshAurora"
  | "meshSunset"
  | "meshCyber";

export type WebShadowPreset =
  | "none"
  | "xs"
  | "soft"
  | "medium"
  | "elevated"
  | "strong"
  | "float"
  | "doubleLayer"
  | "deep3d"
  | "pillow"
  | "glassEdge"
  | "spotlight"
  | "glow"
  | "neonBlue"
  | "neonPink"
  | "neonGreen"
  | "neonPurple"
  | "neonGold"
  | "neonRed"
  | "retro"
  | "retroColor"
  | "brutalBlue"
  | "brutalPink"
  | "inner"
  | "neumorph"
  | "clay";

export type WebTextShadowPreset =
  | "none"
  | "soft"
  | "strong"
  | "depth3d"
  | "longShadow"
  | "outlineDark"
  | "outlineWhite"
  | "neonBlue"
  | "neonPink"
  | "neonGreen"
  | "neonGold"
  | "retro";

export type WebHoverEffect =
  | "none"
  | "lift"
  | "liftHigh"
  | "pop3d"
  | "flip3d"
  | "sinkShadow"
  | "scale"
  | "scaleLg"
  | "shrink"
  | "slideRight"
  | "glow"
  | "borderGlow"
  | "neonPulse"
  | "shine"
  | "tilt"
  | "wiggle"
  | "fade"
  | "brighten";

export type WebAnimationPreset =
  | "none"
  | "float"
  | "pulse"
  | "bounce"
  | "heartbeat"
  | "swing"
  | "shake"
  | "tada"
  | "rubberBand"
  | "spinSlow"
  | "flipY"
  | "gradientFlow"
  | "glowPulse"
  | "kenBurns"
  | "fadeIn"
  | "slideInLeft"
  | "slideInUp"
  | "zoomIn";

export type WebClipShape =
  | "none"
  | "circle"
  | "triangle"
  | "triangleDown"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "octagon"
  | "star"
  | "arrowRight"
  | "arrowLeft"
  | "chevronRight"
  | "parallelogram"
  | "trapezoid"
  | "message"
  | "bevel"
  | "ribbon"
  | "cross"
  | "ticket"
  | "shield";

export type WebBorderStyle = "solid" | "dashed" | "dotted" | "double" | "groove" | "ridge";

export type WebBlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "difference"
  | "luminosity";

export type WebCursorStyle = "default" | "pointer" | "grab" | "text" | "zoom-in" | "not-allowed";

export type WebJsActionType =
  | "none"
  | "alert"
  | "changeText"
  | "promptChange"
  | "toggleElement"
  | "toggleHighlight"
  | "changeBg"
  | "counter"
  | "copyText"
  | "openUrl"
  | "custom";

export type WebElementStyle = {
  backgroundColor: string;
  transparentBg: boolean;
  useGradient: boolean;
  gradientType: WebGradientType;
  useMidColor: boolean;
  gradientColorMid: string;
  gradientColor2: string;
  gradientAngle: number;
  gradientText: boolean;
  pattern: WebPatternPreset;
  color: string;
  opacity: number; // 0 to 100
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  uppercase: boolean;
  textAlign: "left" | "center" | "right";
  lineHeight: number;
  letterSpacing: number;
  textStrokeWidth: number; // 0 to 4
  textStrokeColor: string;
  padding: number;
  borderWidth: number;
  borderStyle: WebBorderStyle;
  borderColor: string;
  borderRadius: number;
  customCorners: boolean;
  radiusTL: number;
  radiusTR: number;
  radiusBR: number;
  radiusBL: number;
  shadow: WebShadowPreset;
  useCustomShadow: boolean;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowSpread: number;
  shadowColor: string;
  shadowAlpha: number; // 0 to 100
  shadowInset: boolean;
  useDropShadow: boolean; // filter: drop-shadow for clipped shapes
  textShadow: WebTextShadowPreset;
  blur: number;
  backdropBlur: number;
  brightness: number; // 50 to 180
  contrast: number; // 50 to 180
  saturate: number; // 0 to 200
  grayscale: number; // 0 to 100
  hueRotate: number; // 0 to 360
  sepia: number; // 0 to 100
  rotation: number;
  skewX: number;
  skewY: number;
  perspective: number; // 0 to 1200
  rotateX: number; // -60 to 60
  rotateY: number; // -60 to 60
  blendMode: WebBlendMode;
  cursor: WebCursorStyle;
  clipShape: WebClipShape;
  hoverEffect: WebHoverEffect;
  animation: WebAnimationPreset;
  animationDuration: number; // 0.4 to 10s
  objectFit: "cover" | "contain" | "fill";
};

export type WebJsAction = {
  type: WebJsActionType;
  message: string;
  targetId: string;
  newValue: string;
  customCode: string;
};

export type WebElement = {
  id: string;
  domId: string;
  kind: WebElementKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  text: string;
  subText?: string;
  placeholder?: string;
  imageUrl?: string;
  href?: string;
  options?: string[];
  progressValue?: number; // 0 to 100 for progress bar
  accentColor?: string; // secondary accent for progress/alert/avatar status
  style: WebElementStyle;
  jsAction: WebJsAction;
};

export type WebPageConfig = {
  title: string;
  width: number;
  height: number;
  backgroundColor: string;
  useGradient: boolean;
  gradientType: WebGradientType;
  useMidColor: boolean;
  gradientColorMid: string;
  gradientColor2: string;
  gradientAngle: number;
  pattern: WebPatternPreset;
  showGrid: boolean;
  snapToGrid: boolean;
};

export const DEFAULT_PAGE_CONFIG: WebPageConfig = {
  title: "Trang web của tôi",
  width: 1000,
  height: 660,
  backgroundColor: "#ffffff",
  useGradient: false,
  gradientType: "linear",
  useMidColor: false,
  gradientColorMid: "#e0e7ff",
  gradientColor2: "#eff6ff",
  gradientAngle: 135,
  pattern: "none",
  showGrid: true,
  snapToGrid: true,
};

export const VIEWPORT_PRESETS = [
  { id: "desktop", label: "Desktop", width: 1120, height: 720 },
  { id: "laptop", label: "Laptop", width: 960, height: 660 },
  { id: "tablet", label: "Tablet", width: 768, height: 840 },
  { id: "mobile", label: "Mobile", width: 390, height: 760 },
] as const;

export const COLOR_SWATCH_GROUPS = [
  {
    label: "Cơ bản",
    colors: [
      "#0f172a", "#1e293b", "#475569", "#94a3b8", "#f1f5f9", "#ffffff",
      "#1d4ed8", "#2563eb", "#0284c7", "#0d9488", "#16a34a", "#ca8a04",
      "#ea580c", "#dc2626", "#db2777", "#7c3aed",
    ],
  },
  {
    label: "Pastel",
    colors: [
      "#eff6ff", "#dbeafe", "#e0f2fe", "#ccfbf1", "#dcfce7", "#fef9c3",
      "#ffedd5", "#fee2e2", "#fce7f3", "#f3e8ff", "#e0e7ff", "#f8fafc",
      "#a5f3fc", "#bbf7d0", "#fde68a", "#fbcfe8",
    ],
  },
  {
    label: "Neon",
    colors: [
      "#00f5d4", "#00bbf9", "#38bdf8", "#3b82f6", "#6366f1", "#8b5cf6",
      "#a855f7", "#d946ef", "#f43f5e", "#ff4d6d", "#fb7185", "#f97316",
      "#facc15", "#a3e635", "#22c55e", "#14b8a6",
    ],
  },
  {
    label: "Tối & Kim loại",
    colors: [
      "#020617", "#090d16", "#111827", "#18181b", "#1e1b4b", "#312e81",
      "#3b0764", "#4c0519", "#451a03", "#052e16", "#d4af37", "#eab308",
      "#cbd5e1", "#9ca3af", "#b45309", "#f472b6",
    ],
  },
  {
    label: "Đất & Tự nhiên",
    colors: [
      "#fef3c7", "#fde68a", "#d97706", "#92400e", "#78350f", "#f5f5f4",
      "#e7e5e4", "#a8a29e", "#57534e", "#292524", "#ecfccb", "#84cc16",
      "#3f6212", "#14532d", "#0f766e", "#155e75",
    ],
  },
] as const;

export const COLOR_SWATCHES = COLOR_SWATCH_GROUPS[0].colors;

export type GradientPresetDef = {
  id: string;
  label: string;
  type: WebGradientType;
  angle: number;
  c1: string;
  mid?: string;
  c2: string;
};

export const GRADIENT_PRESETS: GradientPresetDef[] = [
  { id: "ocean", label: "Đại dương", type: "linear", angle: 135, c1: "#2563eb", c2: "#06b6d4" },
  { id: "indigo", label: "Tím Indigo", type: "linear", angle: 135, c1: "#4f46e5", c2: "#9333ea" },
  { id: "sunset", label: "Hoàng hôn", type: "linear", angle: 135, c1: "#f97316", mid: "#ec4899", c2: "#8b5cf6" },
  { id: "aurora", label: "Cực quang", type: "linear", angle: 120, c1: "#06b6d4", mid: "#3b82f6", c2: "#a855f7" },
  { id: "emerald", label: "Ngọc lục", type: "linear", angle: 135, c1: "#10b981", c2: "#059669" },
  { id: "mint", label: "Bạc hà", type: "linear", angle: 135, c1: "#34d399", c2: "#38bdf8" },
  { id: "peach", label: "Đào ngọt", type: "linear", angle: 135, c1: "#fb7185", c2: "#fbbf24" },
  { id: "flame", label: "Lửa rực", type: "linear", angle: 135, c1: "#ef4444", mid: "#f97316", c2: "#facc15" },
  { id: "cherry", label: "Anh đào", type: "linear", angle: 135, c1: "#fbcfe8", mid: "#f472b6", c2: "#e11d48" },
  { id: "cyber", label: "Cyber Neon", type: "linear", angle: 135, c1: "#00f5d4", mid: "#00bbf9", c2: "#9b5de5" },
  { id: "midnight", label: "Đêm sâu", type: "linear", angle: 135, c1: "#0f172a", mid: "#1e3a8a", c2: "#312e81" },
  { id: "gold", label: "Vàng Luxury", type: "linear", angle: 135, c1: "#f59e0b", mid: "#fde047", c2: "#d97706" },
  { id: "candy", label: "Kẹo bông", type: "linear", angle: 135, c1: "#93c5fd", mid: "#e9d5ff", c2: "#fbcfe8" },
  { id: "sky", label: "Trời trong", type: "linear", angle: 180, c1: "#e0f2fe", c2: "#ffffff" },
  { id: "lavender", label: "Oải hương", type: "linear", angle: 135, c1: "#eef2ff", mid: "#e0e7ff", c2: "#f3e8ff" },
  { id: "forest", label: "Rừng xanh", type: "linear", angle: 135, c1: "#065f46", c2: "#16a34a" },
  { id: "berry", label: "Quả mọng", type: "linear", angle: 135, c1: "#be185d", c2: "#7c3aed" },
  { id: "stripe", label: "Stripe Pro", type: "linear", angle: 125, c1: "#635bff", mid: "#00d4ff", c2: "#7a73ff" },
  { id: "plasma", label: "Plasma Tím", type: "linear", angle: 135, c1: "#ff0080", mid: "#7928ca", c2: "#2563eb" },
  { id: "tropical", label: "Nhiệt đới", type: "linear", angle: 135, c1: "#00c9ff", c2: "#92fe9d" },
  { id: "roseGold", label: "Vàng Hồng", type: "linear", angle: 135, c1: "#f6d365", mid: "#fda085", c2: "#f093fb" },
  { id: "silver", label: "Bạc Kim loại", type: "linear", angle: 135, c1: "#f8fafc", mid: "#cbd5e1", c2: "#94a3b8" },
  { id: "obsidian", label: "Đen Obsidian", type: "linear", angle: 145, c1: "#020617", mid: "#1e293b", c2: "#0f172a" },
  { id: "velvet", label: "Nhung Đỏ", type: "linear", angle: 135, c1: "#4c0519", mid: "#9f1239", c2: "#e11d48" },
  { id: "space", label: "Vũ trụ", type: "linear", angle: 135, c1: "#090d16", mid: "#312e81", c2: "#701a75" },
  { id: "matcha", label: "Trà xanh", type: "linear", angle: 135, c1: "#ecfccb", mid: "#bef264", c2: "#22c55e" },
  { id: "coral", label: "San hô", type: "linear", angle: 135, c1: "#ff7e5f", c2: "#feb47b" },
  { id: "electric", label: "Điện quang", type: "linear", angle: 135, c1: "#2563eb", mid: "#06b6d4", c2: "#10b981" },
  { id: "cream", label: "Kem sữa", type: "linear", angle: 135, c1: "#fffbeb", mid: "#fef3c7", c2: "#fde68a" },
  { id: "sakura", label: "Phấn hồng", type: "linear", angle: 135, c1: "#fff1f2", mid: "#ffe4e6", c2: "#fecdd3" },
  { id: "ice", label: "Băng tuyết", type: "linear", angle: 135, c1: "#f0f9ff", mid: "#bae6fd", c2: "#7dd3fc" },
  { id: "copper", label: "Đồng cổ", type: "linear", angle: 135, c1: "#78350f", mid: "#d97706", c2: "#fbbf24" },
  { id: "laser", label: "Laser Đỏ-Tím", type: "linear", angle: 90, c1: "#f43f5e", mid: "#d946ef", c2: "#6366f1" },
  { id: "aqua", label: "Xanh Ngọc", type: "linear", angle: 135, c1: "#0ea5e9", mid: "#2dd4bf", c2: "#a7f3d0" },
  { id: "radialGlow", label: "Tỏa sáng tâm", type: "radial", angle: 0, c1: "#60a5fa", mid: "#3b82f6", c2: "#1e3a8a" },
  { id: "radialSun", label: "Mặt trời tỏa", type: "radial", angle: 0, c1: "#fef08a", mid: "#fb923c", c2: "#ef4444" },
  { id: "radialNeon", label: "Tâm Neon", type: "radial", angle: 0, c1: "#a855f7", mid: "#3b0764", c2: "#020617" },
  { id: "radialSoft", label: "Ánh sáng dịu", type: "radial", angle: 0, c1: "#ffffff", mid: "#e0e7ff", c2: "#c7d2fe" },
  { id: "conicRainbow", label: "Xoay cầu vồng", type: "conic", angle: 45, c1: "#3b82f6", mid: "#ec4899", c2: "#f59e0b" },
  { id: "conicHolo", label: "Xoay Hologram", type: "conic", angle: 120, c1: "#00f5d4", mid: "#8b5cf6", c2: "#f43f5e" },
];

export const PATTERN_PRESET_OPTIONS: Array<{ id: WebPatternPreset; label: string }> = [
  { id: "none", label: "Không họa tiết" },
  { id: "dots", label: "• Chấm bi mịn" },
  { id: "dotsLg", label: "● Chấm bi lớn" },
  { id: "grid", label: "▦ Lưới ô vuông" },
  { id: "gridFine", label: "⊞ Lưới kỹ thuật" },
  { id: "diagonal", label: "⟋ Sọc chéo 45°" },
  { id: "stripes", label: "☰ Sọc ngang" },
  { id: "checker", label: "▚ Caro bàn cờ" },
  { id: "diamondGrid", label: "❖ Lưới kim cương" },
  { id: "meshAurora", label: "🌌 Mesh Cực quang" },
  { id: "meshSunset", label: "🌅 Mesh Hoàng hôn" },
  { id: "meshCyber", label: "⚡ Mesh Cyber tối" },
];

export const SHADOW_PRESET_OPTIONS: Array<{ id: WebShadowPreset; label: string }> = [
  { id: "none", label: "Không bóng" },
  { id: "xs", label: "Siêu mảnh" },
  { id: "soft", label: "Mềm hiện đại" },
  { id: "medium", label: "Bóng vừa" },
  { id: "elevated", label: "Nâng nổi cao" },
  { id: "strong", label: "Nổi 3D sâu" },
  { id: "float", label: "Lơ lửng đáy" },
  { id: "doubleLayer", label: "Bóng 2 tầng" },
  { id: "deep3d", label: "Khối 3D dày" },
  { id: "pillow", label: "Gối nổi 2 chiều" },
  { id: "glassEdge", label: "Viền sáng kính" },
  { id: "spotlight", label: "Đèn rọi đáy màu" },
  { id: "glow", label: "Phát sáng màu" },
  { id: "neonBlue", label: "Neon xanh" },
  { id: "neonPink", label: "Neon hồng" },
  { id: "neonGreen", label: "Neon lá" },
  { id: "neonPurple", label: "Neon tím" },
  { id: "neonGold", label: "Neon vàng kim" },
  { id: "neonRed", label: "Neon đỏ rực" },
  { id: "retro", label: "Viền cứng đen" },
  { id: "retroColor", label: "Viền cứng màu" },
  { id: "brutalBlue", label: "Brutal xanh" },
  { id: "brutalPink", label: "Brutal hồng" },
  { id: "inner", label: "Lõm vào trong" },
  { id: "neumorph", label: "Neumorphism" },
  { id: "clay", label: "Clay 3D" },
];

export const TEXT_SHADOW_OPTIONS: Array<{ id: WebTextShadowPreset; label: string }> = [
  { id: "none", label: "Không bóng chữ" },
  { id: "soft", label: "Bóng chữ mềm" },
  { id: "strong", label: "Bóng chữ đậm" },
  { id: "depth3d", label: "Chữ nổi 3D" },
  { id: "longShadow", label: "Bóng kéo dài 3D" },
  { id: "outlineDark", label: "Viền chữ đen sắc" },
  { id: "outlineWhite", label: "Viền chữ trắng" },
  { id: "neonBlue", label: "Chữ Neon xanh" },
  { id: "neonPink", label: "Chữ Neon hồng" },
  { id: "neonGreen", label: "Chữ Neon lá" },
  { id: "neonGold", label: "Chữ Vàng phát sáng" },
  { id: "retro", label: "Chữ Retro cứng" },
];

export const CLIP_SHAPE_OPTIONS: Array<{ id: WebClipShape; label: string }> = [
  { id: "none", label: "▭ Chữ nhật" },
  { id: "circle", label: "● Tròn" },
  { id: "triangle", label: "▲ Tam giác" },
  { id: "triangleDown", label: "▼ Tam giác ngược" },
  { id: "diamond", label: "◆ Hình thoi" },
  { id: "pentagon", label: "⬟ Ngũ giác" },
  { id: "hexagon", label: "⬢ Lục giác" },
  { id: "octagon", label: "🛑 Bát giác" },
  { id: "star", label: "★ Ngôi sao" },
  { id: "arrowRight", label: "➡ Mũi tên phải" },
  { id: "arrowLeft", label: "⬅ Mũi tên trái" },
  { id: "chevronRight", label: "❯ Chevron phải" },
  { id: "parallelogram", label: "▱ Bình hành" },
  { id: "trapezoid", label: "⏢ Hình thang" },
  { id: "message", label: "💬 Khung chat" },
  { id: "bevel", label: "❖ Cắt 4 góc" },
  { id: "ribbon", label: "🔖 Ruy băng" },
  { id: "cross", label: "✚ Dấu cộng" },
  { id: "ticket", label: "🎫 Vé cắt rãnh" },
  { id: "shield", label: "🛡 Khiên bảo vệ" },
];

export const HOVER_EFFECT_OPTIONS: Array<{ id: WebHoverEffect; label: string }> = [
  { id: "none", label: "Không có" },
  { id: "lift", label: "Nâng nổi nhẹ + bóng (Lift)" },
  { id: "liftHigh", label: "Nâng cao 3D + bóng sâu" },
  { id: "pop3d", label: "Bật nảy mạnh 3D (Pop)" },
  { id: "flip3d", label: "Nghiêng khối 3D (Tilt 3D)" },
  { id: "sinkShadow", label: "Nhấn lún nút 3D (Press)" },
  { id: "scale", label: "Phóng to nhẹ (1.05x)" },
  { id: "scaleLg", label: "Phóng to nổi bật (1.10x)" },
  { id: "shrink", label: "Thu nhỏ nhẹ (0.96x)" },
  { id: "slideRight", label: "Trượt sang phải (+6px)" },
  { id: "glow", label: "Phát sáng rực viền (Glow)" },
  { id: "borderGlow", label: "Sáng rực viền trắng/xanh" },
  { id: "neonPulse", label: "Phát sáng Neon cực đại" },
  { id: "shine", label: "Lóe sáng tăng độ rực" },
  { id: "tilt", label: "Nghiêng tinh nghịch (Tilt)" },
  { id: "wiggle", label: "Rung lắc thu hút (Wiggle)" },
  { id: "fade", label: "Mờ dịu xuống (Fade)" },
  { id: "brighten", label: "Tăng độ sáng rực" },
];

export const ANIMATION_OPTIONS: Array<{ id: WebAnimationPreset; label: string }> = [
  { id: "none", label: "Đứng yên" },
  { id: "float", label: "Trôi lơ lửng (Float)" },
  { id: "pulse", label: "Nhấp nháy nhẹ (Pulse)" },
  { id: "bounce", label: "Nảy lên xuống (Bounce)" },
  { id: "heartbeat", label: "Nhịp tim (Heartbeat)" },
  { id: "swing", label: "Đung đưa (Swing)" },
  { id: "shake", label: "Rung chú ý (Shake)" },
  { id: "tada", label: "Rung ăn mừng (Tada)" },
  { id: "rubberBand", label: "Đàn hồi cao su (Rubber)" },
  { id: "spinSlow", label: "Xoay vòng chậm (Spin)" },
  { id: "flipY", label: "Lật xoay 3D (Flip 3D)" },
  { id: "gradientFlow", label: "🌈 Gradient tự chảy động" },
  { id: "glowPulse", label: "💡 Hào quang nhấp nháy" },
  { id: "kenBurns", label: "🎥 Phóng chậm điện ảnh" },
  { id: "fadeIn", label: "Hiện dần (FadeIn)" },
  { id: "slideInLeft", label: "Trượt từ trái (SlideLeft)" },
  { id: "slideInUp", label: "Trượt từ dưới (SlideUp)" },
  { id: "zoomIn", label: "Phóng xuất hiện (ZoomIn)" },
];

export const BLEND_MODE_OPTIONS: Array<{ id: WebBlendMode; label: string }> = [
  { id: "normal", label: "Bình thường (Normal)" },
  { id: "multiply", label: "Nhân tối (Multiply)" },
  { id: "screen", label: "Lọc sáng (Screen)" },
  { id: "overlay", label: "Phủ tương phản (Overlay)" },
  { id: "darken", label: "Làm tối (Darken)" },
  { id: "lighten", label: "Làm sáng (Lighten)" },
  { id: "color-dodge", label: "Chói sáng (Color Dodge)" },
  { id: "difference", label: "Đảo màu (Difference)" },
  { id: "luminosity", label: "Độ chói (Luminosity)" },
];

export const CURSOR_OPTIONS: Array<{ id: WebCursorStyle; label: string }> = [
  { id: "default", label: "Mặc định (Arrow)" },
  { id: "pointer", label: "Bàn tay bấm (Pointer)" },
  { id: "grab", label: "Kéo nắm (Grab)" },
  { id: "text", label: "Nhập văn bản (Text)" },
  { id: "zoom-in", label: "Phóng to (Zoom-in)" },
  { id: "not-allowed", label: "Vô hiệu hóa (Blocked)" },
];

export type QuickStylePreset = {
  id: string;
  label: string;
  previewBg: string;
  patch: Partial<WebElementStyle>;
};

export const QUICK_STYLE_PRESETS: QuickStylePreset[] = [
  {
    id: "glass",
    label: "🪟 Kính mờ Glass",
    previewBg: "linear-gradient(135deg, rgba(255,255,255,0.75), rgba(191,219,254,0.5))",
    patch: {
      transparentBg: false,
      backgroundColor: "#ffffff",
      useGradient: false,
      opacity: 82,
      backdropBlur: 14,
      borderWidth: 1.5,
      borderStyle: "solid",
      borderColor: "#cbd5e1",
      borderRadius: 18,
      shadow: "glassEdge",
      useCustomShadow: false,
      hoverEffect: "lift",
      color: "#0f172a",
    },
  },
  {
    id: "darkGlass",
    label: "🖤 Kính mờ Tối",
    previewBg: "linear-gradient(135deg, #0f172a, #1e293b)",
    patch: {
      transparentBg: false,
      backgroundColor: "#0f172a",
      useGradient: false,
      opacity: 84,
      backdropBlur: 16,
      borderWidth: 1.5,
      borderStyle: "solid",
      borderColor: "#475569",
      borderRadius: 18,
      shadow: "strong",
      useCustomShadow: false,
      hoverEffect: "borderGlow",
      color: "#f8fafc",
    },
  },
  {
    id: "neonCyber",
    label: "⚡ Neon Cyber",
    previewBg: "linear-gradient(135deg, #0f172a, #312e81)",
    patch: {
      transparentBg: false,
      backgroundColor: "#0f172a",
      useGradient: true,
      gradientType: "linear",
      useMidColor: false,
      gradientColor2: "#1e1b4b",
      gradientAngle: 135,
      color: "#38bdf8",
      opacity: 100,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: "#38bdf8",
      borderRadius: 14,
      shadow: "neonBlue",
      useCustomShadow: false,
      textShadow: "neonBlue",
      hoverEffect: "neonPulse",
    },
  },
  {
    id: "neonPinkCyber",
    label: "💖 Cyber Hồng",
    previewBg: "linear-gradient(135deg, #1f0928, #831843)",
    patch: {
      transparentBg: false,
      backgroundColor: "#1f0928",
      useGradient: true,
      gradientType: "linear",
      useMidColor: false,
      gradientColor2: "#4c0519",
      gradientAngle: 135,
      color: "#f9a8d4",
      opacity: 100,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: "#f472b6",
      borderRadius: 14,
      shadow: "neonPink",
      useCustomShadow: false,
      textShadow: "neonPink",
      hoverEffect: "liftHigh",
    },
  },
  {
    id: "neumorph",
    label: "🧊 Neumorphism",
    previewBg: "#e8eef5",
    patch: {
      transparentBg: false,
      backgroundColor: "#e8eef5",
      useGradient: false,
      color: "#1e293b",
      opacity: 100,
      borderWidth: 0,
      borderRadius: 20,
      shadow: "neumorph",
      useCustomShadow: false,
      hoverEffect: "scale",
    },
  },
  {
    id: "clay3d",
    label: "🍬 Clay 3D mềm",
    previewBg: "linear-gradient(135deg, #93c5fd, #c4b5fd)",
    patch: {
      transparentBg: false,
      backgroundColor: "#60a5fa",
      useGradient: true,
      gradientType: "linear",
      useMidColor: false,
      gradientColor2: "#a78bfa",
      gradientAngle: 145,
      color: "#ffffff",
      opacity: 100,
      borderWidth: 0,
      borderRadius: 24,
      shadow: "clay",
      useCustomShadow: false,
      hoverEffect: "pop3d",
    },
  },
  {
    id: "holoPrism",
    label: "🌈 Hologram động",
    previewBg: "linear-gradient(135deg, #00f5d4, #8b5cf6, #f43f5e)",
    patch: {
      transparentBg: false,
      backgroundColor: "#00f5d4",
      useGradient: true,
      gradientType: "linear",
      useMidColor: true,
      gradientColorMid: "#8b5cf6",
      gradientColor2: "#f43f5e",
      gradientAngle: 125,
      color: "#ffffff",
      opacity: 100,
      borderWidth: 0,
      borderRadius: 16,
      shadow: "glow",
      useCustomShadow: false,
      animation: "gradientFlow",
      animationDuration: 4,
      hoverEffect: "liftHigh",
    },
  },
  {
    id: "goldLuxury",
    label: "👑 Vàng Luxury",
    previewBg: "linear-gradient(135deg, #0f172a, #d97706)",
    patch: {
      transparentBg: false,
      backgroundColor: "#090d16",
      useGradient: true,
      gradientType: "linear",
      useMidColor: false,
      gradientColor2: "#1e293b",
      gradientAngle: 135,
      color: "#fde047",
      opacity: 100,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: "#eab308",
      borderRadius: 14,
      shadow: "neonGold",
      useCustomShadow: false,
      textShadow: "neonGold",
      hoverEffect: "lift",
    },
  },
  {
    id: "retro",
    label: "📰 Retro Vàng",
    previewBg: "#fde047",
    patch: {
      transparentBg: false,
      backgroundColor: "#fde047",
      useGradient: false,
      color: "#0f172a",
      opacity: 100,
      borderWidth: 2.5,
      borderStyle: "solid",
      borderColor: "#0f172a",
      borderRadius: 10,
      shadow: "retro",
      useCustomShadow: false,
      hoverEffect: "sinkShadow",
    },
  },
  {
    id: "brutalBlue",
    label: "🟦 Brutal Xanh",
    previewBg: "#dbeafe",
    patch: {
      transparentBg: false,
      backgroundColor: "#ffffff",
      useGradient: false,
      color: "#1e3a8a",
      opacity: 100,
      borderWidth: 2.5,
      borderStyle: "solid",
      borderColor: "#1d4ed8",
      borderRadius: 12,
      shadow: "brutalBlue",
      useCustomShadow: false,
      hoverEffect: "sinkShadow",
    },
  },
  {
    id: "sunsetGrad",
    label: "🌅 Hoàng hôn",
    previewBg: "linear-gradient(135deg, #f97316, #ec4899, #8b5cf6)",
    patch: {
      transparentBg: false,
      backgroundColor: "#f97316",
      useGradient: true,
      gradientType: "linear",
      useMidColor: true,
      gradientColorMid: "#ec4899",
      gradientColor2: "#8b5cf6",
      gradientAngle: 135,
      color: "#ffffff",
      opacity: 100,
      borderWidth: 0,
      borderRadius: 16,
      shadow: "elevated",
      useCustomShadow: false,
      hoverEffect: "liftHigh",
    },
  },
  {
    id: "emeraldPop",
    label: "💎 Nút 3D Viên",
    previewBg: "linear-gradient(135deg, #10b981, #0ea5e9)",
    patch: {
      transparentBg: false,
      backgroundColor: "#10b981",
      useGradient: true,
      gradientType: "linear",
      useMidColor: false,
      gradientColor2: "#0ea5e9",
      gradientAngle: 135,
      color: "#ffffff",
      opacity: 100,
      borderWidth: 0,
      borderRadius: 999,
      shadow: "float",
      useCustomShadow: false,
      hoverEffect: "pop3d",
    },
  },
  {
    id: "pastelDream",
    label: "☁️ Pastel Dịu",
    previewBg: "linear-gradient(135deg, #e0f2fe, #fce7f3)",
    patch: {
      transparentBg: false,
      backgroundColor: "#e0f2fe",
      useGradient: true,
      gradientType: "linear",
      useMidColor: true,
      gradientColorMid: "#f3e8ff",
      gradientColor2: "#fce7f3",
      gradientAngle: 135,
      color: "#334155",
      opacity: 100,
      borderWidth: 1.5,
      borderStyle: "solid",
      borderColor: "#ffffff",
      borderRadius: 20,
      shadow: "doubleLayer",
      useCustomShadow: false,
      hoverEffect: "lift",
    },
  },
  {
    id: "macosCard",
    label: "🍎 Thẻ macOS",
    previewBg: "#ffffff",
    patch: {
      transparentBg: false,
      backgroundColor: "#ffffff",
      useGradient: false,
      color: "#0f172a",
      opacity: 100,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: "#e2e8f0",
      borderRadius: 18,
      shadow: "doubleLayer",
      useCustomShadow: false,
      hoverEffect: "lift",
    },
  },
  {
    id: "paperNote",
    label: "📝 Ghi chú Nghiêng",
    previewBg: "#fef9c3",
    patch: {
      transparentBg: false,
      backgroundColor: "#fef9c3",
      useGradient: false,
      color: "#713f12",
      opacity: 100,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: "#fde047",
      borderRadius: 4,
      rotation: -2,
      shadow: "medium",
      useCustomShadow: false,
      hoverEffect: "tilt",
    },
  },
  {
    id: "minimal",
    label: "🤍 Tối giản sạch",
    previewBg: "#f8fafc",
    patch: {
      transparentBg: false,
      backgroundColor: "#ffffff",
      useGradient: false,
      color: "#0f172a",
      opacity: 100,
      borderWidth: 1.5,
      borderStyle: "solid",
      borderColor: "#e2e8f0",
      borderRadius: 12,
      rotation: 0,
      shadow: "soft",
      useCustomShadow: false,
      textShadow: "none",
      animation: "none",
      hoverEffect: "lift",
    },
  },
];

export type FontFamilyOption = {
  label: string;
  value: string;
  googleFont?: string;
};

export const FONT_FAMILIES: FontFamilyOption[] = [
  { label: "Hiện đại (Inter)", value: "'Inter', 'Segoe UI', Arial, sans-serif", googleFont: "Inter:wght@300;400;500;600;700;800;900" },
  { label: "Tiêu đề sắc (Manrope)", value: "'Manrope', 'Segoe UI', sans-serif", googleFont: "Manrope:wght@400;600;700;800" },
  { label: "Hình học (Poppins)", value: "'Poppins', 'Segoe UI', sans-serif", googleFont: "Poppins:wght@300;400;500;600;700;800;900" },
  { label: "Bo tròn mềm (Nunito)", value: "'Nunito', 'Segoe UI', sans-serif", googleFont: "Nunito:wght@400;600;700;800;900" },
  { label: "Thân thiện (Quicksand)", value: "'Quicksand', 'Segoe UI', sans-serif", googleFont: "Quicksand:wght@400;500;600;700" },
  { label: "Tạp chí Sang (Playfair)", value: "'Playfair Display', Georgia, serif", googleFont: "Playfair+Display:ital,wght@0,500;0,700;0,800;1,500" },
  { label: "Cổ điển (Georgia Serif)", value: "Georgia, 'Times New Roman', serif" },
  { label: "Báo chí Cao (Oswald)", value: "'Oswald', Impact, sans-serif", googleFont: "Oswald:wght@400;500;600;700" },
  { label: "Poster Đậm (Impact)", value: "Impact, 'Arial Black', sans-serif" },
  { label: "Viết tay (Pacifico)", value: "'Pacifico', cursive", googleFont: "Pacifico" },
  { label: "Lập trình (JetBrains Mono)", value: "'JetBrains Mono', 'Fira Code', monospace", googleFont: "JetBrains+Mono:wght@400;600;700" },
  { label: "Vui tươi (Trebuchet)", value: "'Trebuchet MS', 'Comic Sans MS', sans-serif" },
];

export const SAMPLE_IMAGE_PRESETS = [
  {
    label: "Công nghệ",
    url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Lập trình",
    url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Thiên nhiên",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Avatar",
    url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=500&q=80",
  },
  {
    label: "3D Trừu tượng",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Không gian làm việc",
    url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
  },
];

export type PaletteItemDef = {
  kind: WebElementKind;
  label: string;
  icon: string;
  group: "text" | "media" | "shape" | "form" | "block";
  desc: string;
};

export const PALETTE_ITEMS: PaletteItemDef[] = [
  { kind: "heading", label: "Tiêu đề (H1)", icon: "H1", group: "text", desc: "Chữ lớn nổi bật" },
  { kind: "paragraph", label: "Đoạn văn", icon: "¶", group: "text", desc: "Nội dung mô tả" },
  { kind: "badge", label: "Nhãn / Tag", icon: "🏷", group: "text", desc: "Huy hiệu nhỏ gọn" },
  { kind: "link", label: "Liên kết", icon: "🔗", group: "text", desc: "Thẻ <a> chuyển trang" },
  { kind: "list", label: "Danh sách", icon: "📋", group: "text", desc: "Checklist tính năng" },

  { kind: "image", label: "Hình ảnh", icon: "🖼", group: "media", desc: "Chèn ảnh URL / upload" },
  { kind: "avatar", label: "Ảnh Avatar", icon: "👤", group: "media", desc: "Ảnh tròn + chấm online" },
  { kind: "video", label: "Khung Video", icon: "🎬", group: "media", desc: "Nhúng YouTube / Video" },
  { kind: "iconBox", label: "Hộp Icon", icon: "✨", group: "media", desc: "Biểu tượng Emoji nổi" },

  { kind: "box", label: "Hình chữ nhật", icon: "▭", group: "shape", desc: "Khung nền / Container" },
  { kind: "circle", label: "Hình tròn", icon: "●", group: "shape", desc: "Khối tròn / trang trí" },
  { kind: "triangle", label: "Tam giác", icon: "▲", group: "shape", desc: "Hình khối clip-path" },
  { kind: "star", label: "Ngôi sao", icon: "★", group: "shape", desc: "Hình sao nổi bật" },
  { kind: "divider", label: "Đường kẻ", icon: "―", group: "shape", desc: "Thanh ngăn cách" },

  { kind: "button", label: "Nút bấm", icon: "🔘", group: "form", desc: "Gắn sự kiện click JS" },
  { kind: "input", label: "Ô nhập liệu", icon: "⌨", group: "form", desc: "Input text / email" },
  { kind: "textarea", label: "Ô nhiều dòng", icon: "📝", group: "form", desc: "Nhập ghi chú dài" },
  { kind: "select", label: "Danh sách chọn", icon: "▾", group: "form", desc: "Dropdown <select>" },
  { kind: "checkbox", label: "Ô tích chọn", icon: "☑", group: "form", desc: "Checkbox + nhãn" },

  { kind: "navbar", label: "Thanh menu", icon: "☰", group: "block", desc: "Header điều hướng" },
  { kind: "card", label: "Thẻ Card", icon: "🪪", group: "block", desc: "Khối tiêu đề + mô tả" },
  { kind: "stat", label: "Thẻ KPI Số liệu", icon: "📈", group: "block", desc: "Số lớn + nhãn + xu hướng" },
  { kind: "progress", label: "Thanh tiến độ", icon: "📊", group: "block", desc: "Phần trăm % trực quan" },
  { kind: "alert", label: "Hộp thông báo", icon: "🔔", group: "block", desc: "Banner cảnh báo / mẹo" },
  { kind: "table", label: "Bảng dữ liệu", icon: "🗓", group: "block", desc: "Bảng <table> có sẵn CSS" },
];

export function defaultElementStyle(overrides?: Partial<WebElementStyle>): WebElementStyle {
  return {
    backgroundColor: "#2563eb",
    transparentBg: false,
    useGradient: false,
    gradientType: "linear",
    useMidColor: false,
    gradientColorMid: "#ec4899",
    gradientColor2: "#7c3aed",
    gradientAngle: 135,
    gradientText: false,
    pattern: "none",
    color: "#0f172a",
    opacity: 100,
    fontFamily: FONT_FAMILIES[0].value,
    fontSize: 16,
    fontWeight: 500,
    italic: false,
    underline: false,
    uppercase: false,
    textAlign: "left",
    lineHeight: 1.5,
    letterSpacing: 0,
    textStrokeWidth: 0,
    textStrokeColor: "#0f172a",
    padding: 12,
    borderWidth: 0,
    borderStyle: "solid",
    borderColor: "#cbd5e1",
    borderRadius: 10,
    customCorners: false,
    radiusTL: 12,
    radiusTR: 12,
    radiusBR: 12,
    radiusBL: 12,
    shadow: "none",
    useCustomShadow: false,
    shadowX: 0,
    shadowY: 10,
    shadowBlur: 24,
    shadowSpread: 0,
    shadowColor: "#0f172a",
    shadowAlpha: 22,
    shadowInset: false,
    useDropShadow: false,
    textShadow: "none",
    blur: 0,
    backdropBlur: 0,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    hueRotate: 0,
    sepia: 0,
    rotation: 0,
    skewX: 0,
    skewY: 0,
    perspective: 0,
    rotateX: 0,
    rotateY: 0,
    blendMode: "normal",
    cursor: "default",
    clipShape: "none",
    hoverEffect: "none",
    animation: "none",
    animationDuration: 2.4,
    objectFit: "cover",
    ...overrides,
  };
}

export function defaultJsAction(overrides?: Partial<WebJsAction>): WebJsAction {
  return {
    type: "none",
    message: "Xin chào! Bạn vừa bấm nút thành công.",
    targetId: "",
    newValue: "Nội dung đã được cập nhật bằng JavaScript!",
    customCode: "",
    ...overrides,
  };
}

export function normalizeStoredElement(el: WebElement): WebElement {
  return {
    ...el,
    style: defaultElementStyle(el.style),
    jsAction: defaultJsAction(el.jsAction),
  };
}

export function createWebElement(
  kind: WebElementKind,
  x: number,
  y: number,
  indexSeq: number,
): WebElement {
  const id = `el_${Date.now().toString(36)}_${indexSeq}_${Math.random().toString(36).slice(2, 6)}`;
  const domPrefix: Record<WebElementKind, string> = {
    heading: "heading",
    paragraph: "text",
    badge: "badge",
    link: "link",
    list: "list",
    button: "btn",
    input: "input",
    textarea: "textarea",
    select: "select",
    checkbox: "check",
    image: "img",
    avatar: "avatar",
    video: "video",
    iconBox: "icon",
    box: "box",
    circle: "circle",
    triangle: "triangle",
    star: "star",
    divider: "divider",
    card: "card",
    navbar: "navbar",
    stat: "stat",
    progress: "progress",
    alert: "alert",
    table: "table",
  };
  const domId = `${domPrefix[kind]}${indexSeq}`;

  switch (kind) {
    case "heading":
      return {
        id,
        domId,
        kind,
        name: `Tiêu đề ${indexSeq}`,
        x,
        y,
        width: 360,
        height: 60,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Tiêu đề trang web của bạn",
        style: defaultElementStyle({
          transparentBg: true,
          backgroundColor: "#2563eb",
          gradientColor2: "#ec4899",
          color: "#0f172a",
          fontSize: 30,
          fontWeight: 800,
          fontFamily: FONT_FAMILIES[1].value,
          padding: 4,
          lineHeight: 1.25,
          borderRadius: 0,
        }),
        jsAction: defaultJsAction(),
      };
    case "paragraph":
      return {
        id,
        domId,
        kind,
        name: `Đoạn văn ${indexSeq}`,
        x,
        y,
        width: 340,
        height: 86,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Đây là đoạn văn mô tả nội dung. Bạn có thể nhấp đúp để sửa chữ, đổi màu sắc, độ đậm hoặc kéo đến bất kỳ vị trí nào.",
        style: defaultElementStyle({
          transparentBg: true,
          backgroundColor: "#ffffff",
          color: "#475569",
          fontSize: 15,
          fontWeight: 400,
          padding: 6,
          lineHeight: 1.65,
          borderRadius: 0,
        }),
        jsAction: defaultJsAction(),
      };
    case "badge":
      return {
        id,
        domId,
        kind,
        name: `Nhãn ${indexSeq}`,
        x,
        y,
        width: 136,
        height: 34,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "✨ NỔI BẬT",
        style: defaultElementStyle({
          backgroundColor: "#dbeafe",
          color: "#1d4ed8",
          fontSize: 12,
          fontWeight: 800,
          textAlign: "center",
          padding: 6,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: "#93c5fd",
          letterSpacing: 0.6,
        }),
        jsAction: defaultJsAction(),
      };
    case "link":
      return {
        id,
        domId,
        kind,
        name: `Liên kết ${indexSeq}`,
        x,
        y,
        width: 150,
        height: 36,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Tìm hiểu thêm →",
        href: "#section",
        style: defaultElementStyle({
          transparentBg: true,
          backgroundColor: "#ffffff",
          color: "#2563eb",
          fontSize: 15,
          fontWeight: 700,
          underline: true,
          padding: 6,
          cursor: "pointer",
          hoverEffect: "slideRight",
        }),
        jsAction: defaultJsAction(),
      };
    case "list":
      return {
        id,
        domId,
        kind,
        name: `Danh sách ${indexSeq}`,
        x,
        y,
        width: 260,
        height: 124,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "✓ Hỗ trợ 40+ màu Gradient\n✓ 26 kiểu bóng đổ nâng nổi\n✓ Xuất sạch HTML, CSS & JS\n✓ Xem chạy thử trực tiếp",
        style: defaultElementStyle({
          transparentBg: true,
          backgroundColor: "#ffffff",
          color: "#334155",
          fontSize: 14,
          fontWeight: 500,
          padding: 8,
          lineHeight: 1.75,
          borderRadius: 10,
        }),
        jsAction: defaultJsAction(),
      };
    case "button":
      return {
        id,
        domId,
        kind,
        name: `Nút bấm ${indexSeq}`,
        x,
        y,
        width: 168,
        height: 46,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Bắt đầu ngay",
        style: defaultElementStyle({
          backgroundColor: "#2563eb",
          useGradient: true,
          gradientColor2: "#4f46e5",
          color: "#ffffff",
          fontSize: 15,
          fontWeight: 700,
          textAlign: "center",
          padding: 10,
          borderRadius: 12,
          shadow: "elevated",
          cursor: "pointer",
          hoverEffect: "liftHigh",
        }),
        jsAction: defaultJsAction({ type: "alert" }),
      };
    case "input":
      return {
        id,
        domId,
        kind,
        name: `Ô nhập ${indexSeq}`,
        x,
        y,
        width: 260,
        height: 44,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        placeholder: "Nhập nội dung tại đây...",
        style: defaultElementStyle({
          backgroundColor: "#ffffff",
          color: "#0f172a",
          fontSize: 14,
          fontWeight: 400,
          padding: 10,
          borderWidth: 1.5,
          borderColor: "#cbd5e1",
          borderRadius: 10,
          cursor: "text",
        }),
        jsAction: defaultJsAction(),
      };
    case "textarea":
      return {
        id,
        domId,
        kind,
        name: `Ô văn bản ${indexSeq}`,
        x,
        y,
        width: 290,
        height: 110,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        placeholder: "Nhập ghi chú hoặc phản hồi...",
        style: defaultElementStyle({
          backgroundColor: "#ffffff",
          color: "#0f172a",
          fontSize: 14,
          fontWeight: 400,
          padding: 12,
          borderWidth: 1.5,
          borderColor: "#cbd5e1",
          borderRadius: 10,
          cursor: "text",
        }),
        jsAction: defaultJsAction(),
      };
    case "select":
      return {
        id,
        domId,
        kind,
        name: `Hộp chọn ${indexSeq}`,
        x,
        y,
        width: 230,
        height: 44,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Lựa chọn 1",
        options: ["Lựa chọn 1", "Lựa chọn 2", "Lựa chọn 3"],
        style: defaultElementStyle({
          backgroundColor: "#ffffff",
          color: "#0f172a",
          fontSize: 14,
          fontWeight: 500,
          padding: 10,
          borderWidth: 1.5,
          borderColor: "#cbd5e1",
          borderRadius: 10,
          cursor: "pointer",
        }),
        jsAction: defaultJsAction(),
      };
    case "checkbox":
      return {
        id,
        domId,
        kind,
        name: `Ô tích ${indexSeq}`,
        x,
        y,
        width: 210,
        height: 36,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Tôi đồng ý điều khoản",
        style: defaultElementStyle({
          transparentBg: true,
          backgroundColor: "#ffffff",
          color: "#1e293b",
          fontSize: 14,
          fontWeight: 500,
          padding: 6,
          cursor: "pointer",
        }),
        jsAction: defaultJsAction(),
      };
    case "image":
      return {
        id,
        domId,
        kind,
        name: `Hình ảnh ${indexSeq}`,
        x,
        y,
        width: 280,
        height: 185,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Hình ảnh minh họa",
        imageUrl: SAMPLE_IMAGE_PRESETS[1].url,
        style: defaultElementStyle({
          backgroundColor: "#e2e8f0",
          color: "#0f172a",
          padding: 0,
          borderRadius: 14,
          shadow: "medium",
          hoverEffect: "scale",
          objectFit: "cover",
        }),
        jsAction: defaultJsAction(),
      };
    case "avatar":
      return {
        id,
        domId,
        kind,
        name: `Avatar ${indexSeq}`,
        x,
        y,
        width: 96,
        height: 96,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Ảnh đại diện",
        imageUrl: SAMPLE_IMAGE_PRESETS[3].url,
        accentColor: "#22c55e",
        style: defaultElementStyle({
          backgroundColor: "#dbeafe",
          padding: 0,
          borderWidth: 3,
          borderColor: "#ffffff",
          borderRadius: 999,
          shadow: "elevated",
          hoverEffect: "scale",
          objectFit: "cover",
        }),
        jsAction: defaultJsAction(),
      };
    case "video":
      return {
        id,
        domId,
        kind,
        name: `Khung Video ${indexSeq}`,
        x,
        y,
        width: 360,
        height: 210,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Video giới thiệu sản phẩm",
        href: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        style: defaultElementStyle({
          backgroundColor: "#0f172a",
          useGradient: true,
          gradientColor2: "#1e3a8a",
          color: "#ffffff",
          fontSize: 14,
          fontWeight: 700,
          borderRadius: 16,
          shadow: "strong",
        }),
        jsAction: defaultJsAction(),
      };
    case "iconBox":
      return {
        id,
        domId,
        kind,
        name: `Hộp Icon ${indexSeq}`,
        x,
        y,
        width: 68,
        height: 68,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "🚀",
        style: defaultElementStyle({
          backgroundColor: "#3b82f6",
          useGradient: true,
          gradientColor2: "#8b5cf6",
          color: "#ffffff",
          fontSize: 30,
          fontWeight: 700,
          textAlign: "center",
          padding: 0,
          borderRadius: 18,
          shadow: "glow",
          hoverEffect: "pop3d",
        }),
        jsAction: defaultJsAction(),
      };
    case "box":
      return {
        id,
        domId,
        kind,
        name: `Hộp khối ${indexSeq}`,
        x,
        y,
        width: 240,
        height: 150,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        style: defaultElementStyle({
          backgroundColor: "#eff6ff",
          color: "#1e293b",
          borderWidth: 2,
          borderColor: "#93c5fd",
          borderRadius: 16,
          shadow: "soft",
        }),
        jsAction: defaultJsAction(),
      };
    case "circle":
      return {
        id,
        domId,
        kind,
        name: `Hình tròn ${indexSeq}`,
        x,
        y,
        width: 130,
        height: 130,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        style: defaultElementStyle({
          backgroundColor: "#6366f1",
          useGradient: true,
          gradientColor2: "#ec4899",
          color: "#ffffff",
          textAlign: "center",
          fontWeight: 700,
          borderRadius: 999,
          shadow: "glow",
          hoverEffect: "scale",
        }),
        jsAction: defaultJsAction(),
      };
    case "triangle":
      return {
        id,
        domId,
        kind,
        name: `Tam giác ${indexSeq}`,
        x,
        y,
        width: 140,
        height: 126,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        style: defaultElementStyle({
          backgroundColor: "#f59e0b",
          useGradient: true,
          gradientColor2: "#ef4444",
          color: "#ffffff",
          borderRadius: 0,
          clipShape: "triangle",
          useDropShadow: true,
        }),
        jsAction: defaultJsAction(),
      };
    case "star":
      return {
        id,
        domId,
        kind,
        name: `Ngôi sao ${indexSeq}`,
        x,
        y,
        width: 130,
        height: 130,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        style: defaultElementStyle({
          backgroundColor: "#facc15",
          useGradient: true,
          gradientColor2: "#f97316",
          color: "#0f172a",
          borderRadius: 0,
          clipShape: "star",
          useDropShadow: true,
          animation: "float",
        }),
        jsAction: defaultJsAction(),
      };
    case "divider":
      return {
        id,
        domId,
        kind,
        name: `Đường kẻ ${indexSeq}`,
        x,
        y,
        width: 340,
        height: 4,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "",
        style: defaultElementStyle({
          backgroundColor: "#cbd5e1",
          padding: 0,
          borderRadius: 999,
        }),
        jsAction: defaultJsAction(),
      };
    case "card":
      return {
        id,
        domId,
        kind,
        name: `Thẻ Card ${indexSeq}`,
        x,
        y,
        width: 280,
        height: 170,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Tiêu đề thẻ nội dung",
        subText: "Mô tả ngắn gọn về tính năng hoặc sản phẩm. Tùy chỉnh màu sắc, bo góc và đổ bóng bên phải.",
        style: defaultElementStyle({
          backgroundColor: "#ffffff",
          color: "#0f172a",
          fontSize: 18,
          fontWeight: 700,
          padding: 18,
          borderWidth: 1.5,
          borderColor: "#e2e8f0",
          borderRadius: 16,
          shadow: "elevated",
          hoverEffect: "liftHigh",
        }),
        jsAction: defaultJsAction(),
      };
    case "navbar":
      return {
        id,
        domId,
        kind,
        name: `Thanh menu ${indexSeq}`,
        x: Math.max(0, x),
        y: Math.max(0, y),
        width: 880,
        height: 62,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "MyWebsite",
        subText: "Trang chủ | Giới thiệu | Sản phẩm | Liên hệ",
        style: defaultElementStyle({
          backgroundColor: "#0f172a",
          color: "#ffffff",
          fontSize: 16,
          fontWeight: 700,
          padding: 18,
          borderRadius: 14,
          shadow: "medium",
        }),
        jsAction: defaultJsAction(),
      };
    case "stat":
      return {
        id,
        domId,
        kind,
        name: `Thẻ KPI ${indexSeq}`,
        x,
        y,
        width: 215,
        height: 122,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "12,480+",
        subText: "Học viên tham gia",
        placeholder: "+24.5% tháng này",
        accentColor: "#10b981",
        style: defaultElementStyle({
          backgroundColor: "#ffffff",
          color: "#0f172a",
          fontSize: 30,
          fontWeight: 800,
          fontFamily: FONT_FAMILIES[1].value,
          padding: 16,
          borderWidth: 1.5,
          borderColor: "#e2e8f0",
          borderRadius: 16,
          shadow: "doubleLayer",
          hoverEffect: "lift",
        }),
        jsAction: defaultJsAction(),
      };
    case "progress":
      return {
        id,
        domId,
        kind,
        name: `Tiến độ ${indexSeq}`,
        x,
        y,
        width: 280,
        height: 54,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Tiến độ hoàn thành dự án",
        progressValue: 78,
        accentColor: "#2563eb",
        style: defaultElementStyle({
          transparentBg: true,
          backgroundColor: "#e2e8f0",
          color: "#0f172a",
          fontSize: 13,
          fontWeight: 700,
          padding: 4,
          borderRadius: 999,
        }),
        jsAction: defaultJsAction(),
      };
    case "alert":
      return {
        id,
        domId,
        kind,
        name: `Thông báo ${indexSeq}`,
        x,
        y,
        width: 360,
        height: 82,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "💡 Mẹo thiết kế nhanh",
        subText: "Nhấp đúp trực tiếp vào chữ trên khung trắng để sửa nội dung tức thì.",
        accentColor: "#2563eb",
        style: defaultElementStyle({
          backgroundColor: "#eff6ff",
          color: "#1e3a8a",
          fontSize: 14,
          fontWeight: 700,
          padding: 14,
          borderWidth: 1.5,
          borderColor: "#93c5fd",
          borderRadius: 12,
          shadow: "soft",
        }),
        jsAction: defaultJsAction(),
      };
    case "table":
      return {
        id,
        domId,
        kind,
        name: `Bảng dữ liệu ${indexSeq}`,
        x,
        y,
        width: 440,
        height: 176,
        zIndex: indexSeq,
        visible: true,
        locked: false,
        text: "Tên dự án | Trạng thái | Tiến độ\nWebsite Bán Hàng | Hoàn thành | 100%\nApp Quản Lý Sinh Viên | Đang làm | 75%\nLanding Page AI | Chờ duyệt | 40%",
        accentColor: "#2563eb",
        style: defaultElementStyle({
          backgroundColor: "#ffffff",
          color: "#1e293b",
          fontSize: 13,
          fontWeight: 500,
          padding: 0,
          borderWidth: 1.5,
          borderColor: "#cbd5e1",
          borderRadius: 12,
          shadow: "soft",
        }),
        jsAction: defaultJsAction(),
      };
  }
}
