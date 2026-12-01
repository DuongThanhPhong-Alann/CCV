import { ObjectId } from "mongodb";
import { recordUserActivity } from "@/lib/activity-logger";
import { deleteAppDocument, findAppDocument, listAppDocuments, patchAppDocument, writeAppDocument, type AppDocument } from "@/lib/app-data";
import { currentOwnerId } from "@/lib/current-user";
import { analyzeErdNormalForm, type ErdNormalFormReport } from "@/lib/erd-normal-form";
import { isMailConfigured, sendDueDateUpdatedEmail, sendTaskGradedEmail, sendTasksAssignedEmail } from "@/lib/mailer";
import { getDatabase } from "@/lib/mongodb";
import { parseSqlToErd, type ErdSolution } from "@/lib/sql-to-erd";
import {
  formatNotStartedError,
  isBeforeStartAt,
  parseTaskScheduleInputs,
  resolveAssignRecipients,
  toIsoDateString,
} from "@/lib/task-assign";
import { deduplicateTaskDeliveries } from "@/lib/task-dedupe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };
type Snapshot = {
  version: number;
  submittedAt: Date;
  diagramName: string;
  entities: unknown[];
  relations: unknown[];
  decorations: unknown[];
  normalForm?: ErdNormalFormReport;
};
type AssignmentDoc = {
  title: string;
  description: string;
  createdById: ObjectId;
  createdByName: string;
  createdByEmail: string;
  assignedToId?: ObjectId;
  assignedToName?: string;
  assignedToEmail?: string;
  sourceTaskId?: ObjectId;
  status: "draft" | "invited" | "accepted" | "declined";
  startAt?: Date | string | null;
  dueAt?: Date | string | null;
  diagramId?: ObjectId;
  acceptedAt?: Date;
  submission?: Snapshot;
  grade?: { score: number; feedback: string; gradedAt: Date; submissionVersion: number } | null;
  solution?: ErdSolution | null;
  createdAt: Date;
  updatedAt: Date;
};

async function resolveEffectiveSolution(task: AssignmentDoc & { _id: ObjectId }): Promise<ErdSolution | null> {
  // Prefer the source draft's solution when linked so updating the original draft always reflects immediately on all deliveries.
  if (task.sourceTaskId) {
    const source = await findAppDocument<AssignmentDoc & AppDocument>(
      "tasks",
      task.sourceTaskId.toString(),
      () => getDatabase().collection<AssignmentDoc>("tasks").findOne({ _id: task.sourceTaskId }),
    );
    if (source) {
      if (source.solution && Array.isArray(source.solution.entities) && source.solution.entities.length > 0) {
        return source.solution;
      }
      if (source.solution === null) {
        return null;
      }
    }
  }
  if (task.solution && Array.isArray(task.solution.entities) && task.solution.entities.length > 0) {
    return task.solution;
  }
  // Fallback for legacy assigned tasks without sourceTaskId: match creator's draft by exact title & description
  if (task.status !== "draft" && !task.sourceTaskId) {
    const ownerDrafts = await listAppDocuments<AssignmentDoc & AppDocument>(
      "tasks",
      { ownerId: task.createdById.toString(), status: "draft" },
      () =>
        getDatabase()
          .collection<AssignmentDoc>("tasks")
          .find({ createdById: task.createdById, status: "draft", taskType: { $ne: "code" } })
          .toArray(),
    );
    const matched = ownerDrafts.find(
      (d) =>
        d.taskType !== "code" &&
        d.title.trim() === task.title.trim() &&
        d.description.trim() === task.description.trim() &&
        d.solution &&
        Array.isArray(d.solution.entities) &&
        d.solution.entities.length > 0,
    );
    if (matched?.solution) return matched.solution;
  }
  return null;
}

