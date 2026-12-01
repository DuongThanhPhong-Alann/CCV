"use client";

import { useEffect, useRef, useState } from "react";

/** Converts an ISO date string into `YYYY-MM-DDTHH:mm` in local browser time for datetime-local inputs. */
export function isoToLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

/** Converts a `YYYY-MM-DDTHH:mm` input string to ISO UTC string, or returns null when blank. */
export function localDateTimeInputToIso(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isBeforeStartTime(startAt?: string | null, nowMs: number = Date.now()): boolean {
  if (!startAt) return false;
  const ms = new Date(startAt).getTime();
  return Number.isFinite(ms) && ms > nowMs;
}

export function hasInvalidScheduleRange(startLocal: string, dueLocal: string): boolean {
  const startIso = localDateTimeInputToIso(startLocal);
  const dueIso = localDateTimeInputToIso(dueLocal);
  if (!startIso || !dueIso) return false;
  return new Date(dueIso).getTime() <= new Date(startIso).getTime();
}

export function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.ceil((new Date(targetIso).getTime() - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days} ngày ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

function formatLocalDateTimeValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

function offsetMinutesLocal(minutesFromNow: number): string {
  const d = new Date(Date.now() + minutesFromNow * 60_000);
  d.setSeconds(0, 0);
  return formatLocalDateTimeValue(d);
}

function morningTomorrowLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(8, 0, 0, 0);
  return formatLocalDateTimeValue(d);
}

function endOfDayOffsetIso(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(23, 59, 0, 0);
  return formatLocalDateTimeValue(d);
}

type DueDateAssignFieldProps = {
  startValue?: string;
  onStartChange?: (localDateTime: string) => void;
  value: string;
  onChange: (localDateTime: string) => void;
  disabled?: boolean;
  inputId?: string;
};

export function DueDateAssignField({
  startValue = "",
  onStartChange,
  value,
  onChange,
  disabled = false,
  inputId = "assign-due-at",
}: DueDateAssignFieldProps) {
  const startInputId = `${inputId}-start`;
  const invalidRange = onStartChange ? hasInvalidScheduleRange(startValue, value) : false;

  return (
    <div className="due-date-box">
      {onStartChange && (
        <>
          <div className="due-date-row">
            <label htmlFor={startInputId}>🔒 Thời gian bắt đầu làm bài (tùy chọn)</label>
            <div className="due-quick-presets">
              <button
                type="button"
                className="picker-chip-btn"
                disabled={disabled}
                onClick={() => onStartChange(offsetMinutesLocal(30))}
              >
                +30 phút
              </button>
              <button
                type="button"
                className="picker-chip-btn"
                disabled={disabled}
                onClick={() => onStartChange(offsetMinutesLocal(60))}
              >
                +1 giờ
              </button>
              <button
                type="button"
                className="picker-chip-btn"
                disabled={disabled}
                onClick={() => onStartChange(morningTomorrowLocal())}
              >
                08:00 ngày mai
              </button>
              {startValue && (
                <button
                  type="button"
                  className="picker-chip-btn is-clear"
                  disabled={disabled}
                  onClick={() => onStartChange("")}
                >
                  Mở ngay
                </button>
              )}
            </div>
          </div>
          <input
            id={startInputId}
            type="datetime-local"
            className="due-datetime-input"
            value={startValue}
            disabled={disabled}
            onChange={(e) => onStartChange(e.target.value)}
          />
          <small className="due-hint-text">
            Nếu đặt thời gian bắt đầu trong tương lai, học viên sẽ thấy bài tập nhưng <strong>chưa xem được đề và không thể làm bài</strong> cho đến đúng giờ mở.
          </small>
          <div className="due-schedule-divider" />
        </>
      )}

      <div className="due-date-row">
        <label htmlFor={inputId}>⏰ Hạn cuối nộp bài (tùy chọn)</label>
        <div className="due-quick-presets">
          <button
            type="button"
            className="picker-chip-btn"
            disabled={disabled}
            onClick={() => onChange(endOfDayOffsetIso(1))}
          >
            23:59 ngày mai
          </button>
          <button
            type="button"
            className="picker-chip-btn"
            disabled={disabled}
            onClick={() => onChange(endOfDayOffsetIso(3))}
          >
            +3 ngày
          </button>
          {value && (
            <button
              type="button"
              className="picker-chip-btn is-clear"
              disabled={disabled}
              onClick={() => onChange("")}
            >
              Không giới hạn
            </button>
          )}
        </div>
      </div>
      <input
        id={inputId}
        type="datetime-local"
        className="due-datetime-input"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {invalidRange && (
        <small className="due-validation-error" role="alert">
          ⚠️ Hạn cuối nộp bài phải sau thời gian bắt đầu làm bài.
        </small>
      )}
      <small className="due-hint-text">
        Nếu đặt hạn nộp (VD ngày 27/11), hệ thống tự động gửi 1 mail nhắc học viên vào <strong>21:30 tối hôm trước (26/11)</strong>.
      </small>
    </div>
  );
}

type DueDateEditorCardProps = {
  currentStartAt?: string | null;
  currentDueAt?: string | null;
  busy?: boolean;
  label?: string;
  onSave: (schedule: { startAt: string | null; dueAt: string | null }) => Promise<void>;
};

export function DueDateEditorCard({
  currentStartAt,
  currentDueAt,
  busy = false,
  label = "Hạn nộp bài hiện tại",
  onSave,
}: DueDateEditorCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftStart, setDraftStart] = useState(() => isoToLocalDateTimeInput(currentStartAt));
  const [draftDue, setDraftDue] = useState(() => isoToLocalDateTimeInput(currentDueAt));

  useEffect(() => {
    setDraftStart(isoToLocalDateTimeInput(currentStartAt));
  }, [currentStartAt]);

  useEffect(() => {
    setDraftDue(isoToLocalDateTimeInput(currentDueAt));
  }, [currentDueAt]);

  const formattedStart = currentStartAt
    ? new Date(currentStartAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })
    : "Mở ngay";
  const formattedDue = currentDueAt
    ? new Date(currentDueAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })
    : "Chưa đặt hạn nộp";
  const startIsLocked = isBeforeStartTime(currentStartAt);
  const invalidRange = hasInvalidScheduleRange(draftStart, draftDue);

  return (
    <div className="due-editor-bar">
      <div className="due-editor-summary">
        <div className="due-editor-pills">
          <span className={`start-pill ${startIsLocked ? "is-locked" : ""}`}>
            {startIsLocked ? "🔒 Mở bài lúc:" : "🚀 Bắt đầu:"} <strong>{formattedStart}</strong>
          </span>
          <span className="due-pill">
            ⏰ {label}: <strong>{formattedDue}</strong>
          </span>
        </div>
        {!editing && (
          <button
            type="button"
            className="picker-chip-btn"
            disabled={busy}
            onClick={() => {
              setDraftStart(isoToLocalDateTimeInput(currentStartAt));
              setDraftDue(isoToLocalDateTimeInput(currentDueAt));
              setEditing(true);
            }}
          >
            ✏️ Chỉnh thời gian
          </button>
        )}
      </div>

      {editing && (
        <div className="due-editor-controls">
          <div className="due-editor-field-grid">
            <div className="due-editor-field">
              <div className="due-editor-field-head">
                <label>🔒 Bắt đầu làm bài</label>
                {draftStart && (
                  <button
                    type="button"
                    className="picker-chip-btn is-clear"
                    disabled={busy}
                    onClick={() => setDraftStart("")}
                  >
                    Mở ngay
                  </button>
                )}
              </div>
              <input
                type="datetime-local"
                className="due-datetime-input"
                value={draftStart}
                disabled={busy}
                onChange={(e) => setDraftStart(e.target.value)}
              />
            </div>

            <div className="due-editor-field">
              <div className="due-editor-field-head">
                <label>⏰ Hạn cuối nộp bài</label>
                {draftDue && (
                  <button
                    type="button"
                    className="picker-chip-btn is-clear"
                    disabled={busy}
                    onClick={() => setDraftDue("")}
                  >
                    Xóa hạn
                  </button>
                )}
              </div>
              <input
                type="datetime-local"
                className="due-datetime-input"
                value={draftDue}
                disabled={busy}
                onChange={(e) => setDraftDue(e.target.value)}
              />
            </div>
          </div>

          {invalidRange && (
            <small className="due-validation-error" role="alert">
              ⚠️ Hạn cuối nộp bài phải sau thời gian bắt đầu làm bài.
            </small>
          )}

          <div className="due-editor-actions">
            <button
              type="button"
              className="create-diagram-button due-save-btn"
              disabled={busy || invalidRange}
              onClick={async () => {
                await onSave({
                  startAt: localDateTimeInputToIso(draftStart),
                  dueAt: localDateTimeInputToIso(draftDue),
                });
                setEditing(false);
              }}
            >
              {busy ? "Đang lưu…" : "💾 Lưu thời gian"}
            </button>
            <button
              type="button"
              className="code-secondary-button"
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              Hủy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type TaskStartLockPanelProps = {
  startAt: string;
  taskKind: "erd" | "code";
  onUnlocked: () => void | Promise<void>;
};

export function TaskStartLockPanel({ startAt, taskKind, onUnlocked }: TaskStartLockPanelProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;

  useEffect(() => {
    let unlockedTriggered = false;
    const targetMs = new Date(startAt).getTime();
    if (!Number.isFinite(targetMs)) return;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs + 600 && !unlockedTriggered) {
        unlockedTriggered = true;
        void onUnlockedRef.current();
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [startAt]);

  const formattedStart = new Date(startAt).toLocaleString("vi-VN", {
    dateStyle: "full",
    timeStyle: "short",
  });
  const countdown = formatCountdown(startAt, nowMs);
  const reached = nowMs >= new Date(startAt).getTime();

  return (
    <section className="task-start-lock-card" role="status" aria-live="polite">
      <div className="task-start-lock-icon" aria-hidden="true">🔒</div>
      <div className="task-start-lock-body">
        <span className="dashboard-eyebrow">CHƯA ĐẾN THỜI GIAN BẮT ĐẦU LÀM BÀI</span>
        <h2>
          {taskKind === "code" ? "Bài tập Code đang được khóa theo lịch mở đề" : "Bài tập ERD đang được khóa theo lịch mở đề"}
        </h2>
        <p>
          Nội dung đề bài và khu vực làm bài sẽ tự động mở khóa khi đến đúng thời điểm bắt đầu. Bạn chưa thể nhận bài, xem đề hoặc nộp bài trước giờ mở.
        </p>
        <div className="task-start-lock-meta">
          <div className="task-start-lock-pill">
            <span>Thời gian mở bài</span>
            <strong>{formattedStart}</strong>
          </div>
          <div className="task-start-lock-pill is-countdown">
            <span>{reached ? "Đã đến giờ mở bài" : "Đếm ngược đến giờ mở"}</span>
            <strong className="task-start-lock-countdown">{reached ? "Đang mở khóa…" : countdown}</strong>
          </div>
        </div>
        {reached && (
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="create-diagram-button"
              onClick={() => void onUnlocked()}
            >
              🔄 Tải lại để bắt đầu làm bài
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
