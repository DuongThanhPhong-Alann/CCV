import { ObjectId } from "mongodb";
import { deleteAppDocument, findAppDocument, listAppDocuments, writeAppDocument, type AppDocument } from "@/lib/app-data";
import { currentOwnerId } from "@/lib/current-user";
import { getDatabase } from "@/lib/mongodb";
import type { ErdSolution } from "@/lib/sql-to-erd";
import { formatNotStartedError, isBeforeStartAt, toIsoDateString } from "@/lib/task-assign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

async function ownedDiagramFilter(id: string, ownerId: ObjectId) {
  if (!/^[0-9a-f]{24}$/i.test(id)) return null;
  return { _id: new ObjectId(id), ownerId };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const ownerId = await currentOwnerId();
  if (!ownerId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const filter = await ownedDiagramFilter(id, ownerId);
  if (!filter) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });

  try {
    const diagram = await findAppDocument<AppDocument & { ownerId: ObjectId; name?: string; taskId?: ObjectId; entities?: unknown[]; relations?: unknown[]; decorations?: unknown[]; updatedAt?: Date }>("diagrams", id, () => getDatabase().collection("diagrams").findOne(filter));
    if (!diagram) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });
    if (!diagram.ownerId.equals(ownerId)) return Response.json({ error: "Not found." }, { status: 404 });
    type LinkedTaskDoc = AppDocument & {
      taskType?: string;
      status?: string;
      createdById?: ObjectId;
      title?: string;
      description?: string;
      startAt?: Date | string | null;
      submission?: unknown;
      grade?: unknown;
      solution?: ErdSolution | null;
      sourceTaskId?: ObjectId;
    };
    const taskPrompt = diagram.taskId
      ? await findAppDocument<LinkedTaskDoc>("tasks", diagram.taskId.toString(), () => getDatabase().collection<LinkedTaskDoc>("tasks").findOne(
          { _id: diagram.taskId, assignedToId: ownerId },
          { projection: { title: 1, description: 1, startAt: 1, submission: 1, grade: 1, solution: 1, sourceTaskId: 1, createdById: 1 } },
        ))
      : null;
    if (taskPrompt && isBeforeStartAt(taskPrompt.startAt)) {
      return Response.json(
        {
          error: formatNotStartedError(taskPrompt.startAt),
          lockedBeforeStart: true,
          taskId: diagram.taskId?.toString() ?? null,
          startAt: toIsoDateString(taskPrompt.startAt),
        },
        { status: 403 },
      );
    }

    let taskSolution: {
      hasSolution: boolean;
      canView: boolean;
      hasSubmitted: boolean;
      hasGrade: boolean;
      solution: ErdSolution | null;
    } | null = null;

    if (taskPrompt) {
      let effectiveSolution: ErdSolution | null = null;
      let resolvedFromSource = false;

      if (taskPrompt.sourceTaskId) {
        const source = await findAppDocument<LinkedTaskDoc>(
          "tasks",
          taskPrompt.sourceTaskId.toString(),
          () => getDatabase().collection<LinkedTaskDoc>("tasks").findOne(
            { _id: taskPrompt.sourceTaskId },
            { projection: { solution: 1 } },
          ),
        );
        if (source) {
          resolvedFromSource = true;
          effectiveSolution =
            source.solution && Array.isArray(source.solution.entities) && source.solution.entities.length > 0
              ? source.solution
              : null;
        }
      }

      if (!resolvedFromSource) {
        effectiveSolution =
          taskPrompt.solution && Array.isArray(taskPrompt.solution.entities) && taskPrompt.solution.entities.length > 0
            ? taskPrompt.solution
            : null;
      }

      if (!effectiveSolution && !taskPrompt.sourceTaskId && taskPrompt.createdById && taskPrompt.title) {
        const drafts = await listAppDocuments<LinkedTaskDoc>(
          "tasks",
          { ownerId: taskPrompt.createdById.toString(), status: "draft" },
          () =>
            getDatabase()
              .collection<LinkedTaskDoc>("tasks")
              .find({ createdById: taskPrompt.createdById, status: "draft", taskType: { $ne: "code" } })
              .toArray(),
        );
        const matched = drafts.find(
          (d) =>
            d.taskType !== "code" &&
            (d.title ?? "").trim() === (taskPrompt.title ?? "").trim() &&
            (d.description ?? "").trim() === (taskPrompt.description ?? "").trim() &&
            d.solution &&
            Array.isArray(d.solution.entities) &&
            d.solution.entities.length > 0,
        );
        if (matched?.solution) effectiveSolution = matched.solution;
      }

      const hasSubmitted = Boolean(taskPrompt.submission);
      const hasGrade = Boolean(taskPrompt.grade);
      const canView = hasSubmitted && hasGrade;
      const hasSolution = Boolean(effectiveSolution && effectiveSolution.entities.length > 0);
      taskSolution = {
        hasSolution,
        canView,
        hasSubmitted,
        hasGrade,
        solution: canView ? effectiveSolution : null,
      };
    }

    return Response.json({
      id: diagram._id.toString(),
      name: diagram.name,
      taskId: diagram.taskId?.toString() ?? null,
      entities: diagram.entities ?? [],
      relations: diagram.relations ?? [],
      decorations: diagram.decorations ?? [],
      taskPrompt: taskPrompt ? { title: taskPrompt.title ?? "Bài tập", description: taskPrompt.description ?? "" } : null,
      taskSolution,
      updatedAt: diagram.updatedAt,
    });
  } catch {
    return Response.json({ error: "Không thể tải sơ đồ. Kiểm tra kết nối Supabase hoặc MongoDB." }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const ownerId = await currentOwnerId();
  if (!ownerId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const filter = await ownedDiagramFilter(id, ownerId);
  if (!filter) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dữ liệu sơ đồ không hợp lệ." }, { status: 400 });
  }
  if (JSON.stringify(body).length > 12_000_000) return Response.json({ error: "Sơ đồ vượt quá dung lượng cho phép." }, { status: 413 });

  const update: Record<string, unknown> = {};
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) {
      return Response.json({ error: "Tên sơ đồ là bắt buộc (tối đa 100 ký tự)." }, { status: 400 });
    }
    update.name = body.name.trim();
  }
  for (const field of ["entities", "relations", "decorations"] as const) {
    if (body[field] !== undefined) {
      if (!Array.isArray(body[field])) return Response.json({ error: `Dữ liệu ${field} không hợp lệ.` }, { status: 400 });
      update[field] = body[field];
    }
  }
  if (Object.keys(update).length === 0) return Response.json({ error: "Không có thay đổi để lưu." }, { status: 400 });

  try {
    const diagram = await findAppDocument<AppDocument & { ownerId: ObjectId; taskId?: ObjectId }>("diagrams", id, () => getDatabase().collection("diagrams").findOne(filter));
    if (!diagram || !diagram.ownerId.equals(ownerId)) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });
    if (diagram.taskId) {
      const linkedTask = await findAppDocument<AppDocument & { startAt?: Date | string | null }>(
        "tasks",
        diagram.taskId.toString(),
        () => getDatabase().collection<{ startAt?: Date | string | null }>("tasks").findOne(
          { _id: diagram.taskId, assignedToId: ownerId },
          { projection: { startAt: 1 } },
        ),
      );
      if (linkedTask && isBeforeStartAt(linkedTask.startAt)) {
        return Response.json(
          {
            error: formatNotStartedError(linkedTask.startAt),
            lockedBeforeStart: true,
            taskId: diagram.taskId.toString(),
            startAt: toIsoDateString(linkedTask.startAt),
          },
          { status: 403 },
        );
      }
    }
    const updatedAt = new Date();
    await writeAppDocument("diagrams", { ...diagram, ...update, updatedAt });
    return Response.json({ ok: true, updatedAt: updatedAt.toISOString() });
  } catch {
    return Response.json({ error: "Không thể lưu sơ đồ vào Supabase hoặc MongoDB." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const ownerId = await currentOwnerId();
  if (!ownerId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const filter = await ownedDiagramFilter(id, ownerId);
  if (!filter) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });

  try {
    const diagram = await findAppDocument<AppDocument & { ownerId: ObjectId; taskId?: ObjectId }>("diagrams", id, () => getDatabase().collection("diagrams").findOne(filter, { projection: { ownerId: 1, taskId: 1 } }));
    if (!diagram) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });
    if (!diagram.ownerId.equals(ownerId)) return Response.json({ error: "Không tìm thấy sơ đồ." }, { status: 404 });
    if (diagram.taskId) return Response.json({ error: "Không thể xóa sơ đồ gắn với bài tập." }, { status: 409 });
    await deleteAppDocument("diagrams", id);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Không thể xóa sơ đồ khỏi Supabase hoặc MongoDB." }, { status: 503 });
  }
}
