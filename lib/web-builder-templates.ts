import {
  DEFAULT_PAGE_CONFIG,
  SAMPLE_IMAGE_PRESETS,
  createWebElement,
  defaultJsAction,
  type WebElement,
  type WebPageConfig,
} from "@/lib/web-builder-types";

export type WebPageTemplate = {
  id: string;
  label: string;
  desc: string;
  badge: string;
  build: () => { page: WebPageConfig; elements: WebElement[] };
};

export function createStarterLandingElements(): WebElement[] {
  const nav = createWebElement("navbar", 40, 24, 1);
  nav.width = 920;

  const badge = createWebElement("badge", 60, 120, 2);
  badge.text = "🚀 WEB DESIGN STUDIO PRO";
  badge.width = 216;

  const title = createWebElement("heading", 60, 166, 3);
  title.domId = "heroTitle";
  title.text = "Thiết kế giao diện Web cực nhanh";
  title.width = 468;
  title.height = 96;
  title.style.fontSize = 36;
  title.style.gradientText = true;
  title.style.useGradient = true;
  title.style.backgroundColor = "#2563eb";
  title.style.useMidColor = true;
  title.style.gradientColorMid = "#7c3aed";
  title.style.gradientColor2 = "#ec4899";

  const desc = createWebElement("paragraph", 60, 270, 4);
  desc.text =
    "Kéo thả chữ, ảnh, video, thẻ KPI, bảng dữ liệu và nút bấm vào bất kỳ vị trí nào. Tùy chỉnh 40+ gradient, họa tiết nền, bóng đổ 3D, xoay 3D rồi xuất ngay HTML, CSS và JavaScript.";
  desc.width = 456;
  desc.height = 94;

  const btnPrimary = createWebElement("button", 60, 382, 5);
  btnPrimary.domId = "btnAction";
  btnPrimary.text = "Thử tương tác JS ▶";
  btnPrimary.width = 192;
  btnPrimary.style.shadow = "elevated";
  btnPrimary.style.hoverEffect = "pop3d";
  btnPrimary.jsAction = defaultJsAction({
    type: "changeText",
    targetId: "heroTitle",
    newValue: "🎉 JavaScript đã hoạt động!",
  });

  const btnCounter = createWebElement("button", 268, 382, 6);
  btnCounter.domId = "btnCount";
  btnCounter.text = "Đếm lượt bấm: 0";
  btnCounter.width = 186;
  btnCounter.style.useGradient = false;
  btnCounter.style.backgroundColor = "#ffffff";
  btnCounter.style.color = "#1d4ed8";
  btnCounter.style.borderWidth = 2.5;
  btnCounter.style.borderColor = "#1d4ed8";
  btnCounter.style.shadow = "brutalBlue";
  btnCounter.style.hoverEffect = "sinkShadow";
  btnCounter.jsAction = defaultJsAction({ type: "counter" });

  const heroImg = createWebElement("image", 556, 120, 7);
  heroImg.width = 388;
  heroImg.height = 290;
  heroImg.style.borderRadius = 22;
  heroImg.style.shadow = "deep3d";
  heroImg.style.perspective = 900;
  heroImg.style.rotateY = -6;
  heroImg.style.hoverEffect = "flip3d";

  const card1 = createWebElement("card", 60, 464, 8);
  card1.width = 280;
  card1.height = 152;
  card1.text = "🌈 40+ Gradient & Mesh";
  card1.subText =
    "Gradient 3 màu, xoay nón, họa tiết chấm bi/lưới, Mesh cực quang và chữ chuyển sắc.";

  const card2 = createWebElement("card", 360, 464, 9);
  card2.width = 280;
  card2.height = 152;
  card2.text = "🌑 26 Bóng đổ & Xoay 3D";
  card2.subText =
    "Bóng nâng nổi, Clay 3D, Neumorphism, bóng theo viền hình cắt và góc nhìn 3D thật.";

  const card3 = createWebElement("card", 660, 464, 10);
  card3.width = 280;
  card3.height = 152;
  card3.text = "⚡ Xuất HTML · CSS · JS";
  card3.subText =
    "Tách riêng 3 file chuẩn kèm 10 hành động JavaScript có sẵn để bạn code mở rộng ngay.";

  return [nav, badge, title, desc, btnPrimary, btnCounter, heroImg, card1, card2, card3];
}