function serializeTask(
  task: AssignmentDoc & { _id: ObjectId },
  maskLocked = false,
  solutionMeta?: { effectiveSolution: ErdSolution | null; isCreator: boolean },
) {
  const startAt = toIsoDateString(task.startAt);
  const locked = maskLocked && task.status !== "draft" && task.status !== "declined" && isBeforeStartAt(startAt);
  const effectiveSolution = solutionMeta?.effectiveSolution ?? null;
  const hasSolution = Boolean(effectiveSolution && effectiveSolution.entities.length > 0);
  const canViewSolution = Boolean(
    solutionMeta?.isCreator || (!locked && task.submission && task.grade),
  );
  return {
    id: task._id.toString(),
    title: task.title,
    description: locked ? "" : task.description,
    createdById: task.createdById.toString(),
    createdByName: task.createdByName,
    createdByEmail: task.createdByEmail,
    assignedToId: task.assignedToId?.toString() ?? null,
    assignedToName: task.assignedToName ?? null,
    assignedToEmail: task.assignedToEmail ?? null,
    sourceTaskId: task.sourceTaskId?.toString() ?? null,
    status: task.status,
    startAt,
    dueAt: toIsoDateString(task.dueAt),
    isLockedBeforeStart: locked,
    diagramId: locked ? null : task.diagramId?.toString() ?? null,
    acceptedAt: task.acceptedAt ?? null,
    submission: locked ? null : task.submission ?? null,
    grade: locked ? null : task.grade ?? null,
    hasSolution,
    canViewSolution,
    solution: canViewSolution ? effectiveSolution : null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

async function loadAuthorizedTask(id: string, ownerId: ObjectId) {
  if (!/^[0-9a-f]{24}$/i.test(id)) return null;
  const task = await findAppDocument<AssignmentDoc & AppDocument>("tasks", id, () => getDatabase().collection<AssignmentDoc>("tasks").findOne({ _id: new ObjectId(id) }));
  if (!task || (!task.createdById.equals(ownerId) && !task.assignedToId?.equals(ownerId))) return null;
  return task;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const ownerId = await currentOwnerId();
  if (!ownerId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const task = await loadAuthorizedTask(id, ownerId);
    if (!task) return Response.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
    const isCreator = task.createdById.equals(ownerId);
    const deliveriesRaw = isCreator && task.status === "draft"
      ? await listAppDocuments<AssignmentDoc & AppDocument>("tasks", { sourceId: task._id.toString(), ownerId: ownerId.toString() }, () => getDatabase().collection<AssignmentDoc>("tasks")
          .find({ sourceTaskId: task._id, createdById: ownerId }, { projection: {
            title: 1, description: 1, createdById: 1, createdByName: 1, createdByEmail: 1,
            assignedToId: 1, assignedToName: 1, assignedToEmail: 1, sourceTaskId: 1,
            status: 1, startAt: 1, dueAt: 1, diagramId: 1, "submission.version": 1, "submission.submittedAt": 1,
            "grade.score": 1, "grade.submissionVersion": 1, createdAt: 1, updatedAt: 1,
          } }).sort({ updatedAt: -1 }).toArray())
      : [];
    const deliveries = deduplicateTaskDeliveries(deliveriesRaw);
    const effectiveSolution = await resolveEffectiveSolution(task);
    return Response.json({
      task: {
        ...serializeTask(task, !isCreator, { effectiveSolution, isCreator }),
        assignedCount: deliveries.length,
        deliveries: deliveries.map((delivery) => ({
          id: delivery._id.toString(),
          assignedToName: delivery.assignedToName ?? null,
          assignedToEmail: delivery.assignedToEmail ?? null,
          status: delivery.status,
          startAt: toIsoDateString(delivery.startAt),
          dueAt: toIsoDateString(delivery.dueAt),
          submission: delivery.submission ? { version: delivery.submission.version, submittedAt: delivery.submission.submittedAt } : null,
          grade: delivery.grade ? { score: delivery.grade.score, submissionVersion: delivery.grade.submissionVersion } : null,
          updatedAt: delivery.updatedAt,
        })),
      },
      viewerRole: isCreator ? "creator" : "assignee",
    }, { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } });
  } catch {
    return Response.json({ error: "Không thể tải bài tập. Kiểm tra kết nối Supabase hoặc MongoDB." }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const ownerId = await currentOwnerId();
  if (!ownerId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f]{24}$/i.test(id)) return Response.json({ error: "Không tìm thấy bài tập." }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  try {
    const task = await loadAuthorizedTask(id, ownerId);
    if (!task) return Response.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
    const taskId = new ObjectId(id);
    const action = body.action;

    if (action === "updateSolution") {
      if (!task.createdById.equals(ownerId)) {
        return Response.json({ error: "Chỉ người tạo đề mới có thể thiết lập lời giải mẫu." }, { status: 403 });
      }
      const now = new Date();
      let nextSolution: ErdSolution | null = null;
      let warnings: string[] = [];
      let stats: ReturnType<typeof parseSqlToErd>["stats"] | null = null;

      if (body.solution !== null) {
        const sql = typeof body.sql === "string" ? body.sql.trim() : "";
        const note = typeof body.note === "string" ? body.note.trim().slice(0, 3000) : "";
        if (!sql) {
          return Response.json({ error: "Hãy nhập câu lệnh SQL / Supabase CREATE TABLE để tạo lời giải mẫu." }, { status: 400 });
        }
        if (sql.length > 200_000) {
          return Response.json({ error: "Đoạn SQL lời giải mẫu vượt quá dung lượng cho phép." }, { status: 413 });
        }
        const parsed = parseSqlToErd(sql);
        if (parsed.entities.length === 0) {
          return Response.json(
            {
              error:
                "Không tìm thấy câu lệnh CREATE TABLE hợp lệ nào trong đoạn SQL. Hãy kiểm tra lại cú pháp.",
              warnings: parsed.warnings,
            },
            { status: 400 },
          );
        }
        warnings = parsed.warnings;
        stats = parsed.stats;
        nextSolution = {
          sql,
          ...(note ? { note } : {}),
          entities: parsed.entities,
          relations: parsed.relations,
          updatedAt: now.toISOString(),
        };
      }

      const updated = await patchAppDocument(
        "tasks",
        taskId.toString(),
        { solution: nextSolution, updatedAt: now },
        { createdById: ownerId.toString() },
      );
      if (!updated.updated) {
        return Response.json({ error: "Không thể lưu lời giải mẫu." }, { status: 409 });
      }

      // Always propagate solution changes across the source draft and ALL assigned deliveries
      const rootDraftId = task.status === "draft" ? taskId : task.sourceTaskId ?? null;
      let syncedDeliveriesCount = 0;

      if (rootDraftId) {
        // If edited from a delivery, keep the root draft in sync too
        if (task.status !== "draft") {
          await patchAppDocument(
            "tasks",
            rootDraftId.toString(),
            { solution: nextSolution, updatedAt: now },
            { createdById: ownerId.toString() },
          );
        }

        const allCreatorTasks = await listAppDocuments<AssignmentDoc & AppDocument>(
          "tasks",
          { ownerId: ownerId.toString() },
          () => getDatabase().collection<AssignmentDoc>("tasks").find({ createdById: ownerId }).toArray(),
        );
        const rootDraftIdStr = rootDraftId.toString();
        const targets = allCreatorTasks.filter(
          (d) =>
            d.taskType !== "code" &&
            d.status !== "draft" &&
            !d._id.equals(taskId) &&
            (d.sourceTaskId?.toString() === rootDraftIdStr ||
              (!d.sourceTaskId &&
                d.title.trim() === task.title.trim() &&
                d.description.trim() === task.description.trim())),
        );
        await Promise.all(
          targets.map((d) =>
            patchAppDocument(
              "tasks",
              d._id.toString(),
              { solution: nextSolution, updatedAt: d.updatedAt },
              { createdById: ownerId.toString() },
            ),
          ),
        );
        syncedDeliveriesCount = targets.length;
      }

      return Response.json({
        ok: true,
        solution: nextSolution,
        warnings,
        stats,
        syncedDeliveriesCount,
      });
    }

    if (action === "saveAsDraft") {
      if (!task.createdById.equals(ownerId)) return Response.json({ error: "Chỉ người giao bài mới có thể lưu đề vào kho." }, { status: 403 });
      if (task.status === "draft") return Response.json({ ok: true, id: taskId.toString() });
      const now = new Date();
      const draftId = new ObjectId();
      await writeAppDocument("tasks", {
        _id: draftId,
        title: task.title,
        description: task.description,
        createdById: task.createdById,
        createdByName: task.createdByName,
        createdByEmail: task.createdByEmail,
        status: "draft",
        ...(task.solution ? { solution: task.solution } : {}),
        createdAt: now,
        updatedAt: now,
      });
      return Response.json({ ok: true, id: draftId.toString() }, { status: 201 });
    }

    if (action === "assign") {
      if (!task.createdById.equals(ownerId)) return Response.json({ error: "Chỉ người tạo đề mới có thể giao bài." }, { status: 403 });
      if (task.status !== "draft") return Response.json({ error: "Chỉ có thể giao bài đang ở trạng thái nháp." }, { status: 409 });

      const resolved = await resolveAssignRecipients(body, ownerId);
      if (resolved.error || resolved.recipients.length === 0) {
        return Response.json({ error: resolved.error || "Hãy chọn ít nhất một tài khoản nhận bài." }, { status: resolved.status ?? 400 });
      }
      const parsedSchedule = parseTaskScheduleInputs(body);
      if (parsedSchedule.error) {
        return Response.json({ error: parsedSchedule.error }, { status: 400 });
      }

      const existingDeliveries = await listAppDocuments<AssignmentDoc & AppDocument>(
        "tasks",
        { sourceId: taskId.toString(), ownerId: ownerId.toString() },
        () => getDatabase().collection<AssignmentDoc>("tasks").find({ sourceTaskId: taskId, createdById: ownerId }).toArray(),
      );
      const alreadyActiveRecipientIds = new Set(
        existingDeliveries
          .filter((d) => d.status === "invited" || d.status === "accepted")
          .map((d) => d.assignedToId?.toString())
          .filter((v): v is string => Boolean(v)),
      );

      const now = new Date();
      const createdIds: string[] = [];
      const mailPromises: Promise<{ sent: boolean }>[] = [];
      for (const recipient of resolved.recipients) {
        if (alreadyActiveRecipientIds.has(recipient._id.toString())) continue;
        const assignmentId = new ObjectId();
        await writeAppDocument("tasks", {
          _id: assignmentId,
          title: task.title,
          description: task.description,
          createdById: task.createdById,
          createdByName: task.createdByName,
          createdByEmail: task.createdByEmail,
          assignedToId: recipient._id,
          assignedToName: recipient.name,
          assignedToEmail: recipient.email,
          sourceTaskId: taskId,
          status: "invited",
          ...(task.solution ? { solution: task.solution } : {}),
          ...(parsedSchedule.startAt ? { startAt: parsedSchedule.startAt } : {}),
          ...(parsedSchedule.dueAt ? { dueAt: parsedSchedule.dueAt } : {}),
          createdAt: now,
          updatedAt: now,
        });
        const createdId = assignmentId.toString();
        createdIds.push(createdId);
        mailPromises.push(
          sendTasksAssignedEmail({
            toEmail: recipient.email,
            toName: recipient.name,
            assignerName: task.createdByName,
            assignerEmail: task.createdByEmail,
            taskKind: "erd",
            tasks: [{ id: createdId, title: task.title, startAt: parsedSchedule.startAt, dueAt: parsedSchedule.dueAt }],
          }),
        );
      }
      const mailResults = await Promise.all(mailPromises);
      const emailSentCount = mailResults.filter((r) => r.sent).length;
      return Response.json(
        {
          ok: true,
          id: createdIds[0],
          ids: createdIds,
          assignedCount: createdIds.length,
          startAt: parsedSchedule.startAt ? parsedSchedule.startAt.toISOString() : null,
          dueAt: parsedSchedule.dueAt ? parsedSchedule.dueAt.toISOString() : null,
          emailSentCount,
          mailConfigured: isMailConfigured(),
        },
        { status: 201 },
      );
    }

    if (action === "updateDueDate") {
      if (!task.createdById.equals(ownerId)) return Response.json({ error: "Chỉ người giao đề mới có thể chỉnh thời gian làm bài." }, { status: 403 });
      const hasStartInput = body.startAt !== undefined;
      const hasDueInput = body.dueAt !== undefined;
      const now = new Date();
      const notifyEmail = body.notifyEmail !== false;

      if (task.status === "draft") {
        const parsedSchedule = parseTaskScheduleInputs({
          startAt: hasStartInput ? body.startAt : null,
          dueAt: hasDueInput ? body.dueAt : null,
        });
        if (parsedSchedule.error) return Response.json({ error: parsedSchedule.error }, { status: 400 });
        const deliveries = await listAppDocuments<AssignmentDoc & AppDocument>(
          "tasks",
          { sourceId: taskId.toString(), ownerId: ownerId.toString() },
          () => getDatabase().collection<AssignmentDoc>("tasks").find({ sourceTaskId: taskId, createdById: ownerId }).toArray(),
        );
        const updates = deliveries.filter((d) => d.taskType !== "code" && d.status !== "draft");
        for (const d of updates) {
          const check = parseTaskScheduleInputs({
            startAt: hasStartInput ? body.startAt : toIsoDateString(d.startAt),
            dueAt: hasDueInput ? body.dueAt : toIsoDateString(d.dueAt),
          });
          if (check.error) return Response.json({ error: check.error }, { status: 400 });
        }
        await Promise.all(
          updates.map((d) => {
            const patch: Record<string, unknown> = { deadlineReminderForDueAt: null, updatedAt: now };
            if (hasStartInput) patch.startAt = parsedSchedule.startAt;
            if (hasDueInput) patch.dueAt = parsedSchedule.dueAt;
            return patchAppDocument(
              "tasks",
              d._id.toString(),
              patch,
              { createdById: ownerId.toString() },
            );
          }),
        );
        let emailSentCount = 0;
        if (notifyEmail) {
          const mailRes = await Promise.all(
            updates
              .filter((d) => Boolean(d.assignedToEmail))
              .map((d) =>
                sendDueDateUpdatedEmail({
                  toEmail: d.assignedToEmail!,
                  toName: d.assignedToName || "Học viên",
                  updaterName: task.createdByName,
                  taskKind: "erd",
                  taskId: d._id.toString(),
                  title: d.title,
                  startAt: hasStartInput ? parsedSchedule.startAt : d.startAt ?? null,
                  dueAt: hasDueInput ? parsedSchedule.dueAt : d.dueAt ?? null,
                }),
              ),
          );
          emailSentCount = mailRes.filter((r) => r.sent).length;
        }
        return Response.json({
          ok: true,
          startAt: hasStartInput ? (parsedSchedule.startAt ? parsedSchedule.startAt.toISOString() : null) : undefined,
          dueAt: hasDueInput ? (parsedSchedule.dueAt ? parsedSchedule.dueAt.toISOString() : null) : undefined,
          updatedCount: updates.length,
          emailSentCount,
          mailConfigured: isMailConfigured(),
        });
      }

      const parsedSchedule = parseTaskScheduleInputs({
        startAt: hasStartInput ? body.startAt : toIsoDateString(task.startAt),
        dueAt: hasDueInput ? body.dueAt : toIsoDateString(task.dueAt),
      });
      if (parsedSchedule.error) return Response.json({ error: parsedSchedule.error }, { status: 400 });

      const updated = await patchAppDocument(
        "tasks",
        taskId.toString(),
        {
          startAt: parsedSchedule.startAt,
          dueAt: parsedSchedule.dueAt,
          deadlineReminderForDueAt: null,
          updatedAt: now,
        },
        { createdById: ownerId.toString() },
      );
      if (!updated.updated) return Response.json({ error: "Không thể cập nhật thời gian làm bài." }, { status: 409 });
      let emailSent = false;
      if (notifyEmail && task.assignedToEmail) {
        const res = await sendDueDateUpdatedEmail({
          toEmail: task.assignedToEmail,
          toName: task.assignedToName || "Học viên",
          updaterName: task.createdByName,
          taskKind: "erd",
          taskId: taskId.toString(),
          title: task.title,
          startAt: parsedSchedule.startAt,
          dueAt: parsedSchedule.dueAt,
        });
        emailSent = res.sent;
      }
      return Response.json({
        ok: true,
        startAt: parsedSchedule.startAt ? parsedSchedule.startAt.toISOString() : null,
        dueAt: parsedSchedule.dueAt ? parsedSchedule.dueAt.toISOString() : null,
        updatedCount: 1,
        emailSent,
        mailConfigured: isMailConfigured(),
      });
    }

    if (action === "accept") {
      if (!task.assignedToId?.equals(ownerId)) return Response.json({ error: "Chỉ người nhận mới có thể chấp nhận bài." }, { status: 403 });
      if (isBeforeStartAt(task.startAt)) {
        return Response.json(
          { error: formatNotStartedError(task.startAt), lockedBeforeStart: true, startAt: toIsoDateString(task.startAt) },
          { status: 403 },
        );
      }
      if (task.status === "accepted" && task.diagramId) return Response.json({ ok: true, diagramId: task.diagramId.toString() });
      if (task.status !== "invited") return Response.json({ error: "Lời mời này đã được xử lý." }, { status: 409 });

      const now = new Date();
      const diagramId = new ObjectId();
      await writeAppDocument("diagrams", {
        _id: diagramId,
        ownerId,
        name: task.title,
        taskId,
        entities: [],
        relations: [],
        decorations: [],
        createdAt: now,
        updatedAt: now,
      });
      const updated = await patchAppDocument("tasks", taskId.toString(), { status: "accepted", diagramId, acceptedAt: now, updatedAt: now }, { status: "invited", assignedToId: ownerId.toString() });
      if (!updated.updated) {
        await deleteAppDocument("diagrams", diagramId.toString());
        const latest = await loadAuthorizedTask(taskId.toString(), ownerId);
        if (latest?.status === "accepted" && latest.diagramId) return Response.json({ ok: true, diagramId: latest.diagramId.toString() });
        return Response.json({ error: "Bài tập vừa được xử lý ở nơi khác. Hãy tải lại trang." }, { status: 409 });
      }
      await recordUserActivity({
        userId: ownerId.toString(),
        event: "action",
        kind: "erd_task",
        path: `/tasks/${taskId.toString()}`,
        targetId: taskId.toString(),
        title: task.title,
        note: "Đã chấp nhận bài tập ERD",
      });
      return Response.json({ ok: true, diagramId: diagramId.toString() });
    }

    if (action === "decline") {
      if (!task.assignedToId?.equals(ownerId)) return Response.json({ error: "Chỉ người nhận mới có thể từ chối bài." }, { status: 403 });
      if (isBeforeStartAt(task.startAt)) {
        return Response.json(
          { error: formatNotStartedError(task.startAt), lockedBeforeStart: true, startAt: toIsoDateString(task.startAt) },
          { status: 403 },
        );
      }
      if (task.status === "declined") return Response.json({ ok: true });
      if (task.status !== "invited") return Response.json({ error: "Bài tập đã được chấp nhận, không thể từ chối." }, { status: 409 });
      const updated = await patchAppDocument("tasks", taskId.toString(), { status: "declined", updatedAt: new Date() }, { status: "invited", assignedToId: ownerId.toString() });
      if (updated.updated) return Response.json({ ok: true });
      const latest = await loadAuthorizedTask(taskId.toString(), ownerId);
      if (latest?.status === "declined") return Response.json({ ok: true });
      return Response.json({ error: "Bài tập vừa được chấp nhận ở nơi khác." }, { status: 409 });
    }

    if (action === "submit") {
      if (!task.assignedToId?.equals(ownerId)) return Response.json({ error: "Chỉ người nhận mới có thể nộp bài." }, { status: 403 });
      if (isBeforeStartAt(task.startAt)) {
        return Response.json(
          { error: formatNotStartedError(task.startAt), lockedBeforeStart: true, startAt: toIsoDateString(task.startAt) },
          { status: 403 },
        );
      }
      if (task.status !== "accepted" || !task.diagramId) return Response.json({ error: "Hãy chấp nhận bài tập trước khi nộp." }, { status: 409 });
      const diagram = await findAppDocument<AppDocument & { ownerId: ObjectId; taskId: ObjectId; name?: string; entities?: unknown[]; relations?: unknown[]; decorations?: unknown[] }>("diagrams", task.diagramId.toString(), () => getDatabase().collection("diagrams").findOne({ _id: task.diagramId, ownerId, taskId }));
      if (!diagram || !diagram.ownerId.equals(ownerId) || !diagram.taskId.equals(taskId)) return Response.json({ error: "Không tìm thấy sơ đồ của bài tập." }, { status: 404 });

      const entities = Array.isArray(diagram.entities) ? diagram.entities : [];
      const relations = Array.isArray(diagram.relations) ? diagram.relations : [];
      const normalForm = analyzeErdNormalForm(entities, relations);

      const snapshot: Snapshot = {
        version: (task.submission?.version ?? 0) + 1,
        submittedAt: new Date(),
        diagramName: typeof diagram.name === "string" ? diagram.name : task.title,
        entities,
        relations,
        decorations: Array.isArray(diagram.decorations) ? diagram.decorations : [],
        normalForm,
      };
      if (JSON.stringify(snapshot).length > 8_000_000) return Response.json({ error: "Bài nộp vượt quá dung lượng cho phép." }, { status: 413 });

      const updated = await patchAppDocument("tasks", taskId.toString(), { submission: snapshot, grade: null, updatedAt: snapshot.submittedAt }, {
        status: "accepted",
        assignedToId: ownerId.toString(),
        submissionVersion: task.submission?.version ?? null,
      });
      if (!updated.updated) return Response.json({ error: "Bài nộp vừa được cập nhật ở nơi khác. Hãy tải lại trang." }, { status: 409 });
      await recordUserActivity({
        userId: ownerId.toString(),
        event: "action",
        kind: "erd_task",
        path: `/tasks/${taskId.toString()}`,
        targetId: taskId.toString(),
        title: task.title,
        note: `Đã nộp bản vẽ v${snapshot.version} · ${normalForm.overallLabel}`,
      });
      return Response.json({ ok: true, version: snapshot.version, submittedAt: snapshot.submittedAt, normalForm });
    }

    if (action === "grade") {
      if (!task.createdById.equals(ownerId)) return Response.json({ error: "Chỉ người giao bài mới có thể chấm điểm." }, { status: 403 });
      if (!task.submission) return Response.json({ error: "Người nhận chưa nộp bài." }, { status: 409 });
      const score = typeof body.score === "number" ? body.score : Number.NaN;
      const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
      if (!Number.isFinite(score) || score < 0 || score > 10) return Response.json({ error: "Điểm phải nằm trong khoảng từ 0 đến 10." }, { status: 400 });
      if (feedback.length > 2000) return Response.json({ error: "Nhận xét không được dài quá 2000 ký tự." }, { status: 400 });

      const gradedAt = new Date();
      const grade = { score, feedback, gradedAt, submissionVersion: task.submission.version };
      const updated = await patchAppDocument("tasks", taskId.toString(), { grade, updatedAt: gradedAt }, {
        createdById: ownerId.toString(),
        submissionVersion: task.submission.version,
      });
      if (!updated.updated) return Response.json({ error: "Bài nộp vừa thay đổi. Hãy tải lại trước khi chấm." }, { status: 409 });
      let emailSent = false;
      if (task.assignedToEmail) {
        const mailRes = await sendTaskGradedEmail({
          toEmail: task.assignedToEmail,
          toName: task.assignedToName || "Học viên",
          graderName: task.createdByName,
          taskKind: "erd",
          taskId: taskId.toString(),
          title: task.title,
          score,
          feedback,
        });
        emailSent = mailRes.sent;
      }
      return Response.json({ ok: true, grade, emailSent, mailConfigured: isMailConfigured() });
    }

    return Response.json({ error: "Thao tác không hợp lệ." }, { status: 400 });
  } catch {
    return Response.json({ error: "Không thể cập nhật bài tập trong Supabase hoặc MongoDB." }, { status: 503 });
  }
}
