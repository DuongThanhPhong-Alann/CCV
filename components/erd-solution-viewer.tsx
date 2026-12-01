"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import ErdNormalFormCard from "@/components/erd-normal-form-card";
import { analyzeErdNormalForm } from "@/lib/erd-normal-form";
import type { ErdSolution, ErdSolutionEntity, ErdSolutionRelation } from "@/lib/sql-to-erd";

const CARD_W = 296;

type BoxRect = { x: number; y: number; w: number; h: number };
type Side = "top" | "right" | "bottom" | "left";

function fallbackCardHeight(entity: ErdSolutionEntity) {
  const rowsH = entity.columns.reduce((sum, col) => sum + (col.references?.entityId ? 44 : 30), 0);
  return 40 + Math.max(30, rowsH) + 6;
}

function chooseSides(from: BoxRect, to: BoxRect): { fromSide: Side; toSide: Side } {
  const gapRight = to.x - (from.x + from.w);
  const gapLeft = from.x - (to.x + to.w);
  const gapBottom = to.y - (from.y + from.h);
  const gapTop = from.y - (to.y + to.h);

  const horizGap = Math.max(gapRight, gapLeft);
  const vertGap = Math.max(gapBottom, gapTop);

  // Prefer vertical top/bottom connection when cards sit on distinct rows (like parent row above child row)
  if (vertGap >= 16 && vertGap >= horizGap - 24) {
    return gapBottom >= gapTop
      ? { fromSide: "bottom", toSide: "top" }
      : { fromSide: "top", toSide: "bottom" };
  }
  if (horizGap >= 16) {
    return gapRight >= gapLeft
      ? { fromSide: "right", toSide: "left" }
      : { fromSide: "left", toSide: "right" };
  }

  const dx = to.x + to.w / 2 - (from.x + from.w / 2);
  const dy = to.y + to.h / 2 - (from.y + from.h / 2);
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? { fromSide: "right", toSide: "left" } : { fromSide: "left", toSide: "right" };
  }
  return dy >= 0 ? { fromSide: "bottom", toSide: "top" } : { fromSide: "top", toSide: "bottom" };
}

function sideNormal(side: Side): { nx: number; ny: number } {
  if (side === "top") return { nx: 0, ny: -1 };
  if (side === "bottom") return { nx: 0, ny: 1 };
  if (side === "left") return { nx: -1, ny: 0 };
  return { nx: 1, ny: 0 };
}

function portCoord(box: BoxRect, side: Side, index: number, count: number): { x: number; y: number } {
  const ratio = (index + 1) / (count + 1);
  if (side === "top") return { x: box.x + 28 + Math.max(0, box.w - 56) * ratio, y: box.y };
  if (side === "bottom") return { x: box.x + 28 + Math.max(0, box.w - 56) * ratio, y: box.y + box.h };
  if (side === "left") return { x: box.x, y: box.y + 40 + Math.max(0, box.h - 56) * ratio };
  return { x: box.x + box.w, y: box.y + 40 + Math.max(0, box.h - 56) * ratio };
}

function buildCurve(
  p1: { x: number; y: number },
  side1: Side,
  p2: { x: number; y: number },
  side2: Side,
) {
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const curve = Math.max(36, Math.min(130, dist * 0.38));
  const n1 = sideNormal(side1);
  const n2 = sideNormal(side2);
  const c1x = p1.x + n1.nx * curve;
  const c1y = p1.y + n1.ny * curve;
  const c2x = p2.x + n2.nx * curve;
  const c2y = p2.y + n2.ny * curve;

  // Exact cubic Bezier point at t = 0.5
  const midX = 0.125 * p1.x + 0.375 * c1x + 0.375 * c2x + 0.125 * p2.x;
  const midY = 0.125 * p1.y + 0.375 * c1y + 0.375 * c2y + 0.125 * p2.y;

  return {
    x1: p1.x,
    y1: p1.y,
    x2: p2.x,
    y2: p2.y,
    path: `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`,
    midX,
    midY,
  };
}

