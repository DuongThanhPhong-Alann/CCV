"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isMobileViewport, PcOnlyModal, useIsMobile } from "@/components/pc-only-notice";

export type TopNavKey = "home" | "diagrams" | "tasks" | "code-tasks" | "web-builder" | "closure" | "activity";

type NavEntry =
  | {
      kind: "link";
      key: "diagrams" | "web-builder" | "closure" | "activity";
      href: string;
      label: string;
      tone: "blue" | "violet" | "orange" | "burgundy";
      pcOnlyOnMobile?: boolean;
    }
  | {
      kind: "exercises-modal";
      key: "exercises";
      label: string;
      tone: "teal";
    };

const ALL_NAV_ENTRIES: NavEntry[] = [
  { kind: "link", key: "diagrams", href: "/diagrams", label: "📁 Sơ đồ của tôi", tone: "blue" },
  { kind: "exercises-modal", key: "exercises", label: "📚 Bài tập", tone: "teal" },
  {
    kind: "link",
    key: "web-builder",
    href: "/web-builder",
    label: "🎨 Thiết kế Web",
    tone: "violet",
    pcOnlyOnMobile: true,
  },
  { kind: "link", key: "closure", href: "/closure", label: "🔑 Tìm siêu khóa", tone: "orange" },
  { kind: "link", key: "activity", href: "/activity", label: "📊 Hoạt động", tone: "burgundy" },
];

export default function TopNavGlass({
  active,
  showActivity = false,
  breadcrumb,
}: {
  active: TopNavKey;
  showActivity?: boolean;
  breadcrumb?: string;
}) {
  const isMobile = useIsMobile();
  const [pcOnlyFeature, setPcOnlyFeature] = useState<string | null>(null);
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const activeItemRef = useRef<HTMLElement | null>(null);

  const items = showActivity
    ? ALL_NAV_ENTRIES
    : ALL_NAV_ENTRIES.filter((item) => item.key !== "activity");

  useEffect(() => {
    if (!isMobile || !activeItemRef.current) return;
    activeItemRef.current.scrollIntoView({
      behavior: "auto",
      inline: "center",
      block: "nearest",
    });
  }, [active, isMobile]);

  useEffect(() => {
    if (!exerciseModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExerciseModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exerciseModalOpen]);

  const isExerciseActive = active === "tasks" || active === "code-tasks";

  return (
    <div className="topnav-glass-wrap">
      <nav className="topnav-entry-group" aria-label="Điều hướng chính">
        {items.map((item) => {
          if (item.kind === "exercises-modal") {
            return (
              <button
                key={item.key}
                ref={(node) => {
                  if (isExerciseActive) activeItemRef.current = node;
                }}
                type="button"
                className={`topnav-entry-btn tone-${item.tone} ${isExerciseActive ? "active" : ""}`}
                aria-haspopup="dialog"
                aria-expanded={exerciseModalOpen}
                onClick={() => setExerciseModalOpen(true)}
              >
                <span>{item.label}</span>
                <span className="topnav-caret" aria-hidden="true">▾</span>
              </button>
            );
          }

          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              ref={(node) => {
                if (isActive) activeItemRef.current = node;
              }}
              href={item.href}
              className={`topnav-entry-btn tone-${item.tone} ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={(event) => {
                if (item.pcOnlyOnMobile && (isMobile || isMobileViewport())) {
                  event.preventDefault();
                  setPcOnlyFeature("Thiết kế Web");
                }
              }}
            >
              <span>{item.label}</span>
              {item.pcOnlyOnMobile && isMobile && (
                <span className="topnav-pc-tag" aria-hidden="true">PC</span>
              )}
            </Link>
          );
        })}
      </nav>
      {breadcrumb && <span className="topnav-breadcrumb">› {breadcrumb}</span>}

      {exerciseModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="create-backdrop exercise-picker-backdrop"
            onClick={(event) => {
              if (event.target === event.currentTarget) setExerciseModalOpen(false);
            }}
          >
            <section
              className="create-dialog exercise-picker-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="exercise-picker-title"
            >
              <button
                className="create-close"
                type="button"
                aria-label="Đóng"
                onClick={() => setExerciseModalOpen(false)}
              >
                ×
              </button>

              <span className="exercise-picker-eyebrow">CHỌN KHÔNG GIAN LÀM BÀI</span>
              <h2 id="exercise-picker-title">Bạn muốn vào mục bài tập nào?</h2>
              <p className="exercise-picker-sub">
                Chọn loại bài tập bên dưới để xem danh sách đề được giao, kho đề và kết quả chấm điểm.
              </p>

              <div className="exercise-picker-grid">
                <Link
                  href="/tasks"
                  className={`exercise-picker-card tone-erd ${active === "tasks" ? "is-current" : ""}`}
                  onClick={(event) => {
                    if (isMobile || isMobileViewport()) {
                      event.preventDefault();
                      setExerciseModalOpen(false);
                      setPcOnlyFeature("Bài tập ERD");
                      return;
                    }
                    setExerciseModalOpen(false);
                  }}
                >
                  <div className="exercise-picker-card-top">
                    <span className="exercise-picker-icon">📝</span>
                    {active === "tasks" ? (
                      <span className="exercise-picker-badge">Đang mở</span>
                    ) : isMobile ? (
                      <span className="exercise-picker-badge is-pc">Chỉ PC</span>
                    ) : null}
                  </div>
                  <strong>Bài tập ERD</strong>
                  <p>Vẽ sơ đồ cơ sở dữ liệu, kiểm tra chuẩn 1NF–BCNF, nộp bài & xem lời giải mẫu.</p>
                  <span className="exercise-picker-go">Mở Bài tập ERD →</span>
                </Link>

                <Link
                  href="/code-tasks"
                  className={`exercise-picker-card tone-code ${active === "code-tasks" ? "is-current" : ""}`}
                  onClick={() => setExerciseModalOpen(false)}
                >
                  <div className="exercise-picker-card-top">
                    <span className="exercise-picker-icon">💻</span>
                    {active === "code-tasks" && (
                      <span className="exercise-picker-badge">Đang mở</span>
                    )}
                  </div>
                  <strong>Code bài tập</strong>
                  <p>Thực hành lập trình Web/Code trực tuyến, chạy thử kết quả, nộp bài & nhận chấm điểm.</p>
                  <span className="exercise-picker-go">Mở Code bài tập →</span>
                </Link>
              </div>
            </section>
          </div>,
          document.body,
        )}

      <PcOnlyModal
        open={Boolean(pcOnlyFeature)}
        onClose={() => setPcOnlyFeature(null)}
        featureName={pcOnlyFeature ?? "Bài tập ERD"}
      />
    </div>
  );
}