function createGlassLoginTemplate(): { page: WebPageConfig; elements: WebElement[] } {
  const page: WebPageConfig = {
    ...DEFAULT_PAGE_CONFIG,
    title: "Đăng nhập — Glassmorphism Studio",
    width: 1000,
    height: 660,
    backgroundColor: "#0f172a",
    useGradient: true,
    gradientType: "linear",
    useMidColor: true,
    gradientColorMid: "#312e81",
    gradientColor2: "#701a75",
    gradientAngle: 135,
    pattern: "meshCyber",
  };

  const orb1 = createWebElement("circle", 176, 84, 1);
  orb1.width = 200;
  orb1.height = 200;
  orb1.style.backgroundColor = "#06b6d4";
  orb1.style.gradientColor2 = "#3b82f6";
  orb1.style.useGradient = true;
  orb1.style.opacity = 72;
  orb1.style.blur = 2;
  orb1.style.animation = "float";
  orb1.style.animationDuration = 4.5;

  const orb2 = createWebElement("circle", 640, 390, 2);
  orb2.width = 210;
  orb2.height = 210;
  orb2.style.backgroundColor = "#ec4899";
  orb2.style.gradientColor2 = "#f59e0b";
  orb2.style.useGradient = true;
  orb2.style.opacity = 70;
  orb2.style.animation = "float";
  orb2.style.animationDuration = 5.2;

  const glassBox = createWebElement("box", 290, 96, 3);
  glassBox.domId = "loginCard";
  glassBox.name = "Thẻ Kính mờ";
  glassBox.width = 420;
  glassBox.height = 468;
  glassBox.style.backgroundColor = "#0f172a";
  glassBox.style.opacity = 80;
  glassBox.style.backdropBlur = 18;
  glassBox.style.borderWidth = 1.5;
  glassBox.style.borderColor = "#64748b";
  glassBox.style.borderRadius = 24;
  glassBox.style.shadow = "strong";

  const icon = createWebElement("iconBox", 466, 124, 4);
  icon.text = "🔐";
  icon.style.backgroundColor = "#38bdf8";
  icon.style.gradientColor2 = "#8b5cf6";
  icon.style.shadow = "neonBlue";

  const title = createWebElement("heading", 330, 206, 5);
  title.domId = "loginTitle";
  title.text = "Chào mừng trở lại";
  title.width = 340;
  title.height = 44;
  title.style.fontSize = 26;
  title.style.textAlign = "center";
  title.style.color = "#ffffff";
  title.style.textShadow = "neonBlue";

  const sub = createWebElement("paragraph", 330, 250, 6);
  sub.text = "Đăng nhập tài khoản học viên để tiếp tục thực hành";
  sub.width = 340;
  sub.height = 38;
  sub.style.fontSize = 13;
  sub.style.textAlign = "center";
  sub.style.color = "#cbd5e1";

  const email = createWebElement("input", 336, 304, 7);
  email.domId = "inputEmail";
  email.placeholder = "Email của bạn (vd: an@gmail.com)";
  email.width = 328;
  email.style.backgroundColor = "#1e293b";
  email.style.color = "#ffffff";
  email.style.borderColor = "#475569";

  const pass = createWebElement("input", 336, 362, 8);
  pass.domId = "inputPassword";
  pass.placeholder = "Mật khẩu...";
  pass.width = 328;
  pass.style.backgroundColor = "#1e293b";
  pass.style.color = "#ffffff";
  pass.style.borderColor = "#475569";

  const remember = createWebElement("checkbox", 336, 418, 9);
  remember.text = "Ghi nhớ đăng nhập";
  remember.style.color = "#e2e8f0";

  const btnLogin = createWebElement("button", 336, 466, 10);
  btnLogin.domId = "btnLogin";
  btnLogin.text = "Đăng nhập ngay →";
  btnLogin.width = 328;
  btnLogin.height = 48;
  btnLogin.style.backgroundColor = "#06b6d4";
  btnLogin.style.useGradient = true;
  btnLogin.style.useMidColor = true;
  btnLogin.style.gradientColorMid = "#3b82f6";
  btnLogin.style.gradientColor2 = "#8b5cf6";
  btnLogin.style.shadow = "neonBlue";
  btnLogin.style.animation = "gradientFlow";
  btnLogin.style.animationDuration = 4;
  btnLogin.jsAction = defaultJsAction({
    type: "custom",
    customCode: `const email = document.getElementById("inputEmail")?.value?.trim();\nconst title = document.getElementById("loginTitle");\nif (!email) {\n  alert("Vui lòng nhập email trước khi đăng nhập!");\n} else if (title) {\n  title.textContent = "Xin chào, " + email + "!";\n}`,
  });

  return {
    page,
    elements: [orb1, orb2, glassBox, icon, title, sub, email, pass, remember, btnLogin],
  };
}

