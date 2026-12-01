export type NormalFormLevel = "UNF" | "1NF" | "2NF" | "3NF" | "BCNF";
export type ViolatedNormalForm = "1NF" | "2NF" | "3NF" | "BCNF";

export type NormalFormIssue = {
  level: ViolatedNormalForm;
  severity: "error" | "warning";
  message: string;
  suggestion: string;
  columns?: string[];
};

export type NormalFormColumnNotation = {
  name: string;
  type: string;
  pk: boolean;
  fk: boolean;
  unique: boolean;
};

export type TableNormalFormResult = {
  entityId: string;
  tableName: string;
  achieved: NormalFormLevel;
  pkColumns: string[];
  fkColumns: string[];
  columns: NormalFormColumnNotation[];
  checks: {
    nf1: boolean;
    nf2: boolean;
    nf3: boolean;
    bcnf: boolean;
  };
  issues: NormalFormIssue[];
};

export type ErdNormalFormReport = {
  overallLevel: NormalFormLevel;
  overallLabel: string;
  summary: string;
  tableCount: number;
  relationCount: number;
  checks: {
    nf1: boolean;
    nf2: boolean;
    nf3: boolean;
    bcnf: boolean;
  };
  globalIssues: NormalFormIssue[];
  tables: TableNormalFormResult[];
  analyzedAt: string;
};

export type RawErdColumn = {
  id?: string;
  name?: string;
  type?: string;
  pk?: boolean;
  fk?: boolean;
  unique?: boolean;
  nullable?: boolean;
  references?: { entityId?: string; columnId?: string };
  relationId?: string;
  uniqueGroup?: string;
};

export type RawErdEntity = {
  id?: string;
  name?: string;
  columns?: RawErdColumn[];
};

export type RawErdRelation = {
  id?: string;
  from?: string;
  to?: string;
  label?: string;
};

const LEVEL_RANK: Record<NormalFormLevel, number> = {
  UNF: 0,
  "1NF": 1,
  "2NF": 2,
  "3NF": 3,
  BCNF: 4,
};

const LEVEL_LABELS: Record<NormalFormLevel, string> = {
  UNF: "Chưa đạt 1NF",
  "1NF": "Đạt chuẩn 1NF",
  "2NF": "Đạt chuẩn 2NF",
  "3NF": "Đạt chuẩn 3NF",
  BCNF: "Đạt chuẩn BCNF",
};

const NON_ATOMIC_TYPE_REGEX = /\b(JSON|JSONB|ARRAY|LIST|SET|MAP|STRUCT|OBJECT)\b|\[\s*\]/i;

const MULTIVALUED_NAME_REGEX =
  /^(danh_?sach|ds|cac|list|array|multi)_|_(list|lists|array|arrays|ids|items|tags|values)$|^(tags|phones|emails|hobbies|skills|so_dien_thoai_khac)$/i;

/** Generic transactional / audit / relationship-own attributes that should NOT be falsely treated as duplicated parent attributes */
const GENERIC_OWN_ATTRIBUTES = new Set([
  "id",
  "ghichu",
  "mota",
  "note",
  "notes",
  "description",
  "trangthai",
  "status",
  "state",
  "ngaytao",
  "ngaycapnhat",
  "createdat",
  "updatedat",
  "deletedat",
  "soluong",
  "quantity",
  "qty",
  "diem",
  "diemso",
  "score",
  "grade",
  "ketqua",
  "result",
  "thanhtien",
  "tongtien",
  "total",
  "amount",
  "giaban",
  "dongiaban",
  "dongiamua",
  "unitprice",
  "price",
  "chietkhau",
  "discount",
  "thue",
  "tax",
  "ngay",
  "thoigian",
  "hocky",
  "namhoc",
  "hoclai",
  "lanhoc",
  "lanthi",
  "loai",
  "type",
]);

const DESCRIPTIVE_PREFIXES = [
  "ten",
  "ho",
  "hoten",
  "diachi",
  "sdt",
  "dienthoai",
  "sodienthoai",
  "phone",
  "email",
  "mail",
  "mota",
  "ngaysinh",
  "gioitinh",
  "chucvu",
  "luong",
  "truong",
  "so",
  "gia",
  "dongia",
  "tinchi",
  "sotinchi",
  "khoa",
  "name",
  "title",
  "address",
  "desc",
  "description",
  "label",
  "city",
  "province",
  "district",
  "ward",
];

const DESCRIPTIVE_SUFFIXES = [
  "name",
  "title",
  "address",
  "phone",
  "email",
  "desc",
  "description",
  "label",
  "ten",
  "diachi",
  "sdt",
];

function stripDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function splitTokens(raw: string): string[] {
  const ascii = stripDiacritics(raw)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
  return ascii.split(/[^a-z0-9]+/).filter(Boolean);
}

function compactKey(raw: string): string {
  return splitTokens(raw).join("");
}

function snakeKey(raw: string): string {
  return splitTokens(raw).join("_");
}

function singularStem(token: string): string {
  if (token.length > 4 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (token.length > 3 && token.endsWith("s") && !/(ss|us|is)$/.test(token)) return token.slice(0, -1);
  return token;
}

/**
 * Extracts possible entity stems from an identifier column name.
 * Examples:
 * - "MaSV" -> ["sv"]
 * - "SINHVIEN_MaSV" -> ["sinhvien", "sv"]
 * - "MaMonHoc" -> ["monhoc", "mh"]
 * - "MaPhongBan" -> ["phongban", "pb"]
 * - "student_id" -> ["student"]
 * - "category_code" -> ["category"]
 */
function extractIdEntityStems(colName: string): string[] {
  const tokens = splitTokens(colName);
  if (tokens.length === 0) return [];
  const stems = new Set<string>();

  const pushStem = (parts: string[]) => {
    const clean = parts.filter((p) => p && p !== "so" && p !== "id" && p !== "ma" && p !== "code");
    if (clean.length === 0) return;
    const joined = clean.map(singularStem).join("");
    if (joined.length >= 2) stems.add(joined);
    if (clean.length >= 2) {
      const acronym = clean.map((p) => p[0]).join("");
      if (acronym.length >= 2) stems.add(acronym);
    }
  };

  // Pattern: prefix_ma_x or ma_x (e.g. SINHVIEN_MaSV, MaLop, MaMonHoc, MaSoSV)
  const maIdx = tokens.indexOf("ma");
  if (maIdx !== -1) {
    if (maIdx > 0) pushStem(tokens.slice(0, maIdx));
    const afterMa = tokens.slice(maIdx + 1);
    if (afterMa.length > 0) pushStem(afterMa);
  }

  // Pattern: x_id or id_x or x_code
  const last = tokens[tokens.length - 1];
  if ((last === "id" || last === "code") && tokens.length >= 2) {
    pushStem(tokens.slice(0, -1));
  }
  if ((tokens[0] === "id" || tokens[0] === "code") && tokens.length >= 2) {
    pushStem(tokens.slice(1));
  }

  // Pattern: maX without separator if someone wrote masv / malop / makh / mamh / masp / manv / mapb / mancc / madm
  if (tokens.length === 1) {
    const t = tokens[0];
    if (t.startsWith("ma") && t.length >= 4 && !["mail", "main", "mark", "max", "map", "manager"].includes(t)) {
      stems.add(t.slice(2));
    }
    if (t.endsWith("id") && t.length >= 4 && !["valid", "paid", "void", "grid", "uuid", "guid"].includes(t)) {
      stems.add(singularStem(t.slice(0, -2)));
    }
  }

  return Array.from(stems);
}

/**
 * Extracts stems identifying an entity table itself (e.g. "SinhVien" -> ["sinhvien", "sv"]).
 */
function extractTableStems(tableName: string, pkColumns: Array<{ name: string }>): string[] {
  const stems = new Set<string>();
  const tokens = splitTokens(tableName);
  if (tokens.length > 0) {
    const joined = tokens.map(singularStem).join("");
    if (joined.length >= 2) stems.add(joined);
    if (tokens.length >= 2) {
      const acronym = tokens.map((p) => p[0]).join("");
      if (acronym.length >= 2) stems.add(acronym);
    }
  }
  if (pkColumns.length === 1) {
    for (const s of extractIdEntityStems(pkColumns[0].name)) {
      stems.add(s);
    }
  }
  return Array.from(stems);
}

function isIdentifierColumnName(colName: string): boolean {
  const tokens = splitTokens(colName);
  if (tokens.length === 0) return false;
  if (tokens.includes("ma")) return tokens.length >= 2;
  const first = tokens[0];
  const last = tokens[tokens.length - 1];
  if ((first === "id" || last === "id" || last === "code") && tokens.length >= 2) return true;
  if (tokens.length === 1) {
    const t = tokens[0];
    if (t.startsWith("ma") && t.length >= 4 && !["mail", "main", "mark", "max", "map", "manager"].includes(t)) {
      return true;
    }
    if (t.endsWith("id") && t.length >= 4 && !["valid", "paid", "void", "grid", "uuid", "guid"].includes(t)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether a descriptive column name belongs to one of the given entity stems.
 * Examples:
 * - col "TenSV" with stem "sv" -> true
 * - col "TenMonHoc" with stem "monhoc" or "mh" -> true
 * - col "DiaChiKH" with stem "kh" -> true
 * - col "student_name" with stem "student" -> true
 * - col "HocLai" with stem "sv" -> false
 */
function columnDescribesEntityStem(colName: string, stems: string[]): boolean {
  if (stems.length === 0) return false;
  const compact = compactKey(colName);
  if (!compact || GENERIC_OWN_ATTRIBUTES.has(compact)) return false;
  const tokens = splitTokens(colName);
  if (tokens.length === 0) return false;

  const stemSet = new Set(stems.filter((s) => s.length >= 2));
  if (stemSet.size === 0) return false;

  // Check patterns like "<descriptive_prefix><stem>" (e.g., TenSV, DiaChiKH, TenLop, TenPhongBan, EmailSV)
  for (const stem of stemSet) {
    if (compact === stem) continue;
    for (const prefix of DESCRIPTIVE_PREFIXES) {
      if (compact === `${prefix}${stem}`) return true;
    }
    for (const suffix of DESCRIPTIVE_SUFFIXES) {
      if (compact === `${stem}${suffix}`) return true;
    }
  }

  // Also check token-level match when table stem has >= 3 chars (e.g., "ten_sinh_vien", "mon_hoc_name", "ngay_sinh_sv")
  for (const stem of stemSet) {
    if (tokens.length >= 2) {
      const firstToken = singularStem(tokens[0]);
      const lastToken = singularStem(tokens[tokens.length - 1]);
      const restAfterFirst = tokens.slice(1).map(singularStem).join("");
      const restBeforeLast = tokens.slice(0, -1).map(singularStem).join("");
      if (lastToken === stem && DESCRIPTIVE_PREFIXES.includes(restBeforeLast)) return true;
      if (firstToken === stem && DESCRIPTIVE_SUFFIXES.includes(restAfterFirst)) return true;
      if (restAfterFirst === stem && DESCRIPTIVE_PREFIXES.includes(firstToken)) return true;
      if (restBeforeLast === stem && DESCRIPTIVE_SUFFIXES.includes(lastToken)) return true;
    }
  }

  return false;
}

type NormalizedColumn = {
  id: string;
  name: string;
  type: string;
  pk: boolean;
  fk: boolean;
  unique: boolean;
  nullable: boolean;
  referencesEntityId?: string;
  referencesColumnId?: string;
  relationId?: string;
  uniqueGroup?: string;
};

type NormalizedEntity = {
  id: string;
  name: string;
  columns: NormalizedColumn[];
  pkColumns: NormalizedColumn[];
  nonPkColumns: NormalizedColumn[];
  tableStems: string[];
};

function levelFromChecks(checks: { nf1: boolean; nf2: boolean; nf3: boolean; bcnf: boolean }): NormalFormLevel {
  if (!checks.nf1) return "UNF";
  if (!checks.nf2) return "1NF";
  if (!checks.nf3) return "2NF";
  if (!checks.bcnf) return "3NF";
  return "BCNF";
}

function minLevel(a: NormalFormLevel, b: NormalFormLevel): NormalFormLevel {
  return LEVEL_RANK[a] <= LEVEL_RANK[b] ? a : b;
}

/**
 * Finds whether entity `fromEntityId` transitively has an outgoing FK chain to `targetEntityId`
 * (i.e. `fromEntityId` -> ... -> `targetEntityId` via non-N:M foreign keys, implying PK(from) -> PK(target)).
 */
function hasFunctionalPath(
  fromEntityId: string,
  targetEntityId: string,
  fkAdjacency: Map<string, Set<string>>,
): boolean {
  if (fromEntityId === targetEntityId) return false;
  const visited = new Set<string>([fromEntityId]);
  const queue = [fromEntityId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const neighbors = fkAdjacency.get(current);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (next === targetEntityId) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

export function analyzeErdNormalForm(
  rawEntities: RawErdEntity[] | unknown[],
  rawRelations: RawErdRelation[] | unknown[],
): ErdNormalFormReport {
  const analyzedAt = new Date().toISOString();
  const entitiesInput = Array.isArray(rawEntities) ? (rawEntities as RawErdEntity[]) : [];
  const relationsInput = Array.isArray(rawRelations) ? (rawRelations as RawErdRelation[]) : [];

  const globalIssues: NormalFormIssue[] = [];

  const entities: NormalizedEntity[] = entitiesInput.map((entity, idx) => {
    const id = typeof entity?.id === "string" && entity.id ? entity.id : `entity_${idx}`;
    const name = typeof entity?.name === "string" && entity.name.trim() ? entity.name.trim() : `Bảng ${idx + 1}`;
    const rawCols = Array.isArray(entity?.columns) ? entity.columns : [];
    const columns: NormalizedColumn[] = rawCols.map((col, cIdx) => ({
      id: typeof col?.id === "string" && col.id ? col.id : `${id}_col_${cIdx}`,
      name: typeof col?.name === "string" ? col.name.trim() : "",
      type: typeof col?.type === "string" && col.type.trim() ? col.type.trim() : "VARCHAR(255)",
      pk: Boolean(col?.pk),
      fk: Boolean(col?.fk || col?.references?.entityId),
      unique: Boolean(col?.unique),
      nullable: col?.nullable === undefined ? !col?.pk : Boolean(col.nullable),
      referencesEntityId: typeof col?.references?.entityId === "string" ? col.references.entityId : undefined,
      referencesColumnId: typeof col?.references?.columnId === "string" ? col.references.columnId : undefined,
      relationId: typeof col?.relationId === "string" ? col.relationId : undefined,
      uniqueGroup: typeof col?.uniqueGroup === "string" ? col.uniqueGroup : undefined,
    }));
    const pkColumns = columns.filter((c) => c.pk);
    const nonPkColumns = columns.filter((c) => !c.pk);
    return {
      id,
      name,
      columns,
      pkColumns,
      nonPkColumns,
      tableStems: extractTableStems(name, pkColumns),
    };
  });

  const entityById = new Map(entities.map((e) => [e.id, e]));

  if (entities.length === 0) {
    globalIssues.push({
      level: "1NF",
      severity: "error",
      message: "Sơ đồ chưa có bảng (thực thể) nào để đánh giá dạng chuẩn.",
      suggestion: "Hãy thêm ít nhất một bảng có khóa chính và các thuộc tính rồi lưu/nộp lại.",
    });
    return {
      overallLevel: "UNF",
      overallLabel: LEVEL_LABELS.UNF,
      summary: "Chưa thể xác định dạng chuẩn vì sơ đồ hiện chưa có bảng nào.",
      tableCount: 0,
      relationCount: relationsInput.length,
      checks: { nf1: false, nf2: false, nf3: false, bcnf: false },
      globalIssues,
      tables: [],
      analyzedAt,
    };
  }

  // Global check: Unresolved N : M relations violate 1NF when mapped to a relational schema
  let hasUnresolvedManyToMany = false;
  for (const rel of relationsInput) {
    const label = typeof rel?.label === "string" ? rel.label.trim().toUpperCase().replace(/\s+/g, " ") : "";
    if (label === "N : M" || label === "N:M" || label === "M : N" || label === "M:N") {
      hasUnresolvedManyToMany = true;
      const fromName = (rel.from && entityById.get(rel.from)?.name) || "Bảng nguồn";
      const toName = (rel.to && entityById.get(rel.to)?.name) || "Bảng đích";
      globalIssues.push({
        level: "1NF",
        severity: "error",
        message: `Quan hệ nhiều - nhiều (N : M) giữa "${fromName}" và "${toName}" chưa được tách thành bảng trung gian.`,
        suggestion: `Hãy tách quan hệ N : M giữa "${fromName}" và "${toName}" thành 1 bảng trung gian kèm 2 quan hệ 1 : N để chuyển sang lược đồ quan hệ đạt chuẩn.`,
      });
    }
  }

  // Build FK reference resolution map & functional dependency graph between entities
  // For each entity, resolve which parent entity each FK column points to (explicit reference or relation match or stem match)
  const fkTargetByEntityCol = new Map<string, string>();
  const fkAdjacency = new Map<string, Set<string>>();

  const addFkEdge = (childId: string, parentId: string) => {
    if (childId === parentId) return;
    const set = fkAdjacency.get(childId) ?? new Set<string>();
    set.add(parentId);
    fkAdjacency.set(childId, set);
  };

  for (const entity of entities) {
    for (const col of entity.columns) {
      let targetId: string | undefined = col.referencesEntityId;
      if (targetId && !entityById.has(targetId)) targetId = undefined;

      // Fallback via relationId if references.entityId was missing
      if (!targetId && col.relationId) {
        const rel = relationsInput.find((r) => r.id === col.relationId);
        if (rel?.from && rel.from !== entity.id && entityById.has(rel.from)) {
          targetId = rel.from;
        }
      }

      // Fallback via column name matching another entity's single-column PK
      // Only for explicit FKs or non-PK / composite-PK identifier columns (never a table's own non-FK single PK)
      const canInferByName =
        col.fk || (!col.pk && isIdentifierColumnName(col.name)) || (col.pk && entity.pkColumns.length > 1 && isIdentifierColumnName(col.name));
      if (!targetId && canInferByName) {
        const colCompact = compactKey(col.name);
        const colStems = extractIdEntityStems(col.name);
        for (const candidate of entities) {
          if (candidate.id === entity.id) continue;
          // Only match against entities that own a single-column PK (never match a single column against a junction table's composite PK)
          if (candidate.pkColumns.length !== 1) continue;
          const pkCompact = compactKey(candidate.pkColumns[0].name);
          const matchesCandidatePk = Boolean(pkCompact && pkCompact !== "id" && pkCompact === colCompact);
          const matchesCandidateStem =
            colStems.length > 0 &&
            candidate.tableStems.some((ts) => ts.length >= 2 && colStems.includes(ts));
          if (matchesCandidatePk || matchesCandidateStem) {
            targetId = candidate.id;
            break;
          }
        }
      }

      if (targetId) {
        fkTargetByEntityCol.set(`${entity.id}:${col.id}`, targetId);
        // Only explicit foreign keys establish a guaranteed functional dependency PK(child) -> PK(parent)
        if (col.fk || col.referencesEntityId || col.relationId) {
          addFkEdge(entity.id, targetId);
        }
      }
    }
  }

  // Analyze each table independently across 1NF -> 2NF -> 3NF -> BCNF
  const tableResults: TableNormalFormResult[] = entities.map((entity) => {
    const issues: NormalFormIssue[] = [];
    let nf1 = true;
    let nf2 = true;
    let nf3 = true;
    let bcnf = true;

    // ─── 1NF CHECKS ──────────────────────────────────────────
    if (entity.columns.length === 0) {
      nf1 = false;
      issues.push({
        level: "1NF",
        severity: "error",
        message: `Bảng "${entity.name}" chưa có thuộc tính nào.`,
        suggestion: "Hãy thêm khóa chính và các thuộc tính mô tả cho bảng.",
      });
    }

    if (entity.pkColumns.length === 0) {
      nf1 = false;
      issues.push({
        level: "1NF",
        severity: "error",
        message: `Bảng "${entity.name}" chưa có khóa chính (PK).`,
        suggestion: "Đánh dấu ít nhất một thuộc tính (hoặc nhóm thuộc tính) làm khóa chính để đảm bảo không trùng lặp bản ghi.",
      });
    }

    // Duplicate or empty column names
    const seenColNames = new Map<string, string[]>();
    for (const col of entity.columns) {
      if (!col.name) {
        nf1 = false;
        issues.push({
          level: "1NF",
          severity: "error",
          message: `Bảng "${entity.name}" có thuộc tính chưa đặt tên.`,
          suggestion: "Đặt tên rõ ràng và duy nhất cho mọi thuộc tính trong bảng.",
        });
        continue;
      }
      const key = compactKey(col.name);
      const list = seenColNames.get(key) ?? [];
      list.push(col.name);
      seenColNames.set(key, list);
    }
    for (const [, names] of seenColNames) {
      if (names.length > 1) {
        nf1 = false;
        issues.push({
          level: "1NF",
          severity: "error",
          message: `Bảng "${entity.name}" có thuộc tính trùng tên: ${names.join(", ")}.`,
          suggestion: "Mỗi thuộc tính trong một quan hệ phải có tên duy nhất.",
          columns: names,
        });
      }
    }

    // Non-atomic data types & multi-valued column names & nullable PK
    for (const col of entity.columns) {
      if (col.pk && col.nullable) {
        nf1 = false;
        issues.push({
          level: "1NF",
          severity: "error",
          message: `Thuộc tính khóa chính "${col.name}" đang cho phép giá trị NULL.`,
          suggestion: "Khóa chính bắt buộc phải NOT NULL để định danh duy nhất bản ghi.",
          columns: [col.name],
        });
      }
      if (NON_ATOMIC_TYPE_REGEX.test(col.type)) {
        nf1 = false;
        issues.push({
          level: "1NF",
          severity: "error",
          message: `Thuộc tính "${col.name}" dùng kiểu "${col.type}" không nguyên tố (chứa cấu trúc lồng/đa trị).`,
          suggestion: `Tách dữ liệu trong "${col.name}" sang một bảng con và nối quan hệ 1 : N để đạt 1NF.`,
          columns: [col.name],
        });
      } else if (col.name && MULTIVALUED_NAME_REGEX.test(snakeKey(col.name))) {
        nf1 = false;
        issues.push({
          level: "1NF",
          severity: "error",
          message: `Thuộc tính "${col.name}" có dấu hiệu lưu đa trị (nhiều giá trị trong một ô).`,
          suggestion: `Tách "${col.name}" thành một bảng riêng liên kết 1 : N với "${entity.name}".`,
          columns: [col.name],
        });
      }
    }

    // Repeating groups (e.g., SDT1, SDT2 or mon_hoc_1, mon_hoc_2)
    const repeatingGroups = new Map<string, string[]>();
    for (const col of entity.columns) {
      if (!col.name || col.pk || col.fk) continue;
      const snaked = snakeKey(col.name);
      const match = snaked.match(/^([a-z][a-z_]{1,})_?([1-9]\d?)$/);
      if (!match) continue;
      const stem = match[1].replace(/_+$/, "");
      if (stem.length < 2) continue;
      const list = repeatingGroups.get(stem) ?? [];
      list.push(col.name);
      repeatingGroups.set(stem, list);
    }
    for (const [, cols] of repeatingGroups) {
      if (cols.length >= 2) {
        nf1 = false;
        issues.push({
          level: "1NF",
          severity: "error",
          message: `Phát hiện nhóm thuộc tính lặp trong bảng "${entity.name}": ${cols.join(", ")}.`,
          suggestion: `Tách nhóm thuộc tính lặp (${cols.join(", ")}) thành bảng con riêng với quan hệ 1 : N.`,
          columns: cols,
        });
      }
    }

    // ─── 2NF CHECKS (Partial dependency on composite PK) ─────
    if (entity.pkColumns.length >= 2 && entity.nonPkColumns.length > 0) {
      const pkLabel = entity.pkColumns.map((c) => c.name || "PK").join(", ");
      const flaggedPartialCols = new Set<string>();

      for (const pkCol of entity.pkColumns) {
        const refEntityId = fkTargetByEntityCol.get(`${entity.id}:${pkCol.id}`);
        const refEntity = refEntityId ? entityById.get(refEntityId) : undefined;
        const pkStems = new Set<string>([
          ...extractIdEntityStems(pkCol.name),
          ...(refEntity ? refEntity.tableStems : []),
        ]);
        // Remove stems that belong exclusively to the junction/current table itself
        const ownDistinctStems = Array.from(pkStems).filter(
          (stem) => !entity.tableStems.includes(stem) || (refEntity?.tableStems.includes(stem) ?? false),
        );

        const refNonPkCompacts = new Set(
          (refEntity?.nonPkColumns ?? [])
            .map((c) => compactKey(c.name))
            .filter((k) => k && !GENERIC_OWN_ATTRIBUTES.has(k)),
        );

        for (const nonPk of entity.nonPkColumns) {
          if (nonPk.fk || flaggedPartialCols.has(nonPk.id)) continue;
          const nonPkCompact = compactKey(nonPk.name);
          if (!nonPkCompact || GENERIC_OWN_ATTRIBUTES.has(nonPkCompact)) continue;

          const duplicatesParentAttr = Boolean(refEntity && refNonPkCompacts.has(nonPkCompact));
          const describesPkEntity = columnDescribesEntityStem(nonPk.name, ownDistinctStems);

          if (duplicatesParentAttr || describesPkEntity) {
            nf2 = false;
            flaggedPartialCols.add(nonPk.id);
            issues.push({
              level: "2NF",
              severity: "error",
              message: `Phụ thuộc hàm bộ phận: "${pkCol.name} → ${nonPk.name}" (chỉ phụ thuộc vào một phần của khóa chính ghép (${pkLabel})).`,
              suggestion: refEntity
                ? `Xóa thuộc tính "${nonPk.name}" khỏi "${entity.name}" vì thuộc tính này phụ thuộc trực tiếp vào bảng "${refEntity.name}".`
                : `Chuyển thuộc tính "${nonPk.name}" sang bảng riêng có khóa chính là "${pkCol.name}".`,
              columns: [pkCol.name, nonPk.name],
            });
          }
        }
      }
    }

    // ─── 3NF CHECKS (Transitive dependency via non-PK determinant) ─
    if (entity.pkColumns.length >= 1 && entity.nonPkColumns.length >= 2) {
      const pkLabel = entity.pkColumns.map((c) => c.name || "PK").join(", ");
      const flaggedTransitivePairs = new Set<string>();

      for (const detCol of entity.nonPkColumns) {
        if (detCol.unique) continue; // A UNIQUE non-PK column is a candidate key (superkey), not a 3NF violation!

        const refEntityId = fkTargetByEntityCol.get(`${entity.id}:${detCol.id}`);
        const refEntity = refEntityId ? entityById.get(refEntityId) : undefined;

        // Case 3A: Non-PK FK referencing parent table P, while T also stores non-PK columns of P
        if (refEntity) {
          const refNonPkCompacts = new Set(
            refEntity.nonPkColumns
              .map((c) => compactKey(c.name))
              .filter((k) => k && !GENERIC_OWN_ATTRIBUTES.has(k)),
          );
          const refStems = Array.from(
            new Set([...extractIdEntityStems(detCol.name), ...refEntity.tableStems]),
          ).filter((s) => !entity.tableStems.includes(s) || refEntity.tableStems.includes(s));

          const dependentCols: string[] = [];
          for (const other of entity.nonPkColumns) {
            if (other.id === detCol.id || other.fk) continue;
            const otherCompact = compactKey(other.name);
            if (!otherCompact || GENERIC_OWN_ATTRIBUTES.has(otherCompact)) continue;
            if (refNonPkCompacts.has(otherCompact) || columnDescribesEntityStem(other.name, refStems)) {
              dependentCols.push(other.name);
            }
          }

          if (dependentCols.length > 0) {
            const pairKey = `${detCol.id}:${dependentCols.join(",")}`;
            if (!flaggedTransitivePairs.has(pairKey)) {
              flaggedTransitivePairs.add(pairKey);
              nf3 = false;
              issues.push({
                level: "3NF",
                severity: "error",
                message: `Phụ thuộc hàm bắc cầu: (${pkLabel}) → ${detCol.name} → {${dependentCols.join(", ")}}.`,
                suggestion: `Xóa ${dependentCols.map((c) => `"${c}"`).join(", ")} khỏi "${entity.name}" vì dữ liệu này đã được quản lý ở bảng "${refEntity.name}" thông qua khóa ngoại "${detCol.name}".`,
                columns: [detCol.name, ...dependentCols],
              });
            }
          }
          continue;
        }

        // Case 3B: Non-PK identifier column (e.g., MaLop, MaPB, MaKH, category_id) + companion attributes (TenLop, DiaChiKH...)
        if (!detCol.fk && isIdentifierColumnName(detCol.name)) {
          const detStems = extractIdEntityStems(detCol.name).filter((s) => !entity.tableStems.includes(s));
          if (detStems.length === 0) continue;

          const dependentCols: string[] = [];
          for (const other of entity.nonPkColumns) {
            if (other.id === detCol.id || other.fk || isIdentifierColumnName(other.name)) continue;
            if (columnDescribesEntityStem(other.name, detStems)) {
              dependentCols.push(other.name);
            }
          }

          if (dependentCols.length > 0) {
            const pairKey = `${detCol.id}:${dependentCols.join(",")}`;
            if (!flaggedTransitivePairs.has(pairKey)) {
              flaggedTransitivePairs.add(pairKey);
              nf3 = false;
              issues.push({
                level: "3NF",
                severity: "error",
                message: `Phụ thuộc hàm bắc cầu: (${pkLabel}) → ${detCol.name} → {${dependentCols.join(", ")}}.`,
                suggestion: `Tách (${detCol.name}, ${dependentCols.join(", ")}) sang một bảng riêng với khóa chính "${detCol.name}" và giữ "${detCol.name}" làm khóa ngoại (FK) trong "${entity.name}".`,
                columns: [detCol.name, ...dependentCols],
              });
            }
          }
        }
      }
    }

    // ─── BCNF CHECKS (Non-superkey determinant -> prime attribute / redundant composite PK) ─
    if (entity.pkColumns.length >= 2) {
      const pkEntityPairs = entity.pkColumns
        .map((pkCol) => ({
          pkCol,
          targetId: fkTargetByEntityCol.get(`${entity.id}:${pkCol.id}`),
        }))
        .filter((item): item is { pkCol: NormalizedColumn; targetId: string } => Boolean(item.targetId));

      // Case B1: Non-PK FK column C -> Entity E, where E functionally determines an entity referenced by a PK column (C -> PK_part, LHS not a superkey!)
      for (const nonPk of entity.nonPkColumns) {
        if (nonPk.unique) continue; // If C is UNIQUE, C is a superkey so C -> X satisfies BCNF!
        const nonPkTargetId = fkTargetByEntityCol.get(`${entity.id}:${nonPk.id}`);
        if (!nonPkTargetId) continue;

        for (const pkItem of pkEntityPairs) {
          if (
            nonPkTargetId !== pkItem.targetId &&
            hasFunctionalPath(nonPkTargetId, pkItem.targetId, fkAdjacency)
          ) {
            bcnf = false;
            const nonPkTargetName = entityById.get(nonPkTargetId)?.name ?? "bảng tham chiếu";
            const pkTargetName = entityById.get(pkItem.targetId)?.name ?? "bảng khóa chính";
            issues.push({
              level: "BCNF",
              severity: "error",
              message: `Vi phạm BCNF: "${nonPk.name}" (không phải siêu khóa) xác định thuộc tính khóa "${pkItem.pkCol.name}" thông qua chuỗi tham chiếu "${nonPkTargetName}" → "${pkTargetName}".`,
              suggestion: `Tách hoặc thay khóa chính của "${entity.name}" dùng trực tiếp "${nonPk.name}" thay vì lặp lại "${pkItem.pkCol.name}" trong khóa chính ghép.`,
              columns: [nonPk.name, pkItem.pkCol.name],
            });
          }
        }
      }

      // Case B2: Redundant composite PK where one PK FK determines another PK FK (PK_a -> PK_b via FK chain)
      for (const a of pkEntityPairs) {
        for (const b of pkEntityPairs) {
          if (a.pkCol.id === b.pkCol.id || a.targetId === b.targetId) continue;
          if (hasFunctionalPath(a.targetId, b.targetId, fkAdjacency)) {
            bcnf = false;
            const aTargetName = entityById.get(a.targetId)?.name ?? a.pkCol.name;
            const bTargetName = entityById.get(b.targetId)?.name ?? b.pkCol.name;
            issues.push({
              level: "BCNF",
              severity: "error",
              message: `Vi phạm BCNF: Trong khóa chính ghép, "${a.pkCol.name}" đã xác định "${b.pkCol.name}" qua quan hệ "${aTargetName}" → "${bTargetName}" nên khóa chính chưa tối thiểu.`,
              suggestion: `Bỏ "${b.pkCol.name}" khỏi khóa chính ghép của "${entity.name}" (hoặc tách bảng) vì "${a.pkCol.name}" đã xác định duy nhất "${b.pkCol.name}".`,
              columns: [a.pkCol.name, b.pkCol.name],
            });
          }
        }
      }
    }

    // Cascade strict normal form hierarchy: 2NF requires 1NF, 3NF requires 2NF, BCNF requires 3NF
    const checks = {
      nf1,
      nf2: nf1 && nf2,
      nf3: nf1 && nf2 && nf3,
      bcnf: nf1 && nf2 && nf3 && bcnf,
    };
    const achieved = levelFromChecks(checks);

    return {
      entityId: entity.id,
      tableName: entity.name,
      achieved,
      pkColumns: entity.pkColumns.map((c) => c.name || "(chưa đặt tên)"),
      fkColumns: entity.columns.filter((c) => c.fk).map((c) => c.name || "(chưa đặt tên)"),
      columns: entity.columns.map((c) => ({
        name: c.name || "(chưa đặt tên)",
        type: c.type,
        pk: c.pk,
        fk: c.fk,
        unique: c.unique || Boolean(c.uniqueGroup),
      })),
      checks,
      issues,
    };
  });

  // Compute overall normal form = minimum across all tables + global constraints
  let overallLevel: NormalFormLevel = "BCNF";
  if (hasUnresolvedManyToMany) {
    overallLevel = "UNF";
  }
  for (const t of tableResults) {
    overallLevel = minLevel(overallLevel, t.achieved);
  }

  const overallChecks = {
    nf1: LEVEL_RANK[overallLevel] >= LEVEL_RANK["1NF"],
    nf2: LEVEL_RANK[overallLevel] >= LEVEL_RANK["2NF"],
    nf3: LEVEL_RANK[overallLevel] >= LEVEL_RANK["3NF"],
    bcnf: LEVEL_RANK[overallLevel] >= LEVEL_RANK.BCNF,
  };

  const problemTables = tableResults.filter((t) => t.achieved !== "BCNF");
  let summary = "";
  if (overallLevel === "BCNF") {
    summary = `Toàn bộ ${tableResults.length} bảng đều đạt chuẩn BCNF (thỏa mãn đầy đủ 1NF, 2NF, 3NF và BCNF) dựa trên cấu trúc khóa và quan hệ hiện tại.`;
  } else if (overallLevel === "UNF") {
    summary = `Lược đồ chưa đạt chuẩn 1NF (${globalIssues.length + problemTables.filter((t) => !t.checks.nf1).length} vấn đề ở mức 1NF cần khắc phục trước).`;
  } else {
    const nextTarget = overallLevel === "1NF" ? "2NF" : overallLevel === "2NF" ? "3NF" : "BCNF";
    const affectedNames = problemTables
      .filter((t) => t.achieved === overallLevel)
      .map((t) => t.tableName)
      .slice(0, 3)
      .join(", ");
    summary = `Lược đồ hiện ${LEVEL_LABELS[overallLevel].toLowerCase()}, nhưng chưa đạt ${nextTarget} do còn vi phạm ở ${affectedNames || "một số bảng"}.`;
  }

  return {
    overallLevel,
    overallLabel: LEVEL_LABELS[overallLevel],
    summary,
    tableCount: tableResults.length,
    relationCount: relationsInput.length,
    checks: overallChecks,
    globalIssues,
    tables: tableResults,
    analyzedAt,
  };
}
