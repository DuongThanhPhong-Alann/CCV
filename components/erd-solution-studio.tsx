"use client";

import { useEffect, useMemo, useState } from "react";
import ErdSolutionViewer from "@/components/erd-solution-viewer";
import { readJsonResponse } from "@/lib/read-json-response";
import { getSampleSolutionSql, parseSqlToErd, type ErdSolution } from "@/lib/sql-to-erd";

type ErdSolutionStudioProps = {
  open: boolean;
  taskId: string;
  taskTitle: string;
  isDraft: boolean;
  initialSolution: ErdSolution | null;
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
};

export default function ErdSolutionStudio({
  open,
  taskId,
  taskTitle,
  isDraft,
  initialSolution,
  onClose,
  onSaved,
}: ErdSolutionStudioProps) {
  const [sql, setSql] = useState(initialSolution?.sql ?? "");
  const [note, setNote] = useState(initialSolution?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setSql(initialSolution?.sql ?? "");
      setNote(initialSolution?.note ?? "");
      setError("");
    }
  }, [open, initialSolution]);

  const parsed = useMemo(() => {
    if (!sql.trim()) {
      return {
        entities: [],
        relations: [],
        warnings: [],
        stats: { tableCount: 0, columnCount: 0, pkCount: 0, fkCount: 0, uniqueCount: 0, relationCount: 0 },
      };
    }
    return parseSqlToErd(sql);
  }, [sql]);

  const previewSolution: ErdSolution = useMemo(
    () => ({
      sql,
      note: note.trim() || undefined,
      entities: parsed.entities,
      relations: parsed.relations,
    }),
    [sql, note, parsed.entities, parsed.relations],
  );

  if (!open) return null;

  const saveSolution = async () => {
    if (!sql.trim()) {
      setError("Hãy nhập câu lệnh SQL / Supabase CREATE TABLE trước khi lưu.");
      return;
    }
    if (parsed.entities.length === 0) {
      setError("Chưa nhận diện được bảng nào từ câu lệnh SQL. Hãy kiểm tra lại cú pháp CREATE TABLE.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateSolution",
          sql,
          note,
        }),
      });
      const result = await readJsonResponse<{
        error?: string;
        syncedDeliveriesCount?: number;
        stats?: { tableCount: number; relationCount: number };
      }>(response);
      if (!response.ok) throw new Error(result.error || "Không thể lưu lời giải mẫu.");
      const tableCount = result.stats?.tableCount ?? parsed.stats.tableCount;
      const relCount = result.stats?.relationCount ?? parsed.stats.relationCount;
      const syncNote =
        (result.syncedDeliveriesCount ?? 0) > 0
          ? ` Đã tự động đồng bộ tới ${result.syncedDeliveriesCount} lượt bài đã giao.`
          : "";
      await onSaved(`Đã lưu lời giải mẫu (${tableCount} bảng · ${relCount} quan hệ).${syncNote}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu lời giải mẫu.");
    } finally {
      setSaving(false);
    }
  };

  const clearSolution = async () => {
    if (!window.confirm("Xóa lời giải mẫu của bài tập này?")) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateSolution",
          solution: null,
        }),
      });
      const result = await readJsonResponse<{ error?: string }>(response);
      if (!response.ok) throw new Error(result.error || "Không thể xóa lời giải mẫu.");
      await onSaved("Đã xóa lời giải mẫu của đề bài.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa lời giải mẫu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="export-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section className="erd-studio-modal" role="dialog" aria-modal="true" aria-labelledby="erd-studio-title">
        <header className="erd-studio-head">
          <div>
            <span className="dashboard-eyebrow">STUDIO ĐÁP ÁN MẪU CHO NGƯỜI TẠO ĐỀ · SQL / SUPABASE → ERD</span>
            <h2 id="erd-studio-title">Soạn lời giải mẫu: {taskTitle}</h2>
            <p>
              Dán câu lệnh <code>CREATE TABLE</code> / <code>ALTER TABLE</code> (PostgreSQL, Supabase, MySQL hoặc SQL Server) — hệ thống sẽ tự động dựng bảng, khóa chính (PK), khóa ngoại (FK), ràng buộc UNIQUE / NOT NULL và mối quan hệ 1:1 / 1:N.
            </p>
          </div>
          <button
            type="button"
            className="export-close"
            aria-label="Đóng"
            disabled={saving}
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        {error && (
          <div className="dashboard-error" role="alert" style={{ margin: 0 }}>
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>Đóng</button>
          </div>
        )}

        <div className="erd-studio-grid">
          {/* Left: SQL Input + Teacher Note */}
          <div className="erd-studio-left">
            <div className="erd-studio-pane-head">
              <label htmlFor="erd-solution-sql-input">💾 Câu lệnh SQL / Supabase DDL</label>
              <div className="erd-studio-pane-actions">
                <button
                  type="button"
                  className="picker-chip-btn"
                  disabled={saving}
                  onClick={() => {
                    setSql(getSampleSolutionSql());
                    setError("");
                  }}
                >
                  📋 Chèn SQL mẫu
                </button>
                {sql && (
                  <button
                    type="button"
                    className="picker-chip-btn is-clear"
                    disabled={saving}
                    onClick={() => {
                      setSql("");
                      setError("");
                    }}
                  >
                    Xóa trắng
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="erd-solution-sql-input"
              className="erd-studio-sql-textarea"
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              spellCheck={false}
              disabled={saving}
              placeholder={`-- Dán câu lệnh SQL / Supabase tạo bảng vào đây, ví dụ:\nCREATE TABLE public."SINHVIEN" (\n  "MaSV" VARCHAR(20) PRIMARY KEY,\n  "HoTen" VARCHAR(100) NOT NULL,\n  "MaLop" VARCHAR(20) REFERENCES public."LOP"("MaLop")\n);`}
            />

            <div className="erd-studio-stats-row">
              <span className="assignee-count-pill">🗂 {parsed.stats.tableCount} bảng</span>
              <span className="assignee-stat-pill">📋 {parsed.stats.columnCount} cột</span>
              <span className="erd-sol-chip chip-pk">🔑 {parsed.stats.pkCount} PK</span>
              <span className="erd-sol-chip chip-fk">🔗 {parsed.stats.fkCount} FK</span>
              <span className="erd-sol-chip chip-uq">✦ {parsed.stats.uniqueCount} UNIQUE</span>
              <span className="task-sub-count">↔ {parsed.stats.relationCount} quan hệ</span>
            </div>

            {parsed.warnings.length > 0 && (
              <div className="erd-studio-warnings">
                <strong>⚠️ Lưu ý khi phân tích SQL ({parsed.warnings.length}):</strong>
                <ul>
                  {parsed.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="erd-studio-note-field">
              <label htmlFor="erd-solution-note-input">📝 Ghi chú / Giải thích đáp án cho học viên (tùy chọn)</label>
              <textarea
                id="erd-solution-note-input"
                rows={3}
                maxLength={3000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={saving}
                placeholder="Giải thích lý do tách bảng, chọn khóa chính ghép, ràng buộc 1:1 / 1:N hoặc lý do đạt chuẩn 3NF/BCNF..."
              />
            </div>
          </div>

          {/* Right: Live Auto-Generated ERD Preview */}
          <div className="erd-studio-right">
            <div className="erd-studio-pane-head">
              <span>✨ Xem trước sơ đồ ERD đáp án mẫu (tự động tạo từ SQL)</span>
            </div>
            <ErdSolutionViewer solution={previewSolution} compact />
          </div>
        </div>

        <footer className="erd-studio-footer">
          <div className="erd-studio-footer-left">
            {initialSolution && initialSolution.entities.length > 0 && (
              <button
                type="button"
                className="task-decline-button"
                disabled={saving}
                onClick={() => void clearSolution()}
              >
                🗑 Xóa lời giải mẫu
              </button>
            )}
            <small className="due-hint-text">
              🔒 Chỉ cần cập nhật đáp án ở đề gốc là toàn bộ các bài đã giao và sắp giao sẽ tự động nhận lời giải mới nhất (học viên chỉ xem được sau khi có điểm).
            </small>
          </div>
          <div className="erd-studio-footer-right">
            <button
              type="button"
              className="code-secondary-button"
              disabled={saving}
              onClick={onClose}
            >
              Hủy
            </button>
            <button
              type="button"
              className="create-diagram-button"
              disabled={saving || parsed.entities.length === 0}
              onClick={() => void saveSolution()}
            >
              {saving ? "Đang lưu lời giải…" : "💾 Lưu lời giải mẫu cho đề"}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
