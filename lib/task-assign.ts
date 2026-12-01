import { ObjectId } from "mongodb";
import { findAppDocument, type AppDocument } from "@/lib/app-data";
import { getDatabase } from "@/lib/mongodb";

export type ResolvedRecipient = {
  _id: ObjectId;
  name: string;
  email: string;
};

/**
 * Parses either `assignedToIds: string[]` or legacy `assignedToId: string`
 * from an assignment request body, deduplicates valid ObjectIds excluding the
 * creator, and verifies each account still exists.
 */
export async function resolveAssignRecipients(
  body: Record<string, unknown>,
  ownerId: ObjectId,
): Promise<{ recipients: ResolvedRecipient[]; error?: string; status?: number }> {
  const rawList: unknown[] = Array.isArray(body.assignedToIds)
    ? body.assignedToIds
    : body.assignedToId !== undefined
      ? [body.assignedToId]
      : [];

  const seen = new Set<string>();
  const targetIds: ObjectId[] = [];
  let includedSelf = false;

  for (const item of rawList) {
    if (typeof item !== "string" || !/^[0-9a-f]{24}$/i.test(item)) continue;
    const normalized = item.toLowerCase();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    const objId = new ObjectId(item);
    if (objId.equals(ownerId)) {
      includedSelf = true;
      continue;
    }
    targetIds.push(objId);
    if (targetIds.length >= 100) break;
  }

  if (targetIds.length === 0) {
    return {
      recipients: [],
      error: includedSelf
        ? "Bạn không thể giao bài cho chính mình."
        : "Hãy chọn ít nhất một tài khoản nhận bài.",
      status: 400,
    };
  }

  const usersCol = getDatabase().collection<{ _id: ObjectId; name?: string; email?: string }>("users");
  const found = await Promise.all(
    targetIds.map((recipientId) =>
      findAppDocument<AppDocument & { name?: string; email?: string }>(
        "users",
        recipientId.toString(),
        () => usersCol.findOne({ _id: recipientId }, { projection: { _id: 1, name: 1, email: 1 } }),
      ),
    ),
  );

  const recipients: ResolvedRecipient[] = [];
  for (const user of found) {
    if (user?.email) {
      recipients.push({
        _id: user._id,
        name: user.name || user.email,
        email: user.email,
      });
    }
  }

  if (recipients.length === 0) {
    return {
      recipients: [],
      error: "Không tìm thấy tài khoản nhận hợp lệ.",
      status: 404,
    };
  }

  return { recipients };
}

const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh";

function parseOptionalDateInput(
  raw: unknown,
  invalidTypeError: string,
  invalidFormatError: string,
): { date: Date | null; error?: string } {
  if (raw === null || raw === undefined) return { date: null };
  if (typeof raw !== "string") return { date: null, error: invalidTypeError };
  const trimmed = raw.trim();
  if (!trimmed) return { date: null };
  const normalized =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed) ? `${trimmed}+07:00` : trimmed;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return { date: null, error: invalidFormatError };
  }
  return { date: parsed };
}

/**
 * Parses an optional assignment start time (`startAt`) from client input.
 * Naive `YYYY-MM-DDTHH:mm` values are interpreted in Vietnam time (+07:00).
 */
export function parseStartAtInput(raw: unknown): { startAt: Date | null; error?: string } {
  const res = parseOptionalDateInput(
    raw,
    "Thời gian bắt đầu làm bài không hợp lệ.",
    "Định dạng ngày giờ bắt đầu chưa đúng.",
  );
  return { startAt: res.date, error: res.error };
}

/**
 * Parses an optional assignment deadline (`dueAt`) from client input.
 * Naive `YYYY-MM-DDTHH:mm` values are interpreted in Vietnam time (+07:00).
 */
export function parseDueAtInput(raw: unknown): { dueAt: Date | null; error?: string } {
  const res = parseOptionalDateInput(
    raw,
    "Hạn nộp bài không hợp lệ.",
    "Định dạng ngày giờ hạn nộp chưa đúng.",
  );
  return { dueAt: res.date, error: res.error };
}

/**
 * Parses and cross-validates optional `startAt` and `dueAt` inputs.
 */
export function parseTaskScheduleInputs(body: Record<string, unknown>): {
  startAt: Date | null;
  dueAt: Date | null;
  error?: string;
} {
  const parsedStart = parseStartAtInput(body.startAt);
  if (parsedStart.error) {
    return { startAt: null, dueAt: null, error: parsedStart.error };
  }
  const parsedDue = parseDueAtInput(body.dueAt);
  if (parsedDue.error) {
    return { startAt: null, dueAt: null, error: parsedDue.error };
  }
  if (parsedStart.startAt && parsedDue.dueAt && parsedDue.dueAt.getTime() <= parsedStart.startAt.getTime()) {
    return {
      startAt: null,
      dueAt: null,
      error: "Hạn nộp bài phải sau thời gian bắt đầu làm bài.",
    };
  }
  return { startAt: parsedStart.startAt, dueAt: parsedDue.dueAt };
}

export function toIsoDateString(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  return null;
}

export function isBeforeStartAt(
  startAt: Date | string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!startAt) return false;
  const date = startAt instanceof Date ? startAt : new Date(startAt);
  const ms = date.getTime();
  return Number.isFinite(ms) && ms > nowMs;
}

export function formatNotStartedError(startAt: Date | string | null | undefined): string {
  const iso = toIsoDateString(startAt);
  if (!iso) return "Chưa đến thời gian bắt đầu làm bài.";
  const formatted = new Intl.DateTimeFormat("vi-VN", {
    timeZone: VIETNAM_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
  return `Chưa đến thời gian bắt đầu làm bài (mở lúc ${formatted}). Vui lòng quay lại khi đến giờ.`;
}
