export type ErdSolutionColumnRef = {
  entityId: string;
  columnId: string;
};

export type ErdSolutionColumn = {
  id: string;
  name: string;
  type: string;
  pk?: boolean;
  fk?: boolean;
  unique?: boolean;
  nullable?: boolean;
  references?: ErdSolutionColumnRef;
  relationId?: string;
  uniqueGroup?: string;
  defaultValue?: string;
  checkExpr?: string;
};

export type ErdSolutionEntity = {
  id: string;
  name: string;
  x: number;
  y: number;
  columns: ErdSolutionColumn[];
};

export type ErdSolutionRelation = {
  id: string;
  from: string;
  to: string;
  label: "1 : 1" | "1 : N" | "N : M";
  onDelete?: string;
  onUpdate?: string;
};

export type ErdSolution = {
  sql: string;
  note?: string;
  entities: ErdSolutionEntity[];
  relations: ErdSolutionRelation[];
  updatedAt?: string;
};

export type SqlToErdResult = {
  entities: ErdSolutionEntity[];
  relations: ErdSolutionRelation[];
  warnings: string[];
  stats: {
    tableCount: number;
    columnCount: number;
    pkCount: number;
    fkCount: number;
    uniqueCount: number;
    relationCount: number;
  };
};

type PendingFk = {
  childTableKey: string;
  childCols: string[];
  parentTableKey: string;
  parentTableRaw: string;
  parentCols: string[];
  onDelete?: string;
  onUpdate?: string;
};

type PendingUnique = {
  tableKey: string;
  cols: string[];
  groupId: string;
};

const SAMPLE_SUPABASE_SQL = `-- Ví dụ SQL / Supabase (Quản lý Đăng ký Học phần)
CREATE TABLE IF NOT EXISTS public."LOP" (
  "MaLop" VARCHAR(20) NOT NULL,
  "TenLop" VARCHAR(100) NOT NULL,
  "Khoa" VARCHAR(100),
  PRIMARY KEY ("MaLop")
);

CREATE TABLE IF NOT EXISTS public."SINHVIEN" (
  "MaSV" VARCHAR(20) NOT NULL,
  "HoTen" VARCHAR(100) NOT NULL,
  "NgaySinh" DATE,
  "Email" VARCHAR(120) UNIQUE,
  "MaLop" VARCHAR(20) NOT NULL,
  PRIMARY KEY ("MaSV"),
  FOREIGN KEY ("MaLop") REFERENCES public."LOP" ("MaLop") ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public."MONHOC" (
  "MaMH" VARCHAR(20) NOT NULL,
  "TenMH" VARCHAR(120) NOT NULL,
  "SoTinChi" INTEGER NOT NULL,
  PRIMARY KEY ("MaMH")
);

CREATE TABLE IF NOT EXISTS public."DANGKY" (
  "MaSV" VARCHAR(20) NOT NULL,
  "MaMH" VARCHAR(20) NOT NULL,
  "HocKy" VARCHAR(20) NOT NULL,
  "NamHoc" VARCHAR(20) NOT NULL,
  "Diem" NUMERIC(4,2),
  "HocLai" BOOLEAN DEFAULT FALSE,
  PRIMARY KEY ("MaSV", "MaMH", "HocKy", "NamHoc"),
  FOREIGN KEY ("MaSV") REFERENCES public."SINHVIEN" ("MaSV") ON DELETE CASCADE,
  FOREIGN KEY ("MaMH") REFERENCES public."MONHOC" ("MaMH") ON DELETE CASCADE
);`;

export function getSampleSolutionSql(): string {
  return SAMPLE_SUPABASE_SQL;
}

/** Strips SQL -- and /* *\/ comments while preserving single/double/backtick quoted literals. */
function stripSqlComments(sql: string): string {
  let out = "";
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === "'" && next === "'") {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '"' && next === '"') {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }

    if (inBacktick) {
      out += ch;
      if (ch === "`") inBacktick = false;
      i += 1;
      continue;
    }

    if (ch === "-" && next === "-") {
      while (i < sql.length && sql[i] !== "\n") i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (i < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) i += 1;
      i += 2;
      out += " ";
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inBacktick = true;

    out += ch;
    i += 1;
  }

  return out;
}

