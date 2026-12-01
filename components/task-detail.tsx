"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import AppTopbar from "@/components/app-topbar";
import BoxesLoader from "@/components/boxes-loader";
import {
  DueDateAssignField,
  DueDateEditorCard,
  TaskStartLockPanel,
  hasInvalidScheduleRange,
  isBeforeStartTime,
  localDateTimeInputToIso,
} from "@/components/due-date-control";
import ErdNormalFormCard from "@/components/erd-normal-form-card";
import ErdSolutionStudio from "@/components/erd-solution-studio";
import ErdSolutionViewer, { ErdSolutionLockedDialog } from "@/components/erd-solution-viewer";
import MultiRecipientPicker, { type RecipientAccount } from "@/components/multi-recipient-picker";
import { PcOnlyNoticeCard, useIsMobile } from "@/components/pc-only-notice";
import { isActivityAdminEmail } from "@/lib/activity-types";
import { analyzeErdNormalForm } from "@/lib/erd-normal-form";
import { readJsonResponse } from "@/lib/read-json-response";
import type { AssignmentTask } from "@/lib/task-types";

type ViewerRole = "creator" | "assignee";
type Account = { id: string; name: string | null; email: string | null; image?: string | null };

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

function statusLabel(task: {
  status: AssignmentTask["status"];
  startAt?: string | null;
  isLockedBeforeStart?: boolean;
  submission: { version: number } | null;
  grade: { submissionVersion: number } | null;
}) {
  if (task.status === "draft") return { label: "Trong kho", tone: "draft" };
  if (task.status === "declined") return { label: "Đã từ chối", tone: "declined" };
  if (task.isLockedBeforeStart || isBeforeStartTime(task.startAt)) {
    return { label: "Chưa đến giờ mở", tone: "locked" };
  }
  if (task.status === "invited") return { label: "Đang chờ phản hồi", tone: "waiting" };
  if (task.submission && task.grade?.submissionVersion === task.submission.version) return { label: "Đã chấm điểm", tone: "graded" };
  if (task.submission) return { label: "Đã nộp bài", tone: "submitted" };
  return { label: "Đang thực hiện", tone: "active" };
}

