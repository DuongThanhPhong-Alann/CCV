"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import AppTopbar from "@/components/app-topbar";
import { isActivityAdminEmail } from "@/lib/activity-types";
import { readJsonResponse } from "@/lib/read-json-response";
import {
  generateWebBuilderCode,
  parseTableRows,
  resolveAnimationCss,
  resolveBorderRadiusCss,
  resolveClipPathCss,
  resolveElementShadowCss,
  resolveFilterCss,
  resolveGradientCss,
  resolveSurfaceBackground,
  resolveTextShadowCss,
  resolveTransformCss,
  supportsGradientText,
} from "@/lib/web-builder-codegen";
import { WEB_PAGE_TEMPLATES, type WebPageTemplate } from "@/lib/web-builder-templates";
import {
  ANIMATION_OPTIONS,
  BLEND_MODE_OPTIONS,
  CLIP_SHAPE_OPTIONS,
  COLOR_SWATCH_GROUPS,
  CURSOR_OPTIONS,
  DEFAULT_PAGE_CONFIG,
  FONT_FAMILIES,
  GRADIENT_PRESETS,
  HOVER_EFFECT_OPTIONS,
  PALETTE_ITEMS,
  PATTERN_PRESET_OPTIONS,
  QUICK_STYLE_PRESETS,
  SAMPLE_IMAGE_PRESETS,
  SHADOW_PRESET_OPTIONS,
  TEXT_SHADOW_OPTIONS,
  VIEWPORT_PRESETS,
  createWebElement,
  normalizeStoredElement,
  type GradientPresetDef,
  type WebAnimationPreset,
  type WebBlendMode,
  type WebBorderStyle,
  type WebCursorStyle,
  type WebElement,
  type WebElementKind,
  type WebElementStyle,
  type WebGradientType,
  type WebHoverEffect,
  type WebJsAction,
  type WebJsActionType,
  type WebPageConfig,
  type WebPatternPreset,
  type WebTextShadowPreset,
} from "@/lib/web-builder-types";

type Account = { id: string; name: string | null; email: string | null; image?: string | null };
type RightTab = "elements" | "style" | "effects" | "layers";
type CodeModalTab = "html" | "css" | "js" | "combined" | "preview";
type ResizeDir = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

const STORAGE_KEY = "erd_studio_web_builder_v1";
const GRID_STEP = 8;

