"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export const MOBILE_MEDIA_QUERY =
  "(max-width: 768px), ((hover: none) and (pointer: coarse) and (max-height: 500px))";

export function isMobileViewport(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return mobile;
}

function PcMonitorIcon() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="20" height="14" rx="2.5" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 8h4" />
      <path d="M7 11.5h2.5" />
      <rect x="13.5" y="7.5" width="4" height="4.5" rx="0.8" />
    </svg>
  );
}

export function PcOnlyModal({
  open,
  onClose,
  featureName = "Bài tập ERD",
}: {
  open: boolean;
  onClose: () => void;
  featureName?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="create-backdrop pc-only-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="create-dialog pc-only-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pc-only-modal-title"
      >
        <button
          className="create-close"
          type="button"
          aria-label="Đóng"
          onClick={onClose}
        >
          ×
        </button>

        <div className="pc-only-icon-badge">
          <PcMonitorIcon />
        </div>

        <span className="pc-only-eyebrow">CHỈ HỖ TRỢ MÁY TÍNH (PC)</span>
        <h2 id="pc-only-modal-title">Chức năng này chỉ dành cho PC</h2>
        <p className="pc-only-desc">
          <strong>{featureName}</strong> cần màn hình lớn và chuột để thiết kế sơ đồ, chỉnh sửa bảng
          và nối quan hệ chính xác. Vui lòng mở trên máy tính (PC / Laptop) để sử dụng.
        </p>

        <div className="pc-only-modal-actions">
          <button
            type="button"
            className="create-diagram-button pc-only-ok-btn"
            onClick={onClose}
          >
            Đã hiểu
          </button>
          <div className="pc-only-quick-links">
            <Link
              href="/code-tasks"
              className="code-secondary-button action-btn-link"
              onClick={onClose}
            >
              💻 Code bài tập
            </Link>
            <Link
              href="/closure"
              className="code-secondary-button action-btn-link"
              onClick={onClose}
            >
              🔑 Tìm siêu khóa
            </Link>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}

export function PcOnlyNoticeCard({
  featureName = "Bài tập ERD",
}: {
  featureName?: string;
}) {
  return (
    <section className="pc-only-page-wrap">
      <div className="pc-only-card" role="status" aria-live="polite">
        <div className="pc-only-icon-badge">
          <PcMonitorIcon />
        </div>
        <span className="pc-only-eyebrow">CHỈ HỖ TRỢ MÁY TÍNH (PC)</span>
        <h1>Chức năng này chỉ dành cho PC</h1>
        <p className="pc-only-desc">
          <strong>{featureName}</strong> cần màn hình rộng và chuột để vẽ sơ đồ cơ sở dữ liệu,
          tạo bảng và nối khóa chính / khóa ngoại chính xác. Vui lòng truy cập bằng máy tính (PC / Laptop).
        </p>
        <div className="pc-only-card-actions">
          <Link href="/" className="create-diagram-button action-btn-link">
            ← Về trang chủ
          </Link>
          <Link href="/code-tasks" className="code-secondary-button action-btn-link">
            💻 Sang Code bài tập
          </Link>
          <Link href="/closure" className="code-secondary-button action-btn-link">
            🔑 Tìm siêu khóa
          </Link>
        </div>
      </div>
    </section>
  );
}

export function PcOnlyInlineNotice({
  title = "Phần code chỉ dành cho PC",
  description = "Bạn vẫn có thể xem đầy đủ đề bài, hạn nộp, tiến độ và chi tiết chấm điểm trên điện thoại. Để viết code và chạy thử, vui lòng mở trên máy tính (PC / Laptop).",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="pc-only-inline-box" role="status" aria-live="polite">
      <div className="pc-only-icon-badge is-compact">
        <PcMonitorIcon />
      </div>
      <span className="pc-only-eyebrow">CHỈ HỖ TRỢ MÁY TÍNH (PC)</span>
      <h3>{title}</h3>
      <p className="pc-only-desc">{description}</p>
    </div>
  );
}