function createPortfolioTemplate(): { page: WebPageConfig; elements: WebElement[] } {
  const page: WebPageConfig = {
    ...DEFAULT_PAGE_CONFIG,
    title: "Portfolio Cá nhân — Web Developer",
    width: 1000,
    height: 700,
    backgroundColor: "#f8fafc",
    useGradient: false,
    pattern: "dots",
  };

  const banner = createWebElement("box", 40, 28, 1);
  banner.name = "Ảnh bìa Gradient";
  banner.width = 920;
  banner.height = 176;
  banner.style.backgroundColor = "#0f172a";
  banner.style.useGradient = true;
  banner.style.useMidColor = true;
  banner.style.gradientColorMid = "#312e81";
  banner.style.gradientColor2 = "#be185d";
  banner.style.pattern = "meshAurora";
  banner.style.borderWidth = 0;
  banner.style.borderRadius = 22;
  banner.style.shadow = "elevated";

  const avatar = createWebElement("avatar", 80, 132, 2);
  avatar.width = 128;
  avatar.height = 128;
  avatar.imageUrl = SAMPLE_IMAGE_PRESETS[3].url;
  avatar.style.borderWidth = 4;
  avatar.style.shadow = "strong";

  const name = createWebElement("heading", 232, 212, 3);
  name.domId = "profileName";
  name.text = "Nguyễn Minh Anh";
  name.width = 340;
  name.height = 46;
  name.style.fontSize = 30;

  const role = createWebElement("badge", 568, 220, 4);
  role.text = "⚡ FULL-STACK DEVELOPER";
  role.width = 200;
  role.style.backgroundColor = "#f3e8ff";
  role.style.color = "#7c3aed";
  role.style.borderColor = "#c4b5fd";

  const bio = createWebElement("paragraph", 232, 260, 5);
  bio.text =
    "Sinh viên CNTT đam mê xây dựng ứng dụng Web tương tác, UI/UX hiện đại và tối ưu cơ sở dữ liệu.";
  bio.width = 500;
  bio.height = 54;

  const contactBtn = createWebElement("button", 772, 218, 6);
  contactBtn.domId = "btnCopyEmail";
  contactBtn.text = "📋 Sao chép Email";
  contactBtn.width = 176;
  contactBtn.style.backgroundColor = "#2563eb";
  contactBtn.style.gradientColor2 = "#06b6d4";
  contactBtn.jsAction = defaultJsAction({
    type: "copyText",
    newValue: "minhanh.dev@gmail.com",
    message: "Đã sao chép email minhanh.dev@gmail.com!",
  });

  const p1 = createWebElement("progress", 64, 344, 7);
  p1.text = "HTML5 / CSS3 / Responsive UI";
  p1.progressValue = 92;
  p1.width = 410;
  p1.accentColor = "#2563eb";

  const p2 = createWebElement("progress", 64, 414, 8);
  p2.text = "JavaScript (ES6+) & TypeScript";
  p2.progressValue = 86;
  p2.width = 410;
  p2.accentColor = "#7c3aed";

  const p3 = createWebElement("progress", 64, 484, 9);
  p3.text = "SQL / Supabase / Thiết kế ERD";
  p3.progressValue = 80;
  p3.width = 410;
  p3.accentColor = "#10b981";

  const tip = createWebElement("alert", 64, 562, 10);
  tip.width = 410;
  tip.height = 96;
  tip.text = "🎯 Đang tìm cơ hội Thực tập Frontend";
  tip.subText = "Sẵn sàng tham gia dự án React / Next.js & JavaScript.";

  const proj1 = createWebElement("card", 512, 344, 11);
  proj1.width = 436;
  proj1.height = 148;
  proj1.text = "🛒 Website Thương mại Điện tử";
  proj1.subText = "Giỏ hàng động bằng JavaScript, bộ lọc sản phẩm và hiệu ứng mượt mà.";
  proj1.style.shadow = "doubleLayer";

  const proj2 = createWebElement("card", 512, 510, 12);
  proj2.width = 436;
  proj2.height = 148;
  proj2.text = "🗂 Hệ thống Quản lý Học tập & ERD";
  proj2.subText = "Thiết kế lược đồ quan hệ chuẩn BCNF kèm chấm điểm tự động.";
  proj2.style.shadow = "doubleLayer";

  return {
    page,
    elements: [banner, avatar, name, role, bio, contactBtn, p1, p2, p3, tip, proj1, proj2],
  };
}

