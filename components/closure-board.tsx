"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import AppTopbar from "@/components/app-topbar";
import BoxesLoader from "@/components/boxes-loader";
import { isActivityAdminEmail } from "@/lib/activity-types";
import { readJsonResponse } from "@/lib/read-json-response";
import {
  applySingleFDToSetText,
  createBlankFillState,
  createDefaultBoardState,
  enumerateSuperkeys,
  formatBoardAsPlainText,
  formatCommaList,
  formatCompact,
  nextBoardId,
  normalizeArrows,
  parseAttrTokens,
  parseFDs,
  parseSchemaAttributes,
  solveClosureProblem,
  type ClosureBlock,
  type ClosureBoardState,
  type SubsetClassification,
} from "@/lib/closure-solver";

type Account = { id: string; name: string | null; email: string | null; image?: string | null };
type SubsetFilter = "all" | SubsetClassification;

const STORAGE_KEY = "erd_closure_board_v4";
const LEGACY_STORAGE_KEYS = ["erd_closure_board_v3", "erd_closure_board_v2"];

function formatTargetDisplay(targetSet: string): string {
  const trimmed = targetSet.trim();
  if (!trimmed) return "…";
  return trimmed.includes(",") || trimmed.length > 1 ? `(${trimmed})` : trimmed;
}

function inferClassification(
  explicit: SubsetClassification | undefined,
  equalsR?: "equal" | "not_equal",
  conclusion?: string,
): SubsetClassification | undefined {
  if (explicit) return explicit;
  if (conclusion) {
    const low = conclusion.toLowerCase();
    if (low.includes("khóa ứng viên")) return "candidate";
    if (low.includes("không tối thiểu")) return "non_minimal";
    if (low.includes("không phải siêu khóa")) return "not_superkey";
  }
  if (equalsR === "not_equal") return "not_superkey";
  return undefined;
}

function classificationBadge(cls?: SubsetClassification) {
  if (cls === "candidate") return { label: "✓ Khóa ứng viên", tone: "candidate" as const };
  if (cls === "non_minimal") return { label: "⚠ Không tối thiểu", tone: "non-minimal" as const };
  if (cls === "not_superkey") return { label: "✕ Không phải siêu khóa", tone: "not-superkey" as const };
  return null;
}

const PRESET_EXAMPLES: { label: string; schemaAttrs: string; fdsText: string; requirement: string }[] = [
  {
    label: "Ví dụ 1: R(A, B, C) — 1 khóa ứng viên",
    schemaAttrs: "A, B, C",
    fdsText: "A→B, B→C",
    requirement: "Tìm tất cả khóa ứng viên và siêu khóa.",
  },
  {
    label: "Ví dụ 2: R(A, B, C, D) — Nhiều khóa ứng viên",
    schemaAttrs: "A, B, C, D",
    fdsText: "A→B, B→C, C→A",
    requirement: "Tìm tất cả khóa ứng viên và siêu khóa.",
  },
  {
    label: "Ví dụ 3: R(A, B, C, D, E) — Khóa ghép",
    schemaAttrs: "A, B, C, D, E",
    fdsText: "AB→C, C→D, D→E",
    requirement: "Tìm tất cả khóa ứng viên và siêu khóa.",
  },
];

function reindexRows<T extends { step: number }>(rows: T[]): T[] {
  return rows.map((row, index) => ({ ...row, step: index }));
}

