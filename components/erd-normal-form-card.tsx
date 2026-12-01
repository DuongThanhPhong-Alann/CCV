"use client";

import type { ErdNormalFormReport, NormalFormLevel } from "@/lib/erd-normal-form";

function levelTone(level: NormalFormLevel): "bcnf" | "nf3" | "nf2" | "nf1" | "unf" {
  if (level === "BCNF") return "bcnf";
  if (level === "3NF") return "nf3";
  if (level === "2NF") return "nf2";
  if (level === "1NF") return "nf1";
  return "unf";
}

function shortBadge(level: NormalFormLevel): string {
  return level === "UNF" ? "Chưa đạt 1NF" : level;
}

type ErdNormalFormCardProps = {
  report: ErdNormalFormReport;
  title?: string;
  compact?: boolean;
};

export default function ErdNormalFormCard({
  report,
  title = "Đánh giá dạng chuẩn lược đồ quan hệ",
  compact = false,
}: ErdNormalFormCardProps) {
  const tone = levelTone(report.overallLevel);
  const steps: Array<{ key: "nf1" | "nf2" | "nf3" | "bcnf"; label: string; desc: string }> = [
    { key: "nf1", label: "1NF", desc: "Nguyên tố · Có PK · Không lặp" },
    { key: "nf2", label: "2NF", desc: "Không phụ thuộc bộ phận" },
    { key: "nf3", label: "3NF", desc: "Không phụ thuộc bắc cầu" },
    { key: "bcnf", label: "BCNF", desc: "Mọi vế trái là siêu khóa" },
  ];

  return (
    <section className={`nf-report-card nf-tone-${tone} ${compact ? "is-compact" : ""}`} aria-label={title}>
      <div className="nf-report-head">
        <div>
          <span className="dashboard-eyebrow">PHÂN TÍCH CHUẨN HÓA CSDL (1NF · 2NF · 3NF · BCNF)</span>
          <h3>{title}</h3>
          <p className="nf-report-summary">{report.summary}</p>
        </div>
        <div className={`nf-overall-badge nf-badge-${tone}`}>
          <span className="nf-overall-tag">KẾT LUẬN</span>
          <strong>{report.overallLabel}</strong>
        </div>
      </div>

      {/* 4-stage ladder: 1NF -> 2NF -> 3NF -> BCNF */}
      <div className="nf-stepper" role="list" aria-label="Tiến độ các dạng chuẩn">
        {steps.map((step) => {
          const passed = report.checks[step.key];
          return (
            <div className={`nf-step ${passed ? "is-pass" : "is-fail"}`} key={step.key} role="listitem">
              <div className="nf-step-top">
                <span className="nf-step-icon" aria-hidden="true">{passed ? "✓" : "✕"}</span>
                <strong>{step.label}</strong>
                <span className="nf-step-state">{passed ? "Đạt" : "Chưa đạt"}</span>
              </div>
              <small>{step.desc}</small>
            </div>
          );
        })}
      </div>

      {/* Global schema issues (e.g. unresolved N:M relations) */}
      {report.globalIssues.length > 0 && (
        <div className="nf-issues-block">
          <h4>Vấn đề mức lược đồ ({report.globalIssues.length})</h4>
          <ul className="nf-issue-list">
            {report.globalIssues.map((issue, idx) => (
              <li className="nf-issue-item" key={`global_${idx}`}>
                <span className="nf-issue-level">Vi phạm {issue.level}</span>
                <div>
                  <strong>{issue.message}</strong>
                  <p>💡 Gợi ý: {issue.suggestion}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Per-table breakdown + relational schema notation */}
      {report.tables.length > 0 && (
        <div className="nf-tables-section">
          <h4>Chi tiết theo từng lược đồ quan hệ ({report.tables.length} bảng)</h4>
          <div className="nf-table-list">
            {report.tables.map((table) => {
              const tTone = levelTone(table.achieved);
              return (
                <article className={`nf-table-item nf-table-tone-${tTone}`} key={table.entityId}>
                  <div className="nf-table-item-head">
                    <div className="nf-table-notation">
                      <strong className="nf-table-name">{table.tableName}</strong>
                      <span className="nf-paren">(</span>
                      {table.columns.length > 0 ? (
                        table.columns.map((col, idx) => (
                          <span key={`${table.entityId}_c_${idx}`}>
                            {idx > 0 ? ", " : ""}
                            <span
                              className={`nf-attr ${col.pk ? "is-pk" : ""} ${col.fk ? "is-fk" : ""}`}
                              title={[
                                col.type,
                                col.pk ? "Khóa chính (PK)" : "",
                                col.fk ? "Khóa ngoại (FK)" : "",
                                col.unique ? "UNIQUE" : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            >
                              {col.name}
                              {col.fk ? <sup className="nf-fk-mark">FK</sup> : null}
                            </span>
                          </span>
                        ))
                      ) : (
                        <em className="nf-empty-cols">chưa có thuộc tính</em>
                      )}
                      <span className="nf-paren">)</span>
                    </div>
                    <span className={`nf-table-badge nf-badge-${tTone}`}>
                      {shortBadge(table.achieved)}
                    </span>
                  </div>

                  {table.issues.length > 0 ? (
                    <ul className="nf-issue-list is-nested">
                      {table.issues.map((issue, idx) => (
                        <li className="nf-issue-item" key={`${table.entityId}_i_${idx}`}>
                          <span className="nf-issue-level">Vi phạm {issue.level}</span>
                          <div>
                            <strong>{issue.message}</strong>
                            <p>💡 Gợi ý: {issue.suggestion}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="nf-table-ok">
                      ✓ Không phát hiện vi phạm 1NF, 2NF, 3NF hay BCNF (Khóa chính:{" "}
                      <code>{table.pkColumns.join(", ")}</code>).
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      <p className="nf-report-footnote">
        ℹ️ Kết quả được phân tích tự động từ cấu trúc khóa chính (PK), khóa ngoại (FK), ràng buộc UNIQUE, loại quan hệ và đặt tên thuộc tính trong sơ đồ ERD. Các phụ thuộc hàm nghiệp vụ đặc thù ngoài cấu trúc sơ đồ vẫn cần giảng viên đánh giá thêm.
      </p>
    </section>
  );
}