function createPricingTemplate(): { page: WebPageConfig; elements: WebElement[] } {
  const page: WebPageConfig = {
    ...DEFAULT_PAGE_CONFIG,
    title: "Bảng giá Dịch vụ — SaaS Pro",
    width: 1020,
    height: 680,
    backgroundColor: "#f8fafc",
    useGradient: true,
    gradientType: "linear",
    useMidColor: true,
    gradientColorMid: "#eff6ff",
    gradientColor2: "#f5f3ff",
    gradientAngle: 150,
    pattern: "gridFine",
  };

  const badge = createWebElement("badge", 422, 28, 1);
  badge.text = "💎 BẢNG GIÁ MINH BẠCH";
  badge.width = 176;

  const heading = createWebElement("heading", 210, 72, 2);
  heading.text = "Chọn gói phù hợp cho đội ngũ của bạn";
  heading.width = 600;
  heading.height = 52;
  heading.style.textAlign = "center";
  heading.style.fontSize = 32;
  heading.style.gradientText = true;
  heading.style.useGradient = true;
  heading.style.backgroundColor = "#1d4ed8";
  heading.style.gradientColor2 = "#9333ea";

  // Tier 1
  const t1 = createWebElement("card", 54, 166, 3);
  t1.width = 286;
  t1.height = 446;
  t1.text = "Starter · Miễn phí";
  t1.subText = "Phù hợp sinh viên bắt đầu học HTML, CSS & JS";
  t1.style.shadow = "doubleLayer";

  const t1List = createWebElement("list", 72, 282, 4);
  t1List.width = 250;
  t1List.height = 176;
  t1List.text = "✓ Kéo thả không giới hạn\n✓ 40+ màu Gradient\n✓ Xuất HTML + CSS + JS\n✓ Xem trước trực tiếp";

  const t1Btn = createWebElement("button", 78, 536, 5);
  t1Btn.domId = "btnStarter";
  t1Btn.text = "Bắt đầu miễn phí";
  t1Btn.width = 238;
  t1Btn.style.useGradient = false;
  t1Btn.style.backgroundColor = "#eff6ff";
  t1Btn.style.color = "#1d4ed8";
  t1Btn.style.borderWidth = 1.5;
  t1Btn.style.borderColor = "#93c5fd";
  t1Btn.style.shadow = "none";
  t1Btn.jsAction = defaultJsAction({ type: "alert", message: "Bạn đã chọn gói Starter Miễn phí!" });

  // Tier 2 (Highlighted Pro)
  const t2 = createWebElement("card", 366, 144, 6);
  t2.width = 288;
  t2.height = 486;
  t2.text = "Pro Studio · 199K/tháng";
  t2.subText = "Phổ biến nhất — đầy đủ hiệu ứng 3D & mẫu giao diện";
  t2.style.backgroundColor = "#0f172a";
  t2.style.useGradient = true;
  t2.style.gradientColor2 = "#1e1b4b";
  t2.style.color = "#ffffff";
  t2.style.borderWidth = 2;
  t2.style.borderColor = "#38bdf8";
  t2.style.shadow = "neonBlue";

  const t2Badge = createWebElement("badge", 434, 128, 7);
  t2Badge.text = "🔥 PHỔ BIẾN NHẤT";
  t2Badge.width = 152;
  t2Badge.style.backgroundColor = "#f97316";
  t2Badge.style.useGradient = true;
  t2Badge.style.gradientColor2 = "#ec4899";
  t2Badge.style.color = "#ffffff";
  t2Badge.style.borderWidth = 0;

  const t2List = createWebElement("list", 386, 268, 8);
  t2List.width = 248;
  t2List.height = 200;
  t2List.style.color = "#e2e8f0";
  t2List.text = "✓ Mọi tính năng gói Starter\n✓ 16 bộ Style 1-Click Pro\n✓ Hiệu ứng xoay 3D & Blend\n✓ Thư viện mẫu trang sẵn\n✓ Hỗ trợ ưu tiên 24/7";

  const t2Btn = createWebElement("button", 390, 554, 9);
  t2Btn.domId = "btnPro";
  t2Btn.text = "Nâng cấp Pro ngay 🚀";
  t2Btn.width = 240;
  t2Btn.style.backgroundColor = "#06b6d4";
  t2Btn.style.useGradient = true;
  t2Btn.style.useMidColor = true;
  t2Btn.style.gradientColorMid = "#3b82f6";
  t2Btn.style.gradientColor2 = "#a855f7";
  t2Btn.style.animation = "gradientFlow";
  t2Btn.style.animationDuration = 3.5;
  t2Btn.jsAction = defaultJsAction({ type: "alert", message: "Chào mừng bạn nâng cấp gói Pro Studio!" });

  // Tier 3
  const t3 = createWebElement("card", 680, 166, 10);
  t3.width = 286;
  t3.height = 446;
  t3.text = "Team · 499K/tháng";
  t3.subText = "Dành cho lớp học, câu lạc bộ & doanh nghiệp";
  t3.style.shadow = "doubleLayer";

  const t3List = createWebElement("list", 698, 282, 11);
  t3List.width = 250;
  t3List.height = 176;
  t3List.text = "✓ Tối đa 50 thành viên\n✓ Kho component dùng chung\n✓ Quản lý phiên bản bài nộp\n✓ Xuất mã sạch tích hợp CI";

  const t3Btn = createWebElement("button", 704, 536, 12);
  t3Btn.domId = "btnTeam";
  t3Btn.text = "Liên hệ tư vấn";
  t3Btn.width = 238;
  t3Btn.style.useGradient = false;
  t3Btn.style.backgroundColor = "#0f172a";
  t3Btn.style.color = "#ffffff";
  t3Btn.jsAction = defaultJsAction({ type: "alert", message: "Đội ngũ tư vấn sẽ liên hệ với bạn ngay!" });

  return {
    page,
    elements: [badge, heading, t1, t1List, t1Btn, t2, t2Badge, t2List, t2Btn, t3, t3List, t3Btn],
  };
}