/** Splits SQL text into top-level statements by `;` (or standalone SQL Server `GO` lines). */
function splitStatements(sql: string): string[] {
  const cleaned = stripSqlComments(sql).replace(/^\s*GO\s*$/gim, ";");
  const statements: string[] = [];
  let current = "";
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inSingle) {
      current += ch;
      if (ch === "'" && next === "'") {
        current += next;
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      current += ch;
      if (ch === '"' && next === '"') {
        current += next;
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inBacktick) {
      current += ch;
      if (ch === "`") inBacktick = false;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inBacktick = true;
    else if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ";" && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = "";
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

/** Splits a comma-separated list inside parentheses while respecting nested parens and quotes. */
function splitTopLevelCommas(body: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    const next = body[i + 1];

    if (inSingle) {
      current += ch;
      if (ch === "'" && next === "'") {
        current += next;
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      current += ch;
      if (ch === '"' && next === '"') {
        current += next;
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inBacktick) {
      current += ch;
      if (ch === "`") inBacktick = false;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inBacktick = true;
    else if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === "," && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = "";
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function unquoteIdent(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replaceAll('""', '"').trim();
  }
  if (trimmed.startsWith("`") && trimmed.endsWith("`") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replaceAll("``", "`").trim();
  }
  if (trimmed.startsWith("[") && trimmed.endsWith("]") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/** Extracts clean table name from `public."SINHVIEN"`, `dbo.[Users]`, or `users`. */
function parseTableIdentifier(raw: string): { displayName: string; schema: string | null; key: string } {
  const trimmed = raw.trim();
  // Split schema.table outside quotes
  const segments: string[] = [];
  let cur = "";
  let quote: string | null = null;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (quote) {
      cur += ch;
      if ((quote === "[" && ch === "]") || (quote !== "[" && ch === quote)) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "`" || ch === "[") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === ".") {
      segments.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) segments.push(cur.trim());

  const schema = segments.length >= 2 ? unquoteIdent(segments[segments.length - 2]) : null;
  const displayName = unquoteIdent(segments[segments.length - 1] ?? trimmed);
  const key = displayName.toLowerCase();
  return { displayName, schema, key };
}

function parseIdentList(rawList: string): string[] {
  return splitTopLevelCommas(rawList)
    .map((item) => {
      // Strip optional sort order or length e.g. `col ASC`, `col(20)`
      const cleaned = item.trim().replace(/\s+(ASC|DESC)\b.*$/i, "").replace(/\(\d+\)\s*$/, "").trim();
      return unquoteIdent(cleaned);
    })
    .filter(Boolean);
}

/** Finds the matching closing paren for `openIdx`. */
function findMatchingParen(text: string, openIdx: number): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  for (let i = openIdx; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inSingle) {
      if (ch === "'" && next === "'") {
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '"' && next === '"') {
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inBacktick) {
      if (ch === "`") inBacktick = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inBacktick = true;
    else if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

const IDENT_TOKEN = `(?:"(?:[^"]|"")+"|\`(?:[^\`]|\`\`)+ \`|\\[[^\\]]+\\]|[A-Za-z_][A-Za-z0-9_$]*)`.replace(" \`", "`");
const TABLE_REF_TOKEN = `(?:${IDENT_TOKEN}\\s*\\.\\s*)?${IDENT_TOKEN}`;

function parseOnAction(text: string, kind: "DELETE" | "UPDATE"): string | undefined {
  const regex = new RegExp(`\\bON\\s+${kind}\\s+(CASCADE|SET\\s+NULL|SET\\s+DEFAULT|RESTRICT|NO\\s+ACTION)\\b`, "i");
  const match = text.match(regex);
  return match ? match[1].replace(/\s+/g, " ").toUpperCase() : undefined;
}

function extractLeadingIdent(text: string): { ident: string; rest: string } | null {
  const trimmed = text.trimStart();
  if (!trimmed) return null;
  if (trimmed[0] === '"') {
    let i = 1;
    while (i < trimmed.length) {
      if (trimmed[i] === '"' && trimmed[i + 1] === '"') {
        i += 2;
        continue;
      }
      if (trimmed[i] === '"') {
        return {
          ident: trimmed.slice(1, i).replaceAll('""', '"'),
          rest: trimmed.slice(i + 1).trimStart(),
        };
      }
      i += 1;
    }
    return null;
  }
  if (trimmed[0] === "`") {
    const end = trimmed.indexOf("`", 1);
    if (end === -1) return null;
    return {
      ident: trimmed.slice(1, end),
      rest: trimmed.slice(end + 1).trimStart(),
    };
  }
  if (trimmed[0] === "[") {
    const end = trimmed.indexOf("]", 1);
    if (end === -1) return null;
    return {
      ident: trimmed.slice(1, end),
      rest: trimmed.slice(end + 1).trimStart(),
    };
  }
  const m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_$]*)([\s\S]*)$/);
  if (!m) return null;
  return { ident: m[1], rest: m[2].trimStart() };
}

function normalizeColumnType(rawType: string): string {
  const compact = rawType.replace(/\s+/g, " ").trim();
  if (!compact) return "VARCHAR(255)";
  const upper = compact.toUpperCase();
  if (upper.startsWith("CHARACTER VARYING")) {
    return upper.replace("CHARACTER VARYING", "VARCHAR");
  }
  if (upper === "TIMESTAMP WITH TIME ZONE") return "TIMESTAMPTZ";
  if (upper === "TIMESTAMP WITHOUT TIME ZONE") return "TIMESTAMP";
  if (upper === "INT" || upper === "INT4") return "INTEGER";
  if (upper === "INT8") return "BIGINT";
  if (upper === "INT2") return "SMALLINT";
  if (upper === "BOOL") return "BOOLEAN";
  return upper;
}

/**
 * Extracts the SQL data type from the beginning of a column definition tail
 * (right after column name), stopping before constraints like NOT NULL / PRIMARY KEY / UNIQUE / DEFAULT / REFERENCES / CHECK / AUTO_INCREMENT / IDENTITY / GENERATED.
 */
function parseColumnTypeAndRest(afterName: string): { type: string; constraintsPart: string } {
  const stopKeywords = new Set([
    "NOT",
    "NULL",
    "PRIMARY",
    "UNIQUE",
    "REFERENCES",
    "DEFAULT",
    "CHECK",
    "CONSTRAINT",
    "AUTO_INCREMENT",
    "AUTOINCREMENT",
    "IDENTITY",
    "GENERATED",
    "COLLATE",
    "COMMENT",
    "UNSIGNED",
    "ZEROFILL",
    "ON",
  ]);

  let i = 0;
  let typeTokens: string[] = [];

  while (i < afterName.length) {
    while (i < afterName.length && /\s/.test(afterName[i])) i += 1;
    if (i >= afterName.length) break;

    if (afterName[i] === "(") {
      const close = findMatchingParen(afterName, i);
      if (close === -1) break;
      const parenChunk = afterName.slice(i, close + 1).replace(/\s+/g, "");
      if (typeTokens.length > 0) {
        typeTokens[typeTokens.length - 1] += parenChunk;
      } else {
        typeTokens.push(parenChunk);
      }
      i = close + 1;
      continue;
    }

    if (afterName[i] === "[" && afterName[i + 1] === "]") {
      if (typeTokens.length > 0) typeTokens[typeTokens.length - 1] += "[]";
      i += 2;
      continue;
    }

    const start = i;
    while (i < afterName.length && !/[\s([]/.test(afterName[i])) i += 1;
    const word = afterName.slice(start, i);
    const upper = word.toUpperCase();

    if (typeTokens.length > 0 && stopKeywords.has(upper)) {
      i = start;
      break;
    }

    // Handle multi-word SQL data types: DOUBLE PRECISION, CHARACTER VARYING, TIMESTAMP WITH/WITHOUT TIME ZONE, TIME WITH/WITHOUT TIME ZONE
    const prevUpper = typeTokens[typeTokens.length - 1]?.toUpperCase() ?? "";
    const isTypeContinuation =
      typeTokens.length === 0 ||
      (prevUpper === "DOUBLE" && upper === "PRECISION") ||
      (prevUpper === "CHARACTER" && upper === "VARYING") ||
      ((prevUpper === "TIMESTAMP" || prevUpper === "TIME") && (upper === "WITH" || upper === "WITHOUT")) ||
      ((prevUpper === "WITH" || prevUpper === "WITHOUT") && upper === "TIME") ||
      (prevUpper === "TIME" && upper === "ZONE") ||
      (prevUpper === "BIT" && upper === "VARYING") ||
      (prevUpper === "NATIONAL" && (upper === "CHAR" || upper === "CHARACTER" || upper === "VARCHAR"));

    if (isTypeContinuation) {
      typeTokens.push(word);
    } else {
      i = start;
      break;
    }
  }

  return {
    type: normalizeColumnType(typeTokens.join(" ")),
    constraintsPart: afterName.slice(i).trim(),
  };
}

function layoutEntities(entities: ErdSolutionEntity[], relations: ErdSolutionRelation[]): ErdSolutionEntity[] {
  if (entities.length === 0) return entities;

  // Topological layering: tables that don't depend on other tables go to layer 0 (parents first)
  const inDegree = new Map<string, number>();
  const childrenMap = new Map<string, Set<string>>();
  for (const e of entities) {
    inDegree.set(e.id, 0);
    childrenMap.set(e.id, new Set());
  }

  for (const rel of relations) {
    if (rel.from === rel.to) continue;
    const children = childrenMap.get(rel.from);
    if (children && !children.has(rel.to)) {
      children.add(rel.to);
      inDegree.set(rel.to, (inDegree.get(rel.to) ?? 0) + 1);
    }
  }

  const layer = new Map<string, number>();
  const queue: string[] = [];
  for (const e of entities) {
    if ((inDegree.get(e.id) ?? 0) === 0) {
      layer.set(e.id, 0);
      queue.push(e.id);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const id = queue[head++];
    const curLayer = layer.get(id) ?? 0;
    for (const childId of childrenMap.get(id) ?? []) {
      const nextLayer = Math.max(layer.get(childId) ?? 0, curLayer + 1);
      layer.set(childId, nextLayer);
      const nextDeg = (inDegree.get(childId) ?? 1) - 1;
      inDegree.set(childId, nextDeg);
      if (nextDeg <= 0 && !queue.includes(childId)) {
        queue.push(childId);
      }
    }
  }

  // Handle any cyclic tables not visited yet
  for (const e of entities) {
    if (!layer.has(e.id)) layer.set(e.id, 0);
  }

  const byLayer = new Map<number, ErdSolutionEntity[]>();
  for (const e of entities) {
    const l = layer.get(e.id) ?? 0;
    const list = byLayer.get(l) ?? [];
    list.push(e);
    byLayer.set(l, list);
  }

  const sortedLayers = Array.from(byLayer.keys()).sort((a, b) => a - b);
  const CARD_WIDTH = 310;
  const H_GAP = 72;
  const V_GAP = 64;
  const START_X = 48;
  const START_Y = 48;

  const estimateHeight = (e: ErdSolutionEntity) => {
    const rowsH = e.columns.reduce((sum, col) => sum + (col.fk ? 44 : 30), 0);
    return 44 + Math.max(32, rowsH) + 12;
  };

  // Arrange up to 3 cards per row within each layer and center narrower rows for symmetric ERD layout
  const maxRowCount = Math.max(
    1,
    ...sortedLayers.map((l) => Math.min(3, (byLayer.get(l) ?? []).length)),
  );
  const fullRowWidth = maxRowCount * CARD_WIDTH + (maxRowCount - 1) * H_GAP;

  const positioned = new Map<string, { x: number; y: number }>();
  let currentY = START_Y;

  for (const l of sortedLayers) {
    const group = byLayer.get(l) ?? [];
    const maxColsPerRow = group.length <= 3 ? group.length : 3;
    for (let offset = 0; offset < group.length; offset += maxColsPerRow) {
      const rowItems = group.slice(offset, offset + maxColsPerRow);
      const rowWidth = rowItems.length * CARD_WIDTH + Math.max(0, rowItems.length - 1) * H_GAP;
      const rowStartX = START_X + Math.max(0, Math.round((fullRowWidth - rowWidth) / 2));
      let rowMaxH = 140;
      rowItems.forEach((entity, idx) => {
        positioned.set(entity.id, {
          x: rowStartX + idx * (CARD_WIDTH + H_GAP),
          y: currentY,
        });
        rowMaxH = Math.max(rowMaxH, estimateHeight(entity));
      });
      currentY += rowMaxH + V_GAP;
    }
  }

  return entities.map((e) => {
    const pos = positioned.get(e.id) ?? { x: START_X, y: START_Y };
    return { ...e, x: pos.x, y: pos.y };
  });
}

export function parseSqlToErd(sql: string): SqlToErdResult {
  const warnings: string[] = [];
  const statements = splitStatements(sql);

  const entityMap = new Map<string, ErdSolutionEntity>();
  const entityOrder: string[] = [];
  const pendingFks: PendingFk[] = [];
  const pendingUniques: PendingUnique[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}_${seq++}`;

  const findColumn = (entity: ErdSolutionEntity, colName: string) => {
    const lower = colName.trim().toLowerCase();
    return entity.columns.find((c) => c.name.toLowerCase() === lower);
  };

  const applyPrimaryKey = (entity: ErdSolutionEntity, colNames: string[]) => {
    for (const name of colNames) {
      const col = findColumn(entity, name);
      if (col) {
        col.pk = true;
        col.nullable = false;
      } else {
        warnings.push(`Bảng "${entity.name}": cột khóa chính "${name}" không tìm thấy trong định nghĩa cột.`);
      }
    }
  };

  const applyUnique = (tableKey: string, colNames: string[]) => {
    if (colNames.length === 0) return;
    pendingUniques.push({
      tableKey,
      cols: colNames,
      groupId: nextId("uq"),
    });
  };

  const createTableRegex = new RegExp(
    `^CREATE\\s+(?:(?:TEMP|TEMPORARY|UNLOGGED)\\s+)?TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(${TABLE_REF_TOKEN})\\s*\\(`,
    "i",
  );
  const alterTableRegex = new RegExp(
    `^ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?(${TABLE_REF_TOKEN})\\s+([\\s\\S]+)$`,
    "i",
  );
  const createUniqueIndexRegex = new RegExp(
    `^CREATE\\s+UNIQUE\\s+INDEX\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?${IDENT_TOKEN}\\s+ON\\s+(?:ONLY\\s+)?(${TABLE_REF_TOKEN})\\s*(?:USING\\s+\\w+\\s*)?\\(([^)]+)\\)`,
    "i",
  );

  for (const stmt of statements) {
    // 1. CREATE TABLE
    const createMatch = stmt.match(createTableRegex);
    if (createMatch) {
      const tableRef = parseTableIdentifier(createMatch[1]);
      const openParenIdx = stmt.indexOf("(", createMatch[0].length - 1);
      const closeParenIdx = findMatchingParen(stmt, openParenIdx);
      if (openParenIdx === -1 || closeParenIdx === -1) {
        warnings.push(`Không thể đọc cặp dấu ngoặc của câu lệnh CREATE TABLE "${tableRef.displayName}".`);
        continue;
      }

      const body = stmt.slice(openParenIdx + 1, closeParenIdx);
      const items = splitTopLevelCommas(body);
      const entity: ErdSolutionEntity = {
        id: nextId("tbl"),
        name: tableRef.displayName,
        x: 48,
        y: 48,
        columns: [],
      };

      const tablePks: string[] = [];

      for (const rawItem of items) {
        const item = rawItem.trim();
        if (!item) continue;

        // Strip optional leading `CONSTRAINT name`
        const withoutConstraint = item.replace(
          new RegExp(`^CONSTRAINT\\s+${IDENT_TOKEN}\\s+`, "i"),
          "",
        );

        // Table-level PRIMARY KEY
        const pkMatch = withoutConstraint.match(/^PRIMARY\s+KEY\s*\(([^)]+)\)/i);
        if (pkMatch) {
          tablePks.push(...parseIdentList(pkMatch[1]));
          continue;
        }

        // Table-level UNIQUE
        const uqMatch = withoutConstraint.match(
          new RegExp(
            `^UNIQUE\\s*(?:KEY|INDEX)?\\s*(?:NULLS\\s+(?:NOT\\s+)?DISTINCT\\s*)?(?:${IDENT_TOKEN}\\s*)?\\(([^)]+)\\)`,
            "i",
          ),
        );
        if (/^UNIQUE\b/i.test(withoutConstraint) && uqMatch) {
          applyUnique(tableRef.key, parseIdentList(uqMatch[1]));
          continue;
        }

        // Table-level FOREIGN KEY
        const fkMatch = withoutConstraint.match(
          new RegExp(
            `^FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s*REFERENCES\\s+(${TABLE_REF_TOKEN})(?:\\s*\\(([^)]+)\\))?([\\s\\S]*)$`,
            "i",
          ),
        );
        if (fkMatch) {
          const childCols = parseIdentList(fkMatch[1]);
          const parentInfo = parseTableIdentifier(fkMatch[2]);
          const parentCols = fkMatch[3] ? parseIdentList(fkMatch[3]) : [];
          const tail = fkMatch[4] ?? "";
          pendingFks.push({
            childTableKey: tableRef.key,
            childCols,
            parentTableKey: parentInfo.key,
            parentTableRaw: parentInfo.schema ? `${parentInfo.schema}.${parentInfo.displayName}` : parentInfo.displayName,
            parentCols,
            onDelete: parseOnAction(tail, "DELETE"),
            onUpdate: parseOnAction(tail, "UPDATE"),
          });
          continue;
        }

        // Table-level CHECK / INDEX / KEY / EXCLUDE / LIKE
        if (/^(CHECK|INDEX|KEY|FULLTEXT|SPATIAL|EXCLUDE|LIKE)\b/i.test(withoutConstraint)) {
          continue;
        }

        // Column definition
        const lead = extractLeadingIdent(item);
        if (!lead || !lead.ident) continue;
        const { type, constraintsPart } = parseColumnTypeAndRest(lead.rest);
        const col: ErdSolutionColumn = {
          id: nextId("col"),
          name: lead.ident,
          type,
          pk: false,
          fk: false,
          unique: false,
          nullable: true,
        };

        if (/\bPRIMARY\s+KEY\b/i.test(constraintsPart)) {
          col.pk = true;
          col.nullable = false;
        }
        if (/\bNOT\s+NULL\b/i.test(constraintsPart)) {
          col.nullable = false;
        }
        if (/\bUNIQUE\b/i.test(constraintsPart)) {
          col.unique = true;
        }

        // Inline REFERENCES
        const refMatch = constraintsPart.match(
          new RegExp(`\\bREFERENCES\\s+(${TABLE_REF_TOKEN})(?:\\s*\\(([^)]+)\\))?([\\s\\S]*)$`, "i"),
        );
        if (refMatch) {
          const parentInfo = parseTableIdentifier(refMatch[1]);
          const parentCols = refMatch[2] ? parseIdentList(refMatch[2]) : [];
          const tail = refMatch[3] ?? "";
          pendingFks.push({
            childTableKey: tableRef.key,
            childCols: [col.name],
            parentTableKey: parentInfo.key,
            parentTableRaw: parentInfo.schema ? `${parentInfo.schema}.${parentInfo.displayName}` : parentInfo.displayName,
            parentCols,
            onDelete: parseOnAction(tail, "DELETE"),
            onUpdate: parseOnAction(tail, "UPDATE"),
          });
        }

        entity.columns.push(col);
      }

      if (tablePks.length > 0) {
        applyPrimaryKey(entity, tablePks);
      }

      if (entityMap.has(tableRef.key)) {
        warnings.push(`Bảng "${tableRef.displayName}" xuất hiện nhiều lần — giữ bản định nghĩa mới nhất.`);
      } else {
        entityOrder.push(tableRef.key);
      }
      entityMap.set(tableRef.key, entity);
      continue;
    }

    // 2. ALTER TABLE (PRIMARY KEY, UNIQUE, FOREIGN KEY)
    const alterMatch = stmt.match(alterTableRegex);
    if (alterMatch) {
      const tableRef = parseTableIdentifier(alterMatch[1]);
      const entity = entityMap.get(tableRef.key);
      const clauses = splitTopLevelCommas(alterMatch[2]);
      for (const rawClause of clauses) {
        const clause = rawClause.trim();
        // Skip RLS / owner / policy admin statements silently
        if (/^(ENABLE|DISABLE|FORCE|OWNER|REPLICA|ALTER\s+COLUMN)/i.test(clause)) continue;

        const addMatch = clause.match(
          new RegExp(`^ADD\\s+(?:CONSTRAINT\\s+${IDENT_TOKEN}\\s+)?([\\s\\S]+)$`, "i"),
        );
        if (!addMatch) continue;
        const spec = addMatch[1].trim();

        const pkMatch = spec.match(/^PRIMARY\s+KEY\s*\(([^)]+)\)/i);
        if (pkMatch) {
          if (entity) applyPrimaryKey(entity, parseIdentList(pkMatch[1]));
          else warnings.push(`ALTER TABLE "${tableRef.displayName}": bảng chưa được tạo trước đó.`);
          continue;
        }

        const uqMatch = spec.match(/^UNIQUE\s*(?:KEY|INDEX)?\s*\(([^)]+)\)/i);
        if (uqMatch) {
          if (entity) applyUnique(tableRef.key, parseIdentList(uqMatch[1]));
          else warnings.push(`ALTER TABLE "${tableRef.displayName}": bảng chưa được tạo trước đó.`);
          continue;
        }

        const fkMatch = spec.match(
          new RegExp(
            `^FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s*REFERENCES\\s+(${TABLE_REF_TOKEN})(?:\\s*\\(([^)]+)\\))?([\\s\\S]*)$`,
            "i",
          ),
        );
        if (fkMatch) {
          const childCols = parseIdentList(fkMatch[1]);
          const parentInfo = parseTableIdentifier(fkMatch[2]);
          const parentCols = fkMatch[3] ? parseIdentList(fkMatch[3]) : [];
          const tail = fkMatch[4] ?? "";
          pendingFks.push({
            childTableKey: tableRef.key,
            childCols,
            parentTableKey: parentInfo.key,
            parentTableRaw: parentInfo.schema ? `${parentInfo.schema}.${parentInfo.displayName}` : parentInfo.displayName,
            parentCols,
            onDelete: parseOnAction(tail, "DELETE"),
            onUpdate: parseOnAction(tail, "UPDATE"),
          });
          continue;
        }
      }
      continue;
    }

    // 3. CREATE UNIQUE INDEX ON table (cols)
    const uqIdxMatch = stmt.match(createUniqueIndexRegex);
    if (uqIdxMatch) {
      const tableRef = parseTableIdentifier(uqIdxMatch[1]);
      if (entityMap.has(tableRef.key)) {
        applyUnique(tableRef.key, parseIdentList(uqIdxMatch[2]));
      }
      continue;
    }
  }

  // Apply table-level & ALTER TABLE UNIQUE constraints
  for (const uq of pendingUniques) {
    const entity = entityMap.get(uq.tableKey);
    if (!entity) continue;
    const matchedCols = uq.cols.map((name) => findColumn(entity, name)).filter((c): c is ErdSolutionColumn => Boolean(c));
    if (matchedCols.length === 1) {
      matchedCols[0].unique = true;
    } else if (matchedCols.length > 1) {
      for (const col of matchedCols) {
        col.uniqueGroup = uq.groupId;
      }
    }
  }

  // Resolve Foreign Keys & infer 1:1 vs 1:N relations
  const relations: ErdSolutionRelation[] = [];
  const seenRelationSignature = new Set<string>();

  for (const fk of pendingFks) {
    const child = entityMap.get(fk.childTableKey);
    if (!child) {
      warnings.push(`Khóa ngoại trên bảng "${fk.childTableKey}" không áp dụng được vì bảng chưa được định nghĩa.`);
      continue;
    }
    const parent = entityMap.get(fk.parentTableKey);
    if (!parent) {
      // Mark column as FK even if parent is external (e.g. Supabase auth.users)
      for (const colName of fk.childCols) {
        const c = findColumn(child, colName);
        if (c) c.fk = true;
      }
      warnings.push(
        `Bảng "${child.name}": khóa ngoại (${fk.childCols.join(", ")}) tham chiếu "${fk.parentTableRaw}" không có câu lệnh CREATE TABLE trong đoạn SQL.`,
      );
      continue;
    }

    const childCols = fk.childCols
      .map((name) => findColumn(child, name))
      .filter((c): c is ErdSolutionColumn => Boolean(c));
    if (childCols.length !== fk.childCols.length) {
      warnings.push(`Bảng "${child.name}": không tìm thấy đủ cột khóa ngoại (${fk.childCols.join(", ")}).`);
      continue;
    }

    let parentCols: ErdSolutionColumn[] = [];
    if (fk.parentCols.length > 0) {
      parentCols = fk.parentCols
        .map((name) => findColumn(parent, name))
        .filter((c): c is ErdSolutionColumn => Boolean(c));
    } else {
      parentCols = parent.columns.filter((c) => c.pk);
    }

    if (parentCols.length !== childCols.length) {
      warnings.push(
        `Bảng "${child.name}" → "${parent.name}": số cột khóa ngoại (${childCols.length}) không khớp cột khóa tham chiếu (${parentCols.length}).`,
      );
      continue;
    }

    // Determine 1:1 vs 1:N cardinality from uniqueness on child FK columns
    const childPkIds = new Set(child.columns.filter((c) => c.pk).map((c) => c.id));
    const fkColIds = new Set(childCols.map((c) => c.id));
    const isExactPk =
      childPkIds.size > 0 &&
      childPkIds.size === fkColIds.size &&
      childCols.every((c) => childPkIds.has(c.id));
    const isSingleUnique = childCols.length === 1 && Boolean(childCols[0].unique);
    const sharedUniqueGroup = childCols[0]?.uniqueGroup;
    const isExactUniqueGroup =
      Boolean(sharedUniqueGroup) &&
      childCols.every((c) => c.uniqueGroup === sharedUniqueGroup) &&
      child.columns.filter((c) => c.uniqueGroup === sharedUniqueGroup).length === childCols.length;

    const label: "1 : 1" | "1 : N" = isExactPk || isSingleUnique || isExactUniqueGroup ? "1 : 1" : "1 : N";

    const sig = `${parent.id}->${child.id}:${childCols.map((c) => c.id).join(",")}:${parentCols.map((c) => c.id).join(",")}`;
    if (seenRelationSignature.has(sig)) continue;
    seenRelationSignature.add(sig);

    const relationId = nextId("rel");
    relations.push({
      id: relationId,
      from: parent.id,
      to: child.id,
      label,
      ...(fk.onDelete ? { onDelete: fk.onDelete } : {}),
      ...(fk.onUpdate ? { onUpdate: fk.onUpdate } : {}),
    });

    childCols.forEach((c, idx) => {
      c.fk = true;
      c.relationId = relationId;
      c.references = {
        entityId: parent.id,
        columnId: parentCols[idx].id,
      };
    });
  }

  const orderedEntities = entityOrder
    .map((key) => entityMap.get(key))
    .filter((e): e is ErdSolutionEntity => Boolean(e));

  const positionedEntities = layoutEntities(orderedEntities, relations);

  let columnCount = 0;
  let pkCount = 0;
  let fkCount = 0;
  let uniqueCount = 0;
  for (const e of positionedEntities) {
    columnCount += e.columns.length;
    for (const c of e.columns) {
      if (c.pk) pkCount += 1;
      if (c.fk) fkCount += 1;
      if (c.unique || c.uniqueGroup) uniqueCount += 1;
    }
  }

  return {
    entities: positionedEntities,
    relations,
    warnings,
    stats: {
      tableCount: positionedEntities.length,
      columnCount,
      pkCount,
      fkCount,
      uniqueCount,
      relationCount: relations.length,
    },
  };
}