export default function TaskDetail({ taskId }: { taskId: string }) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const [account, setAccount] = useState<Account | null>(null);
  const [task, setTask] = useState<AssignmentTask | null>(null);
  const [viewerRole, setViewerRole] = useState<ViewerRole>("assignee");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [assignmentNotice, setAssignmentNotice] = useState("");
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [assignStartAtLocal, setAssignStartAtLocal] = useState("");
  const [assignDueAtLocal, setAssignDueAtLocal] = useState("");
  const [returnAssignee, setReturnAssignee] = useState("");
  const [solutionStudioOpen, setSolutionStudioOpen] = useState(false);
  const [solutionViewOpen, setSolutionViewOpen] = useState(false);
  const [solutionLockedOpen, setSolutionLockedOpen] = useState(false);

  const loadTask = async () => {
    setLoading(true);
    setError("");
    try {
      const [accountResponse, response] = await Promise.all([
        fetch("/api/account", { cache: "no-store" }),
        fetch(`/api/tasks/${taskId}`, { cache: "no-store" }),
      ]);
      if (accountResponse.status === 401 || response.status === 401) { router.replace("/login"); return; }
      const [accountResult, result] = await Promise.all([
        readJsonResponse<{ error?: string; user?: Account }>(accountResponse),
        readJsonResponse<{ error?: string; task?: AssignmentTask; viewerRole?: ViewerRole }>(response),
      ]);
      if (accountResult.user) setAccount(accountResult.user);
      if (!response.ok) throw new Error(result.error || "Không thể tải bài tập.");
      if (!result.task || !result.viewerRole) throw new Error("Máy chủ chưa trả về nội dung bài tập.");
      setTask(result.task);
      setViewerRole(result.viewerRole);
      setScore(result.task.grade?.score.toString() ?? "");
      setFeedback(result.task.grade?.feedback ?? "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Không thể tải bài tập.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setReturnAssignee(params.get("assignee") ?? "");
    }
    void loadTask();
  }, [taskId]);

  const assignTask = async (selectedRecipients: RecipientAccount[]) => {
    if (!selectedRecipients.length) return;
    if (hasInvalidScheduleRange(assignStartAtLocal, assignDueAtLocal)) {
      setError("Hạn nộp bài phải sau thời gian bắt đầu làm bài.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign",
          assignedToIds: selectedRecipients.map((item) => item.id),
          startAt: localDateTimeInputToIso(assignStartAtLocal),
          dueAt: localDateTimeInputToIso(assignDueAtLocal),
        }),
      });
      const result = await readJsonResponse<{ error?: string; assignedCount?: number; emailSentCount?: number; mailConfigured?: boolean }>(response);
      if (!response.ok) throw new Error(result.error || "Không thể giao bài tập.");
      const names = selectedRecipients.map((item) => item.name).join(", ");
      const mailNote =
        result.mailConfigured === false
          ? ""
          : typeof result.emailSentCount === "number"
            ? ` Đã gửi mail cho ${result.emailSentCount}/${result.assignedCount ?? selectedRecipients.length} học viên.`
            : "";
      setAssignmentNotice(`Đã giao đề cho ${result.assignedCount ?? selectedRecipients.length} người (${names}). Đề gốc vẫn nằm trong kho.${mailNote}`);
      await loadTask();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "Không thể giao bài tập.");
    } finally {
      setBusy(false);
    }
  };

  const updateDueDate = async (schedule: { startAt: string | null; dueAt: string | null }) => {
    setBusy(true);
    setError("");
    setAssignmentNotice("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateDueDate",
          startAt: schedule.startAt,
          dueAt: schedule.dueAt,
        }),
      });
      const result = await readJsonResponse<{ error?: string; updatedCount?: number; emailSentCount?: number; emailSent?: boolean }>(response);
      if (!response.ok) throw new Error(result.error || "Không thể cập nhật thời gian làm bài.");
      const sentInfo =
        result.emailSent || (result.emailSentCount ?? 0) > 0
          ? " Đã gửi email thông báo thời gian mới tới học viên."
          : "";
      setAssignmentNotice(`Đã cập nhật thời gian làm bài cho ${result.updatedCount ?? 1} lượt làm bài.${sentInfo}`);
      await loadTask();
    } catch (dueError) {
      setError(dueError instanceof Error ? dueError.message : "Không thể cập nhật thời gian làm bài.");
    } finally {
      setBusy(false);
    }
  };

  const saveAsDraft = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "saveAsDraft" }),
      });
      const result = await readJsonResponse<{ error?: string; id?: string }>(response);
      if (!response.ok || !result.id) throw new Error(result.error || "Không thể đưa đề vào kho.");
      router.push(`/tasks/${result.id}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Không thể đưa đề vào kho.");
    } finally {
      setBusy(false);
    }
  };

  const respond = async (action: "accept" | "decline") => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await readJsonResponse<{ error?: string; diagramId?: string }>(response);
      if (!response.ok) throw new Error(result.error || "Không thể cập nhật lời mời.");
      if (action === "accept" && result.diagramId) { router.push(`/diagrams/${result.diagramId}`); return; }
      await loadTask();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Không thể cập nhật bài tập.");
    } finally {
      setBusy(false);
    }
  };

  const gradeTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!score || Number(score) < 0 || Number(score) > 10) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "grade", score: Number(score), feedback }),
      });
      const result = await readJsonResponse<{ error?: string }>(response);
      if (!response.ok) throw new Error(result.error || "Không thể lưu điểm.");
      await loadTask();
    } catch (gradeError) {
      setError(gradeError instanceof Error ? gradeError.message : "Không thể lưu điểm.");
    } finally {
      setBusy(false);
    }
  };

  if (isMobile) {
    return (
      <main className="task-detail-page">
        <AppTopbar
          active="tasks"
          account={account}
          showActivity={isActivityAdminEmail(account?.email)}
          breadcrumb="Chi tiết"
          onAvatarUpdated={(image) => setAccount((prev) => (prev ? { ...prev, image } : prev))}
        />
        <PcOnlyNoticeCard featureName="Bài tập ERD" />
      </main>
    );
  }

  if (loading) return <div className="dashboard-loading"><BoxesLoader /><p>Đang tải bài tập…</p></div>;
  if (!task) return <main className="task-detail-page"><div className="task-detail-error"><h1>Không mở được bài tập</h1><p>{error || "Không tìm thấy bài tập."}</p><Link href="/tasks">Về danh sách bài tập</Link></div></main>;

  const isCreator = viewerRole === "creator";
  const isScheduledLocked =
    task.status !== "draft" &&
    task.status !== "declined" &&
    Boolean(task.isLockedBeforeStart || isBeforeStartTime(task.startAt));
  const lockedForAssignee = !isCreator && isScheduledLocked;
  const assignInvalidSchedule = hasInvalidScheduleRange(assignStartAtLocal, assignDueAtLocal);
  const submission = lockedForAssignee ? null : task.submission;
  const submissionNormalForm = submission
    ? submission.normalForm ?? analyzeErdNormalForm(submission.entities ?? [], submission.relations ?? [])
    : null;
  const state = statusLabel(task);
  const hasSolution = Boolean(task.hasSolution || (task.solution && task.solution.entities.length > 0));
  const canViewSolution = Boolean(isCreator || (task.canViewSolution ?? (submission && task.grade)));
  const entityNames = new Map((submission?.entities ?? []).map((entity) => [entity.id ?? "", entity.name || "Bảng chưa đặt tên"]));

  const handleOpenSolution = () => {
    if (!isCreator && !canViewSolution) {
      setSolutionLockedOpen(true);
      return;
    }
    if (!task.solution || task.solution.entities.length === 0) {
      setAssignmentNotice("Giảng viên chưa cập nhật lời giải mẫu cho bài tập này.");
      return;
    }
    setSolutionViewOpen(true);
  };

  return <main className="task-detail-page">
    <AppTopbar
      active="tasks"
      account={account}
      showActivity={isActivityAdminEmail(account?.email)}
      breadcrumb="Chi tiết"
      onAvatarUpdated={(image) => setAccount((prev) => (prev ? { ...prev, image } : prev))}
    />

    <section className="task-detail-content">
      <div className="task-detail-top-nav">
        <Link
          className="task-back-link"
          href={returnAssignee ? `/tasks?scope=sent&assignee=${encodeURIComponent(returnAssignee)}` : "/tasks"}
        >
          {returnAssignee
            ? `← Quay lại bài đã giao cho ${task.assignedToName || "người này"}`
            : "← Quay lại danh sách bài tập"}
        </Link>
        <span className={`task-state task-state-${state.tone}`}>
          <span className="task-state-dot" />
          {state.label}
        </span>
      </div>

      {error && <div className="dashboard-error" role="alert"><span>{error}</span><button type="button" onClick={() => setError("")}>Đóng</button></div>}
      {assignmentNotice && <div className="task-assignment-message" role="status"><span>{assignmentNotice}</span><button type="button" onClick={() => setAssignmentNotice("")}>Đóng</button></div>}

      <article className="task-detail-card">
        <div className="task-detail-heading">
          <div>
            <span className="dashboard-eyebrow">CHI TIẾT BÀI TẬP</span>
            <h1>{task.title}</h1>
          </div>
          <div className="task-detail-dates-col">
            <span className="task-detail-date">🕒 Ngày tạo: {formatDate(task.createdAt)}</span>
            {task.startAt && (
              <span className={`start-pill ${isScheduledLocked ? "is-locked" : ""}`}>
                {isScheduledLocked ? "🔒 Mở bài lúc:" : "🚀 Bắt đầu:"} {formatDate(task.startAt)}
              </span>
            )}
            {task.dueAt && <span className="due-pill">⏰ Hạn nộp: {formatDate(task.dueAt)}</span>}
          </div>
        </div>

        {/* Task description box or locked countdown panel */}
        {lockedForAssignee && task.startAt ? (
          <TaskStartLockPanel startAt={task.startAt} taskKind="erd" onUnlocked={loadTask} />
        ) : (
          <div className="task-description-box">
            <div className="task-description-header">
              <span>📋 NỘI DUNG ĐỀ BÀI</span>
            </div>
            <p>{task.description}</p>
          </div>
        )}

        {/* People involved */}
        <div className="task-people-grid">
          <div className="task-person-card">
            <span className="person-role-tag">👤 NGƯỜI GIAO ĐỀ</span>
            <strong>{task.createdByName}</strong>
            <small>{task.createdByEmail}</small>
          </div>
          <div className="task-person-card">
            <span className="person-role-tag">🎯 NGƯỜI LÀM BÀI</span>
            <strong>{task.assignedToName || "Chưa chọn người nhận"}</strong>
            <small>{task.assignedToEmail || "Đề trong kho · Chưa giao"}</small>
          </div>
        </div>

        {/* Dedicated Solution Studio CTA for Creator */}
        {isCreator && (
          <section className="erd-solution-cta-card">
            <div className="erd-solution-cta-copy">
              <span className="dashboard-eyebrow">ĐÁP ÁN MẪU (SQL / SUPABASE → ERD TỰ ĐỘNG)</span>
              <h2>
                {hasSolution && task.solution
                  ? `Đã thiết lập lời giải mẫu (${task.solution.entities.length} bảng · ${task.solution.relations.length} quan hệ)`
                  : "Thiết lập lời giải mẫu bằng câu lệnh SQL / Supabase"}
              </h2>
              <p>
                {hasSolution
                  ? "Học viên chỉ xem được đáp án mẫu sau khi đã nộp bài và được bạn chấm điểm."
                  : "Dán câu lệnh CREATE TABLE / ALTER TABLE từ SQL hoặc Supabase — hệ thống sẽ tự động tạo bảng, khóa chính, khóa ngoại, ràng buộc và các mối quan hệ."}
              </p>
            </div>
            <div className="erd-solution-cta-actions">
              {hasSolution && task.solution && (
                <button
                  type="button"
                  className="erd-solution-btn is-unlocked is-lg"
                  onClick={() => setSolutionViewOpen(true)}
                >
                  👁 Coi lời giải mẫu
                </button>
              )}
              <button
                type="button"
                className="create-diagram-button"
                disabled={busy}
                onClick={() => setSolutionStudioOpen(true)}
              >
                {hasSolution ? "✏️ Sửa lời giải từ SQL" : "✨ Tạo lời giải từ SQL / Supabase"}
              </button>
            </div>
          </section>
        )}

        {/* Solution Access CTA for Student (always visible; shows lock notice before graded) */}
        {!isCreator && !lockedForAssignee && task.status !== "declined" && (
          <section className="erd-solution-cta-card">
            <div className="erd-solution-cta-copy">
              <span className="dashboard-eyebrow">LỜI GIẢI MẪU TỪ NGƯỜI GIAO ĐỀ</span>
              <h2>
                {canViewSolution
                  ? hasSolution
                    ? "Đã mở khóa lời giải mẫu ERD"
                    : "Bài đã được chấm điểm"
                  : "Đáp án mẫu đang tạm khóa"}
              </h2>
              <p>
                {canViewSolution
                  ? hasSolution
                    ? "Bạn đã nộp bài và có điểm — có thể xem sơ đồ ERD đáp án mẫu, ràng buộc và mã SQL để đối chiếu."
                    : "Giảng viên chưa thêm lời giải mẫu cho bài tập này."
                  : "Bạn chỉ coi được đáp án sau khi nộp bài và được người giao đề chấm điểm."}
              </p>
            </div>
            <div className="erd-solution-cta-actions">
              <button
                type="button"
                className={`erd-solution-btn is-lg ${canViewSolution ? "is-unlocked" : ""}`}
                onClick={handleOpenSolution}
              >
                {canViewSolution ? "💡 Coi lời giải" : "🔒 Coi lời giải"}
              </button>
            </div>
          </section>
        )}

        {/* Action Panel: Creator assigning draft */}
        {isCreator && task.status === "draft" && (
          <section className="task-action-panel task-assign-panel">
            <div className="task-assign-copy">
              <h2>Giao bài tập cho nhiều tài khoản</h2>
              <p>Chọn một hoặc nhiều học viên để giao cùng lúc. Mỗi người sẽ nhận một lượt làm bài riêng, đề gốc vẫn ở trong kho.</p>
              <DueDateAssignField
                startValue={assignStartAtLocal}
                onStartChange={setAssignStartAtLocal}
                value={assignDueAtLocal}
                onChange={setAssignDueAtLocal}
                disabled={busy}
                inputId="erd-assign-due-at"
              />
            </div>
            <MultiRecipientPicker
              busy={busy}
              disabled={assignInvalidSchedule}
              alreadyAssignedEmails={(task.deliveries ?? []).map((d) => d.assignedToEmail ?? "").filter(Boolean)}
              onAssign={assignTask}
              inputId="erd-recipient-search"
            />
          </section>
        )}

        {isCreator && task.status !== "draft" && (
          <DueDateEditorCard
            currentStartAt={task.startAt}
            currentDueAt={task.dueAt}
            busy={busy}
            label="Hạn nộp lượt bài này"
            onSave={updateDueDate}
          />
        )}

        {isCreator && isScheduledLocked && task.startAt && (
          <div className="task-notice notice-waiting">
            🔒 Bài tập này đang được khóa với học viên cho đến <strong>{formatDate(task.startAt)}</strong>. Học viên chưa thể xem đề bài hoặc bắt đầu làm bài trước giờ mở.
          </div>
        )}

        {isCreator && task.status === "draft" && task.deliveries?.length ? (
          <section className="task-deliveries">
            <header>
              <div><span className="dashboard-eyebrow">CÁC LƯỢT ĐÃ GIAO</span><h2>{task.deliveries.length} lượt làm bài</h2></div>
              <Link href="/tasks?scope=sent">Xem danh sách đã giao →</Link>
            </header>
            <DueDateEditorCard
              currentStartAt={task.deliveries[0]?.startAt ?? null}
              currentDueAt={task.deliveries[0]?.dueAt ?? null}
              busy={busy}
              label={`Hạn nộp chung cho ${task.deliveries.length} lượt đã giao`}
              onSave={updateDueDate}
            />
            <div className="task-delivery-list">
              {task.deliveries.map((delivery) => {
                const deliveryState = statusLabel(delivery);
                return <Link key={delivery.id} href={`/tasks/${delivery.id}`} className="task-delivery-row">
                  <span><strong>{delivery.assignedToName || "Người nhận"}</strong><small>{delivery.assignedToEmail || "—"}</small></span>
                  <span className={`task-state task-state-${deliveryState.tone}`}><span className="task-state-dot" />{deliveryState.label}</span>
                  <time>{formatDate(delivery.updatedAt)}</time>
                </Link>;
              })}
            </div>
          </section>
        ) : null}

        {isCreator && task.status !== "draft" && task.sourceTaskId && (
          <div className="task-notice notice-active">Đây là một lượt làm bài riêng. <Link href={`/tasks/${task.sourceTaskId}`}>Mở đề gốc trong kho để giao thêm lượt →</Link></div>
        )}

        {isCreator && task.status !== "draft" && !task.sourceTaskId && (
          <section className="task-action-panel task-reuse-panel">
            <div><h2>Lưu đề này vào kho</h2><p>Tạo một bản đề gốc để bạn có thể giao bài này cho nhiều học viên.</p></div>
            <button className="create-diagram-button" type="button" disabled={busy} onClick={() => void saveAsDraft()}>
              {busy ? "Đang lưu…" : "Đưa đề vào kho"}
            </button>
          </section>
        )}

        {/* Action Panel: Assignee invited */}
        {!isCreator && !lockedForAssignee && task.status === "invited" && (
          <section className="task-action-panel invitation-panel">
            <div>
              <h2>Lời mời làm bài tập ERD</h2>
              <p>Khi chấp nhận, hệ thống sẽ tự động tạo một sơ đồ ERD mới trong tài khoản của bạn để bắt đầu làm bài.</p>
            </div>
            <div className="task-action-buttons">
              <button className="task-decline-button" type="button" disabled={busy} onClick={() => void respond("decline")}>
                Từ chối
              </button>
              <button className="create-diagram-button" type="button" disabled={busy} onClick={() => void respond("accept")}>
                {busy ? "Đang mở sơ đồ…" : "Chấp nhận và làm bài"}
              </button>
            </div>
          </section>
        )}

        {/* Action Panel: Assignee accepted / working */}
        {!isCreator && !lockedForAssignee && task.status === "accepted" && (
          <section className="task-action-panel working-panel">
            <div>
              <h2>Không gian làm bài tập</h2>
              <p>{submission ? `Bạn đã nộp phiên bản ${submission.version} lúc ${formatDate(submission.submittedAt)}. Bạn vẫn có thể tiếp tục chỉnh sửa và nộp lại bất cứ lúc nào.` : "Nhấn nút bên cạnh để mở khung vẽ ERD và thiết kế các bảng theo yêu cầu đề bài. Sơ đồ tự động lưu khi thao tác."}</p>
            </div>
            {task.diagramId && (
              <Link className="create-diagram-button action-btn-link" href={`/diagrams/${task.diagramId}`}>
                {submission ? "Mở sơ đồ & nộp lại ↗" : "Mở sơ đồ làm bài ↗"}
              </Link>
            )}
          </section>
        )}

        {/* Grade Result Card */}
        {!lockedForAssignee && task.grade && (!submission || task.grade.submissionVersion === submission.version) && (
          <div className="task-grade-result-card">
            <div className="grade-badge-side">
              <span className="grade-score-number">{task.grade.score}</span>
              <span className="grade-score-scale">/ 10 ĐIỂM</span>
            </div>
            <div className="grade-feedback-side">
              <strong>Nhận xét từ người giao đề:</strong>
              <p>{task.grade.feedback || "Chưa có nhận xét chi tiết."}</p>
              <small>Chấm cho bài nộp phiên bản {task.grade.submissionVersion}</small>
            </div>
          </div>
        )}

        {/* Status notice boxes */}
        {task.status === "declined" && (
          <div className="task-notice notice-declined">
            ⚠️ {isCreator ? `${task.assignedToName} đã từ chối lời mời làm bài này.` : "Bạn đã từ chối lời mời làm bài này."}
          </div>
        )}
        {isCreator && task.status === "invited" && (
          <div className="task-notice notice-waiting">
            ⏳ Đang chờ người nhận phản hồi lời mời làm bài.
          </div>
        )}
        {isCreator && task.status === "accepted" && !submission && (
          <div className="task-notice notice-active">
            ✏️ {task.assignedToName} đã chấp nhận bài tập và đang thực hiện thiết kế sơ đồ.
          </div>
        )}

        {/* Submission preview section */}
        {submission && (
          <section className="submission-section">
            <div className="submission-heading">
              <div>
                <span className="dashboard-eyebrow">BÀI LÀM ĐÃ NỘP (PHIÊN BẢN {submission.version})</span>
                <h2>{isCreator ? "Mô hình ERD của học viên" : "Bản chụp sơ đồ bạn đã nộp gần nhất"}</h2>
              </div>
              <time>🕒 Nộp lúc: {formatDate(submission.submittedAt)}</time>
            </div>

            {submissionNormalForm && (
              <ErdNormalFormCard
                report={submissionNormalForm}
                title="Đánh giá dạng chuẩn lược đồ (1NF · 2NF · 3NF · BCNF)"
              />
            )}

            {submission.entities.length ? (
              <div className="submission-tables">
                {submission.entities.map((entity, index) => {
                  const hasPk = entity.columns?.some((c) => c.pk);
                  return (
                    <article className={`submission-table ${hasPk ? "table-is-pk" : ""}`} key={entity.id || index}>
                      <div className="submission-table-header">
                        <span className="submission-table-icon">🗂</span>
                        <h3>{entity.name || "Bảng chưa đặt tên"}</h3>
                        {hasPk && <span className="table-role-tag pk-tag">Khóa chính</span>}
                      </div>
                      {entity.columns?.length ? (
                        <div className="submission-column-list">
                          {entity.columns.map((column, columnIndex) => (
                            <div className={`submission-column ${column.pk ? "is-pk-column" : ""}`} key={column.id || columnIndex}>
                              <span className="col-key-icon">{column.pk ? "🔑" : "•"}</span>
                              <strong>{column.name || "cột_chưa_đặt_tên"}</strong>
                              <code>{column.type || "—"}</code>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="submission-no-columns">Chưa có thuộc tính nào.</p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="task-notice">Bài nộp hiện chưa có bảng nào.</div>
            )}

            {submission.relations.length > 0 && (
              <div className="submission-relations">
                <h3>Các mối quan hệ đã thiết lập ({submission.relations.length})</h3>
                <div className="submission-rel-grid">
                  {submission.relations.map((relation, index) => {
                    const relType = relation.label?.trim() || "1 : N";
                    const relClass = relType === "1 : 1" ? "rel-1-1" : relType === "1 : N" ? "rel-1-n" : "rel-n-m";
                    return (
                      <div className="submission-rel-row" key={relation.id || index}>
                        <strong>{entityNames.get(relation.from ?? "") || "Bảng nguồn"}</strong>
                        <span className={`submission-rel-badge ${relClass}`}>{relType}</span>
                        <strong>{entityNames.get(relation.to ?? "") || "Bảng đích"}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Grading panel for creator */}
        {isCreator && submission && (
          <section className="task-grade-panel">
            <div>
              <span className="dashboard-eyebrow">CHẤM ĐIỂM & ĐÁNH GIÁ</span>
              <h2>{task.grade?.submissionVersion === submission.version ? "Cập nhật điểm và nhận xét" : "Chấm điểm bài nộp"}</h2>
              <p>Điểm số và lời nhận xét sẽ được gửi ngay đến người làm bài tập.</p>
            </div>
            <form onSubmit={gradeTask}>
              <label htmlFor="task-score">Điểm số (Thang điểm 10)</label>
              <input id="task-score" type="number" min="0" max="10" step="0.5" required value={score} onChange={(event) => setScore(event.target.value)} placeholder="Ví dụ: 8.5" />
              <label htmlFor="task-feedback">Lời nhận xét chi tiết</label>
              <textarea id="task-feedback" maxLength={2000} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Nhận xét về cấu trúc bảng, khóa chính, khóa ngoại và mối quan hệ..." />
              <button className="create-diagram-button" type="submit" disabled={busy || score === "" || Number(score) < 0 || Number(score) > 10}>
                {busy ? "Đang lưu…" : task.grade?.submissionVersion === submission.version ? "Cập nhật đánh giá" : "Lưu điểm và nhận xét"}
              </button>
            </form>
          </section>
        )}
      </article>
    </section>

    {isCreator && (
      <ErdSolutionStudio
        open={solutionStudioOpen}
        taskId={task.id}
        taskTitle={task.title}
        isDraft={task.status === "draft"}
        initialSolution={task.solution ?? null}
        onClose={() => setSolutionStudioOpen(false)}
        onSaved={async (msg) => {
          setAssignmentNotice(msg);
          await loadTask();
        }}
      />
    )}

    <ErdSolutionLockedDialog
      open={solutionLockedOpen}
      hasSubmitted={Boolean(submission)}
      hasGrade={Boolean(task.grade)}
      onClose={() => setSolutionLockedOpen(false)}
    />

    {solutionViewOpen && task.solution && (
      <div
        className="export-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSolutionViewOpen(false);
        }}
      >
        <section className="erd-sol-view-modal" role="dialog" aria-modal="true" aria-labelledby="task-sol-view-title">
          <div className="nf-modal-top">
            <div>
              <span className="dashboard-eyebrow">ĐÁP ÁN MẪU ERD</span>
              <h2 id="task-sol-view-title" style={{ margin: "2px 0 0", fontSize: 18 }}>
                Lời giải mẫu: {task.title}
              </h2>
            </div>
            <button
              type="button"
              className="export-close"
              aria-label="Đóng"
              onClick={() => setSolutionViewOpen(false)}
            >
              ✕
            </button>
          </div>
          <ErdSolutionViewer solution={task.solution} />
          <div className="nf-modal-footer">
            {isCreator && (
              <button
                type="button"
                className="code-secondary-button"
                onClick={() => {
                  setSolutionViewOpen(false);
                  setSolutionStudioOpen(true);
                }}
              >
                ✏️ Chỉnh sửa SQL lời giải
              </button>
            )}
            <button
              type="button"
              className="create-diagram-button"
              onClick={() => setSolutionViewOpen(false)}
            >
              Đóng
            </button>
          </div>
        </section>
      </div>
    )}
  </main>;
}