function createDashboardTemplate(): { page: WebPageConfig; elements: WebElement[] } {
  const page: WebPageConfig = {
    ...DEFAULT_PAGE_CONFIG,
    title: "Dashboard Quản trị & Thống kê KPI",
    width: 1040,
    height: 690,
    backgroundColor: "#f1f5f9",
    useGradient: false,
    pattern: "none",
  };

  const nav = createWebElement("navbar", 32, 20, 1);
  nav.width = 976;
  nav.text = "📊 AdminStudio";
  nav.subText = "Tổng quan | Dự án | Học viên | Báo cáo";

  const s1 = createWebElement("stat", 32, 104, 2);
  s1.width = 228;
  s1.text = "12,480";
  s1.subText = "Tổng người dùng";
  s1.placeholder = "+18.4% tuần này";
  s1.accentColor = "#10b981";

  const s2 = createWebElement("stat", 281, 104, 3);
  s2.width = 228;
  s2.text = "98.6%";
  s2.subText = "Tỷ lệ hoàn thành";
  s2.placeholder = "+4.2% tháng này";
  s2.accentColor = "#2563eb";

  const s3 = createWebElement("stat", 530, 104, 4);
  s3.width = 228;
  s3.text = "342";
  s3.subText = "Dự án đã xuất bản";
  s3.placeholder = "+29 mới hôm nay";
  s3.accentColor = "#7c3aed";

  const s4 = createWebElement("stat", 779, 104, 5);
  s4.width = 228;
  s4.text = "4.9 ★";
  s4.subText = "Đánh giá trung bình";
  s4.placeholder = "Top 1% chất lượng";
  s4.accentColor = "#f59e0b";

  const tbl = createWebElement("table", 32, 250, 6);
  tbl.domId = "projectTable";
  tbl.width = 610;
  tbl.height = 248;
  tbl.text =
    "Tên dự án | Phụ trách | Trạng thái | Tiến độ\nCổng học tập ERD | Minh Anh | Hoàn thành | 100%\nWeb Builder Studio | Quốc Bảo | Đang chạy | 92%\nApp Điểm danh QR | Thùy Linh | Kiểm thử | 78%\nAPI Thống kê Mail | Hoàng Nam | Đang làm | 64%";

  const rightBox = createWebElement("card", 666, 250, 7);
  rightBox.width = 342;
  rightBox.height = 248;
  rightBox.text = "Mục tiêu quý này";
  rightBox.subText = "Theo dõi tiến độ thực tế theo nhóm tính năng";

  const pr1 = createWebElement("progress", 686, 342, 8);
  pr1.text = "Thiết kế giao diện UI";
  pr1.progressValue = 94;
  pr1.width = 300;
  pr1.accentColor = "#2563eb";

  const pr2 = createWebElement("progress", 686, 412, 9);
  pr2.text = "Tích hợp JavaScript & API";
  pr2.progressValue = 72;
  pr2.width = 300;
  pr2.accentColor = "#8b5cf6";

  const alertBox = createWebElement("alert", 32, 524, 10);
  alertBox.domId = "systemAlert";
  alertBox.width = 610;
  alertBox.height = 92;
  alertBox.text = "✅ Hệ thống đang hoạt động ổn định";
  alertBox.subText = "Tất cả API phản hồi dưới 120ms. Bấm nút bên phải để ẩn/hiện thông báo này bằng JS.";
  alertBox.accentColor = "#10b981";
  alertBox.style.backgroundColor = "#ecfdf5";
  alertBox.style.borderColor = "#6ee7b7";
  alertBox.style.color = "#065f46";

  const toggleBtn = createWebElement("button", 666, 524, 11);
  toggleBtn.domId = "btnToggleAlert";
  toggleBtn.text = "👁 Ẩn / Hiện thông báo";
  toggleBtn.width = 166;
  toggleBtn.height = 46;
  toggleBtn.jsAction = defaultJsAction({ type: "toggleElement", targetId: "systemAlert" });

  const promptBtn = createWebElement("button", 844, 524, 12);
  promptBtn.domId = "btnUpdateKpi";
  promptBtn.text = "✏️ Đổi thông báo";
  promptBtn.width = 164;
  promptBtn.height = 46;
  promptBtn.style.backgroundColor = "#7c3aed";
  promptBtn.style.gradientColor2 = "#ec4899";
  promptBtn.jsAction = defaultJsAction({
    type: "promptChange",
    targetId: "systemAlert",
    message: "Nhập nội dung thông báo mới:",
  });

  return {
    page,
    elements: [nav, s1, s2, s3, s4, tbl, rightBox, pr1, pr2, alertBox, toggleBtn, promptBtn],
  };
}