const RESIZE_HANDLES: ResizeDir[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const ICON_EMOJI_PRESETS = ["🚀", "⚡", "🎨", "🔥", "💎", "🔐", "📊", "❤️", "⭐", "🎯", "🧠", "🌐"];

function snapValue(val: number, enabled: boolean): number {
  if (!enabled) return Math.round(val);
  return Math.round(val / GRID_STEP) * GRID_STEP;
}

function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function presetToGradientCss(preset: GradientPresetDef): string {
  return resolveGradientCss({
    gradientType: preset.type,
    gradientAngle: preset.angle,
    backgroundColor: preset.c1,
    useMidColor: Boolean(preset.mid),
    gradientColorMid: preset.mid,
    gradientColor2: preset.c2,
  });
}

function renderCanvasElementStyle(el: WebElement): CSSProperties {
  const s = el.style;
  const useGradText = Boolean(s.gradientText && supportsGradientText(el.kind));
  const isGradientFlow = s.animation === "gradientFlow";
  const clipPath = resolveClipPathCss(s.clipShape);
  const shadow = resolveElementShadowCss(s);
  const textShadow = resolveTextShadowCss(s.textShadow);
  const anim = resolveAnimationCss(s.animation, s.animationDuration);
  const borderRadius = resolveBorderRadiusCss(s);
  const transformCss = resolveTransformCss(s);
  const filterCss = resolveFilterCss(s);

  const surface =
    useGradText || (el.kind === "image" && s.transparentBg)
      ? { backgroundColor: "transparent" }
      : resolveSurfaceBackground({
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

  return {
    left: el.x,
    top: el.y,
    width: el.width,
    height: el.height,
    zIndex: el.zIndex,
    backgroundColor: surface.backgroundColor,
    backgroundImage: surface.backgroundImage,
    backgroundSize: surface.backgroundSize,
    color: s.color,
    opacity: s.opacity / 100,
    fontFamily: s.fontFamily,
    fontSize: `${s.fontSize}px`,
    fontWeight: s.fontWeight,
    fontStyle: s.italic ? "italic" : "normal",
    textDecoration: s.underline ? "underline" : "none",
    textTransform: s.uppercase ? "uppercase" : "none",
    textAlign: s.textAlign,
    lineHeight: s.lineHeight,
    letterSpacing: `${s.letterSpacing}px`,
    textShadow: textShadow === "none" ? undefined : textShadow,
    WebkitTextStroke:
      s.textStrokeWidth > 0 ? `${s.textStrokeWidth}px ${s.textStrokeColor}` : undefined,
    padding:
      el.kind === "image" || el.kind === "avatar" || el.kind === "divider" || el.kind === "video" || el.kind === "table"
        ? 0
        : `${s.padding}px`,
    border: s.borderWidth > 0 ? `${s.borderWidth}px ${s.borderStyle} ${s.borderColor}` : "none",
    borderLeft:
      el.kind === "alert"
        ? `5px solid ${el.accentColor || "#2563eb"}`
        : undefined,
    borderRadius: borderRadius ?? "0px",
    boxShadow: shadow,
    clipPath: clipPath ?? undefined,
    transform: transformCss ?? undefined,
    filter: filterCss ?? undefined,
    backdropFilter: s.backdropBlur > 0 ? `blur(${s.backdropBlur}px)` : undefined,
    WebkitBackdropFilter: s.backdropBlur > 0 ? `blur(${s.backdropBlur}px)` : undefined,
    mixBlendMode: s.blendMode && s.blendMode !== "normal" ? s.blendMode : undefined,
    animation: anim ?? undefined,
  };
}

export default function WebBuilderStudio() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [page, setPage] = useState<WebPageConfig>(DEFAULT_PAGE_CONFIG);
  const [elements, setElements] = useState<WebElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("elements");
  const [swatchGroupIdx, setSwatchGroupIdx] = useState<number>(0);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [zoom, setZoom] = useState(0.88);
  const [livePreviewMode, setLivePreviewMode] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<CodeModalTab>("html");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // Undo/Redo stacks
  const [past, setPast] = useState<WebElement[][]>([]);
  const [future, setFuture] = useState<WebElement[][]>([]);

  const seqRef = useRef(1);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<
    | {
        mode: "move";
        elementId: string;
        pointerId: number;
        startClientX: number;
        startClientY: number;
        originX: number;
        originY: number;
        snapshot: WebElement[];
        moved: boolean;
      }
    | {
        mode: "resize";
        elementId: string;
        dir: ResizeDir;
        pointerId: number;
        startClientX: number;
        startClientY: number;
        originX: number;
        originY: number;
        originW: number;
        originH: number;
        snapshot: WebElement[];
        moved: boolean;
      }
    | null
  >(null);

  // Load account + restore saved canvas from localStorage
  useEffect(() => {
    void fetch("/api/account", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        const data = await readJsonResponse<{ user?: Account }>(res);
        if (data.user) setAccount(data.user);
      })
      .catch(() => {});

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { page?: WebPageConfig; elements?: WebElement[]; seq?: number };
        if (parsed.page) setPage({ ...DEFAULT_PAGE_CONFIG, ...parsed.page });
        if (Array.isArray(parsed.elements)) {
          const normalized = parsed.elements.map(normalizeStoredElement);
          setElements(normalized);
          seqRef.current = Math.max(parsed.seq ?? 1, normalized.length + 1);
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, [router]);

  // Persist to localStorage automatically
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ page, elements, seq: seqRef.current }),
      );
    } catch {
      // ignore quota
    }
  }, [page, elements, hydrated]);

  const selectedElement = useMemo(
    () => elements.find((el) => el.id === selectedId) ?? null,
    [elements, selectedId],
  );

  const generatedFiles = useMemo(
    () => generateWebBuilderCode(elements, page),
    [elements, page],
  );

  const commitElements = useCallback((updater: (prev: WebElement[]) => WebElement[]) => {
    setElements((prev) => {
      const next = updater(prev);
      setPast((p) => [...p.slice(-39), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setElements((cur) => {
        setFuture((f) => [cur, ...f.slice(0, 39)]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setElements((cur) => {
        setPast((p) => [...p.slice(-39), cur]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  const addElementAt = useCallback(
    (kind: WebElementKind, rawX?: number, rawY?: number) => {
      const seq = seqRef.current++;
      const temp = createWebElement(kind, 0, 0, seq);
      const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
      const defaultX = Math.max(24, Math.round((page.width - temp.width) / 2 + ((seq % 5) - 2) * 18));
      const defaultY = Math.max(24, Math.min(page.height - temp.height - 20, 48 + (seq % 8) * 32));
      const x = snapValue(
        Math.max(0, Math.min(page.width - Math.min(temp.width, 60), rawX ?? defaultX)),
        page.snapToGrid,
      );
      const y = snapValue(
        Math.max(0, Math.min(page.height - Math.min(temp.height, 40), rawY ?? defaultY)),
        page.snapToGrid,
      );
      const nextEl: WebElement = { ...temp, x, y, zIndex: maxZ + 1 };
      commitElements((prev) => [...prev, nextEl]);
      setSelectedId(nextEl.id);
      setEditingTextId(null);
      setLivePreviewMode(false);
    },
    [commitElements, elements, page.height, page.snapToGrid, page.width],
  );

  const updateSelected = useCallback(
    (patch: Partial<WebElement>) => {
      if (!selectedId) return;
      commitElements((prev) => prev.map((el) => (el.id === selectedId ? { ...el, ...patch } : el)));
    },
    [commitElements, selectedId],
  );

  const updateSelectedStyle = useCallback(
    (patch: Partial<WebElementStyle>) => {
      if (!selectedId) return;
      commitElements((prev) =>
        prev.map((el) => (el.id === selectedId ? { ...el, style: { ...el.style, ...patch } } : el)),
      );
    },
    [commitElements, selectedId],
  );

  const updateSelectedJs = useCallback(
    (patch: Partial<WebJsAction>) => {
      if (!selectedId) return;
      commitElements((prev) =>
        prev.map((el) =>
          el.id === selectedId ? { ...el, jsAction: { ...el.jsAction, ...patch } } : el,
        ),
      );
    },
    [commitElements, selectedId],
  );

  const duplicateSelected = useCallback(() => {
    if (!selectedElement) return;
    const seq = seqRef.current++;
    const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
    const clone: WebElement = {
      ...selectedElement,
      id: `el_${Date.now().toString(36)}_${seq}`,
      domId: `${selectedElement.domId}_copy${seq}`,
      name: `${selectedElement.name} (bản sao)`,
      x: Math.min(page.width - 40, selectedElement.x + 24),
      y: Math.min(page.height - 30, selectedElement.y + 24),
      zIndex: maxZ + 1,
      style: { ...selectedElement.style },
      jsAction: { ...selectedElement.jsAction },
      options: selectedElement.options ? [...selectedElement.options] : undefined,
    };
    commitElements((prev) => [...prev, clone]);
    setSelectedId(clone.id);
  }, [commitElements, elements, page.height, page.width, selectedElement]);

  const deleteElementById = useCallback(
    (id: string) => {
      commitElements((prev) => prev.filter((el) => el.id !== id));
      if (selectedId === id) setSelectedId(null);
      if (editingTextId === id) setEditingTextId(null);
    },
    [commitElements, editingTextId, selectedId],
  );

  const shiftLayer = useCallback(
    (id: string, delta: 1 | -1) => {
      commitElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, zIndex: Math.max(1, el.zIndex + delta) } : el)),
      );
    },
    [commitElements],
  );

  const moveLayerExtreme = useCallback(
    (id: string, edge: "front" | "back") => {
      commitElements((prev) => {
        if (edge === "front") {
          const maxZ = prev.reduce((m, e) => Math.max(m, e.zIndex), 1);
          return prev.map((el) => (el.id === id ? { ...el, zIndex: maxZ + 1 } : el));
        }
        return prev.map((el) =>
          el.id === id ? { ...el, zIndex: 1 } : { ...el, zIndex: el.zIndex + 1 },
        );
      });
    },
    [commitElements],
  );

  const alignSelected = useCallback(
    (mode: "left" | "centerX" | "right" | "top" | "centerY" | "bottom") => {
      if (!selectedElement || selectedElement.locked) return;
      if (mode === "left") updateSelected({ x: 0 });
      else if (mode === "centerX")
        updateSelected({ x: Math.max(0, Math.round((page.width - selectedElement.width) / 2)) });
      else if (mode === "right")
        updateSelected({ x: Math.max(0, Math.round(page.width - selectedElement.width)) });
      else if (mode === "top") updateSelected({ y: 0 });
      else if (mode === "centerY")
        updateSelected({ y: Math.max(0, Math.round((page.height - selectedElement.height) / 2)) });
      else if (mode === "bottom")
        updateSelected({ y: Math.max(0, Math.round(page.height - selectedElement.height)) });
    },
    [page.height, page.width, selectedElement, updateSelected],
  );

  // Dynamically load selected Google Fonts on the live canvas
  useEffect(() => {
    const specs = new Set<string>();
    for (const el of elements) {
      const match = FONT_FAMILIES.find((f) => f.value === el.style.fontFamily);
      if (match?.googleFont) specs.add(match.googleFont);
    }
    if (specs.size === 0) return;
    const href = `https://fonts.googleapis.com/css2?${[...specs].map((s) => `family=${s}`).join("&")}&display=swap`;
    let link = document.getElementById("wb-google-fonts-link") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = "wb-google-fonts-link";
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    if (link.href !== href) link.href = href;
  }, [elements]);

  const loadPageTemplate = (tpl: WebPageTemplate) => {
    if (elements.length > 0 && !window.confirm(`Thay thế trang hiện tại bằng mẫu "${tpl.label}"?`)) return;
    const built = tpl.build();
    seqRef.current = built.elements.length + 1;
    commitElements(() => built.elements);
    setPage(built.page);
    setSelectedId(built.elements[0]?.id ?? null);
    setTemplateMenuOpen(false);
    setLivePreviewMode(false);
    setStatusNote(`Đã nạp mẫu "${tpl.label}" — bấm 'Chạy thử JS' hoặc 'Xem file code' để trải nghiệm!`);
  };

  const loadStarterTemplate = () => loadPageTemplate(WEB_PAGE_TEMPLATES[0]);

  const resetBlankPage = () => {
    if (elements.length > 0 && !window.confirm("Xóa hết các thành phần để quay về trang web trắng?")) return;
    commitElements(() => []);
    setSelectedId(null);
    setEditingTextId(null);
    setPage({ ...DEFAULT_PAGE_CONFIG });
    setLivePreviewMode(false);
    setStatusNote("Đã làm mới về trang web trắng.");
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        Boolean(target) &&
        (target!.tagName === "INPUT" ||
          target!.tagName === "TEXTAREA" ||
          target!.tagName === "SELECT" ||
          target!.isContentEditable);
      if (isTyping || codeModalOpen) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selectedId) {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        e.preventDefault();
        deleteElementById(selectedId);
        return;
      }
      if (selectedElement && !selectedElement.locked) {
        const step = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          updateSelected({ x: Math.max(0, selectedElement.x - step) });
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          updateSelected({ x: Math.min(page.width - 20, selectedElement.x + step) });
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          updateSelected({ y: Math.max(0, selectedElement.y - step) });
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          updateSelected({ y: Math.min(page.height - 10, selectedElement.y + step) });
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    codeModalOpen,
    deleteElementById,
    duplicateSelected,
    page.height,
    page.width,
    redo,
    selectedElement,
    selectedId,
    undo,
    updateSelected,
  ]);

  // Drag from right vertical palette -> drop onto exact white page coordinates
  const onPaletteDragStart = (e: DragEvent<HTMLButtonElement>, kind: WebElementKind) => {
    e.dataTransfer.setData("application/x-wb-kind", kind);
    e.dataTransfer.effectAllowed = "copy";
  };

  const onCanvasDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes("application/x-wb-kind")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  };

  const onCanvasDrop = (e: DragEvent<HTMLDivElement>) => {
    const kind = e.dataTransfer.getData("application/x-wb-kind") as WebElementKind;
    if (!kind || !pageRef.current) return;
    e.preventDefault();
    const rect = pageRef.current.getBoundingClientRect();
    const dropX = (e.clientX - rect.left) / zoom;
    const dropY = (e.clientY - rect.top) / zoom;
    const probe = createWebElement(kind, 0, 0, 0);
    addElementAt(kind, dropX - probe.width / 2, dropY - probe.height / 2);
  };

  // Pointer Move & Resize on the white canvas
  const startMove = (e: ReactPointerEvent<HTMLDivElement>, el: WebElement) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setSelectedId(el.id);
    if (editingTextId === el.id) return;
    setEditingTextId(null);
    if (el.locked) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: "move",
      elementId: el.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: el.x,
      originY: el.y,
      snapshot: elements,
      moved: false,
    };
  };

  const startResize = (e: ReactPointerEvent<HTMLButtonElement>, el: WebElement, dir: ResizeDir) => {
    if (e.button !== 0 || el.locked) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: "resize",
      elementId: el.id,
      dir,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: el.x,
      originY: el.y,
      originW: el.width,
      originH: el.height,
      snapshot: elements,
      moved: false,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const dx = (e.clientX - st.startClientX) / zoom;
    const dy = (e.clientY - st.startClientY) / zoom;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) st.moved = true;

    if (st.mode === "move") {
      const nextX = snapValue(Math.max(0, Math.min(page.width - 24, st.originX + dx)), page.snapToGrid);
      const nextY = snapValue(Math.max(0, Math.min(page.height - 12, st.originY + dy)), page.snapToGrid);
      setElements((prev) =>
        prev.map((item) => (item.id === st.elementId ? { ...item, x: nextX, y: nextY } : item)),
      );
      return;
    }

    // Resize
    const minW = 24;
    const targetEl = st.snapshot.find((item) => item.id === st.elementId);
    const minH = targetEl?.kind === "divider" ? 2 : 20;
    let nextX = st.originX;
    let nextY = st.originY;
    let nextW = st.originW;
    let nextH = st.originH;

    if (st.dir.includes("e")) {
      nextW = Math.max(minW, st.originW + dx);
    }
    if (st.dir.includes("s")) {
      nextH = Math.max(minH, st.originH + dy);
    }
    if (st.dir.includes("w")) {
      const clampedW = Math.max(minW, st.originW - dx);
      nextX = st.originX + (st.originW - clampedW);
      nextW = clampedW;
    }
    if (st.dir.includes("n")) {
      const clampedH = Math.max(minH, st.originH - dy);
      nextY = st.originY + (st.originH - clampedH);
      nextH = clampedH;
    }

    nextX = snapValue(Math.max(0, nextX), page.snapToGrid);
    nextY = snapValue(Math.max(0, nextY), page.snapToGrid);
    nextW = snapValue(Math.min(page.width - nextX, nextW), page.snapToGrid);
    nextH = snapValue(Math.min(page.height - nextY, nextH), page.snapToGrid);

    setElements((prev) =>
      prev.map((item) =>
        item.id === st.elementId
          ? { ...item, x: nextX, y: nextY, width: Math.max(minW, nextW), height: Math.max(minH, nextH) }
          : item,
      ),
    );
  };

  const endPointerDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    if (st.moved) {
      setPast((p) => [...p.slice(-39), st.snapshot]);
      setFuture([]);
    }
    dragStateRef.current = null;
  };

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedElement) return;
    if (file.size > 2_000_000) {
      setStatusNote("Ảnh tải lên nên nhỏ hơn 2MB để xuất file HTML gọn nhẹ.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSelected({ imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const copyCode = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const activeCodeContent =
    codeTab === "html"
      ? generatedFiles.html
      : codeTab === "css"
        ? generatedFiles.css
        : codeTab === "js"
          ? generatedFiles.js
          : generatedFiles.combinedHtml;

  const activeCodeFilename =
    codeTab === "html"
      ? "index.html"
      : codeTab === "css"
        ? "style.css"
        : codeTab === "js"
          ? "script.js"
          : "trang-web-hoan-chinh.html";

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

  const pageBgStyle: CSSProperties = {
    width: page.width,
    height: page.height,
    backgroundColor: pageSurface.backgroundColor,
    backgroundImage: pageSurface.backgroundImage,
    backgroundSize: pageSurface.backgroundSize,
    transform: `scale(${zoom})`,
    transformOrigin: "top left",
  };

  const groups: Array<{ key: "text" | "media" | "shape" | "form" | "block"; title: string }> = [
    { key: "text", title: "Chữ & Nội dung" },
    { key: "media", title: "Ảnh, Video & Icon" },
    { key: "shape", title: "Hình khối & Đường kẻ" },
    { key: "form", title: "Form & Nút tương tác JS" },
    { key: "block", title: "Khối giao diện Pro" },
  ];

  const sortedLayers = useMemo(() => [...elements].sort((a, b) => b.zIndex - a.zIndex), [elements]);

  return (
    <main className="wb-page-shell">
      <AppTopbar
        active="web-builder"
        account={account}
        showActivity={isActivityAdminEmail(account?.email)}
        onAvatarUpdated={(image) => setAccount((prev) => (prev ? { ...prev, image } : prev))}
      />

      {/* Top Studio Command Bar */}
      <section className="wb-toolbar">
        <div className="wb-toolbar-group">
          <div className="wb-segmented" role="group" aria-label="Kích thước khung trang web">
            {VIEWPORT_PRESETS.map((vp) => {
              const active = page.width === vp.width && page.height === vp.height;
              return (
                <button
                  key={vp.id}
                  type="button"
                  className={active ? "active" : ""}
                  onClick={() => setPage((p) => ({ ...p, width: vp.width, height: vp.height }))}
                >
                  {vp.label}
                </button>
              );
            })}
          </div>

          <div className="wb-zoom-group">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.45, Math.round((z - 0.1) * 100) / 100))}>
              −
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.4, Math.round((z + 0.1) * 100) / 100))}>
              +
            </button>
          </div>

          <button
            type="button"
            className={`wb-tool-chip ${page.showGrid ? "active" : ""}`}
            onClick={() => setPage((p) => ({ ...p, showGrid: !p.showGrid }))}
          >
            # Lưới
          </button>
          <button
            type="button"
            className={`wb-tool-chip ${page.snapToGrid ? "active" : ""}`}
            onClick={() => setPage((p) => ({ ...p, snapToGrid: !p.snapToGrid }))}
          >
            🧲 Hút lưới
          </button>
        </div>

        <div className="wb-toolbar-group">
          <button type="button" className="wb-tool-chip" disabled={past.length === 0} onClick={undo} title="Hoàn tác (Ctrl+Z)">
            ↩ Hoàn tác
          </button>
          <button type="button" className="wb-tool-chip" disabled={future.length === 0} onClick={redo} title="Làm lại (Ctrl+Y)">
            ↪ Làm lại
          </button>
          <div className="wb-template-menu-wrap">
            <button
              type="button"
              className={`wb-tool-chip ${templateMenuOpen ? "active" : ""}`}
              onClick={() => setTemplateMenuOpen((v) => !v)}
            >
              ✨ Mẫu trang ({WEB_PAGE_TEMPLATES.length}) ▾
            </button>
            {templateMenuOpen && (
              <div className="wb-template-popover" role="menu">
                <div className="wb-template-popover-head">
                  <strong>Chọn mẫu trang dựng sẵn (có sẵn JS)</strong>
                  <button type="button" onClick={() => setTemplateMenuOpen(false)}>×</button>
                </div>
                {WEB_PAGE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="wb-template-option"
                    onClick={() => loadPageTemplate(tpl)}
                  >
                    <div className="wb-template-option-top">
                      <strong>{tpl.label}</strong>
                      <span>{tpl.badge}</span>
                    </div>
                    <small>{tpl.desc}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" className="wb-tool-chip is-danger" onClick={resetBlankPage}>
            📄 Trang trắng
          </button>
        </div>

        <div className="wb-toolbar-group">
          <button
            type="button"
            className={`wb-preview-btn ${livePreviewMode ? "active" : ""}`}
            onClick={() => setLivePreviewMode((v) => !v)}
          >
            {livePreviewMode ? "✏️ Quay lại thiết kế" : "▶ Chạy thử JS"}
          </button>
          <button
            type="button"
            className="wb-code-btn"
            onClick={() => {
              setCodeTab("html");
              setCodeModalOpen(true);
            }}
          >
            {"</>"} Xem file code (HTML · CSS · JS)
          </button>
        </div>
      </section>

      {statusNote && (
        <div className="wb-status-toast" role="status">
          <span>{statusNote}</span>
          <button type="button" onClick={() => setStatusNote("")}>×</button>
        </div>
      )}

      {/* Main Split Workspace: White Canvas (Left/Center) + Vertical Toolbox & Inspector (Right) */}
      <div
        className="wb-workspace"
        onPointerMove={onPointerMove}
        onPointerUp={endPointerDrag}
        onPointerCancel={endPointerDrag}
      >
        {/* Left/Center: White Web Page Canvas */}
        <section
          className="wb-canvas-area"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedId(null);
              setEditingTextId(null);
            }
          }}
        >
          {livePreviewMode ? (
            <div className="wb-live-preview-shell" style={{ width: Math.min(page.width + 48, 1180) }}>
              <div className="wb-live-preview-bar">
                <span>🌐 Chế độ Chạy thử trực tiếp (HTML + CSS + JavaScript hoạt động thật)</span>
                <button type="button" className="wb-tool-chip" onClick={() => setLivePreviewMode(false)}>
                  ← Quay lại kéo thả
                </button>
              </div>
              <iframe
                title="Xem trước trang web trực tiếp"
                className="wb-live-iframe"
                style={{ height: Math.max(page.height + 56, 620) }}
                sandbox="allow-scripts allow-modals"
                srcDoc={generatedFiles.combinedHtml}
              />
            </div>
          ) : (
            <div
              className="wb-page-stage"
              style={{ width: page.width * zoom, height: page.height * zoom }}
            >
              <div
                ref={pageRef}
                className={`wb-white-page ${page.showGrid ? "has-grid" : ""}`}
                style={pageBgStyle}
                onDragOver={onCanvasDragOver}
                onDrop={onCanvasDrop}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) {
                    setSelectedId(null);
                    setEditingTextId(null);
                  }
                }}
              >
                {elements.length === 0 && (
                  <div className="wb-empty-canvas-hint">
                    <div className="wb-empty-canvas-icon">🎨</div>
                    <h2>Trang web trắng sẵn sàng</h2>
                    <p>
                      Kéo thả <strong>Chữ, Hình ảnh, Hình khối, Nút bấm, Form</strong> từ thanh công cụ dọc bên phải vào bất kỳ vị trí nào trên trang này (hoặc bấm trực tiếp để thêm nhanh).
                    </p>
                    <button type="button" className="wb-tool-chip active" onClick={loadStarterTemplate}>
                      ✨ Hoặc nạp thử 1 mẫu giao diện có sẵn JS
                    </button>
                  </div>
                )}

                {elements
                  .filter((el) => el.visible)
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((el) => {
                    const isSelected = el.id === selectedId;
                    const isEditing = el.id === editingTextId;
                    const itemStyle = renderCanvasElementStyle(el);
                    const useGradText = Boolean(el.style.gradientText && supportsGradientText(el.kind));
                    const gradTextStyle: CSSProperties | undefined = useGradText
                      ? {
                          backgroundImage: resolveGradientCss(el.style),
                          backgroundSize: el.style.animation === "gradientFlow" ? "240% 240%" : undefined,
                          WebkitBackgroundClip: "text",
                          backgroundClip: "text",
                          color: "transparent",
                          WebkitTextFillColor: "transparent",
                        }
                      : undefined;

                    return (
                      <div
                        key={el.id}
                        className={`wb-canvas-node wb-kind-${el.kind} ${isSelected ? "is-selected" : ""} ${el.locked ? "is-locked" : ""}`}
                        style={itemStyle}
                        onPointerDown={(e) => startMove(e, el)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (
                            !el.locked &&
                            el.kind !== "image" &&
                            el.kind !== "avatar" &&
                            el.kind !== "video" &&
                            el.kind !== "divider" &&
                            el.kind !== "select" &&
                            el.kind !== "progress" &&
                            el.kind !== "table"
                          ) {
                            setSelectedId(el.id);
                            setEditingTextId(el.id);
                          }
                        }}
                      >
                        {/* Inner visual representation matching exported HTML */}
                        {el.kind === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={el.imageUrl || SAMPLE_IMAGE_PRESETS[0].url}
                            alt={el.text || "Hình ảnh"}
                            className="wb-node-img"
                            style={{
                              objectFit: el.style.objectFit,
                              borderRadius: resolveBorderRadiusCss(el.style) ?? "0px",
                            }}
                            draggable={false}
                          />
                        ) : el.kind === "avatar" ? (
                          <div className="wb-node-avatar-wrap">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={el.imageUrl || SAMPLE_IMAGE_PRESETS[3].url}
                              alt={el.text || "Avatar"}
                              className="wb-node-img"
                              style={{
                                objectFit: el.style.objectFit,
                                borderRadius: resolveBorderRadiusCss(el.style) ?? "999px",
                              }}
                              draggable={false}
                            />
                            <span
                              className="wb-node-avatar-dot"
                              style={{ background: el.accentColor || "#22c55e" }}
                            />
                          </div>
                        ) : el.kind === "video" ? (
                          <div className="wb-node-video-fake">
                            <span className="wb-node-video-play">▶</span>
                            <strong>{el.text || "Khung Video"}</strong>
                            <small>{el.href || "Nhập URL YouTube / Embed ở thanh bên phải"}</small>
                          </div>
                        ) : el.kind === "list" ? (
                          <ul className="wb-node-list-inner">
                            {(el.text || "Mục 1\nMục 2")
                              .split("\n")
                              .map((line) => line.trim())
                              .filter(Boolean)
                              .map((line, i) => (
                                <li key={i}>{line}</li>
                              ))}
                          </ul>
                        ) : el.kind === "stat" ? (
                          <div className="wb-node-stat-inner">
                            <span className="wb-node-stat-label">{el.subText}</span>
                            <strong className="wb-node-stat-value">{el.text}</strong>
                            <span
                              className="wb-node-stat-trend"
                              style={{ color: el.accentColor || "#10b981" }}
                            >
                              {el.placeholder}
                            </span>
                          </div>
                        ) : el.kind === "progress" ? (
                          <div className="wb-node-progress-inner">
                            <div className="wb-node-progress-head">
                              <span>{el.text}</span>
                              <strong>{Math.max(0, Math.min(100, Math.round(el.progressValue ?? 75)))}%</strong>
                            </div>
                            <div className="wb-node-progress-track">
                              <div
                                className="wb-node-progress-fill"
                                style={{
                                  width: `${Math.max(0, Math.min(100, Math.round(el.progressValue ?? 75)))}%`,
                                  background: el.accentColor || "#2563eb",
                                }}
                              />
                            </div>
                          </div>
                        ) : el.kind === "alert" ? (
                          <div className="wb-node-alert-inner">
                            <strong>{el.text}</strong>
                            <p>{el.subText}</p>
                          </div>
                        ) : el.kind === "table" ? (
                          (() => {
                            const { headers, rows } = parseTableRows(el.text);
                            return (
                              <div className="wb-node-table-wrap">
                                <table className="wb-node-table">
                                  <thead>
                                    <tr>
                                      {headers.map((h, i) => (
                                        <th key={i}>{h}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {rows.map((r, ri) => (
                                      <tr key={ri}>
                                        {r.map((cell, ci) => (
                                          <td key={ci}>{cell}</td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            );
                          })()
                        ) : el.kind === "input" ? (
                          <div className="wb-node-input-fake">
                            {el.text || el.placeholder || "Ô nhập liệu..."}
                          </div>
                        ) : el.kind === "textarea" ? (
                          <div className="wb-node-input-fake is-textarea">
                            {el.text || el.placeholder || "Ô nhập nhiều dòng..."}
                          </div>
                        ) : el.kind === "select" ? (
                          <div className="wb-node-select-fake">
                            <span>{el.options?.[0] || "Lựa chọn 1"}</span>
                            <span>▾</span>
                          </div>
                        ) : el.kind === "checkbox" ? (
                          <div className="wb-node-checkbox-fake">
                            <span className="wb-fake-box" />
                            <span>{el.text}</span>
                          </div>
                        ) : el.kind === "card" ? (
                          <div className="wb-node-card-inner">
                            <div className="wb-node-card-title">{el.text}</div>
                            <div className="wb-node-card-sub">{el.subText}</div>
                          </div>
                        ) : el.kind === "navbar" ? (
                          <div className="wb-node-navbar-inner">
                            <strong>{el.text}</strong>
                            <div className="wb-node-navbar-links">
                              {(el.subText || "Trang chủ | Giới thiệu | Liên hệ")
                                .split("|")
                                .map((link, idx) => (
                                  <span key={idx}>{link.trim()}</span>
                                ))}
                            </div>
                          </div>
                        ) : el.kind === "divider" ? null : isEditing ? (
                          <textarea
                            className="wb-inline-editor"
                            autoFocus
                            value={el.text}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => updateSelected({ text: e.target.value })}
                            onBlur={() => setEditingTextId(null)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") setEditingTextId(null);
                            }}
                          />
                        ) : (
                          <span className="wb-node-text-content" style={gradTextStyle}>
                            {el.text}
                          </span>
                        )}

                        {/* Selection overlay: coordinate badge + 8 resize handles */}
                        {isSelected && (
                          <>
                            <div className="wb-node-badge">
                              #{el.domId} · {Math.round(el.x)}, {Math.round(el.y)} · {Math.round(el.width)}×{Math.round(el.height)}
                              {el.locked ? " 🔒" : ""}
                            </div>
                            {!el.locked &&
                              RESIZE_HANDLES.map((dir) => (
                                <button
                                  key={dir}
                                  type="button"
                                  aria-label={`Co giãn ${dir}`}
                                  className={`wb-resize-handle handle-${dir}`}
                                  onPointerDown={(e) => startResize(e, el, dir)}
                                />
                              ))}
                          </>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT VERTICAL SIDEBAR (Toolbox, Colors, Typography, Shapes, Effects, JS, Layers) */}
        <aside className="wb-right-sidebar" aria-label="Thanh công cụ thiết kế dọc bên phải">
          <div className="wb-sidebar-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "elements"}
              className={rightTab === "elements" ? "active" : ""}
              onClick={() => setRightTab("elements")}
            >
              <span>🧩</span>
              <small>Thành phần</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "style"}
              className={rightTab === "style" ? "active" : ""}
              onClick={() => setRightTab("style")}
            >
              <span>🎨</span>
              <small>Màu & Chữ</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "effects"}
              className={rightTab === "effects" ? "active" : ""}
              onClick={() => setRightTab("effects")}
            >
              <span>✨</span>
              <small>Hiệu ứng & JS</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "layers"}
              className={rightTab === "layers" ? "active" : ""}
              onClick={() => setRightTab("layers")}
            >
              <span>📑</span>
              <small>Lớp ({elements.length})</small>
            </button>
          </div>

          <div className="wb-sidebar-scroll">
            {/* TAB 1: DRAGGABLE ELEMENTS PALETTE */}
            {rightTab === "elements" && (
              <div className="wb-panel-stack">
                <p className="wb-panel-tip">
                  💡 <strong>Kéo thả</strong> trực tiếp vào bất kỳ vị trí nào trên trang trắng, hoặc <strong>bấm</strong> để thêm nhanh.
                </p>

                {selectedElement && (
                  <button
                    type="button"
                    className="wb-quick-edit-jump"
                    onClick={() => setRightTab("style")}
                  >
                    <span>🎯 Đang chọn: <strong>{selectedElement.name}</strong></span>
                    <span>Chỉnh màu & kiểu →</span>
                  </button>
                )}

                <label className="wb-field">
                  <input
                    value={paletteQuery}
                    onChange={(e) => setPaletteQuery(e.target.value)}
                    placeholder="🔍 Tìm 25 thành phần (video, bảng, KPI, nút...)"
                  />
                </label>

                {groups.map((grp) => {
                  const q = paletteQuery.trim().toLowerCase();
                  const items = PALETTE_ITEMS.filter(
                    (item) =>
                      item.group === grp.key &&
                      (!q ||
                        item.label.toLowerCase().includes(q) ||
                        item.desc.toLowerCase().includes(q) ||
                        item.kind.toLowerCase().includes(q)),
                  );
                  if (items.length === 0) return null;
                  return (
                    <div className="wb-prop-section" key={grp.key}>
                      <h4>{grp.title} ({items.length})</h4>
                      <div className="wb-palette-grid">
                        {items.map((item) => (
                          <button
                            key={item.kind}
                            type="button"
                            draggable
                            className="wb-palette-card"
                            onDragStart={(e) => onPaletteDragStart(e, item.kind)}
                            onClick={() => addElementAt(item.kind)}
                            title={`${item.label} — ${item.desc}`}
                          >
                            <span className="wb-palette-icon">{item.icon}</span>
                            <strong>{item.label}</strong>
                            <small>{item.desc}</small>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: STYLE, COLORS, TYPOGRAPHY, SHAPE, PAGE SETTINGS */}
            {rightTab === "style" && (
              <div className="wb-panel-stack">
                {!selectedElement ? (
                  <>
                    <div className="wb-prop-section">
                      <h4>📄 Cài đặt trang web trắng</h4>
                      <label className="wb-field">
                        <span>Tiêu đề trang (&lt;title&gt;)</span>
                        <input
                          value={page.title}
                          onChange={(e) => setPage((p) => ({ ...p, title: e.target.value }))}
                        />
                      </label>
                      <div className="wb-field-row-2">
                        <label className="wb-field">
                          <span>Chiều rộng (px)</span>
                          <input
                            type="number"
                            min={320}
                            max={1920}
                            value={page.width}
                            onChange={(e) =>
                              setPage((p) => ({ ...p, width: Math.max(320, Math.min(1920, Number(e.target.value) || 1000)) }))
                            }
                          />
                        </label>
                        <label className="wb-field">
                          <span>Chiều cao (px)</span>
                          <input
                            type="number"
                            min={360}
                            max={2400}
                            value={page.height}
                            onChange={(e) =>
                              setPage((p) => ({ ...p, height: Math.max(360, Math.min(2400, Number(e.target.value) || 660)) }))
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <div className="wb-prop-section">
                      <h4>🎨 Màu nền & Gradient trang</h4>
                      <div className="wb-color-row">
                        <input
                          type="color"
                          value={page.backgroundColor}
                          onChange={(e) => setPage((p) => ({ ...p, backgroundColor: e.target.value }))}
                        />
                        <input
                          value={page.backgroundColor}
                          onChange={(e) => setPage((p) => ({ ...p, backgroundColor: e.target.value }))}
                        />
                      </div>

                      <div className="wb-swatch-group-tabs" role="tablist">
                        {COLOR_SWATCH_GROUPS.map((grp, idx) => (
                          <button
                            key={grp.label}
                            type="button"
                            className={swatchGroupIdx === idx ? "active" : ""}
                            onClick={() => setSwatchGroupIdx(idx)}
                          >
                            {grp.label}
                          </button>
                        ))}
                      </div>
                      <div className="wb-swatch-grid">
                        {COLOR_SWATCH_GROUPS[swatchGroupIdx].colors.map((c) => (
                          <button
                            key={c}
                            type="button"
                            className={`wb-swatch ${!page.useGradient && page.backgroundColor === c ? "active" : ""}`}
                            style={{ background: c }}
                            onClick={() => setPage((p) => ({ ...p, backgroundColor: c, useGradient: false }))}
                            title={c}
                          />
                        ))}
                      </div>

                      <label className="wb-check-row">
                        <input
                          type="checkbox"
                          checked={page.useGradient}
                          onChange={(e) => setPage((p) => ({ ...p, useGradient: e.target.checked }))}
                        />
                        <span>Dùng nền chuyển sắc (Gradient)</span>
                      </label>

                      <span className="wb-sub-label">🌈 {GRADIENT_PRESETS.length} mẫu Gradient nền nhanh</span>
                      <div className="wb-gradient-grid wb-scroll-box">
                        {GRADIENT_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className="wb-gradient-chip"
                            style={{ background: presetToGradientCss(preset) }}
                            title={preset.label}
                            onClick={() =>
                              setPage((p) => ({
                                ...p,
                                useGradient: true,
                                gradientType: preset.type,
                                gradientAngle: preset.angle,
                                backgroundColor: preset.c1,
                                useMidColor: Boolean(preset.mid),
                                gradientColorMid: preset.mid ?? p.gradientColorMid,
                                gradientColor2: preset.c2,
                              }))
                            }
                          >
                            <span>{preset.label}</span>
                          </button>
                        ))}
                      </div>

                      <span className="wb-sub-label">🧩 12 Họa tiết & Mesh nền trang</span>
                      <div className="wb-shape-grid">
                        {PATTERN_PRESET_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`wb-mini-chip ${page.pattern === opt.id ? "active" : ""}`}
                            onClick={() => setPage((p) => ({ ...p, pattern: opt.id }))}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {page.useGradient && (
                        <div className="wb-sub-card">
                          <div className="wb-grad-type-row">
                            {(
                              [
                                ["linear", "Tuyến tính"],
                                ["radial", "Tỏa tròn"],
                                ["conic", "Xoay nón"],
                              ] as Array<[WebGradientType, string]>
                            ).map(([gt, label]) => (
                              <button
                                key={gt}
                                type="button"
                                className={`wb-mini-chip ${page.gradientType === gt ? "active" : ""}`}
                                onClick={() => setPage((p) => ({ ...p, gradientType: gt }))}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          <label className="wb-check-row">
                            <input
                              type="checkbox"
                              checked={page.useMidColor}
                              onChange={(e) => setPage((p) => ({ ...p, useMidColor: e.target.checked }))}
                            />
                            <span>+ Thêm màu giữa (Gradient 3 màu)</span>
                          </label>
                          {page.useMidColor && (
                            <>
                              <span className="wb-sub-label">Màu giữa</span>
                              <div className="wb-color-row">
                                <input
                                  type="color"
                                  value={page.gradientColorMid}
                                  onChange={(e) => setPage((p) => ({ ...p, gradientColorMid: e.target.value }))}
                                />
                                <input
                                  value={page.gradientColorMid}
                                  onChange={(e) => setPage((p) => ({ ...p, gradientColorMid: e.target.value }))}
                                />
                              </div>
                            </>
                          )}
                          <div className="wb-inline-head">
                            <span>Màu kết thúc</span>
                            <button
                              type="button"
                              className="wb-reset-inline-btn"
                              onClick={() =>
                                setPage((p) => ({
                                  ...p,
                                  backgroundColor: p.gradientColor2,
                                  gradientColor2: p.backgroundColor,
                                }))
                              }
                            >
                              ⇄ Đảo màu
                            </button>
                          </div>
                          <div className="wb-color-row">
                            <input
                              type="color"
                              value={page.gradientColor2}
                              onChange={(e) => setPage((p) => ({ ...p, gradientColor2: e.target.value }))}
                            />
                            <input
                              value={page.gradientColor2}
                              onChange={(e) => setPage((p) => ({ ...p, gradientColor2: e.target.value }))}
                            />
                          </div>
                          {page.gradientType !== "radial" && (
                            <>
                              <label className="wb-slider-field">
                                <span>Góc chuyển màu: <strong>{page.gradientAngle}°</strong></span>
                                <input
                                  type="range"
                                  min={0}
                                  max={360}
                                  value={page.gradientAngle}
                                  onChange={(e) => setPage((p) => ({ ...p, gradientAngle: Number(e.target.value) }))}
                                />
                              </label>
                              <div className="wb-img-preset-row">
                                {[0, 45, 90, 135, 180].map((deg) => (
                                  <button
                                    key={deg}
                                    type="button"
                                    className={`wb-mini-chip ${page.gradientAngle === deg ? "active" : ""}`}
                                    onClick={() => setPage((p) => ({ ...p, gradientAngle: deg }))}
                                  >
                                    {deg}°
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                      <p className="wb-panel-tip" style={{ marginTop: 6 }}>
                        Bấm chọn một thành phần trên trang trắng để chỉnh bộ style nhanh, gradient, bóng đổ nâng nổi, chữ và hiệu ứng riêng.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Selected Element Quick Header */}
                    <div className="wb-selected-header">
                      <div>
                        <strong>{selectedElement.name}</strong>
                        <small>ID: #{selectedElement.domId}</small>
                      </div>
                      <div className="wb-selected-actions">
                        <button type="button" title="Nhân bản (Ctrl+D)" onClick={duplicateSelected}>⧉</button>
                        <button
                          type="button"
                          title={selectedElement.locked ? "Mở khóa" : "Khóa vị trí"}
                          onClick={() => updateSelected({ locked: !selectedElement.locked })}
                        >
                          {selectedElement.locked ? "🔒" : "🔓"}
                        </button>
                        <button
                          type="button"
                          className="is-del"
                          title="Xóa (Delete)"
                          onClick={() => deleteElementById(selectedElement.id)}
                        >
                          🗑
                        </button>
                      </div>
                    </div>

                    {/* 1-Click Quick Visual Style Presets */}
                    <div className="wb-prop-section">
                      <h4>✨ {QUICK_STYLE_PRESETS.length} Bộ Style nhanh (1-Click)</h4>
                      <div className="wb-style-preset-grid wb-scroll-box">
                        {QUICK_STYLE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className="wb-style-preset-btn"
                            onClick={() => updateSelectedStyle({ ...preset.patch, gradientText: false })}
                          >
                            <span
                              className="wb-style-preset-dot"
                              style={{ background: preset.previewBg }}
                            />
                            <span>{preset.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Content & DOM ID */}
                    <div className="wb-prop-section">
                      <h4>✏️ Nội dung & Định danh (JS)</h4>
                      <label className="wb-field">
                        <span>ID phần tử HTML (dùng trong JavaScript)</span>
                        <input
                          value={selectedElement.domId}
                          onChange={(e) => updateSelected({ domId: e.target.value })}
                          placeholder="vd: btnLogin, heroTitle..."
                        />
                      </label>

                      {selectedElement.kind === "image" || selectedElement.kind === "avatar" ? (
                        <>
                          <label className="wb-field">
                            <span>Đường dẫn hình ảnh (URL)</span>
                            <input
                              value={selectedElement.imageUrl ?? ""}
                              onChange={(e) => updateSelected({ imageUrl: e.target.value })}
                              placeholder="https://..."
                            />
                          </label>
                          <div className="wb-upload-row">
                            <label className="wb-upload-btn">
                              📁 Tải ảnh từ máy
                              <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                            </label>
                            <select
                              value={selectedElement.style.objectFit}
                              onChange={(e) =>
                                updateSelectedStyle({ objectFit: e.target.value as WebElementStyle["objectFit"] })
                              }
                            >
                              <option value="cover">Lấp đầy (Cover)</option>
                              <option value="contain">Vừa khung (Contain)</option>
                              <option value="fill">Kéo giãn (Fill)</option>
                            </select>
                          </div>
                          <div className="wb-img-preset-row">
                            {SAMPLE_IMAGE_PRESETS.map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                className="wb-mini-chip"
                                onClick={() => updateSelected({ imageUrl: preset.url })}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                          {selectedElement.kind === "avatar" && (
                            <>
                              <span className="wb-sub-label">Màu chấm trạng thái Online</span>
                              <div className="wb-color-row">
                                <input
                                  type="color"
                                  value={selectedElement.accentColor || "#22c55e"}
                                  onChange={(e) => updateSelected({ accentColor: e.target.value })}
                                />
                                <input
                                  value={selectedElement.accentColor || "#22c55e"}
                                  onChange={(e) => updateSelected({ accentColor: e.target.value })}
                                />
                              </div>
                            </>
                          )}
                        </>
                      ) : selectedElement.kind === "video" ? (
                        <>
                          <label className="wb-field">
                            <span>Tiêu đề khung Video</span>
                            <input
                              value={selectedElement.text}
                              onChange={(e) => updateSelected({ text: e.target.value })}
                            />
                          </label>
                          <label className="wb-field">
                            <span>Link YouTube / Embed URL</span>
                            <input
                              value={selectedElement.href ?? ""}
                              onChange={(e) => updateSelected({ href: e.target.value })}
                              placeholder="https://www.youtube.com/watch?v=..."
                            />
                          </label>
                        </>
                      ) : selectedElement.kind !== "divider" ? (
                        <>
                          <label className="wb-field">
                            <span>
                              {selectedElement.kind === "navbar"
                                ? "Tên thương hiệu / Logo"
                                : selectedElement.kind === "input" || selectedElement.kind === "textarea"
                                  ? "Giá trị mặc định"
                                  : selectedElement.kind === "stat"
                                    ? "Giá trị số lớn (KPI)"
                                    : selectedElement.kind === "list"
                                      ? "Các dòng danh sách (mỗi dòng 1 mục)"
                                      : selectedElement.kind === "table"
                                        ? "Dữ liệu bảng (cột cách bằng |, dòng 1 là tiêu đề)"
                                        : selectedElement.kind === "iconBox"
                                          ? "Emoji / Biểu tượng"
                                          : "Nội dung chữ"}
                            </span>
                            <textarea
                              rows={
                                selectedElement.kind === "paragraph" ||
                                selectedElement.kind === "list" ||
                                selectedElement.kind === "table"
                                  ? 4
                                  : 2
                              }
                              value={selectedElement.text}
                              onChange={(e) => updateSelected({ text: e.target.value })}
                            />
                          </label>

                          {selectedElement.kind === "iconBox" && (
                            <div className="wb-img-preset-row">
                              {ICON_EMOJI_PRESETS.map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  className={`wb-mini-chip ${selectedElement.text === em ? "active" : ""}`}
                                  onClick={() => updateSelected({ text: em })}
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          )}

                          {selectedElement.kind === "progress" && (
                            <>
                              <label className="wb-slider-field">
                                <span>
                                  Phần trăm hoàn thành: <strong>{Math.round(selectedElement.progressValue ?? 75)}%</strong>
                                </span>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={selectedElement.progressValue ?? 75}
                                  onChange={(e) => updateSelected({ progressValue: Number(e.target.value) })}
                                />
                              </label>
                              <span className="wb-sub-label">Màu thanh tiến độ</span>
                              <div className="wb-color-row">
                                <input
                                  type="color"
                                  value={selectedElement.accentColor || "#2563eb"}
                                  onChange={(e) => updateSelected({ accentColor: e.target.value })}
                                />
                                <input
                                  value={selectedElement.accentColor || "#2563eb"}
                                  onChange={(e) => updateSelected({ accentColor: e.target.value })}
                                />
                              </div>
                            </>
                          )}

                          {(selectedElement.kind === "card" ||
                            selectedElement.kind === "navbar" ||
                            selectedElement.kind === "stat" ||
                            selectedElement.kind === "alert") && (
                            <label className="wb-field">
                              <span>
                                {selectedElement.kind === "navbar"
                                  ? "Các mục menu (ngăn cách bằng dấu |)"
                                  : selectedElement.kind === "stat"
                                    ? "Nhãn chỉ số (vd: Tổng học viên)"
                                    : "Mô tả phụ"}
                              </span>
                              <textarea
                                rows={2}
                                value={selectedElement.subText ?? ""}
                                onChange={(e) => updateSelected({ subText: e.target.value })}
                              />
                            </label>
                          )}

                          {(selectedElement.kind === "stat" || selectedElement.kind === "alert") && (
                            <>
                              {selectedElement.kind === "stat" && (
                                <label className="wb-field">
                                  <span>Dòng xu hướng (vd: +24% tháng này)</span>
                                  <input
                                    value={selectedElement.placeholder ?? ""}
                                    onChange={(e) => updateSelected({ placeholder: e.target.value })}
                                  />
                                </label>
                              )}
                              <span className="wb-sub-label">Màu nhấn (Accent)</span>
                              <div className="wb-color-row">
                                <input
                                  type="color"
                                  value={selectedElement.accentColor || "#10b981"}
                                  onChange={(e) => updateSelected({ accentColor: e.target.value })}
                                />
                                <input
                                  value={selectedElement.accentColor || "#10b981"}
                                  onChange={(e) => updateSelected({ accentColor: e.target.value })}
                                />
                              </div>
                            </>
                          )}

                          {(selectedElement.kind === "input" || selectedElement.kind === "textarea") && (
                            <label className="wb-field">
                              <span>Chữ gợi ý (Placeholder)</span>
                              <input
                                value={selectedElement.placeholder ?? ""}
                                onChange={(e) => updateSelected({ placeholder: e.target.value })}
                              />
                            </label>
                          )}

                          {selectedElement.kind === "select" && (
                            <label className="wb-field">
                              <span>Các lựa chọn (mỗi dòng 1 mục)</span>
                              <textarea
                                rows={3}
                                value={(selectedElement.options ?? []).join("\n")}
                                onChange={(e) =>
                                  updateSelected({
                                    options: e.target.value
                                      .split("\n")
                                      .map((v) => v.trim())
                                      .filter(Boolean),
                                  })
                                }
                              />
                            </label>
                          )}

                          {selectedElement.kind === "link" && (
                            <label className="wb-field">
                              <span>Đường dẫn (href)</span>
                              <input
                                value={selectedElement.href ?? "#"}
                                onChange={(e) => updateSelected({ href: e.target.value })}
                              />
                            </label>
                          )}
                        </>
                      ) : null}
                    </div>

                    {/* Position, Alignment & Size */}
                    <div className="wb-prop-section">
                      <h4>📐 Vị trí, Căn lề & Kích thước</h4>
                      <div className="wb-align-bar" role="group" aria-label="Căn lề nhanh theo trang">
                        <button type="button" title="Căn trái trang" onClick={() => alignSelected("left")}>⇤ Trái</button>
                        <button type="button" title="Căn giữa ngang" onClick={() => alignSelected("centerX")}>⇔ Giữa</button>
                        <button type="button" title="Căn phải trang" onClick={() => alignSelected("right")}>⇥ Phải</button>
                        <button type="button" title="Căn trên" onClick={() => alignSelected("top")}>⤒ Trên</button>
                        <button type="button" title="Căn giữa dọc" onClick={() => alignSelected("centerY")}>⇕ Giữa</button>
                        <button type="button" title="Căn dưới" onClick={() => alignSelected("bottom")}>⤓ Dưới</button>
                      </div>
                      <div className="wb-img-preset-row">
                        <button
                          type="button"
                          className="wb-mini-chip"
                          onClick={() => moveLayerExtreme(selectedElement.id, "front")}
                        >
                          ⬆ Lên trên cùng
                        </button>
                        <button
                          type="button"
                          className="wb-mini-chip"
                          onClick={() => moveLayerExtreme(selectedElement.id, "back")}
                        >
                          ⬇ Xuống dưới cùng
                        </button>
                      </div>
                      <div className="wb-field-row-4">
                        <label className="wb-field">
                          <span>X</span>
                          <input
                            type="number"
                            value={Math.round(selectedElement.x)}
                            onChange={(e) => updateSelected({ x: Math.max(0, Number(e.target.value) || 0) })}
                          />
                        </label>
                        <label className="wb-field">
                          <span>Y</span>
                          <input
                            type="number"
                            value={Math.round(selectedElement.y)}
                            onChange={(e) => updateSelected({ y: Math.max(0, Number(e.target.value) || 0) })}
                          />
                        </label>
                        <label className="wb-field">
                          <span>Rộng</span>
                          <input
                            type="number"
                            min={16}
                            value={Math.round(selectedElement.width)}
                            onChange={(e) => updateSelected({ width: Math.max(16, Number(e.target.value) || 100) })}
                          />
                        </label>
                        <label className="wb-field">
                          <span>Cao</span>
                          <input
                            type="number"
                            min={2}
                            value={Math.round(selectedElement.height)}
                            onChange={(e) => updateSelected({ height: Math.max(2, Number(e.target.value) || 40) })}
                          />
                        </label>
                      </div>
                      <label className="wb-slider-field">
                        <span>Xoay góc: <strong>{selectedElement.style.rotation}°</strong></span>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedElement.style.rotation}
                          onChange={(e) => updateSelectedStyle({ rotation: Number(e.target.value) })}
                        />
                      </label>
                    </div>

                    {/* Colors, Gradients & Opacity */}
                    <div className="wb-prop-section">
                      <h4>🎨 Màu sắc, Gradient & Độ đậm nhạt</h4>

                      {supportsGradientText(selectedElement.kind) && (
                        <label className="wb-check-row wb-highlight-check">
                          <input
                            type="checkbox"
                            checked={selectedElement.style.gradientText}
                            onChange={(e) =>
                              updateSelectedStyle({
                                gradientText: e.target.checked,
                                ...(e.target.checked ? { useGradient: true } : {}),
                              })
                            }
                          />
                          <span>✨ Chữ chuyển sắc Gradient (Gradient Text)</span>
                        </label>
                      )}

                      {!selectedElement.style.gradientText && (
                        <div className="wb-inline-head">
                          <span>Màu nền</span>
                          <label className="wb-check-mini">
                            <input
                              type="checkbox"
                              checked={selectedElement.style.transparentBg}
                              onChange={(e) => updateSelectedStyle({ transparentBg: e.target.checked })}
                            />
                            Trong suốt
                          </label>
                        </div>
                      )}

                      {(!selectedElement.style.transparentBg || selectedElement.style.gradientText) && (
                        <>
                          <span className="wb-sub-label">
                            {selectedElement.style.gradientText
                              ? "Màu Gradient 1 (Bắt đầu)"
                              : selectedElement.style.useGradient
                                ? "Màu Gradient 1 (Bắt đầu)"
                                : "Màu nền chính"}
                          </span>
                          <div className="wb-color-row">
                            <input
                              type="color"
                              value={selectedElement.style.backgroundColor}
                              onChange={(e) => updateSelectedStyle({ backgroundColor: e.target.value })}
                            />
                            <input
                              value={selectedElement.style.backgroundColor}
                              onChange={(e) => updateSelectedStyle({ backgroundColor: e.target.value })}
                            />
                          </div>

                          <div className="wb-swatch-group-tabs" role="tablist">
                            {COLOR_SWATCH_GROUPS.map((grp, idx) => (
                              <button
                                key={grp.label}
                                type="button"
                                className={swatchGroupIdx === idx ? "active" : ""}
                                onClick={() => setSwatchGroupIdx(idx)}
                              >
                                {grp.label}
                              </button>
                            ))}
                          </div>
                          <div className="wb-swatch-grid">
                            {COLOR_SWATCH_GROUPS[swatchGroupIdx].colors.map((c) => (
                              <button
                                key={c}
                                type="button"
                                className={`wb-swatch ${selectedElement.style.backgroundColor === c ? "active" : ""}`}
                                style={{ background: c }}
                                onClick={() =>
                                  updateSelectedStyle(
                                    selectedElement.style.gradientText
                                      ? { backgroundColor: c }
                                      : { backgroundColor: c, transparentBg: false },
                                  )
                                }
                                title={c}
                              />
                            ))}
                          </div>

                          {!selectedElement.style.gradientText && (
                            <label className="wb-check-row">
                              <input
                                type="checkbox"
                                checked={selectedElement.style.useGradient}
                                onChange={(e) => updateSelectedStyle({ useGradient: e.target.checked })}
                              />
                              <span>Dùng màu chuyển sắc (Gradient)</span>
                            </label>
                          )}

                          <span className="wb-sub-label">🌈 {GRADIENT_PRESETS.length} mẫu Gradient dựng sẵn (bấm chọn ngay)</span>
                          <div className="wb-gradient-grid wb-scroll-box">
                            {GRADIENT_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                className="wb-gradient-chip"
                                style={{ background: presetToGradientCss(preset) }}
                                title={preset.label}
                                onClick={() =>
                                  updateSelectedStyle({
                                    ...(selectedElement.style.gradientText ? {} : { transparentBg: false }),
                                    useGradient: true,
                                    gradientType: preset.type,
                                    gradientAngle: preset.angle,
                                    backgroundColor: preset.c1,
                                    useMidColor: Boolean(preset.mid),
                                    gradientColorMid: preset.mid ?? selectedElement.style.gradientColorMid,
                                    gradientColor2: preset.c2,
                                  })
                                }
                              >
                                <span>{preset.label}</span>
                              </button>
                            ))}
                          </div>

                          {!selectedElement.style.gradientText && (
                            <>
                              <span className="wb-sub-label">🧩 12 Họa tiết & Mesh phủ nền</span>
                              <select
                                className="wb-standalone-select"
                                value={selectedElement.style.pattern}
                                onChange={(e) =>
                                  updateSelectedStyle({
                                    pattern: e.target.value as WebPatternPreset,
                                    transparentBg: false,
                                  })
                                }
                              >
                                {PATTERN_PRESET_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}

                          {(selectedElement.style.useGradient || selectedElement.style.gradientText) && (
                            <div className="wb-sub-card">
                              <div className="wb-grad-type-row">
                                {(
                                  [
                                    ["linear", "Tuyến tính"],
                                    ["radial", "Tỏa tròn"],
                                    ["conic", "Xoay nón"],
                                  ] as Array<[WebGradientType, string]>
                                ).map(([gt, label]) => (
                                  <button
                                    key={gt}
                                    type="button"
                                    className={`wb-mini-chip ${selectedElement.style.gradientType === gt ? "active" : ""}`}
                                    onClick={() => updateSelectedStyle({ gradientType: gt })}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>

                              <label className="wb-check-row">
                                <input
                                  type="checkbox"
                                  checked={selectedElement.style.useMidColor}
                                  onChange={(e) => updateSelectedStyle({ useMidColor: e.target.checked })}
                                />
                                <span>+ Thêm màu giữa (Gradient 3 màu)</span>
                              </label>
                              {selectedElement.style.useMidColor && (
                                <>
                                  <span className="wb-sub-label">Màu giữa</span>
                                  <div className="wb-color-row">
                                    <input
                                      type="color"
                                      value={selectedElement.style.gradientColorMid}
                                      onChange={(e) => updateSelectedStyle({ gradientColorMid: e.target.value })}
                                    />
                                    <input
                                      value={selectedElement.style.gradientColorMid}
                                      onChange={(e) => updateSelectedStyle({ gradientColorMid: e.target.value })}
                                    />
                                  </div>
                                </>
                              )}

                              <div className="wb-inline-head">
                                <span>Màu kết thúc</span>
                                <button
                                  type="button"
                                  className="wb-reset-inline-btn"
                                  onClick={() =>
                                    updateSelectedStyle({
                                      backgroundColor: selectedElement.style.gradientColor2,
                                      gradientColor2: selectedElement.style.backgroundColor,
                                    })
                                  }
                                >
                                  ⇄ Đảo màu
                                </button>
                              </div>
                              <div className="wb-color-row">
                                <input
                                  type="color"
                                  value={selectedElement.style.gradientColor2}
                                  onChange={(e) => updateSelectedStyle({ gradientColor2: e.target.value })}
                                />
                                <input
                                  value={selectedElement.style.gradientColor2}
                                  onChange={(e) => updateSelectedStyle({ gradientColor2: e.target.value })}
                                />
                              </div>

                              {selectedElement.style.gradientType !== "radial" && (
                                <>
                                  <label className="wb-slider-field">
                                    <span>Góc Gradient: <strong>{selectedElement.style.gradientAngle}°</strong></span>
                                    <input
                                      type="range"
                                      min={0}
                                      max={360}
                                      value={selectedElement.style.gradientAngle}
                                      onChange={(e) => updateSelectedStyle({ gradientAngle: Number(e.target.value) })}
                                    />
                                  </label>
                                  <div className="wb-img-preset-row">
                                    {[0, 45, 90, 135, 180].map((deg) => (
                                      <button
                                        key={deg}
                                        type="button"
                                        className={`wb-mini-chip ${selectedElement.style.gradientAngle === deg ? "active" : ""}`}
                                        onClick={() => updateSelectedStyle({ gradientAngle: deg })}
                                      >
                                        {deg}°
                                      </button>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </>
                      )}

                      {selectedElement.kind !== "image" &&
                        selectedElement.kind !== "divider" &&
                        !selectedElement.style.gradientText && (
                          <>
                            <span className="wb-sub-label">Màu chữ</span>
                            <div className="wb-color-row">
                              <input
                                type="color"
                                value={selectedElement.style.color}
                                onChange={(e) => updateSelectedStyle({ color: e.target.value })}
                              />
                              <input
                                value={selectedElement.style.color}
                                onChange={(e) => updateSelectedStyle({ color: e.target.value })}
                              />
                            </div>
                          </>
                        )}

                      <label className="wb-slider-field">
                        <span>Độ đậm nhạt (Opacity): <strong>{selectedElement.style.opacity}%</strong></span>
                        <input
                          type="range"
                          min={5}
                          max={100}
                          value={selectedElement.style.opacity}
                          onChange={(e) => updateSelectedStyle({ opacity: Number(e.target.value) })}
                        />
                      </label>
                    </div>

                    {/* Typography */}
                    {selectedElement.kind !== "image" && selectedElement.kind !== "divider" && (
                      <div className="wb-prop-section">
                        <h4>🔤 Kiểu chữ, Độ đậm & Bóng chữ</h4>
                        <label className="wb-field">
                          <span>Phông chữ</span>
                          <select
                            value={selectedElement.style.fontFamily}
                            onChange={(e) => updateSelectedStyle({ fontFamily: e.target.value })}
                          >
                            {FONT_FAMILIES.map((f) => (
                              <option key={f.label} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="wb-field-row-2">
                          <label className="wb-field">
                            <span>Cỡ chữ (px)</span>
                            <input
                              type="number"
                              min={10}
                              max={96}
                              value={selectedElement.style.fontSize}
                              onChange={(e) =>
                                updateSelectedStyle({ fontSize: Math.max(10, Math.min(96, Number(e.target.value) || 16)) })
                              }
                            />
                          </label>
                          <label className="wb-field">
                            <span>Độ đậm chữ</span>
                            <select
                              value={selectedElement.style.fontWeight}
                              onChange={(e) => updateSelectedStyle({ fontWeight: Number(e.target.value) })}
                            >
                              <option value={300}>300 · Mỏng</option>
                              <option value={400}>400 · Thường</option>
                              <option value={500}>500 · Vừa</option>
                              <option value={600}>600 · Bán đậm</option>
                              <option value={700}>700 · Đậm</option>
                              <option value={800}>800 · Rất đậm</option>
                              <option value={900}>900 · Siêu đậm</option>
                            </select>
                          </label>
                        </div>

                        <div className="wb-format-btns">
                          <button
                            type="button"
                            className={selectedElement.style.fontWeight >= 700 ? "active" : ""}
                            onClick={() =>
                              updateSelectedStyle({ fontWeight: selectedElement.style.fontWeight >= 700 ? 400 : 700 })
                            }
                            title="In đậm"
                          >
                            <strong>B</strong>
                          </button>
                          <button
                            type="button"
                            className={selectedElement.style.italic ? "active" : ""}
                            onClick={() => updateSelectedStyle({ italic: !selectedElement.style.italic })}
                            title="In nghiêng"
                          >
                            <em>I</em>
                          </button>
                          <button
                            type="button"
                            className={selectedElement.style.underline ? "active" : ""}
                            onClick={() => updateSelectedStyle({ underline: !selectedElement.style.underline })}
                            title="Gạch chân"
                          >
                            <u>U</u>
                          </button>
                          <button
                            type="button"
                            className={selectedElement.style.uppercase ? "active" : ""}
                            onClick={() => updateSelectedStyle({ uppercase: !selectedElement.style.uppercase })}
                            title="VIẾT HOA"
                          >
                            AA
                          </button>
                          <span className="wb-format-sep" />
                          {(["left", "center", "right"] as const).map((align) => (
                            <button
                              key={align}
                              type="button"
                              className={selectedElement.style.textAlign === align ? "active" : ""}
                              onClick={() => updateSelectedStyle({ textAlign: align })}
                              title={`Căn ${align}`}
                            >
                              {align === "left" ? "⫷" : align === "center" ? "≡" : "⫸"}
                            </button>
                          ))}
                        </div>

                        <label className="wb-field">
                          <span>Bóng chữ (12 kiểu Text Shadow)</span>
                          <select
                            value={selectedElement.style.textShadow}
                            onChange={(e) =>
                              updateSelectedStyle({ textShadow: e.target.value as WebTextShadowPreset })
                            }
                          >
                            {TEXT_SHADOW_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="wb-slider-field">
                          <span>Viền chữ (Text Stroke): <strong>{selectedElement.style.textStrokeWidth}px</strong></span>
                          <input
                            type="range"
                            min={0}
                            max={4}
                            step={0.5}
                            value={selectedElement.style.textStrokeWidth}
                            onChange={(e) => updateSelectedStyle({ textStrokeWidth: Number(e.target.value) })}
                          />
                        </label>
                        {selectedElement.style.textStrokeWidth > 0 && (
                          <div className="wb-color-row">
                            <input
                              type="color"
                              value={selectedElement.style.textStrokeColor}
                              onChange={(e) => updateSelectedStyle({ textStrokeColor: e.target.value })}
                            />
                            <input
                              value={selectedElement.style.textStrokeColor}
                              onChange={(e) => updateSelectedStyle({ textStrokeColor: e.target.value })}
                            />
                          </div>
                        )}

                        <label className="wb-slider-field">
                          <span>Giãn chữ (Letter Spacing): <strong>{selectedElement.style.letterSpacing}px</strong></span>
                          <input
                            type="range"
                            min={-2}
                            max={12}
                            step={0.5}
                            value={selectedElement.style.letterSpacing}
                            onChange={(e) => updateSelectedStyle({ letterSpacing: Number(e.target.value) })}
                          />
                        </label>

                        <label className="wb-slider-field">
                          <span>Chiều cao dòng (Line Height): <strong>{selectedElement.style.lineHeight}</strong></span>
                          <input
                            type="range"
                            min={1}
                            max={2.4}
                            step={0.05}
                            value={selectedElement.style.lineHeight}
                            onChange={(e) => updateSelectedStyle({ lineHeight: Number(e.target.value) })}
                          />
                        </label>

                        <label className="wb-slider-field">
                          <span>Khoảng đệm trong (Padding): <strong>{selectedElement.style.padding}px</strong></span>
                          <input
                            type="range"
                            min={0}
                            max={48}
                            value={selectedElement.style.padding}
                            onChange={(e) => updateSelectedStyle({ padding: Number(e.target.value) })}
                          />
                        </label>
                      </div>
                    )}

                    {/* Shape & Border */}
                    <div className="wb-prop-section">
                      <h4>🔷 Hình dáng ({CLIP_SHAPE_OPTIONS.length} kiểu), Bo góc & Viền</h4>
                      <div className="wb-shape-grid wb-scroll-box">
                        {CLIP_SHAPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`wb-mini-chip ${selectedElement.style.clipShape === opt.id ? "active" : ""}`}
                            onClick={() => updateSelectedStyle({ clipShape: opt.id })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <div className="wb-inline-head" style={{ marginTop: 4 }}>
                        <span>Bo góc (Border Radius)</span>
                        <label className="wb-check-mini">
                          <input
                            type="checkbox"
                            checked={selectedElement.style.customCorners}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const base = Math.min(120, selectedElement.style.borderRadius);
                              updateSelectedStyle(
                                checked
                                  ? {
                                      customCorners: true,
                                      radiusTL: base,
                                      radiusTR: base,
                                      radiusBR: base,
                                      radiusBL: base,
                                    }
                                  : { customCorners: false },
                              );
                            }}
                          />
                          Bo riêng 4 góc
                        </label>
                      </div>

                      {!selectedElement.style.customCorners ? (
                        <>
                          <label className="wb-slider-field">
                            <span>Độ bo đều: <strong>{selectedElement.style.borderRadius}px</strong></span>
                            <input
                              type="range"
                              min={0}
                              max={200}
                              value={Math.min(200, selectedElement.style.borderRadius)}
                              onChange={(e) => updateSelectedStyle({ borderRadius: Number(e.target.value) })}
                            />
                          </label>
                          <div className="wb-img-preset-row">
                            {[
                              [0, "Vuông"],
                              [8, "Bo nhẹ"],
                              [18, "Bo vừa"],
                              [32, "Bo sâu"],
                              [999, "Viên thuốc"],
                            ].map(([rad, lbl]) => (
                              <button
                                key={String(rad)}
                                type="button"
                                className={`wb-mini-chip ${selectedElement.style.borderRadius === rad ? "active" : ""}`}
                                onClick={() => updateSelectedStyle({ borderRadius: Number(rad) })}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="wb-field-row-2">
                          <label className="wb-field">
                            <span>Trên-Trái</span>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              value={selectedElement.style.radiusTL}
                              onChange={(e) =>
                                updateSelectedStyle({ radiusTL: Math.max(0, Number(e.target.value) || 0) })
                              }
                            />
                          </label>
                          <label className="wb-field">
                            <span>Trên-Phải</span>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              value={selectedElement.style.radiusTR}
                              onChange={(e) =>
                                updateSelectedStyle({ radiusTR: Math.max(0, Number(e.target.value) || 0) })
                              }
                            />
                          </label>
                          <label className="wb-field">
                            <span>Dưới-Trái</span>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              value={selectedElement.style.radiusBL}
                              onChange={(e) =>
                                updateSelectedStyle({ radiusBL: Math.max(0, Number(e.target.value) || 0) })
                              }
                            />
                          </label>
                          <label className="wb-field">
                            <span>Dưới-Phải</span>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              value={selectedElement.style.radiusBR}
                              onChange={(e) =>
                                updateSelectedStyle({ radiusBR: Math.max(0, Number(e.target.value) || 0) })
                              }
                            />
                          </label>
                        </div>
                      )}

                      <div className="wb-field-row-2">
                        <label className="wb-field">
                          <span>Độ dày viền (px)</span>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={selectedElement.style.borderWidth}
                            onChange={(e) =>
                              updateSelectedStyle({ borderWidth: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })
                            }
                          />
                        </label>
                        <label className="wb-field">
                          <span>Kiểu viền</span>
                          <select
                            value={selectedElement.style.borderStyle}
                            onChange={(e) => updateSelectedStyle({ borderStyle: e.target.value as WebBorderStyle })}
                          >
                            <option value="solid">Nét liền (Solid)</option>
                            <option value="dashed">Nét đứt (Dashed)</option>
                            <option value="dotted">Nét chấm (Dotted)</option>
                            <option value="double">Nét đôi (Double)</option>
                            <option value="groove">Khắc chìm (Groove)</option>
                            <option value="ridge">Gờ nổi (Ridge)</option>
                          </select>
                        </label>
                      </div>
                      {selectedElement.style.borderWidth > 0 && (
                        <div className="wb-color-row">
                          <input
                            type="color"
                            value={selectedElement.style.borderColor}
                            onChange={(e) => updateSelectedStyle({ borderColor: e.target.value })}
                          />
                          <input
                            value={selectedElement.style.borderColor}
                            onChange={(e) => updateSelectedStyle({ borderColor: e.target.value })}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: EFFECTS, ANIMATIONS & JAVASCRIPT ACTIONS */}
            {rightTab === "effects" && (
              <div className="wb-panel-stack">
                {!selectedElement ? (
                  <p className="wb-panel-tip">
                    Hãy bấm chọn một thành phần trên trang trắng để thêm đổ bóng, kính mờ, hiệu ứng rê chuột, chuyển động và tương tác JavaScript.
                  </p>
                ) : (
                  <>
                    <div className="wb-prop-section">
                      <h4>🌑 Bóng đổ & Nâng nổi ({SHADOW_PRESET_OPTIONS.length} mẫu + Tự chỉnh)</h4>
                      <div className="wb-shape-grid wb-scroll-box">
                        {SHADOW_PRESET_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`wb-mini-chip ${!selectedElement.style.useCustomShadow && selectedElement.style.shadow === opt.id ? "active" : ""}`}
                            onClick={() => updateSelectedStyle({ shadow: opt.id, useCustomShadow: false })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <label className="wb-check-row" style={{ marginTop: 4 }}>
                        <input
                          type="checkbox"
                          checked={selectedElement.style.useDropShadow}
                          onChange={(e) => updateSelectedStyle({ useDropShadow: e.target.checked })}
                        />
                        <span>✨ Bóng theo viền hình cắt (Drop Shadow cho Sao/Tam giác/Khiên)</span>
                      </label>

                      <label className="wb-check-row">
                        <input
                          type="checkbox"
                          checked={selectedElement.style.useCustomShadow}
                          onChange={(e) => updateSelectedStyle({ useCustomShadow: e.target.checked })}
                        />
                        <span>🎛 Tự tùy chỉnh bóng đổ chi tiết (X · Y · Blur · Spread)</span>
                      </label>

                      {selectedElement.style.useCustomShadow && (
                        <div className="wb-sub-card">
                          <label className="wb-slider-field">
                            <span>Lệch ngang (X): <strong>{selectedElement.style.shadowX}px</strong></span>
                            <input
                              type="range"
                              min={-40}
                              max={40}
                              value={selectedElement.style.shadowX}
                              onChange={(e) => updateSelectedStyle({ shadowX: Number(e.target.value) })}
                            />
                          </label>
                          <label className="wb-slider-field">
                            <span>Lệch dọc (Y): <strong>{selectedElement.style.shadowY}px</strong></span>
                            <input
                              type="range"
                              min={-40}
                              max={50}
                              value={selectedElement.style.shadowY}
                              onChange={(e) => updateSelectedStyle({ shadowY: Number(e.target.value) })}
                            />
                          </label>
                          <label className="wb-slider-field">
                            <span>Độ nhòe (Blur): <strong>{selectedElement.style.shadowBlur}px</strong></span>
                            <input
                              type="range"
                              min={0}
                              max={80}
                              value={selectedElement.style.shadowBlur}
                              onChange={(e) => updateSelectedStyle({ shadowBlur: Number(e.target.value) })}
                            />
                          </label>
                          <label className="wb-slider-field">
                            <span>Độ lan rộng (Spread): <strong>{selectedElement.style.shadowSpread}px</strong></span>
                            <input
                              type="range"
                              min={-20}
                              max={30}
                              value={selectedElement.style.shadowSpread}
                              onChange={(e) => updateSelectedStyle({ shadowSpread: Number(e.target.value) })}
                            />
                          </label>
                          <label className="wb-slider-field">
                            <span>Độ đậm bóng (Alpha): <strong>{selectedElement.style.shadowAlpha}%</strong></span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={selectedElement.style.shadowAlpha}
                              onChange={(e) => updateSelectedStyle({ shadowAlpha: Number(e.target.value) })}
                            />
                          </label>
                          <span className="wb-sub-label">Màu bóng đổ</span>
                          <div className="wb-color-row">
                            <input
                              type="color"
                              value={selectedElement.style.shadowColor}
                              onChange={(e) => updateSelectedStyle({ shadowColor: e.target.value })}
                            />
                            <input
                              value={selectedElement.style.shadowColor}
                              onChange={(e) => updateSelectedStyle({ shadowColor: e.target.value })}
                            />
                          </div>
                          <label className="wb-check-row">
                            <input
                              type="checkbox"
                              checked={selectedElement.style.shadowInset}
                              onChange={(e) => updateSelectedStyle({ shadowInset: e.target.checked })}
                            />
                            <span>Bóng lõm bên trong (inset)</span>
                          </label>
                        </div>
                      )}
                    </div>

                    <div className="wb-prop-section">
                      <h4>🎞 Hover ({HOVER_EFFECT_OPTIONS.length}) & Chuyển động ({ANIMATION_OPTIONS.length})</h4>
                      <label className="wb-field">
                        <span>Hiệu ứng khi rê chuột (:hover)</span>
                        <select
                          value={selectedElement.style.hoverEffect}
                          onChange={(e) => updateSelectedStyle({ hoverEffect: e.target.value as WebHoverEffect })}
                        >
                          {HOVER_EFFECT_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="wb-field">
                        <span>Hiệu ứng chuyển động (@keyframes)</span>
                        <select
                          value={selectedElement.style.animation}
                          onChange={(e) => updateSelectedStyle({ animation: e.target.value as WebAnimationPreset })}
                        >
                          {ANIMATION_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      {selectedElement.style.animation !== "none" && (
                        <label className="wb-slider-field">
                          <span>Tốc độ chu kỳ (Duration): <strong>{selectedElement.style.animationDuration}s</strong></span>
                          <input
                            type="range"
                            min={0.4}
                            max={10}
                            step={0.2}
                            value={selectedElement.style.animationDuration}
                            onChange={(e) => updateSelectedStyle({ animationDuration: Number(e.target.value) })}
                          />
                        </label>
                      )}
                    </div>

                    <div className="wb-prop-section">
                      <div className="wb-inline-head">
                        <h4>🧪 Bộ lọc màu & Kính mờ</h4>
                        <button
                          type="button"
                          className="wb-reset-inline-btn"
                          onClick={() =>
                            updateSelectedStyle({
                              blur: 0,
                              backdropBlur: 0,
                              brightness: 100,
                              contrast: 100,
                              saturate: 100,
                              grayscale: 0,
                              hueRotate: 0,
                              sepia: 0,
                            })
                          }
                        >
                          Đặt lại
                        </button>
                      </div>

                      <label className="wb-slider-field">
                        <span>Làm mờ (Blur): <strong>{selectedElement.style.blur}px</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={16}
                          value={selectedElement.style.blur}
                          onChange={(e) => updateSelectedStyle({ blur: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Kính mờ nền (Backdrop Blur): <strong>{selectedElement.style.backdropBlur}px</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={24}
                          value={selectedElement.style.backdropBlur}
                          onChange={(e) => updateSelectedStyle({ backdropBlur: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Độ sáng (Brightness): <strong>{selectedElement.style.brightness}%</strong></span>
                        <input
                          type="range"
                          min={50}
                          max={180}
                          value={selectedElement.style.brightness}
                          onChange={(e) => updateSelectedStyle({ brightness: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Tương phản (Contrast): <strong>{selectedElement.style.contrast}%</strong></span>
                        <input
                          type="range"
                          min={50}
                          max={180}
                          value={selectedElement.style.contrast}
                          onChange={(e) => updateSelectedStyle({ contrast: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Độ rực màu (Saturate): <strong>{selectedElement.style.saturate}%</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={200}
                          value={selectedElement.style.saturate}
                          onChange={(e) => updateSelectedStyle({ saturate: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Đen trắng (Grayscale): <strong>{selectedElement.style.grayscale}%</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selectedElement.style.grayscale}
                          onChange={(e) => updateSelectedStyle({ grayscale: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Xoay tông màu (Hue): <strong>{selectedElement.style.hueRotate}°</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          value={selectedElement.style.hueRotate}
                          onChange={(e) => updateSelectedStyle({ hueRotate: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Màu cổ điển (Sepia): <strong>{selectedElement.style.sepia}%</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selectedElement.style.sepia}
                          onChange={(e) => updateSelectedStyle({ sepia: Number(e.target.value) })}
                        />
                      </label>
                    </div>

                    <div className="wb-prop-section">
                      <div className="wb-inline-head">
                        <h4>🧊 Biến đổi 3D & 2D (Perspective · Xoay · Nghiêng)</h4>
                        <button
                          type="button"
                          className="wb-reset-inline-btn"
                          onClick={() =>
                            updateSelectedStyle({
                              perspective: 0,
                              rotateX: 0,
                              rotateY: 0,
                              rotation: 0,
                              skewX: 0,
                              skewY: 0,
                            })
                          }
                        >
                          Đặt lại
                        </button>
                      </div>
                      <label className="wb-slider-field">
                        <span>Phối cảnh 3D (Perspective): <strong>{selectedElement.style.perspective}px</strong></span>
                        <input
                          type="range"
                          min={0}
                          max={1200}
                          step={50}
                          value={selectedElement.style.perspective}
                          onChange={(e) => updateSelectedStyle({ perspective: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Xoay trục 3D X (Rotate X): <strong>{selectedElement.style.rotateX}°</strong></span>
                        <input
                          type="range"
                          min={-60}
                          max={60}
                          value={selectedElement.style.rotateX}
                          onChange={(e) => updateSelectedStyle({ rotateX: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Xoay trục 3D Y (Rotate Y): <strong>{selectedElement.style.rotateY}°</strong></span>
                        <input
                          type="range"
                          min={-60}
                          max={60}
                          value={selectedElement.style.rotateY}
                          onChange={(e) => updateSelectedStyle({ rotateY: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Xoay phẳng (Rotate Z): <strong>{selectedElement.style.rotation}°</strong></span>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedElement.style.rotation}
                          onChange={(e) => updateSelectedStyle({ rotation: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Nghiêng ngang (Skew X): <strong>{selectedElement.style.skewX}°</strong></span>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          value={selectedElement.style.skewX}
                          onChange={(e) => updateSelectedStyle({ skewX: Number(e.target.value) })}
                        />
                      </label>
                      <label className="wb-slider-field">
                        <span>Nghiêng dọc (Skew Y): <strong>{selectedElement.style.skewY}°</strong></span>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          value={selectedElement.style.skewY}
                          onChange={(e) => updateSelectedStyle({ skewY: Number(e.target.value) })}
                        />
                      </label>
                    </div>

                    <div className="wb-prop-section">
                      <h4>🎭 Hòa trộn màu & Con trỏ chuột</h4>
                      <div className="wb-field-row-2">
                        <label className="wb-field">
                          <span>Blend Mode</span>
                          <select
                            value={selectedElement.style.blendMode}
                            onChange={(e) => updateSelectedStyle({ blendMode: e.target.value as WebBlendMode })}
                          >
                            {BLEND_MODE_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="wb-field">
                          <span>Con trỏ (Cursor)</span>
                          <select
                            value={selectedElement.style.cursor}
                            onChange={(e) => updateSelectedStyle({ cursor: e.target.value as WebCursorStyle })}
                          >
                            {CURSOR_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="wb-prop-section">
                      <h4>⚡ Tương tác JavaScript khi Click (10 hành động)</h4>
                      <label className="wb-field">
                        <span>Hành động trong file script.js</span>
                        <select
                          value={selectedElement.jsAction.type}
                          onChange={(e) => updateSelectedJs({ type: e.target.value as WebJsActionType })}
                        >
                          <option value="none">Không gán sẵn (xuất khung mẫu)</option>
                          <option value="alert">Hiện hộp thoại thông báo (alert)</option>
                          <option value="changeText">Đổi chữ của 1 phần tử khác</option>
                          <option value="promptChange">Mở hộp nhập prompt() để đổi chữ</option>
                          <option value="toggleElement">Ẩn / Hiện 1 phần tử khác</option>
                          <option value="toggleHighlight">Bật / Tắt viền phát sáng nổi bật</option>
                          <option value="changeBg">Đổi màu nền phần tử / trang</option>
                          <option value="counter">Bộ đếm số lượt bấm (+1)</option>
                          <option value="copyText">Sao chép văn bản vào Clipboard</option>
                          <option value="openUrl">Mở đường dẫn Web ở tab mới</option>
                          <option value="custom">Tự viết mã JavaScript tùy chỉnh</option>
                        </select>
                      </label>

                      {(selectedElement.jsAction.type === "alert" ||
                        selectedElement.jsAction.type === "promptChange" ||
                        selectedElement.jsAction.type === "copyText") && (
                        <label className="wb-field">
                          <span>
                            {selectedElement.jsAction.type === "promptChange"
                              ? "Câu hỏi hiển thị trong hộp prompt()"
                              : "Nội dung thông báo"}
                          </span>
                          <input
                            value={selectedElement.jsAction.message}
                            onChange={(e) => updateSelectedJs({ message: e.target.value })}
                          />
                        </label>
                      )}

                      {(selectedElement.jsAction.type === "changeText" ||
                        selectedElement.jsAction.type === "promptChange" ||
                        selectedElement.jsAction.type === "toggleElement" ||
                        selectedElement.jsAction.type === "toggleHighlight" ||
                        selectedElement.jsAction.type === "changeBg") && (
                        <label className="wb-field">
                          <span>Chọn phần tử đích (ID)</span>
                          <select
                            value={selectedElement.jsAction.targetId}
                            onChange={(e) => updateSelectedJs({ targetId: e.target.value })}
                          >
                            <option value="">
                              {selectedElement.jsAction.type === "changeBg"
                                ? "Toàn bộ nền trang (.page-canvas)"
                                : "-- Chọn phần tử trên trang --"}
                            </option>
                            {elements.map((item) => (
                              <option key={item.id} value={item.domId}>
                                #{item.domId} ({item.name})
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {(selectedElement.jsAction.type === "changeText" ||
                        selectedElement.jsAction.type === "copyText" ||
                        selectedElement.jsAction.type === "openUrl") && (
                        <label className="wb-field">
                          <span>
                            {selectedElement.jsAction.type === "copyText"
                              ? "Nội dung cần sao chép"
                              : selectedElement.jsAction.type === "openUrl"
                                ? "Địa chỉ URL (https://...)"
                                : "Nội dung chữ mới"}
                          </span>
                          <input
                            value={selectedElement.jsAction.newValue}
                            onChange={(e) => updateSelectedJs({ newValue: e.target.value })}
                            placeholder={
                              selectedElement.jsAction.type === "openUrl" ? "https://google.com" : undefined
                            }
                          />
                        </label>
                      )}

                      {selectedElement.jsAction.type === "changeBg" && (
                        <div className="wb-color-row">
                          <input
                            type="color"
                            value={selectedElement.jsAction.newValue.startsWith("#") ? selectedElement.jsAction.newValue : "#dbeafe"}
                            onChange={(e) => updateSelectedJs({ newValue: e.target.value })}
                          />
                          <input
                            value={selectedElement.jsAction.newValue}
                            onChange={(e) => updateSelectedJs({ newValue: e.target.value })}
                            placeholder="#dbeafe"
                          />
                        </div>
                      )}

                      {selectedElement.jsAction.type === "custom" && (
                        <label className="wb-field">
                          <span>Đoạn mã JS chạy khi click</span>
                          <textarea
                            rows={4}
                            className="wb-mono-input"
                            value={selectedElement.jsAction.customCode}
                            onChange={(e) => updateSelectedJs({ customCode: e.target.value })}
                            placeholder={`console.log("Clicked!");\ndocument.body.style.background = "#e0f2fe";`}
                          />
                        </label>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: LAYERS */}
            {rightTab === "layers" && (
              <div className="wb-panel-stack">
                {sortedLayers.length === 0 ? (
                  <p className="wb-panel-tip">Chưa có thành phần nào trên trang trắng.</p>
                ) : (
                  <div className="wb-layer-list">
                    {sortedLayers.map((el) => (
                      <div
                        key={el.id}
                        className={`wb-layer-row ${el.id === selectedId ? "active" : ""}`}
                        onClick={() => {
                          setSelectedId(el.id);
                          setRightTab("style");
                        }}
                      >
                        <div className="wb-layer-info">
                          <strong>{el.name}</strong>
                          <small>#{el.domId} · z:{el.zIndex}</small>
                        </div>
                        <div className="wb-layer-actions" onClick={(e) => e.stopPropagation()}>
                          <button type="button" title="Đưa lên trên" onClick={() => shiftLayer(el.id, 1)}>▲</button>
                          <button type="button" title="Đưa xuống dưới" onClick={() => shiftLayer(el.id, -1)}>▼</button>
                          <button
                            type="button"
                            title={el.visible ? "Ẩn" : "Hiện"}
                            onClick={() =>
                              commitElements((prev) =>
                                prev.map((item) => (item.id === el.id ? { ...item, visible: !item.visible } : item)),
                              )
                            }
                          >
                            {el.visible ? "👁" : "🚫"}
                          </button>
                          <button type="button" title="Xóa" onClick={() => deleteElementById(el.id)}>🗑</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Code Viewer & Export Modal (HTML / CSS / JS / Combined / Live Preview) */}
      {codeModalOpen && (
        <div
          className="export-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCodeModalOpen(false);
          }}
        >
          <section className="wb-code-modal" role="dialog" aria-modal="true" aria-labelledby="wb-code-title">
            <header className="wb-code-modal-head">
              <div>
                <span className="dashboard-eyebrow">XUẤT MÃ NGUỒN TỪ GIAO DIỆN KÉO THẢ</span>
                <h2 id="wb-code-title">Xem & Sao chép file HTML · CSS · JavaScript</h2>
                <p>Sao chép từng file về dự án của bạn (VS Code hoặc bài tập Code) để tiếp tục lập trình JavaScript.</p>
              </div>
              <button type="button" className="export-close" aria-label="Đóng" onClick={() => setCodeModalOpen(false)}>
                ✕
              </button>
            </header>

            <div className="wb-code-tabs" role="tablist">
              {(
                [
                  ["html", "📄 index.html"],
                  ["css", "🎨 style.css"],
                  ["js", "⚡ script.js"],
                  ["combined", "📦 Gộp 1 file (.html)"],
                  ["preview", "▶ Xem chạy thật"],
                ] as Array<[CodeModalTab, string]>
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={codeTab === tabKey}
                  className={codeTab === tabKey ? "active" : ""}
                  onClick={() => setCodeTab(tabKey)}
                >
                  {label}
                </button>
              ))}
            </div>

            {codeTab === "preview" ? (
              <iframe
                title="Xem trước mã nguồn đã sinh"
                className="wb-code-preview-iframe"
                sandbox="allow-scripts allow-modals"
                srcDoc={generatedFiles.combinedHtml}
              />
            ) : (
              <pre className="wb-code-pre">
                <code>{activeCodeContent}</code>
              </pre>
            )}

            <footer className="wb-code-modal-footer">
              <div className="wb-code-footer-left">
                <button
                  type="button"
                  className="code-secondary-button"
                  onClick={() => {
                    downloadTextFile("index.html", generatedFiles.html, "text/html;charset=utf-8");
                    downloadTextFile("style.css", generatedFiles.css, "text/css;charset=utf-8");
                    downloadTextFile("script.js", generatedFiles.js, "application/javascript;charset=utf-8");
                  }}
                >
                  ⬇ Tải đủ 3 file (HTML + CSS + JS)
                </button>
              </div>
              <div className="wb-code-footer-right">
                {codeTab !== "preview" && (
                  <>
                    <button
                      type="button"
                      className="code-secondary-button"
                      onClick={() => downloadTextFile(activeCodeFilename, activeCodeContent)}
                    >
                      ⬇ Tải {activeCodeFilename}
                    </button>
                    <button
                      type="button"
                      className="create-diagram-button"
                      onClick={() => void copyCode(codeTab, activeCodeContent)}
                    >
                      {copiedKey === codeTab ? "✓ Đã sao chép!" : `📋 Sao chép ${activeCodeFilename}`}
                    </button>
                  </>
                )}
              </div>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
