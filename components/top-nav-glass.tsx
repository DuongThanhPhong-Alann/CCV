"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isMobileViewport, PcOnlyModal, useIsMobile } from "@/components/pc-only-notice";

export type TopNavKey = "diagrams" | "tasks" | "code-tasks" | "closure" | "activity";

type NavItem = {
  key: TopNavKey;
  href: string;
  label: string;
  tone: "blue" | "teal" | "gold" | "orange" | "burgundy";
  pcOnlyOnMobile?: boolean;
};

const ALL_NAV_ITEMS: NavItem[] = [
  { key: "diagrams", href: "/", label: "📁 Sơ đồ của tôi", tone: "blue" },
  { key: "tasks", href: "/tasks", label: "📝 Bài tập ERD", tone: "teal", pcOnlyOnMobile: true },
  { key: "code-tasks", href: "/code-tasks", label: "💻 Code bài tập", tone: "gold" },
  { key: "closure", href: "/closure", label: "🔑 Tìm siêu khóa", tone: "orange" },
  { key: "activity", href: "/activity", label: "📊 Hoạt động", tone: "burgundy" },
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
  const [pcOnlyOpen, setPcOnlyOpen] = useState(false);
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);

  const items = showActivity
    ? ALL_NAV_ITEMS
    : ALL_NAV_ITEMS.filter((item) => item.key !== "activity");

  useEffect(() => {
    if (!isMobile || !activeLinkRef.current) return;
    activeLinkRef.current.scrollIntoView({
      behavior: "auto",
      inline: "center",
      block: "nearest",
    });
  }, [active, isMobile]);

  return (
    <div className="topnav-glass-wrap">
      <nav className="topnav-entry-group" aria-label="Điều hướng chính">
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              ref={isActive ? activeLinkRef : undefined}
              href={item.href}
              className={`topnav-entry-btn tone-${item.tone} ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={(event) => {
                if (item.pcOnlyOnMobile && (isMobile || isMobileViewport())) {
                  event.preventDefault();
                  setPcOnlyOpen(true);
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
      <PcOnlyModal
        open={pcOnlyOpen}
        onClose={() => setPcOnlyOpen(false)}
        featureName="Bài tập ERD"
      />
    </div>
  );
}