export const WEB_PAGE_TEMPLATES: WebPageTemplate[] = [
  {
    id: "landing",
    label: "🚀 Landing Page Hiện đại",
    desc: "Hero chữ gradient + ảnh xoay 3D + 2 nút JS tương tác + 3 thẻ tính năng",
    badge: "Phổ biến",
    build: () => ({
      page: { ...DEFAULT_PAGE_CONFIG, width: 1000, height: 660, backgroundColor: "#ffffff", pattern: "none" },
      elements: createStarterLandingElements(),
    }),
  },
  {
    id: "glassLogin",
    label: "🔐 Đăng nhập Glassmorphism",
    desc: "Nền Mesh Cyber tối + thẻ kính mờ + form nhập email & kiểm tra JS thật",
    badge: "Kính mờ",
    build: createGlassLoginTemplate,
  },
  {
    id: "portfolio",
    label: "🪪 Portfolio / CV Cá nhân",
    desc: "Banner cực quang + Avatar + thanh tiến độ kỹ năng + nút copy Email JS",
    badge: "Cá nhân",
    build: createPortfolioTemplate,
  },
  {
    id: "pricing",
    label: "💎 Bảng giá 3 Gói (Pricing)",
    desc: "3 cột bảng giá với thẻ Pro Neon nổi bật + nút Gradient tự chảy động",
    badge: "SaaS",
    build: createPricingTemplate,
  },
  {
    id: "dashboard",
    label: "📊 Dashboard Thống kê KPI",
    desc: "4 thẻ KPI + bảng dữ liệu + thanh tiến độ + nút ẩn/hiện & sửa bằng JS",
    badge: "Quản trị",
    build: createDashboardTemplate,
  },
];
