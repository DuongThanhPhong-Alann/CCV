"use client";

import { useMemo, useState } from "react";
import ErdNormalFormCard from "@/components/erd-normal-form-card";
import { analyzeErdNormalForm } from "@/lib/erd-normal-form";
import type { ErdSolution, ErdSolutionEntity, ErdSolutionRelation } from "@/lib/sql-to-erd";

const CARD_W = 296;

function estimateCardHeight(entity: ErdSolutionEntity) {
  return 44 + Math.max(1, entity.columns.length) * 34 + 14;
}

function relationAnchor(
  from: ErdSolutionEntity,
  to: ErdSolutionEntity,
): { x1: number; y1: number; x2: number; y2: number; path: string; midX: number; midY: number } {
  const fh = estimateCardHeight(from);
  const th = estimateCardHeight(to);
  const fcx = from.x + CARD_W / 2;
  const fcy = from.y + fh / 2;
  const tcx = to.x + CARD_W / 2;
  const tcy = to.y + th / 2;
  const dx = tcx - fcx;
  const dy = tcy - fcy;

  let x1: number;
  let y1: number;
  let x2: number;
  let y2: number;
  let c1x: number;
  let c1y: number;
  let c2x: number;
  let c2y: number;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const dir = dx >= 0 ? 1 : -1;
    x1 = dir > 0 ? from.x + CARD_W : from.x;
    y1 = fcy;
    x2 = dir > 0 ? to.x : to.x + CARD_W;
    y2 = tcy;
    const curve = Math.max(48, Math.min(140, Math.abs(x2 - x1) * 0.42));
    c1x = x1 + dir * curve;
    c1y = y1;
    c2x = x2 - dir * curve;
    c2y = y2;
  } else {
    const dir = dy >= 0 ? 1 : -1;
    x1 = fcx;
    y1 = dir > 0 ? from.y + fh : from.y;
    x2 = tcx;
    y2 = dir > 0 ? to.y : to.y + th;
    const curve = Math.max(44, Math.min(130, Math.abs(y2 - y1) * 0.42));
    c1x = x1;
    c1y = y1 + dir * curve;
    c2x = x2;
    c2y = y2 - dir * curve;
  }

  return {
    x1,
    y1,
    x2,
    y2,
    path: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`,
    midX: (x1 + x2) / 2,
    midY: (y1 + y2) / 2,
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

  const bounds = useMemo(() => {
    if (entities.length === 0) return { width: 760, height: 320 };
    let maxX = 0;
    let maxY = 0;
    for (const e of entities) {
      maxX = Math.max(maxX, e.x + CARD_W + 64);
      maxY = Math.max(maxY, e.y + estimateCardHeight(e) + 64);
    }
    return { width: Math.max(720, maxX), height: Math.max(320, maxY) };
  }, [entities]);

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
                <svg
                  className="erd-sol-svg"
                  width={bounds.width}
                  height={bounds.height}
                  viewBox={`0 0 ${bounds.width} ${bounds.height}`}
                >
                  {relations.map((rel) => {
                    const from = entityMap.get(rel.from);
                    const to = entityMap.get(rel.to);
                    if (!from || !to) return null;
                    const geom = relationAnchor(from, to);
                    const color = relationStroke(rel.label);
                    return (
                      <g key={rel.id}>
                        <path
                          d={geom.path}
                          fill="none"
                          stroke={color}
                          strokeWidth={2.4}
                          strokeLinecap="round"
                        />
                        <circle cx={geom.x1} cy={geom.y1} r={4.5} fill={color} />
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
                    );
                  })}
                </svg>

                {entities.map((entity) => {
                  const hasPk = entity.columns.some((c) => c.pk);
                  return (
                    <article
                      className={`erd-sol-card ${hasPk ? "has-pk" : ""}`}
                      key={entity.id}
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
