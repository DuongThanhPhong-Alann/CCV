import { ObjectId } from "mongodb";
import { findAppDocument, listAppDocuments, writeAppDocument, type AppDocument } from "@/lib/app-data";
import { currentOwnerId } from "@/lib/current-user";
import { isMailConfigured, sendTasksAssignedEmail } from "@/lib/mailer";
import { getDatabase } from "@/lib/mongodb";
import type { ErdSolution } from "@/lib/sql-to-erd";
import { parseTaskScheduleInputs, resolveAssignRecipients } from "@/lib/task-assign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ErdTaskDoc = {
  taskType?: string;
  title: string;
  description: string;
  createdById: ObjectId;
  createdByName: string;
  createdByEmail: string;
  status: string;
  solution?: ErdSolution | null;
};

export async function POST(request: Request) {
  const ownerId = await currentOwnerId();
  if (!ownerId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const rawTaskIds = Array.isArray(body.taskIds) ? body.taskIds : [];
  const uniqueTaskIds = Array.from(
    new Set(rawTaskIds.filter((id): id is string => typeof id === "string" && /^[0-9a-f]{24}$/i.test(id))),
  ).slice(0, 50);

  if (uniqueTaskIds.length === 0) {
    return Response.json({ error: "Hãy chọn ít nhất một đề bài để giao." }, { status: 400 });
  }

  try {
    const resolved = await resolveAssignRecipients(body, ownerId);
    if (resolved.error || resolved.recipients.length === 0) {
      return Response.json(
        { error: resolved.error || "Hãy chọn ít nhất một người nhận." },
        { status: resolved.status ?? 400 },
      );
    }
    const parsedSchedule = parseTaskScheduleInputs(body);
    if (parsedSchedule.error) {
      return Response.json({ error: parsedSchedule.error }, { status: 400 });
    }

    const tasksCol = getDatabase().collection<ErdTaskDoc>("tasks");
    const loadedTasks = await Promise.all(
      uniqueTaskIds.map((id) =>
        findAppDocument<ErdTaskDoc & AppDocument>("tasks", id, () => tasksCol.findOne({ _id: new ObjectId(id) })),
      ),
    );

    const validDrafts = loadedTasks.filter(
      (task): task is ErdTaskDoc & AppDocument =>
        Boolean(
          task &&
            task.taskType !== "code" &&
            task.status === "draft" &&
            task.createdById.equals(ownerId),
        ),
    );

    if (validDrafts.length === 0) {
      return Response.json({ error: "Không có đề bài ERD hợp lệ nào trong kho để giao." }, { status: 400 });
    }

    const existingCreated = await listAppDocuments<
      ErdTaskDoc & AppDocument & { sourceTaskId?: ObjectId; assignedToId?: ObjectId }
    >(
      "tasks",
      { ownerId: ownerId.toString() },
      () => tasksCol.find({ createdById: ownerId, status: { $ne: "draft" } }).toArray() as Promise<Array<ErdTaskDoc & AppDocument>>,
    );
    const activePairKeys = new Set(
      existingCreated
        .filter((d) => d.taskType !== "code" && (d.status === "invited" || d.status === "accepted") && d.sourceTaskId && d.assignedToId)
        .map((d) => `${d.sourceTaskId!.toString()}::${d.assignedToId!.toString()}`),
    );

    const now = new Date();
    const writes: Promise<unknown>[] = [];
    const recipientBatches = new Map<
      string,
      {
        toEmail: string;
        toName: string;
        assignerName: string;
        assignerEmail: string;
        tasks: Array<{ id: string; title: string; startAt?: Date | null; dueAt?: Date | null }>;
      }
    >();

    for (const draft of validDrafts) {
      for (const recipient of resolved.recipients) {
        const pairKey = `${draft._id.toString()}::${recipient._id.toString()}`;
        if (activePairKeys.has(pairKey)) continue;
        activePairKeys.add(pairKey);
        const assignmentId = new ObjectId();
        const assignmentIdStr = assignmentId.toString();
        writes.push(
          writeAppDocument("tasks", {
            _id: assignmentId,
            title: draft.title,
            description: draft.description,
            createdById: draft.createdById,
            createdByName: draft.createdByName,
            createdByEmail: draft.createdByEmail,
            assignedToId: recipient._id,
            assignedToName: recipient.name,
            assignedToEmail: recipient.email,
            sourceTaskId: draft._id,
            status: "invited",
            ...(draft.solution ? { solution: draft.solution } : {}),
            ...(parsedSchedule.startAt ? { startAt: parsedSchedule.startAt } : {}),
            ...(parsedSchedule.dueAt ? { dueAt: parsedSchedule.dueAt } : {}),
            createdAt: now,
            updatedAt: now,
          }),
        );
        const recKey = recipient._id.toString();
        const entry = recipientBatches.get(recKey) ?? {
          toEmail: recipient.email,
          toName: recipient.name,
          assignerName: draft.createdByName,
          assignerEmail: draft.createdByEmail,
          tasks: [],
        };
        entry.tasks.push({ id: assignmentIdStr, title: draft.title, startAt: parsedSchedule.startAt, dueAt: parsedSchedule.dueAt });
        recipientBatches.set(recKey, entry);
      }
    }

    await Promise.all(writes);
    const mailResults = await Promise.all(
      Array.from(recipientBatches.values()).map((batch) =>
        sendTasksAssignedEmail({
          toEmail: batch.toEmail,
          toName: batch.toName,
          assignerName: batch.assignerName,
          assignerEmail: batch.assignerEmail,
          taskKind: "erd",
          tasks: batch.tasks,
        }),
      ),
    );
    const emailSentCount = mailResults.filter((r) => r.sent).length;

    return Response.json(
      {
        ok: true,
        assignedTasks: validDrafts.length,
        recipientCount: resolved.recipients.length,
        totalCreated: writes.length,
        emailSentCount,
        mailConfigured: isMailConfigured(),
      },
      { status: 201 },
    );
  } catch {
    return Response.json({ error: "Không thể giao hàng loạt bài tập ERD." }, { status: 503 });
  }
}