export default function ClosureBoard() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [board, setBoard] = useState<ClosureBoardState>(() => createDefaultBoardState());
  const [hydrated, setHydrated] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeClosureBlockId, setActiveClosureBlockId] = useState<string | null>(null);
  const [minimalityFilter, setMinimalityFilter] = useState<SubsetFilter>("all");
  const [quickLhs, setQuickLhs] = useState("");
  const [quickRhs, setQuickRhs] = useState("");
  const fdsInputRef = useRef<HTMLInputElement | null>(null);
  const quickLhsRef = useRef<HTMLInputElement | null>(null);
  const quickRhsRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ClosureBoardState;
        if (parsed && Array.isArray(parsed.closureBlocks) && Array.isArray(parsed.minimalityRows)) {
          setBoard(parsed);
        }
      } else {
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
          const legacy = window.localStorage.getItem(legacyKey);
          if (!legacy) continue;
          const parsed = JSON.parse(legacy) as ClosureBoardState;
          if (parsed?.schemaAttrs?.trim()) {
            setBoard(
              solveClosureProblem(parsed.schemaAttrs, parsed.fdsText ?? "", parsed.requirement ?? "", {
                keepRawInputs: true,
              }),
            );
            break;
          }
        }
      }
    } catch {
      // Ignore invalid local draft
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
    } catch {
      // Ignore storage quota errors
    }
  }, [board, hydrated]);

  useEffect(() => {
    let active = true;
    const loadAccount = async () => {
      try {
        const response = await fetch("/api/account", { cache: "no-store" });
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        const result = await readJsonResponse<{ user?: Account }>(response);
        if (active && result.user) setAccount(result.user);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadAccount();
    return () => {
      active = false;
    };
  }, [router]);

  const schemaAttrs = useMemo(() => parseSchemaAttributes(board.schemaAttrs), [board.schemaAttrs]);
  const parsedFDs = useMemo(() => parseFDs(board.fdsText, schemaAttrs), [board.fdsText, schemaAttrs]);

  const updateField = <K extends keyof ClosureBoardState>(key: K, value: ClosureBoardState[K]) => {
    setBoard((prev) => ({ ...prev, [key]: value }));
  };

  const updateProblemAndSolve = (nextSchema: string, nextFds: string) => {
    setBoard((prev) =>
      solveClosureProblem(nextSchema, nextFds, prev.requirement, {
        keepRawInputs: true,
      }),
    );
  };

  const handleAutoSolve = () => {
    setBoard((prev) =>
      solveClosureProblem(prev.schemaAttrs, prev.fdsText, prev.requirement, {
        keepRawInputs: false,
      }),
    );
  };

  const insertIntoFdsAtCursor = (snippet: string) => {
    const input = fdsInputRef.current;
    const current = board.fdsText;
    const start = input?.selectionStart ?? current.length;
    const end = input?.selectionEnd ?? current.length;
    const before = current.slice(0, start);
    const after = current.slice(end);
    if (snippet === "→" && before.endsWith("→")) {
      input?.focus();
      return;
    }
    const nextFds = `${before}${snippet}${after}`;
    const nextCaret = before.length + snippet.length;
    updateProblemAndSolve(board.schemaAttrs, nextFds);
    window.requestAnimationFrame(() => {
      if (fdsInputRef.current) {
        fdsInputRef.current.focus();
        fdsInputRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleAddQuickFd = () => {
    const lhs = quickLhs.replace(/[→>-]/g, "").trim();
    const rhs = quickRhs.replace(/[→>-]/g, "").trim();
    if (!lhs) {
      quickLhsRef.current?.focus();
      return;
    }
    if (!rhs) {
      quickRhsRef.current?.focus();
      return;
    }
    const entry = `${lhs}→${rhs}`;
    const trimmedCurrent = board.fdsText.trim().replace(/[,;\s]+$/, "");
    const nextFds = trimmedCurrent ? `${trimmedCurrent}, ${entry}` : entry;
    updateProblemAndSolve(board.schemaAttrs, nextFds);
    setQuickLhs("");
    setQuickRhs("");
    window.requestAnimationFrame(() => {
      quickLhsRef.current?.focus();
    });
  };

  const handleRemoveParsedFd = (indexToRemove: number) => {
    const remaining = parsedFDs
      .filter((_, idx) => idx !== indexToRemove)
      .map((fd) => fd.raw.replace(/\s*→\s*/, "→"))
      .join(", ");
    updateProblemAndSolve(board.schemaAttrs, remaining);
  };

  const handleFillStep1FromF = () => {
    const rhsSet = new Set<string>();
    for (const fd of parsedFDs) {
      for (const attr of fd.rhs) rhsSet.add(attr);
    }
    const rhs = schemaAttrs.filter((attr) => rhsSet.has(attr));
    const notRhs = schemaAttrs.filter((attr) => !rhsSet.has(attr));
    const rhsText = rhs.length > 0 ? formatCommaList(rhs) : "∅";
    const reqText = notRhs.length > 0 ? formatCommaList(notRhs) : "∅";
    const reqCompact = notRhs.length > 0 ? formatCompact(notRhs, schemaAttrs) : "∅";

    setBoard((prev) => ({
      ...prev,
      rhsAttrs: rhsText,
      notRhsAttrs: reqText,
      requiredAttrs: reqCompact,
    }));
  };

  const handleAutoSuperkeys = () => {
    const candidateStrings = board.minimalityRows
      .filter((row) => row.conclusion.toLowerCase().includes("khóa ứng viên"))
      .map((row) => row.candidateSet)
      .filter(Boolean);

    const fallbackKeys = candidateStrings.length > 0
      ? candidateStrings
      : board.candidateKeysConclusion
          .split(/[,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);

    const keySets = fallbackKeys
      .map((k) => parseAttrTokens(k, schemaAttrs))
      .filter((tokens) => tokens.length > 0);

    if (schemaAttrs.length === 0 || keySets.length === 0) return;

    const { superkeys, totalCount } = enumerateSuperkeys(schemaAttrs, keySets);
    setBoard((prev) => ({
      ...prev,
      superkeys: superkeys.length > 0 ? superkeys : [""],
      candidateKeysConclusion: fallbackKeys.join(", "),
      superkeyCount: totalCount >= 0 ? String(totalCount) : prev.superkeyCount,
    }));
  };

  const updateBlock = (blockId: string, updater: (block: ClosureBlock) => ClosureBlock) => {
    setBoard((prev) => ({
      ...prev,
      closureBlocks: prev.closureBlocks.map((block) => (block.id === blockId ? updater(block) : block)),
    }));
  };

  const addStepRow = (blockId: string, fdOverride?: string) => {
    updateBlock(blockId, (block) => {
      const lastRow = block.rows[block.rows.length - 1];
      const nextStep = block.rows.length;
      const seedText = lastRow?.resultSet || (block.targetSet ? `{${block.targetSet}}` : "");
      const nextResult = fdOverride
        ? applySingleFDToSetText(seedText, fdOverride, schemaAttrs)
        : lastRow?.resultSet ?? "";

      const nextRows = [
        ...block.rows,
        {
          id: nextBoardId("step"),
          step: nextStep,
          fdApplied: fdOverride ?? "",
          resultSet: nextResult,
        },
      ];

      const closureTokens = parseAttrTokens(nextResult, schemaAttrs);
      const allCovered =
        schemaAttrs.length > 0 && schemaAttrs.every((attr) => closureTokens.includes(attr));

      return {
        ...block,
        rows: nextRows,
        closureResult: fdOverride ? nextResult : block.closureResult,
        equalsR: fdOverride ? (allCovered ? "equal" : "not_equal") : block.equalsR,
        explanation: fdOverride
          ? allCovered
            ? "Do bao đóng chứa toàn bộ thuộc tính của R nên tập đang xét là một siêu khóa."
            : "Do bao đóng chưa chứa toàn bộ thuộc tính của R nên tập đang xét chưa phải là siêu khóa."
          : block.explanation,
      };
    });
  };

  const removeStepRow = (blockId: string, rowId: string) => {
    updateBlock(blockId, (block) => {
      if (block.rows.length <= 1) return block;
      return {
        ...block,
        rows: reindexRows(block.rows.filter((row) => row.id !== rowId)),
      };
    });
  };

  const addClosureBlock = () => {
    const newId = nextBoardId("block");
    setActiveClosureBlockId(newId);
    setBoard((prev) => ({
      ...prev,
      closureBlocks: [
        ...prev.closureBlocks,
        {
          id: newId,
          targetSet: "",
          rows: [{ id: nextBoardId("step"), step: 0, fdApplied: "Ban đầu", resultSet: "" }],
          closureResult: "",
          equalsR: "equal",
          explanation:
            "Do bao đóng chứa toàn bộ thuộc tính của R nên tập đang xét là một siêu khóa.",
        },
      ],
    }));
  };

  const removeClosureBlock = (blockId: string) => {
    setBoard((prev) => {
      if (prev.closureBlocks.length <= 1) return prev;
      return {
        ...prev,
        closureBlocks: prev.closureBlocks.filter((b) => b.id !== blockId),
      };
    });
  };

  const addMinimalityRow = () => {
    setBoard((prev) => ({
      ...prev,
      minimalityRows: [
        ...prev.minimalityRows,
        {
          id: nextBoardId("min"),
          candidateSet: "",
          closureNote: "",
          conclusion: "",
        },
      ],
    }));
  };

  const removeMinimalityRow = (rowId: string) => {
    setBoard((prev) => {
      if (prev.minimalityRows.length <= 1) return prev;
      return {
        ...prev,
        minimalityRows: prev.minimalityRows.filter((row) => row.id !== rowId),
      };
    });
  };

  const addSuperkeyCell = () => {
    setBoard((prev) => {
      const next = [...prev.superkeys, ""];
      return {
        ...prev,
        superkeys: next,
        superkeyCount: String(next.filter((s) => s.trim().length > 0).length || next.length),
      };
    });
  };

  const updateSuperkeyCell = (index: number, value: string) => {
    setBoard((prev) => {
      const next = prev.superkeys.map((item, idx) => (idx === index ? value : item));
      return {
        ...prev,
        superkeys: next,
        superkeyCount: String(next.filter((s) => s.trim().length > 0).length),
      };
    });
  };

  const removeSuperkeyCell = (index: number) => {
    setBoard((prev) => {
      if (prev.superkeys.length <= 1) return prev;
      const next = prev.superkeys.filter((_, idx) => idx !== index);
      return {
        ...prev,
        superkeys: next,
        superkeyCount: String(next.filter((s) => s.trim().length > 0).length),
      };
    });
  };

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(formatBoardAsPlainText(board));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const activeClosureBlock = useMemo(() => {
    if (board.closureBlocks.length === 0) return null;
    return (
      board.closureBlocks.find((block) => block.id === activeClosureBlockId) ??
      board.closureBlocks[board.closureBlocks.length - 1]
    );
  }, [board.closureBlocks, activeClosureBlockId]);

  const minimalityStats = useMemo(() => {
    let candidate = 0;
    let nonMinimal = 0;
    let notSuperkey = 0;
    for (const row of board.minimalityRows) {
      const cls = inferClassification(row.classification, undefined, row.conclusion);
      if (cls === "candidate") candidate += 1;
      else if (cls === "non_minimal") nonMinimal += 1;
      else if (cls === "not_superkey") notSuperkey += 1;
    }
    return { total: board.minimalityRows.length, candidate, nonMinimal, notSuperkey };
  }, [board.minimalityRows]);

  const visibleMinimalityRows = useMemo(() => {
    if (minimalityFilter === "all") return board.minimalityRows;
    return board.minimalityRows.filter(
      (row) => inferClassification(row.classification, undefined, row.conclusion) === minimalityFilter,
    );
  }, [board.minimalityRows, minimalityFilter]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <BoxesLoader />
        <p>Đang tải bảng giải bài tập…</p>
      </div>
    );
  }

  return (
    <main className={`closure-page ${presentationMode ? "is-presenting" : ""}`}>
      <AppTopbar
        active="closure"
        account={account}
        showActivity={isActivityAdminEmail(account?.email)}
        onAvatarUpdated={(image) => setAccount((prev) => (prev ? { ...prev, image } : prev))}
      />

      <section className="closure-content">
        <div className="closure-heading">
          <div>
            <span className="dashboard-eyebrow">PHƯƠNG PHÁP BAO ĐÓNG · TỰ ĐỘNG GIẢI ĐẦY ĐỦ</span>
            <h1>Bảng giải bài tập tìm khóa &amp; siêu khóa</h1>
            <p>Chỉ cần nhập lược đồ quan hệ R và tập phụ thuộc hàm F — hệ thống tự động tính bao đóng trong 1 bảng duy nhất, kiểm tra tính tối thiểu đầy đủ mọi tập con (kể cả tập không phải siêu khóa) và liệt kê tất cả siêu khóa.</p>
          </div>
          <div className="closure-toolbar">
            <select
              className="closure-preset-select"
              aria-label="Chọn bài tập mẫu"
              value=""
              onChange={(event) => {
                const chosen = PRESET_EXAMPLES[Number(event.target.value)];
                if (!chosen) return;
                setMinimalityFilter("all");
                setActiveClosureBlockId(null);
                setBoard(solveClosureProblem(chosen.schemaAttrs, chosen.fdsText, chosen.requirement));
              }}
            >
              <option value="" disabled>📚 Chọn ví dụ mẫu…</option>
              {PRESET_EXAMPLES.map((preset, idx) => (
                <option key={preset.label} value={idx}>{preset.label}</option>
              ))}
            </select>
            <button type="button" className="closure-btn closure-btn-primary" onClick={handleAutoSolve} title="Chuẩn hóa định dạng và giải lại toàn bộ 4 bước từ R và F">
              ⚡ Chuẩn hóa &amp; giải lại
            </button>
            <button
              type="button"
              className="closure-btn"
              onClick={() => setBoard((prev) => createBlankFillState(prev))}
              title="Xóa phần bài giải để giảng từng bước, giữ nguyên R, F và tựa đề"
            >
              🧹 Xóa phần giải (giữ R, F)
            </button>
            <button
              type="button"
              className="closure-btn"
              onClick={() => {
                setMinimalityFilter("all");
                setActiveClosureBlockId(null);
                setBoard(createDefaultBoardState());
              }}
              title="Đặt lại toàn bộ về trang trống chỉ có tựa đề và khung cố định"
            >
              ↺ Trang trống
            </button>
            <button
              type="button"
              className={`closure-btn ${presentationMode ? "active" : ""}`}
              onClick={() => setPresentationMode((v) => !v)}
              title="Ẩn các nút phụ để trình chiếu gọn đẹp"
            >
              {presentationMode ? "✏️ Hiện nút sửa" : "📽️ Trình chiếu"}
            </button>
            <button type="button" className="closure-btn" onClick={() => void handleCopyPlainText()}>
              {copied ? "✓ Đã sao chép" : "📋 Sao chép bài"}
            </button>
          </div>
        </div>

        <article className="closure-sheet">
          {/* ĐỀ BÀI */}
          <section className="closure-problem-box">
            <div className="closure-auto-banner">
              <span className="closure-auto-pill">✨ Tự động giải ngay khi nhập R và F</span>
              {schemaAttrs.length > 0 && (
                <span className="closure-auto-meta">
                  {schemaAttrs.length} thuộc tính · {parsedFDs.length} phụ thuộc hàm
                </span>
              )}
            </div>
            <div className="closure-problem-line">
              <span>Cho lược đồ quan hệ</span>
              <span className="math-wrap">
                <strong>R(</strong>
                <input
                  className="closure-inline-input closure-input-schema"
                  aria-label="Tập thuộc tính của lược đồ R"
                  value={board.schemaAttrs}
                  onChange={(e) => updateProblemAndSolve(e.target.value, board.fdsText)}
                  placeholder="A, B, C, D..."
                />
                <strong>)</strong>
              </span>
              <span>với tập phụ thuộc hàm:</span>
            </div>

            <div className="closure-problem-line">
              <span className="math-wrap">
                <strong>F = {"{"}</strong>
                <input
                  ref={fdsInputRef}
                  className="closure-inline-input closure-input-fds"
                  aria-label="Tập phụ thuộc hàm F"
                  value={board.fdsText}
                  onChange={(e) => updateProblemAndSolve(board.schemaAttrs, normalizeArrows(e.target.value))}
                  placeholder="A→B, B→C (gõ > hoặc -> để ra →)"
                />
                <strong>{"}"}</strong>
              </span>
              {!presentationMode && (
                <div className="closure-fd-quick-keys">
                  <button
                    type="button"
                    className="closure-arrow-key"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertIntoFdsAtCursor("→")}
                    title="Chèn nhanh mũi tên → tại vị trí con trỏ (hoặc gõ > / ->)"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className="closure-arrow-key is-sep"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertIntoFdsAtCursor(", ")}
                    title="Chèn dấu phẩy ngăn cách phụ thuộc hàm tiếp theo"
                  >
                    ,
                  </button>
                </div>
              )}
            </div>

            {!presentationMode && (
              <div className="closure-fd-builder" aria-label="Nhập nhanh từng phụ thuộc hàm">
                <span className="closure-fd-builder-label">Nhập nhanh PTH:</span>
                <div className="closure-fd-builder-inputs">
                  <input
                    ref={quickLhsRef}
                    className="closure-inline-input closure-fd-side-input"
                    aria-label="Vế trái phụ thuộc hàm"
                    value={quickLhs}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (/[→>]/.test(raw) || raw.includes("->")) {
                        const [leftPart, rightPart = ""] = normalizeArrows(raw).split("→");
                        setQuickLhs(leftPart.trim());
                        if (rightPart.trim()) setQuickRhs((prev) => `${prev}${rightPart.trim()}`);
                        quickRhsRef.current?.focus();
                        return;
                      }
                      setQuickLhs(raw);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ">") {
                        e.preventDefault();
                        quickRhsRef.current?.focus();
                      }
                    }}
                    placeholder="Vế trái (VD: AB)"
                  />
                  <span className="closure-fd-fixed-arrow" aria-hidden="true">→</span>
                  <input
                    ref={quickRhsRef}
                    className="closure-inline-input closure-fd-side-input"
                    aria-label="Vế phải phụ thuộc hàm"
                    value={quickRhs}
                    onChange={(e) => setQuickRhs(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddQuickFd();
                      }
                    }}
                    placeholder="Vế phải (VD: C)"
                  />
                  <button
                    type="button"
                    className="closure-step-helper closure-fd-add-btn"
                    onClick={handleAddQuickFd}
                  >
                    ＋ Thêm
                  </button>
                </div>

                {parsedFDs.length > 0 && (
                  <div className="closure-fd-chips-list" aria-label="Các phụ thuộc hàm đã nhập">
                    {parsedFDs.map((fd, idx) => (
                      <span className="closure-fd-tag" key={`${fd.raw}-${idx}`}>
                        <span>{fd.raw}</span>
                        <button
                          type="button"
                          aria-label={`Xóa phụ thuộc hàm ${fd.raw}`}
                          title="Xóa phụ thuộc hàm này"
                          onClick={() => handleRemoveParsedFd(idx)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="closure-problem-line">
              <strong>Yêu cầu:</strong>
              <input
                className="closure-inline-input closure-input-wide"
                aria-label="Yêu cầu bài tập"
                value={board.requirement}
                onChange={(e) => updateField("requirement", e.target.value)}
                placeholder="Tìm tất cả khóa ứng viên và siêu khóa."
              />
            </div>
          </section>

          {/* BƯỚC 1 */}
          <section className="closure-step">
            <div className="closure-step-header">
              <h2>Bước 1. Xác định thuộc tính bắt buộc</h2>
              {!presentationMode && (
                <button type="button" className="closure-step-helper" onClick={handleFillStep1FromF}>
                  ⚡ Điền từ F
                </button>
              )}
            </div>
            <div className="closure-step1-lines">
              <p>
                <span>Các thuộc tính xuất hiện ở vế phải:</span>
                <input
                  className="closure-inline-input closure-input-attrs"
                  aria-label="Các thuộc tính xuất hiện ở vế phải"
                  value={board.rhsAttrs}
                  onChange={(e) => updateField("rhsAttrs", e.target.value)}
                  placeholder=""
                />
                <span>.</span>
              </p>
              <p>
                <span>Các thuộc tính không xuất hiện ở vế phải:</span>
                <input
                  className="closure-inline-input closure-input-attrs"
                  aria-label="Các thuộc tính không xuất hiện ở vế phải"
                  value={board.notRhsAttrs}
                  onChange={(e) => updateField("notRhsAttrs", e.target.value)}
                  placeholder=""
                />
                <span>.</span>
              </p>
              <p className="closure-highlight-line">
                <span>Vì vậy, mọi khóa ứng viên đều phải chứa:</span>
                <input
                  className="closure-inline-input closure-input-attrs closure-input-strong"
                  aria-label="Thuộc tính bắt buộc phải chứa"
                  value={board.requiredAttrs}
                  onChange={(e) => updateField("requiredAttrs", e.target.value)}
                  placeholder=""
                />
                <span>.</span>
              </p>
            </div>
          </section>

          {/* BƯỚC 2 */}
          <section className="closure-step">
            <div className="closure-step-header">
              <h2>
                Bước 2. Tính bao đóng
                {board.closureBlocks.length > 1 ? ` (${board.closureBlocks.length} tập trong 1 bảng)` : ""}
              </h2>
              {!presentationMode && (
                <div className="closure-step-actions">
                  <button type="button" className="closure-step-helper" onClick={addClosureBlock}>
                    ＋ Thêm tập cần tính
                  </button>
                </div>
              )}
            </div>

            {!presentationMode && parsedFDs.length > 0 && activeClosureBlock && (
              <div className="closure-quick-fds">
                <span className="quick-fds-label">
                  Áp dụng nhanh lần tiếp theo
                  {board.closureBlocks.length > 1 && activeClosureBlock.targetSet
                    ? ` cho ${formatTargetDisplay(activeClosureBlock.targetSet)}⁺`
                    : ""}
                  :
                </span>
                {parsedFDs.map((fd) => (
                  <button
                    key={`quick-${activeClosureBlock.id}-${fd.raw}`}
                    type="button"
                    className="closure-mini-chip"
                    onClick={() => addStepRow(activeClosureBlock.id, fd.raw)}
                    title={`Thêm lần áp dụng ${fd.raw} và tự hợp vào tập thuộc tính`}
                  >
                    ＋ {fd.raw}
                  </button>
                ))}
              </div>
            )}

            {board.closureBlocks.length <= 1 ? (
              (() => {
                const block = board.closureBlocks[0];
                if (!block) return null;
                const targetDisplay = formatTargetDisplay(block.targetSet);
                const blockCls = inferClassification(block.classification, block.equalsR);
                const badge = classificationBadge(blockCls);

                return (
                  <div className="closure-block">
                    <div className="closure-table-wrap">
                      <table className="closure-table">
                        <thead>
                          <tr>
                            <th style={{ width: 76 }}>Lần</th>
                            <th style={{ width: "36%" }}>Phụ thuộc hàm áp dụng</th>
                            <th>Tập thuộc tính sau khi áp dụng</th>
                            {!presentationMode && <th style={{ width: 46 }} aria-label="Thao tác" />}
                          </tr>
                        </thead>
                        <tbody>
                          {block.rows.map((row) => (
                            <tr key={row.id}>
                              <td className="closure-cell-step">
                                <input
                                  className="closure-table-input closure-input-center"
                                  aria-label={`Lần thứ ${row.step}`}
                                  value={String(row.step)}
                                  onChange={(e) => {
                                    const num = Number.parseInt(e.target.value, 10);
                                    updateBlock(block.id, (b) => ({
                                      ...b,
                                      rows: b.rows.map((r) =>
                                        r.id === row.id ? { ...r, step: Number.isNaN(num) ? 0 : num } : r,
                                      ),
                                    }));
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  className="closure-table-input"
                                  aria-label={`Phụ thuộc hàm áp dụng lần ${row.step}`}
                                  value={row.fdApplied}
                                  placeholder={row.step === 0 ? "Ban đầu" : ""}
                                  onChange={(e) => {
                                    const val = normalizeArrows(e.target.value);
                                    updateBlock(block.id, (b) => ({
                                      ...b,
                                      rows: b.rows.map((r) => (r.id === row.id ? { ...r, fdApplied: val } : r)),
                                    }));
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                      e.preventDefault();
                                      addStepRow(block.id);
                                    }
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  className="closure-table-input closure-input-mono"
                                  aria-label={`Tập thuộc tính sau lần ${row.step}`}
                                  value={row.resultSet}
                                  placeholder="{...}"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlock(block.id, (b) => ({
                                      ...b,
                                      rows: b.rows.map((r) => (r.id === row.id ? { ...r, resultSet: val } : r)),
                                    }));
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                      e.preventDefault();
                                      addStepRow(block.id);
                                    }
                                  }}
                                />
                              </td>
                              {!presentationMode && (
                                <td className="closure-cell-actions">
                                  <button
                                    type="button"
                                    className="closure-row-remove"
                                    disabled={block.rows.length <= 1}
                                    title="Xóa lần này"
                                    onClick={() => removeStepRow(block.id, row.id)}
                                  >
                                    ×
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {!presentationMode && (
                      <div className="closure-table-footer">
                        <button type="button" className="closure-add-row-btn" onClick={() => addStepRow(block.id)}>
                          ＋ Thêm lần
                        </button>
                      </div>
                    )}

                    <div className="closure-step2-conclusion">
                      <p className="closure-formula-line">
                        <span className="math-wrap">
                          <input
                            className="closure-inline-input closure-input-target"
                            aria-label="Tập thuộc tính lấy bao đóng"
                            value={block.targetSet}
                            placeholder=""
                            onChange={(e) =>
                              updateBlock(block.id, (b) => ({ ...b, targetSet: e.target.value }))
                            }
                            title={`Hiển thị: ${targetDisplay}⁺`}
                          />
                          <strong>⁺ =</strong>
                        </span>
                        <input
                          className="closure-inline-input closure-input-attrs closure-input-mono"
                          aria-label="Kết quả bao đóng"
                          value={block.closureResult}
                          placeholder="{...}"
                          onChange={(e) =>
                            updateBlock(block.id, (b) => ({ ...b, closureResult: e.target.value }))
                          }
                        />
                        {presentationMode ? (
                          <strong>{block.equalsR === "equal" ? "= R." : "≠ R."}</strong>
                        ) : (
                          <button
                            type="button"
                            className={`closure-eq-toggle ${block.equalsR === "equal" ? "is-eq" : "is-neq"}`}
                            onClick={() =>
                              updateBlock(block.id, (b) => {
                                const nextEq = b.equalsR === "equal" ? "not_equal" : "equal";
                                return {
                                  ...b,
                                  equalsR: nextEq,
                                  explanation:
                                    nextEq === "equal"
                                      ? "Do bao đóng chứa toàn bộ thuộc tính của R nên tập đang xét là một siêu khóa."
                                      : "Do bao đóng chưa chứa toàn bộ thuộc tính của R nên tập đang xét chưa phải là siêu khóa.",
                                };
                              })
                            }
                            title="Bấm để đổi giữa = R và ≠ R"
                          >
                            {block.equalsR === "equal" ? "= R" : "≠ R"}
                          </button>
                        )}
                        {badge && (
                          <span className={`closure-class-badge is-${badge.tone}`}>{badge.label}</span>
                        )}
                      </p>

                      <input
                        className="closure-explanation-input"
                        aria-label="Nhận xét bao đóng"
                        value={block.explanation}
                        onChange={(e) =>
                          updateBlock(block.id, (b) => ({ ...b, explanation: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="closure-block">
                <div className="closure-table-wrap">
                  <table className="closure-table closure-unified-table">
                    <thead>
                      <tr>
                        <th style={{ width: 122 }}>Tập xét</th>
                        <th style={{ width: 64 }}>Lần</th>
                        <th style={{ width: "28%" }}>Phụ thuộc hàm áp dụng</th>
                        <th>Tập thuộc tính sau khi áp dụng</th>
                        <th style={{ width: "23%" }}>Kết quả</th>
                        {!presentationMode && <th style={{ width: 42 }} aria-label="Thao tác" />}
                      </tr>
                    </thead>
                    <tbody>
                      {board.closureBlocks.map((block, blockIdx) => {
                        const targetDisplay = formatTargetDisplay(block.targetSet);
                        const blockCls = inferClassification(block.classification, block.equalsR);
                        const badge = classificationBadge(blockCls);
                        const isActiveGroup = activeClosureBlock?.id === block.id;

                        return (
                          <Fragment key={block.id}>
                            {block.rows.map((row, rowIdx) => (
                              <tr
                                key={row.id}
                                className={[
                                  rowIdx === 0 && blockIdx > 0 ? "closure-group-start" : "",
                                  isActiveGroup && !presentationMode ? "is-active-group" : "",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                                onFocusCapture={() => setActiveClosureBlockId(block.id)}
                                onClick={() => setActiveClosureBlockId(block.id)}
                              >
                                {rowIdx === 0 && (
                                  <td
                                    rowSpan={block.rows.length}
                                    className={`closure-target-cell ${badge ? `is-${badge.tone}` : ""}`}
                                  >
                                    <div className="closure-target-head">
                                      <input
                                        className="closure-table-input closure-target-input"
                                        aria-label="Tập thuộc tính lấy bao đóng"
                                        value={block.targetSet}
                                        placeholder="…"
                                        title={`Bao đóng ${targetDisplay}⁺`}
                                        onChange={(e) =>
                                          updateBlock(block.id, (b) => ({
                                            ...b,
                                            targetSet: e.target.value,
                                          }))
                                        }
                                      />
                                      <span className="closure-target-sup">⁺</span>
                                    </div>
                                    {!presentationMode && (
                                      <div className="closure-cell-mini-actions">
                                        <button
                                          type="button"
                                          className="closure-mini-btn"
                                          onClick={() => {
                                            setActiveClosureBlockId(block.id);
                                            addStepRow(block.id);
                                          }}
                                          title="Thêm lần áp dụng cho tập này"
                                        >
                                          ＋ Lần
                                        </button>
                                        <button
                                          type="button"
                                          className="closure-mini-btn is-danger"
                                          onClick={() => removeClosureBlock(block.id)}
                                          title="Xóa tập này"
                                        >
                                          ×
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                )}
                                <td className="closure-cell-step">
                                  <input
                                    className="closure-table-input closure-input-center"
                                    aria-label={`Lần thứ ${row.step}`}
                                    value={String(row.step)}
                                    onChange={(e) => {
                                      const num = Number.parseInt(e.target.value, 10);
                                      updateBlock(block.id, (b) => ({
                                        ...b,
                                        rows: b.rows.map((r) =>
                                          r.id === row.id ? { ...r, step: Number.isNaN(num) ? 0 : num } : r,
                                        ),
                                      }));
                                    }}
                                  />
                                </td>
                                <td>
                                  <input
                                    className="closure-table-input"
                                    aria-label={`Phụ thuộc hàm áp dụng lần ${row.step}`}
                                    value={row.fdApplied}
                                    placeholder={row.step === 0 ? "Ban đầu" : ""}
                                    onChange={(e) => {
                                      const val = normalizeArrows(e.target.value);
                                      updateBlock(block.id, (b) => ({
                                        ...b,
                                        rows: b.rows.map((r) =>
                                          r.id === row.id ? { ...r, fdApplied: val } : r,
                                        ),
                                      }));
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        addStepRow(block.id);
                                      }
                                    }}
                                  />
                                </td>
                                <td>
                                  <input
                                    className="closure-table-input closure-input-mono"
                                    aria-label={`Tập thuộc tính sau lần ${row.step}`}
                                    value={row.resultSet}
                                    placeholder="{...}"
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateBlock(block.id, (b) => ({
                                        ...b,
                                        rows: b.rows.map((r) =>
                                          r.id === row.id ? { ...r, resultSet: val } : r,
                                        ),
                                      }));
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        addStepRow(block.id);
                                      }
                                    }}
                                  />
                                </td>
                                {rowIdx === 0 && (
                                  <td
                                    rowSpan={block.rows.length}
                                    className={`closure-result-cell ${badge ? `is-${badge.tone}` : ""} ${presentationMode ? "is-last-col" : ""}`}
                                  >
                                    <div className="closure-result-top">
                                      <input
                                        className="closure-table-input closure-input-mono closure-result-input"
                                        aria-label={`Kết quả bao đóng của ${targetDisplay}`}
                                        value={block.closureResult}
                                        placeholder="{...}"
                                        onChange={(e) =>
                                          updateBlock(block.id, (b) => ({
                                            ...b,
                                            closureResult: e.target.value,
                                          }))
                                        }
                                      />
                                      {presentationMode ? (
                                        <strong className="closure-result-eq">
                                          {block.equalsR === "equal" ? "= R" : "≠ R"}
                                        </strong>
                                      ) : (
                                        <button
                                          type="button"
                                          className={`closure-eq-toggle is-compact ${block.equalsR === "equal" ? "is-eq" : "is-neq"}`}
                                          onClick={() =>
                                            updateBlock(block.id, (b) => {
                                              const nextEq =
                                                b.equalsR === "equal" ? "not_equal" : "equal";
                                              return {
                                                ...b,
                                                equalsR: nextEq,
                                                explanation:
                                                  nextEq === "equal"
                                                    ? "Do bao đóng chứa toàn bộ thuộc tính của R nên tập đang xét là một siêu khóa."
                                                    : "Do bao đóng chưa chứa toàn bộ thuộc tính của R nên tập đang xét chưa phải là siêu khóa.",
                                              };
                                            })
                                          }
                                          title="Bấm để đổi giữa = R và ≠ R"
                                        >
                                          {block.equalsR === "equal" ? "= R" : "≠ R"}
                                        </button>
                                      )}
                                    </div>
                                    {badge && (
                                      <span className={`closure-class-badge is-${badge.tone}`}>
                                        {badge.label}
                                      </span>
                                    )}
                                  </td>
                                )}
                                {!presentationMode && (
                                  <td className="closure-cell-actions is-last-col">
                                    <button
                                      type="button"
                                      className="closure-row-remove"
                                      disabled={block.rows.length <= 1}
                                      title="Xóa lần này"
                                      onClick={() => removeStepRow(block.id, row.id)}
                                    >
                                      ×
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="closure-step2-conclusion">
                  <div className="closure-conclusions-list">
                    {board.closureBlocks.map((block) => {
                      const targetDisplay = formatTargetDisplay(block.targetSet);
                      return (
                        <div className="closure-conclusion-item" key={`summary-${block.id}`}>
                          <span className="closure-conclusion-formula">
                            <strong>{targetDisplay}⁺ =</strong> {block.closureResult || "{…}"}{" "}
                            <strong className={block.equalsR === "equal" ? "is-eq-text" : "is-neq-text"}>
                              {block.equalsR === "equal" ? "= R" : "≠ R"}
                            </strong>
                            <span>:</span>
                          </span>
                          <input
                            className="closure-explanation-input"
                            aria-label={`Nhận xét bao đóng của ${targetDisplay}`}
                            value={block.explanation}
                            onChange={(e) =>
                              updateBlock(block.id, (b) => ({ ...b, explanation: e.target.value }))
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* BƯỚC 3 */}
          <section className="closure-step">
            <div className="closure-step-header">
              <h2>Bước 3. Kiểm tra tính tối thiểu ({board.minimalityRows.length} tập)</h2>
            </div>

            {board.minimalityRows.length > 1 && (
              <div className="closure-filter-row" role="tablist" aria-label="Lọc bảng kiểm tra tính tối thiểu">
                <button
                  type="button"
                  className={`picker-chip-btn ${minimalityFilter === "all" ? "is-active-chip" : ""}`}
                  onClick={() => setMinimalityFilter("all")}
                >
                  Tất cả ({minimalityStats.total})
                </button>
                {minimalityStats.candidate > 0 && (
                  <button
                    type="button"
                    className={`picker-chip-btn ${minimalityFilter === "candidate" ? "is-active-chip" : ""}`}
                    onClick={() => setMinimalityFilter("candidate")}
                  >
                    ✓ Khóa ứng viên ({minimalityStats.candidate})
                  </button>
                )}
                {minimalityStats.nonMinimal > 0 && (
                  <button
                    type="button"
                    className={`picker-chip-btn ${minimalityFilter === "non_minimal" ? "is-active-chip" : ""}`}
                    onClick={() => setMinimalityFilter("non_minimal")}
                  >
                    ⚠ Không tối thiểu ({minimalityStats.nonMinimal})
                  </button>
                )}
                {minimalityStats.notSuperkey > 0 && (
                  <button
                    type="button"
                    className={`picker-chip-btn ${minimalityFilter === "not_superkey" ? "is-active-chip" : ""}`}
                    onClick={() => setMinimalityFilter("not_superkey")}
                  >
                    ✕ Không phải siêu khóa ({minimalityStats.notSuperkey})
                  </button>
                )}
              </div>
            )}

            <div className="closure-table-wrap">
              <table className="closure-table">
                <thead>
                  <tr>
                    <th style={{ width: "22%" }}>Tập thuộc tính thử</th>
                    <th style={{ width: "48%" }}>Bao đóng / nhận xét</th>
                    <th>Kết luận</th>
                    {!presentationMode && <th style={{ width: 46 }} aria-label="Thao tác" />}
                  </tr>
                </thead>
                <tbody>
                  {visibleMinimalityRows.map((row) => {
                    const rowCls = inferClassification(row.classification, undefined, row.conclusion);
                    const rowTone = rowCls === "candidate"
                      ? "is-candidate"
                      : rowCls === "non_minimal"
                        ? "is-non-minimal"
                        : rowCls === "not_superkey"
                          ? "is-not-superkey"
                          : "";
                    return (
                    <tr key={row.id} className={`closure-min-row ${rowTone}`}>
                      <td>
                        <input
                          className="closure-table-input closure-input-strong"
                          aria-label="Tập thuộc tính thử"
                          value={row.candidateSet}
                          placeholder=""
                          onChange={(e) =>
                            setBoard((prev) => ({
                              ...prev,
                              minimalityRows: prev.minimalityRows.map((r) =>
                                r.id === row.id ? { ...r, candidateSet: e.target.value } : r,
                              ),
                            }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="closure-table-input closure-input-mono"
                          aria-label="Bao đóng hoặc nhận xét"
                          value={row.closureNote}
                          placeholder=""
                          onChange={(e) =>
                            setBoard((prev) => ({
                              ...prev,
                              minimalityRows: prev.minimalityRows.map((r) =>
                                r.id === row.id ? { ...r, closureNote: e.target.value } : r,
                              ),
                            }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          className={`closure-table-input closure-conclusion-input ${rowTone}`}
                          list="minimality-conclusions"
                          aria-label="Kết luận"
                          value={row.conclusion}
                          placeholder=""
                          onChange={(e) =>
                            setBoard((prev) => ({
                              ...prev,
                              minimalityRows: prev.minimalityRows.map((r) =>
                                r.id === row.id
                                  ? {
                                      ...r,
                                      conclusion: e.target.value,
                                      classification: inferClassification(undefined, undefined, e.target.value),
                                    }
                                  : r,
                              ),
                            }))
                          }
                        />
                      </td>
                      {!presentationMode && (
                        <td className="closure-cell-actions">
                          <button
                            type="button"
                            className="closure-row-remove"
                            disabled={board.minimalityRows.length <= 1}
                            title="Xóa dòng này"
                            onClick={() => removeMinimalityRow(row.id)}
                          >
                            ×
                          </button>
                        </td>
                      )}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              <datalist id="minimality-conclusions">
                <option value="Khóa ứng viên" />
                <option value="Không tối thiểu" />
                <option value="Không phải siêu khóa" />
              </datalist>
            </div>

            {!presentationMode && (
              <div className="closure-table-footer">
                <button type="button" className="closure-add-row-btn" onClick={addMinimalityRow}>
                  ＋ Thêm tập thử
                </button>
              </div>
            )}

            <p className="closure-rule-note">
              Tập nào có bao đóng bằng R và không thể bỏ bớt thuộc tính mà vẫn có bao đóng bằng R thì là khóa ứng viên.
            </p>
          </section>

          {/* BƯỚC 4 */}
          <section className="closure-step">
            <div className="closure-step-header">
              <h2>Bước 4. Liệt kê siêu khóa</h2>
              {!presentationMode && (
                <button type="button" className="closure-step-helper" onClick={handleAutoSuperkeys}>
                  ⚡ Tự liệt kê siêu khóa
                </button>
              )}
            </div>

            <p className="closure-step4-intro">
              Mọi siêu khóa phải chứa ít nhất một khóa ứng viên. Các siêu khóa của bài này:
            </p>

            <div className="superkey-grid" role="list" aria-label="Danh sách siêu khóa">
              {board.superkeys.map((sk, index) => (
                <div className="superkey-cell" role="listitem" key={`sk-${index}`}>
                  <input
                    className="superkey-cell-input"
                    aria-label={`Siêu khóa ${index + 1}`}
                    value={sk}
                    placeholder=""
                    onChange={(e) => updateSuperkeyCell(index, e.target.value)}
                  />
                  {!presentationMode && board.superkeys.length > 1 && (
                    <button
                      type="button"
                      className="superkey-cell-remove"
                      aria-label={`Xóa siêu khóa ${sk || index + 1}`}
                      onClick={() => removeSuperkeyCell(index)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              {!presentationMode && (
                <button type="button" className="superkey-add-cell" onClick={addSuperkeyCell}>
                  ＋ Thêm siêu khóa
                </button>
              )}
            </div>

            <div className="closure-final-conclusion">
              <strong>Kết luận:</strong>
              <span>Khóa ứng viên:</span>
              <input
                className="closure-inline-input closure-input-attrs closure-input-strong"
                aria-label="Kết luận khóa ứng viên"
                value={board.candidateKeysConclusion}
                onChange={(e) => updateField("candidateKeysConclusion", e.target.value)}
                placeholder=""
              />
              <span>. Có</span>
              <input
                className="closure-inline-input closure-input-count"
                aria-label="Số lượng siêu khóa"
                value={board.superkeyCount}
                onChange={(e) => updateField("superkeyCount", e.target.value)}
                placeholder=""
              />
              <span>siêu khóa.</span>
            </div>
          </section>
        </article>
      </section>
    </main>
  );
}
