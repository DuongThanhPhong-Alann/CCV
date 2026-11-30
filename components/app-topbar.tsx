"use client";

import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import AccountAvatarButton, { type UserAccountInfo } from "@/components/account-avatar-button";
import ThemeToggle from "@/components/theme-toggle";
import TopNavGlass, { type TopNavKey } from "@/components/top-nav-glass";

export default function AppTopbar({
  active,
  account,
  showActivity = false,
  breadcrumb,
  onAvatarUpdated,
}: {
  active: TopNavKey;
  account: UserAccountInfo | null;
  showActivity?: boolean;
  breadcrumb?: string;
  onAvatarUpdated?: (image: string) => void;
}) {
  return (
    <header className="dashboard-topbar">
      <div className="dashboard-topbar-inner">
        <div className="dashboard-topbar-left">
          <Link className="dashboard-brand" href="/" aria-label="Trang chủ ERD Draw">
            <Image
              src="/erd-draw-logo.png"
              alt="ERD Draw"
              width={144}
              height={96}
              priority
              unoptimized
            />
          </Link>
          <div className="dashboard-nav-desktop">
            <TopNavGlass
              active={active}
              showActivity={showActivity}
              breadcrumb={breadcrumb}
            />
          </div>
        </div>

        <div className="dashboard-user">
          <ThemeToggle />
          <AccountAvatarButton account={account} onUpdated={onAvatarUpdated} />
          <div className="user-details">
            <strong>{account?.name || "Tài khoản"}</strong>
            <span>{account?.email}</span>
          </div>
          <button
            type="button"
            className="topbar-signout-btn"
            onClick={() => void signOut({ callbackUrl: "/login" })}
          >
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="dashboard-nav-mobile">
        <TopNavGlass
          active={active}
          showActivity={showActivity}
          breadcrumb={breadcrumb}
        />
      </div>
    </header>
  );
}