function relationStroke(label: ErdSolutionRelation["label"]) {
  if (label === "1 : 1") return "#16a34a";
  if (label === "N : M") return "#db2777";
  return "#7c3aed";
}

type ErdSolutionViewerProps = {
  solution: ErdSolution;
  compact?: boolean;
};

export default function ErdSolutionViewer({ solution, compact = false }: ErdSolutionViewerProps) {
  const [activeTab, setActiveTab] = useState<"diagram" | "normalForm" | "sql">("diagram");
  const [zoom, setZoom] = useState(compact ? 0.78 : 0.88);
  const [copiedSql, setCopiedSql] = useState(false);
  const [measuredSizes, setMeasuredSizes] = useState<Record<string, { w: number; h: number }>>({});
  const cardElementsRef = useRef(new Map<string, HTMLElement>());

  const entities = solution.entities ?? [];
  const relations = solution.relations ?? [];

  const entityMap = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);
  const colLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of entities) {
      for (const c of e.columns) {
        map.set(`${e.id}:${c.id}`, `${e.name}.${c.name}`);
      }
    }
    return map;
  }, [entities]);

  const normalFormReport = useMemo(
    () => analyzeErdNormalForm(entities, relations),
    [entities, relations],
  );

  // Measure real rendered card dimensions (unscaled offsetWidth/offsetHeight) so lines always attach flush to card borders
  useLayoutEffect(() => {
    if (activeTab !== "diagram") return;
    const measure = () => {
      const next: Record<string, { w: number; h: number }> = {};
      for (const entity of entities) {
        const el = cardElementsRef.current.get(entity.id);
        if (el) {
          next[entity.id] = { w: el.offsetWidth || CARD_W, h: el.offsetHeight || fallbackCardHeight(entity) };
        }
      }
      setMeasuredSizes((prev) => {
        const keys = Object.keys(next);
        if (
          keys.length === Object.keys(prev).length &&
          keys.every((k) => prev[k]?.w === next[k].w && prev[k]?.h === next[k].h)
        ) {
          return prev;
        }
        return next;
      });
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const el of cardElementsRef.current.values()) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [activeTab, entities]);

  const boxes = useMemo(() => {
    const map = new Map<string, BoxRect>();
    for (const e of entities) {
      const m = measuredSizes[e.id];
      map.set(e.id, {
        x: e.x,
        y: e.y,
        w: m?.w ?? CARD_W,
        h: m?.h ?? fallbackCardHeight(e),
      });
    }
    return map;
  }, [entities, measuredSizes]);

  // Compute non-overlapping distributed ports & cubic Bezier paths for all relations
  const renderedRelations = useMemo(() => {
    const choices: Array<{
      rel: ErdSolutionRelation;
      fromBox: BoxRect;
      toBox: BoxRect;
      fromSide: Side;
      toSide: Side;
    }> = [];

    for (const rel of relations) {
      const fromBox = boxes.get(rel.from);
      const toBox = boxes.get(rel.to);
      if (!fromBox || !toBox) continue;
      const { fromSide, toSide } = chooseSides(fromBox, toBox);
      choices.push({ rel, fromBox, toBox, fromSide, toSide });
    }

    // Group ports per (entityId, side) and sort by opposite card position to avoid crossing lines
    const portBuckets = new Map<string, Array<{ key: string; sortPos: number }>>();
    const addPort = (entityId: string, side: Side, key: string, otherBox: BoxRect) => {
      const bucketKey = `${entityId}:${side}`;
      const list = portBuckets.get(bucketKey) ?? [];
      const sortPos = side === "top" || side === "bottom" ? otherBox.x + otherBox.w / 2 : otherBox.y + otherBox.h / 2;
      list.push({ key, sortPos });
      portBuckets.set(bucketKey, list);
    };

    for (const item of choices) {
      addPort(item.rel.from, item.fromSide, `${item.rel.id}:from`, item.toBox);
      addPort(item.rel.to, item.toSide, `${item.rel.id}:to`, item.fromBox);
    }
    for (const list of portBuckets.values()) {
      list.sort((a, b) => a.sortPos - b.sortPos || a.key.localeCompare(b.key));
    }

    const getPortIndex = (entityId: string, side: Side, key: string) => {
      const list = portBuckets.get(`${entityId}:${side}`) ?? [];
      const idx = Math.max(0, list.findIndex((item) => item.key === key));
      return { idx, count: Math.max(1, list.length) };
    };

    return choices.map((item) => {
      const fromSlot = getPortIndex(item.rel.from, item.fromSide, `${item.rel.id}:from`);
      const toSlot = getPortIndex(item.rel.to, item.toSide, `${item.rel.id}:to`);
      const p1 = portCoord(item.fromBox, item.fromSide, fromSlot.idx, fromSlot.count);
      const p2 = portCoord(item.toBox, item.toSide, toSlot.idx, toSlot.count);
      const geom = buildCurve(p1, item.fromSide, p2, item.toSide);
      return {
        rel: item.rel,
        color: relationStroke(item.rel.label),
        geom,
      };
    });
  }, [relations, boxes]);

  const bounds = useMemo(() => {
    if (entities.length === 0) return { width: 760, height: 320 };
    let maxX = 0;
    let maxY = 0;
    for (const e of entities) {
      const box = boxes.get(e.id);
      maxX = Math.max(maxX, (box?.x ?? e.x) + (box?.w ?? CARD_W) + 64);
      maxY = Math.max(maxY, (box?.y ?? e.y) + (box?.h ?? fallbackCardHeight(e)) + 64);
    }
    return { width: Math.max(720, maxX), height: Math.max(320, maxY) };
  }, [entities, boxes]);

  const copySql = async () => {
    if (!solution.sql) return;
    try {
      await navigator.clipboard.writeText(solution.sql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (entities.length === 0) {
    return (
      <div className="erd-sol-empty">
        Chưa có bảng nào trong lời giải mẫu. Hãy nhập câu lệnh SQL `CREATE TABLE` để hệ thống tự động dựng sơ đồ ERD.
      </div>
    );
  }

  return (
    <div className={`erd-sol-viewer ${compact ? "is-compact" : ""}`}>
      {solution.note && (
        <div className="erd-sol-note-box">
          <strong>📝 Ghi chú từ người tạo đề:</strong>
          <p>{solution.note}</p>
        </div>
      )}

      <div className="erd-sol-toolbar">
        <div className="erd-sol-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "diagram"}
            className={activeTab === "diagram" ? "active" : ""}
            onClick={() => setActiveTab("diagram")}
          >
            📐 Sơ đồ ERD ({entities.length} bảng · {relations.length} QH)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "normalForm"}
            className={activeTab === "normalForm" ? "active" : ""}
            onClick={() => setActiveTab("normalForm")}
          >
            📊 Dạng chuẩn: {normalFormReport.overallLevel === "UNF" ? "Chưa đạt 1NF" : normalFormReport.overallLevel}
          </button>
          {solution.sql && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "sql"}
              className={activeTab === "sql" ? "active" : ""}
              onClick={() => setActiveTab("sql")}
            >
              💾 Mã SQL / Supabase
            </button>
          )}
        </div>

        {activeTab === "diagram" && (
          <div className="erd-sol-zoom">
            <button
              type="button"
              className="picker-chip-btn"
              onClick={() => setZoom((z) => Math.max(0.45, Math.round((z - 0.1) * 100) / 100))}
              title="Thu nhỏ"
            >
              −
            </button>
            <span className="erd-sol-zoom-val">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="picker-chip-btn"
              onClick={() => setZoom((z) => Math.min(1.4, Math.round((z + 0.1) * 100) / 100))}
              title="Phóng to"
            >
              +
            </button>
            <button
              type="button"
              className="picker-chip-btn"
              onClick={() => setZoom(compact ? 0.78 : 0.88)}
            >
              Mặc định
            </button>
          </div>
        )}
      </div>

      {activeTab === "diagram" && (
        <>
          <div className="erd-sol-canvas-viewport">
            <div
              className="erd-sol-canvas-stage"
              style={{ width: bounds.width * zoom, height: bounds.height * zoom }}
            >
              <div
                className="erd-sol-canvas-world"
                style={{
                  width: bounds.width,
                  height: bounds.height,
                  transform: `scale(${zoom})`,
                  transformOrigin: "0 0",
                }}
              >
                {/* Underlay SVG: smooth curves behind cards */}
                <svg
                  className="erd-sol-svg is-lines"
                  width={bounds.width}
                  height={bounds.height}
                  viewBox={`0 0 ${bounds.width} ${bounds.height}`}
                >
                  {renderedRelations.map(({ rel, color, geom }) => (
                    <path
                      key={rel.id}
                      d={geom.path}
                      fill="none"
                      stroke={color}
                      strokeWidth={2.4}
                      strokeLinecap="round"
                    />
                  ))}
                </svg>

                {entities.map((entity) => {
                  const hasPk = entity.columns.some((c) => c.pk);
                  return (
                    <article
                      className={`erd-sol-card ${hasPk ? "has-pk" : ""}`}
                      key={entity.id}
                      ref={(el) => {
                        if (el) cardElementsRef.current.set(entity.id, el);
                        else cardElementsRef.current.delete(entity.id);
                      }}
                      style={{ left: entity.x, top: entity.y, width: CARD_W }}
                    >
                      <header className="erd-sol-card-head">
                        <span className="erd-sol-card-icon" aria-hidden="true">🗂</span>
                        <strong>{entity.name}</strong>
                        <span className="erd-sol-card-count">{entity.columns.length} cột</span>
                      </header>
                      <div className="erd-sol-card-cols">
                        {entity.columns.map((col) => {
                          const refTarget =
                            col.references?.entityId && col.references?.columnId
                              ? colLookup.get(`${col.references.entityId}:${col.references.columnId}`)
                              : null;
                          return (
                            <div
                              className={`erd-sol-col-row ${col.pk ? "is-pk" : ""} ${col.fk ? "is-fk" : ""}`}
                              key={col.id}
                            >
                              <div className="erd-sol-col-main">
                                <span className="erd-sol-col-badges">
                                  {col.pk && <span className="erd-sol-chip chip-pk">PK</span>}
                                  {col.fk && <span className="erd-sol-chip chip-fk">FK</span>}
                                  {(col.unique || col.uniqueGroup) && !col.pk && (
                                    <span className="erd-sol-chip chip-uq">UQ</span>
                                  )}
                                  {!col.pk && col.nullable === false && (
                                    <span className="erd-sol-chip chip-nn">NN</span>
                                  )}
                                </span>
                                <span className="erd-sol-col-name">{col.name}</span>
                                <code className="erd-sol-col-type">{col.type}</code>
                              </div>
                              {refTarget && (
                                <div className="erd-sol-col-ref">↳ Tham chiếu: {refTarget}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}

                {/* Overlay SVG: endpoint anchors & cardinality badges cleanly visible on top of card borders */}
                <svg
                  className="erd-sol-svg is-markers"
                  width={bounds.width}
                  height={bounds.height}
                  viewBox={`0 0 ${bounds.width} ${bounds.height}`}
                >
                  {renderedRelations.map(({ rel, color, geom }) => (
                    <g key={`${rel.id}_m`}>
                      <circle cx={geom.x1} cy={geom.y1} r={4.5} fill={color} stroke="#ffffff" strokeWidth={1.4} />
                      <circle cx={geom.x2} cy={geom.y2} r={4.5} fill="#ffffff" stroke={color} strokeWidth={2.2} />
                      <g transform={`translate(${geom.midX}, ${geom.midY})`}>
                        <rect
                          x={-26}
                          y={-11}
                          width={52}
                          height={22}
                          rx={11}
                          fill="#ffffff"
                          stroke={color}
                          strokeWidth={1.6}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={10.5}
                          fontWeight={800}
                          fill={color}
                        >
                          {rel.label}
                        </text>
                      </g>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>

          {relations.length > 0 && (
            <div className="erd-sol-rel-summary">
              <h4>Các mối quan hệ & ràng buộc tham chiếu ({relations.length})</h4>
              <div className="submission-rel-grid">
                {relations.map((rel) => {
                  const fromName = entityMap.get(rel.from)?.name ?? "Bảng nguồn";
                  const toName = entityMap.get(rel.to)?.name ?? "Bảng đích";
                  const relClass = rel.label === "1 : 1" ? "rel-1-1" : rel.label === "1 : N" ? "rel-1-n" : "rel-n-m";
                  return (
                    <div className="submission-rel-row" key={rel.id}>
                      <strong>{fromName}</strong>
                      <span className={`submission-rel-badge ${relClass}`}>{rel.label}</span>
                      <strong>{toName}</strong>
                      {rel.onDelete && <span className="erd-sol-action-chip">ON DELETE {rel.onDelete}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "normalForm" && (
        <ErdNormalFormCard
          report={normalFormReport}
          title="Đánh giá dạng chuẩn của lời giải mẫu"
          compact
        />
      )}

      {activeTab === "sql" && solution.sql && (
        <div className="erd-sol-sql-wrap">
          <div className="erd-sol-sql-head">
            <span>Câu lệnh SQL / Supabase DDL của lời giải mẫu</span>
            <button type="button" className="picker-chip-btn" onClick={() => void copySql()}>
              {copiedSql ? "✓ Đã sao chép" : "📋 Sao chép SQL"}
            </button>
          </div>
          <pre className="erd-sol-sql-pre">
            <code>{solution.sql}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

type ErdSolutionLockedDialogProps = {
  open: boolean;
  hasSubmitted: boolean;
  hasGrade: boolean;
  onClose: () => void;
};

export function ErdSolutionLockedDialog({
  open,
  hasSubmitted,
  hasGrade,
  onClose,
}: ErdSolutionLockedDialogProps) {
  if (!open) return null;
  return (
    <div
      className="export-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="erd-sol-lock-dialog" role="dialog" aria-modal="true" aria-labelledby="sol-lock-title">
        <div className="erd-sol-lock-icon" aria-hidden="true">🔒</div>
        <h2 id="sol-lock-title">Chưa thể coi lời giải mẫu</h2>
        <p className="erd-sol-lock-main">
          <strong>Bạn chỉ coi được đáp án sau khi có điểm.</strong>
        </p>
        <p className="erd-sol-lock-sub">
          Hoàn tất đủ 2 bước bên dưới để hệ thống tự động mở khóa lời giải mẫu ERD từ người giao đề:
        </p>
        <ul className="erd-sol-lock-checklist">
          <li className={hasSubmitted ? "is-done" : ""}>
            <span>{hasSubmitted ? "✅" : "⏳"}</span>
            <span>Bước 1: Lưu và nộp bài vẽ ERD của bạn</span>
          </li>
          <li className={hasGrade ? "is-done" : ""}>
            <span>{hasGrade ? "✅" : "⏳"}</span>
            <span>Bước 2: Người giao đề chấm điểm cho bài nộp</span>
          </li>
        </ul>
        <div className="erd-sol-lock-actions">
          <button type="button" className="create-diagram-button" onClick={onClose}>
            Đã hiểu
          </button>
        </div>
      </section>
    </div>
  );
}
