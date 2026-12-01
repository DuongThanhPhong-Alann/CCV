"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppTopbar from "@/components/app-topbar";
import { isActivityAdminEmail } from "@/lib/activity-types";
import { readJsonResponse } from "@/lib/read-json-response";
import { cacheAccountName, clearPostLoginTransition } from "@/lib/session-activity";

type Account = {
  id: string;
  name: string | null;
  email: string | null;
  image?: string | null;
};

type FloatingNote = {
  id: string;
  icon: string;
  title: string;
  caption: string;
  tone: "blue" | "teal" | "gold" | "violet" | "orange";
  slot: "tl" | "tr" | "ml" | "mr" | "bc";
};

const FLOATING_NOTES: FloatingNote[] = [
  {
    id: "erd",
    icon: "📁",
    title: "Sơ đồ ERD",
    caption: "Phác thảo bảng, khóa & xuất SQL",
    tone: "blue",
    slot: "tl",
  },
  {
    id: "tasks",
    icon: "📝",
    title: "Bài tập ERD",
    caption: "Chuẩn hóa 1NF – BCNF & lời giải mẫu",
    tone: "teal",
    slot: "tr",
  },
  {
    id: "code",
    icon: "💻",
    title: "Code bài tập",
    caption: "Lập trình & chạy thử ngay trên web",
    tone: "gold",
    slot: "ml",
  },
  {
    id: "web",
    icon: "🎨",
    title: "Thiết kế Web",
    caption: "Kéo thả tự do, xuất HTML · CSS · JS",
    tone: "violet",
    slot: "mr",
  },
  {
    id: "closure",
    icon: "🔑",
    title: "Tìm siêu khóa",
    caption: "Bao đóng thuộc tính & khóa ứng viên",
    tone: "orange",
    slot: "bc",
  },
];

export default function HomeWelcome({ initialAccount }: { initialAccount: Account }) {
  const router = useRouter();
  const [account, setAccount] = useState<Account>(initialAccount);

  useEffect(() => {
    clearPostLoginTransition();
    void fetch("/api/account", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        const data = await readJsonResponse<{ user?: Account }>(res);
        if (data.user) {
          setAccount(data.user);
          cacheAccountName(data.user.email, data.user.name);
        }
      })
      .catch(() => {});
  }, [router]);

  const displayName =
    account.name?.trim() ||
    (account.email ? account.email.split("@")[0] : "") ||
    "bạn";

  return (
    <main className="home-welcome-page">
      <AppTopbar
        active="home"
        account={account}
        showActivity={isActivityAdminEmail(account.email)}
        onAvatarUpdated={(image) => setAccount((prev) => ({ ...prev, image }))}
      />

      <section className="home-welcome-stage" aria-label="Trang chủ giới thiệu">
        {/* Ambient drifting color clouds */}
        <div className="home-aurora-blob blob-blue" aria-hidden="true" />
        <div className="home-aurora-blob blob-violet" aria-hidden="true" />
        <div className="home-aurora-blob blob-teal" aria-hidden="true" />

        <div className="home-art-canvas">
          {/* Playful hand-drawn dashed orbital curves connecting the floating ideas */}
          <svg
            className="home-art-curves"
            viewBox="0 0 1160 580"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M170 115 C 330 40, 420 175, 580 185 C 740 195, 830 70, 985 125"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />
            <path
              d="M145 330 C 280 420, 415 395, 560 475 C 715 535, 875 430, 1000 345"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="5 9"
              strokeLinecap="round"
            />
            <circle cx="248" cy="182" r="4.5" fill="currentColor" opacity="0.45" />
            <circle cx="912" cy="188" r="4.5" fill="currentColor" opacity="0.45" />
            <circle cx="290" cy="430" r="4" fill="currentColor" opacity="0.4" />
            <circle cx="870" cy="436" r="4" fill="currentColor" opacity="0.4" />
          </svg>

          {/* Tiny floating whimsical doodles/stamps */}
          <span className="home-float-doodle doodle-1" aria-hidden="true">✦ 1NF → BCNF</span>
          <span className="home-float-doodle doodle-2" aria-hidden="true">{"</>"}</span>
          <span className="home-float-doodle doodle-3" aria-hidden="true">{"{ SQL }"}</span>
          <span className="home-float-doodle doodle-4" aria-hidden="true">★</span>

          {/* Central Editorial Greeting */}
          <header className="home-center-hero">
            <span className="home-sticker-eyebrow">✨ CHÀO MỪNG ĐẾN VỚI WEB HỌC TẬP</span>
            <h1>
              Xin chào,
              <span className="home-name-wrap">
                <span className="home-hero-name">{displayName}</span>
                <svg
                  className="home-name-wave"
                  viewBox="0 0 240 16"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 11 C 46 2, 92 16, 138 7 C 176 0, 208 13, 236 6"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="home-hero-sub">
              Không gian tự do để vẽ lược đồ, luyện code, tìm siêu khóa và sáng tạo giao diện web theo cách của riêng bạn.
            </p>
            <div className="home-nav-hint" aria-hidden="true">
              <span>↑</span> Chọn mục bất kỳ trên thanh phía trên để bắt đầu
            </div>
          </header>

          {/* 5 Asymmetrical Floating Showcase Cards (Non-clickable, pure visual intro) */}
          <div className="home-floating-cluster" aria-label="Giới thiệu các chức năng nổi bật">
            {FLOATING_NOTES.map((note) => (
              <article
                key={note.id}
                className={`home-float-note slot-${note.slot} tone-${note.tone}`}
              >
                <span className="home-float-icon" aria-hidden="true">
                  {note.icon}
                </span>
                <div className="home-float-copy">
                  <strong>{note.title}</strong>
                  <p>{note.caption}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
