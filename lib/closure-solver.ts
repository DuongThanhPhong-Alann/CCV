export type ClosureStepRow = {
  id: string;
  step: number;
  fdApplied: string;
  resultSet: string;
};

export type SubsetClassification = "candidate" | "non_minimal" | "not_superkey";

export type ClosureBlock = {
  id: string;
  targetSet: string;
  rows: ClosureStepRow[];
  closureResult: string;
  equalsR: "equal" | "not_equal";
  explanation: string;
  classification?: SubsetClassification;
};

export type MinimalityRow = {
  id: string;
  candidateSet: string;
  closureNote: string;
  conclusion: string;
  classification?: SubsetClassification;
};

export type ClosureBoardState = {
  schemaAttrs: string;
  fdsText: string;
  requirement: string;
  rhsAttrs: string;
  notRhsAttrs: string;
  requiredAttrs: string;
  closureBlocks: ClosureBlock[];
  minimalityRows: MinimalityRow[];
  superkeys: string[];
  candidateKeysConclusion: string;
  superkeyCount: string;
  totalSubsetCount?: number;
  exhaustiveClosures?: boolean;
};

export type ParsedFD = {
  lhs: string[];
  rhs: string[];
  raw: string;
};

export type SolveClosureOptions = {
  keepRawInputs?: boolean;
};

let localSeq = 0;
export function nextBoardId(prefix = "row") {
  localSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${localSeq}`;
}

export function normalizeArrows(value: string) {
  return value
    .replaceAll("-->", "→")
    .replaceAll("->", "→")
    .replaceAll("=>", "→")
    .replaceAll(">", "→");
}

export function createDefaultBoardState(): ClosureBoardState {
  return {
    schemaAttrs: "",
    fdsText: "",
    requirement: "Tìm tất cả khóa ứng viên và siêu khóa.",
    rhsAttrs: "",
    notRhsAttrs: "",
    requiredAttrs: "",
    closureBlocks: [
      {
        id: "block-default",
        targetSet: "",
        rows: [
          { id: "step-0", step: 0, fdApplied: "Ban đầu", resultSet: "" },
        ],
        closureResult: "",
        equalsR: "equal",
        explanation:
          "Nhập lược đồ quan hệ R và tập phụ thuộc hàm F ở trên để tự động tính toàn bộ bao đóng, tính tối thiểu và siêu khóa.",
      },
    ],
    minimalityRows: [
      {
        id: "min-0",
        candidateSet: "",
        closureNote: "",
        conclusion: "",
      },
    ],
    superkeys: [""],
    candidateKeysConclusion: "",
    superkeyCount: "",
  };
}

export function createBlankFillState(current: ClosureBoardState): ClosureBoardState {
  return {
    ...current,
    rhsAttrs: "",
    notRhsAttrs: "",
    requiredAttrs: "",
    closureBlocks: [
      {
        id: nextBoardId("block"),
        targetSet: "",
        rows: [{ id: nextBoardId("step"), step: 0, fdApplied: "Ban đầu", resultSet: "" }],
        closureResult: "",
        equalsR: "equal",
        explanation:
          "Do bao đóng chứa toàn bộ thuộc tính của R nên tập đang xét là một siêu khóa.",
      },
    ],
    minimalityRows: [
      {
        id: nextBoardId("min"),
        candidateSet: "",
        closureNote: "",
        conclusion: "",
      },
    ],
    superkeys: [""],
    candidateKeysConclusion: "",
    superkeyCount: "",
  };
}

export function parseSchemaAttributes(input: string): string[] {
  const cleaned = input.replace(/^R\s*\(/i, "").replace(/\)\s*$/, "").trim();
  if (!cleaned) return [];

  let parts: string[];
  if (/[,;\s]/.test(cleaned)) {
    parts = cleaned.split(/[,;\s]+/).map((p) => p.trim()).filter(Boolean);
  } else if (/^[A-Za-z]{2,14}$/.test(cleaned)) {
    // Allow compact notation such as "ABCD" or "ABCDE"
    parts = cleaned.split("");
  } else {
    parts = [cleaned];
  }

  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.includes(part)) unique.push(part);
  }
  return unique;
}

function canonicalizeToken(token: string, schemaAttrs: string[]): string {
  if (schemaAttrs.includes(token)) return token;
  const lower = token.toLowerCase();
  const matched = schemaAttrs.find((attr) => attr.toLowerCase() === lower);
  return matched ?? token;
}

export function parseAttrTokens(raw: string, schemaAttrs: string[]): string[] {
  const cleaned = raw.replace(/[{}\[\]()⁺+]/g, "").trim();
  if (!cleaned) return [];

  let rawTokens: string[];
  if (/[,;\s]/.test(cleaned)) {
    rawTokens = cleaned.split(/[,;\s]+/).map((t) => t.trim()).filter(Boolean);
  } else if (schemaAttrs.length > 0 && schemaAttrs.every((attr) => attr.length === 1)) {
    rawTokens = cleaned.split("").filter((ch) => ch.trim().length > 0);
  } else {
    rawTokens = [cleaned];
  }

  return Array.from(new Set(rawTokens.map((t) => canonicalizeToken(t, schemaAttrs))));
}

export function parseFDs(fdsText: string, schemaAttrs: string[]): ParsedFD[] {
  const cleaned = normalizeArrows(fdsText)
    .replace(/^[Ff]\s*=\s*\{?/, "")
    .replace(/\}\s*$/, "")
    .trim();
  if (!cleaned) return [];

  const chunks = cleaned.split(/[,;\n]+/).map((c) => c.trim()).filter(Boolean);
  const fds: ParsedFD[] = [];

  for (const chunk of chunks) {
    const arrowIdx = chunk.indexOf("→");
    if (arrowIdx === -1) continue;
    const lhsRaw = chunk.slice(0, arrowIdx).trim();
    const rhsRaw = chunk.slice(arrowIdx + 1).trim();
    const lhs = parseAttrTokens(lhsRaw, schemaAttrs);
    const rhs = parseAttrTokens(rhsRaw, schemaAttrs);
    if (lhs.length === 0 || rhs.length === 0) continue;
    fds.push({
      lhs,
      rhs,
      raw: `${formatCompact(lhs, schemaAttrs)} → ${formatCompact(rhs, schemaAttrs)}`,
    });
  }

  return fds;
}

export function sortBySchema(attrs: Iterable<string>, schemaAttrs: string[]): string[] {
  const order = new Map(schemaAttrs.map((attr, idx) => [attr, idx]));
  return Array.from(new Set(attrs)).sort((a, b) => {
    const ia = order.get(a);
    const ib = order.get(b);
    if (ia !== undefined && ib !== undefined) return ia - ib;
    if (ia !== undefined) return -1;
    if (ib !== undefined) return 1;
    return a.localeCompare(b);
  });
}

export function formatCommaList(attrs: string[]): string {
  return attrs.join(", ");
}

export function formatSetBraces(attrs: string[]): string {
  return `{${attrs.join(", ")}}`;
}

export function formatCompact(attrs: string[], schemaAttrs: string[]): string {
  const sorted = sortBySchema(attrs, schemaAttrs);
  if (schemaAttrs.length > 0 && schemaAttrs.every((attr) => attr.length === 1)) {
    return sorted.join("");
  }
  return sorted.join(", ");
}

function isSubset(sub: string[], sup: Set<string>): boolean {
  return sub.every((item) => sup.has(item));
}

function subsetKey(attrs: string[], schemaAttrs: string[]): string {
  return sortBySchema(attrs, schemaAttrs).join("\u001f");
}

function compareAttrLists(a: string[], b: string[], schemaAttrs: string[]): number {
  if (a.length !== b.length) return a.length - b.length;
  const order = new Map(schemaAttrs.map((attr, idx) => [attr, idx]));
  for (let i = 0; i < a.length; i += 1) {
    const ia = order.get(a[i]) ?? Number.MAX_SAFE_INTEGER;
    const ib = order.get(b[i]) ?? Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
  }
  return 0;
}

export function computeClosureTrace(
  seed: string[],
  fds: ParsedFD[],
  schemaAttrs: string[],
): { closure: string[]; rows: ClosureStepRow[] } {
  const current = new Set(sortBySchema(seed, schemaAttrs));
  const rows: ClosureStepRow[] = [
    {
      id: nextBoardId("step"),
      step: 0,
      fdApplied: "Ban đầu",
      resultSet: formatSetBraces(sortBySchema(current, schemaAttrs)),
    },
  ];

  let stepNum = 1;
  let changed = true;
  while (changed) {
    changed = false;
    for (const fd of fds) {
      if (isSubset(fd.lhs, current)) {
        const addsNew = fd.rhs.some((attr) => !current.has(attr));
        if (addsNew) {
          for (const attr of fd.rhs) current.add(attr);
          rows.push({
            id: nextBoardId("step"),
            step: stepNum++,
            fdApplied: fd.raw,
            resultSet: formatSetBraces(sortBySchema(current, schemaAttrs)),
          });
          changed = true;
        }
      }
    }
  }

  return {
    closure: sortBySchema(current, schemaAttrs),
    rows,
  };
}

export function applySingleFDToSetText(
  currentSetText: string,
  fdText: string,
  schemaAttrs: string[],
): string {
  const current = parseAttrTokens(currentSetText, schemaAttrs);
  const fds = parseFDs(fdText, schemaAttrs);
  const next = new Set(current);
  if (fds.length > 0) {
    for (const attr of fds[0].rhs) next.add(attr);
  }
  return formatSetBraces(sortBySchema(next, schemaAttrs));
}

function generateAllNonEmptySubsets(schemaAttrs: string[]): string[][] {
  const n = schemaAttrs.length;
  const totalMasks = 1 << n;
  const result: string[][] = [];
  for (let mask = 1; mask < totalMasks; mask += 1) {
    const subset: string[] = [];
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) subset.push(schemaAttrs[i]);
    }
    result.push(subset);
  }
  result.sort((a, b) => compareAttrLists(a, b, schemaAttrs));
  return result;
}

function findCandidateKeys(
  schemaAttrs: string[],
  fds: ParsedFD[],
): {
  rhsAttrs: string[];
  requiredAttrs: string[];
  middleAttrs: string[];
  candidateKeys: string[][];
  searchVisited: string[][];
} {
  const lhsSet = new Set<string>();
  const rhsSet = new Set<string>();
  for (const fd of fds) {
    for (const a of fd.lhs) lhsSet.add(a);
    for (const a of fd.rhs) rhsSet.add(a);
  }

  const rhsAttrs = schemaAttrs.filter((a) => rhsSet.has(a));
  const requiredAttrs = schemaAttrs.filter((a) => !rhsSet.has(a));
  const middleAttrs = schemaAttrs.filter((a) => rhsSet.has(a) && lhsSet.has(a));

  const candidateKeys: string[][] = [];
  const searchVisited: string[][] = [];

  if (requiredAttrs.length > 0) {
    searchVisited.push(requiredAttrs);
    const reqTrace = computeClosureTrace(requiredAttrs, fds, schemaAttrs);
    if (schemaAttrs.every((a) => reqTrace.closure.includes(a))) {
      candidateKeys.push(requiredAttrs);
      return { rhsAttrs, requiredAttrs, middleAttrs, candidateKeys, searchVisited };
    }
  }

  const maxK = Math.min(middleAttrs.length, 12);
  let evaluatedCount = 0;
  const MAX_SEARCH_EVALS = 4096;

  for (let size = 1; size <= maxK && evaluatedCount < MAX_SEARCH_EVALS; size += 1) {
    const combos: string[][] = [];
    const build = (start: number, acc: string[]) => {
      if (combos.length >= MAX_SEARCH_EVALS) return;
      if (acc.length === size) {
        combos.push([...acc]);
        return;
      }
      for (let i = start; i < middleAttrs.length; i += 1) {
        acc.push(middleAttrs[i]);
        build(i + 1, acc);
        acc.pop();
      }
    };
    build(0, []);

    for (const combo of combos) {
      if (evaluatedCount >= MAX_SEARCH_EVALS) break;
      const candidate = sortBySchema([...requiredAttrs, ...combo], schemaAttrs);
      const candidateSet = new Set(candidate);
      const alreadyHasSubKey = candidateKeys.some((key) => isSubset(key, candidateSet));
      if (alreadyHasSubKey) continue;

      evaluatedCount += 1;
      searchVisited.push(candidate);
      const trace = computeClosureTrace(candidate, fds, schemaAttrs);
      if (schemaAttrs.every((a) => trace.closure.includes(a))) {
        candidateKeys.push(candidate);
      }
    }
  }

  // Fallback: if no candidate key was found (e.g., due to very large middleAttrs cap), R itself is a superkey
  if (candidateKeys.length === 0 && schemaAttrs.length > 0) {
    candidateKeys.push([...schemaAttrs]);
  }

  return { rhsAttrs, requiredAttrs, middleAttrs, candidateKeys, searchVisited };
}

function buildSystematicSubsets(
  schemaAttrs: string[],
  requiredAttrs: string[],
  candidateKeys: string[][],
  searchVisited: string[][],
  maxCount = 64,
): string[][] {
  const seen = new Map<string, string[]>();
  const add = (attrs: string[]) => {
    const sorted = sortBySchema(attrs, schemaAttrs);
    if (sorted.length === 0) return;
    const key = subsetKey(sorted, schemaAttrs);
    if (!seen.has(key)) seen.set(key, sorted);
  };

  // 1. Required set L
  if (requiredAttrs.length > 0) add(requiredAttrs);

  // 2. Every proper subset (remove 1 attribute) of every candidate key to prove minimality
  for (const key of candidateKeys) {
    add(key);
    if (key.length > 1) {
      for (let i = 0; i < key.length; i += 1) {
        add(key.filter((_, idx) => idx !== i));
      }
    }
  }

  // 3. All sets visited during the search (including all non-superkeys tested)
  for (const visited of searchVisited) {
    if (seen.size >= maxCount) break;
    add(visited);
  }

  // 4. All individual attributes (shows every single non-superkey attribute)
  for (const attr of schemaAttrs) {
    if (seen.size >= maxCount) break;
    add([attr]);
  }

  // 5. +1 supersets of candidate keys to explicitly demonstrate non-minimality
  for (const key of candidateKeys) {
    const keySet = new Set(key);
    for (const attr of schemaAttrs) {
      if (seen.size >= maxCount) break;
      if (!keySet.has(attr)) {
        add([...key, attr]);
      }
    }
  }

  // 6. Full schema R if room remains
  if (seen.size < maxCount) add(schemaAttrs);

  return Array.from(seen.values()).sort((a, b) => compareAttrLists(a, b, schemaAttrs));
}

function classifySubset(
  attrs: string[],
  closure: string[],
  schemaAttrs: string[],
  candidateKeys: string[][],
): {
  classification: SubsetClassification;
  equalsR: "equal" | "not_equal";
  conclusion: string;
  minimalityNote: string;
  closureExplanation: string;
} {
  const closureSet = new Set(closure);
  const isSuperkey = schemaAttrs.every((a) => closureSet.has(a));
  const attrsSet = new Set(attrs);
  const closureBraces = formatSetBraces(closure);

  if (!isSuperkey) {
    const missing = schemaAttrs.filter((a) => !closureSet.has(a));
    const missingText = formatCommaList(missing);
    return {
      classification: "not_superkey",
      equalsR: "not_equal",
      conclusion: "Không phải siêu khóa",
      minimalityNote: `${closureBraces} ≠ R (thiếu ${missingText})`,
      closureExplanation: `Do bao đóng chưa chứa toàn bộ thuộc tính của R (còn thiếu ${missingText}) nên tập đang xét không phải là siêu khóa.`,
    };
  }

  const strictlySmallerKeys = candidateKeys.filter(
    (key) => key.length < attrs.length && isSubset(key, attrsSet),
  );

  if (strictlySmallerKeys.length > 0) {
    const smallerLabels = strictlySmallerKeys.map((k) => formatCompact(k, schemaAttrs)).join(", ");
    return {
      classification: "non_minimal",
      equalsR: "equal",
      conclusion: "Không tối thiểu",
      minimalityNote: `${closureBraces} = R (chứa khóa ứng viên ${smallerLabels})`,
      closureExplanation: `Do bao đóng chứa toàn bộ thuộc tính của R nên tập đang xét là siêu khóa, nhưng không tối thiểu vì chứa khóa ứng viên ${smallerLabels}.`,
    };
  }

  const proofText =
    attrs.length === 1
      ? "chỉ gồm 1 thuộc tính nên tối thiểu"
      : "mọi tập con thực sự đều có bao đóng ≠ R";
  return {
    classification: "candidate",
    equalsR: "equal",
    conclusion: "Khóa ứng viên",
    minimalityNote: `${closureBraces} = R (${proofText})`,
    closureExplanation: `Do bao đóng chứa toàn bộ thuộc tính của R và ${proofText} nên tập đang xét là một khóa ứng viên.`,
  };
}

export function enumerateSuperkeys(
  schemaAttrs: string[],
  candidateKeys: string[][],
  maxDisplay = 256,
): { superkeys: string[]; totalCount: number } {
  if (schemaAttrs.length === 0 || candidateKeys.length === 0) {
    return { superkeys: [], totalCount: 0 };
  }

  const n = schemaAttrs.length;
  if (n > 14) {
    return { superkeys: candidateKeys.map((k) => formatCompact(k, schemaAttrs)), totalCount: -1 };
  }

  const totalMasks = 1 << n;
  const keyMasks = candidateKeys.map((key) => {
    let mask = 0;
    for (const attr of key) {
      const idx = schemaAttrs.indexOf(attr);
      if (idx >= 0) mask |= 1 << idx;
    }
    return mask;
  });

  const matched: { size: number; mask: number; label: string }[] = [];
  for (let mask = 1; mask < totalMasks; mask += 1) {
    const containsKey = keyMasks.some((km) => (mask & km) === km);
    if (!containsKey) continue;
    const attrs: string[] = [];
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) attrs.push(schemaAttrs[i]);
    }
    matched.push({
      size: attrs.length,
      mask,
      label: formatCompact(attrs, schemaAttrs),
    });
  }

  matched.sort((a, b) => a.size - b.size || a.label.localeCompare(b.label));
  return {
    superkeys: matched.slice(0, maxDisplay).map((m) => m.label),
    totalCount: matched.length,
  };
}

export function solveClosureProblem(
  schemaAttrsInput: string,
  fdsInput: string,
  requirementInput: string,
  options: SolveClosureOptions = {},
): ClosureBoardState {
  const { keepRawInputs = false } = options;
  const schemaAttrs = parseSchemaAttributes(schemaAttrsInput);
  const fds = parseFDs(fdsInput, schemaAttrs);

  if (schemaAttrs.length === 0) {
    return {
      ...createDefaultBoardState(),
      schemaAttrs: keepRawInputs ? schemaAttrsInput : "",
      fdsText: keepRawInputs ? normalizeArrows(fdsInput) : "",
      requirement: requirementInput || "Tìm tất cả khóa ứng viên và siêu khóa.",
    };
  }

  const { rhsAttrs, requiredAttrs, candidateKeys, searchVisited } = findCandidateKeys(schemaAttrs, fds);

  const n = schemaAttrs.length;
  const totalSubsetCount = n <= 14 ? (1 << n) - 1 : -1;

  // Step 2 (Tính bao đóng): ONLY trace the key-finding search sets (e.g. just requiredAttrs when L⁺ = R,
  // or L plus L ∪ X combinations actually needed to find all candidate keys) — displayed in ONE unified table.
  const closureTargetSubsets =
    searchVisited.length > 0
      ? searchVisited.slice(0, 16)
      : candidateKeys.length > 0
        ? candidateKeys.slice(0, 16)
        : [schemaAttrs];

  // Step 3 (Kiểm tra tính tối thiểu): list ALL 2^n - 1 subsets when n <= 6 (up to 63 subsets),
  // including candidate keys, non-minimal superkeys, AND all non-superkeys.
  const allSubsets = n <= 6 ? generateAllNonEmptySubsets(schemaAttrs) : null;
  const systematicSubsets = buildSystematicSubsets(schemaAttrs, requiredAttrs, candidateKeys, searchVisited, 64);
  const minimalityTargetSubsets = allSubsets ?? systematicSubsets;

  // Cache closure traces so we don't recompute subsets shared between Step 2 and Step 3
  const traceCache = new Map<string, ReturnType<typeof computeClosureTrace>>();
  const getTrace = (attrs: string[]) => {
    const key = subsetKey(attrs, schemaAttrs);
    const cached = traceCache.get(key);
    if (cached) return cached;
    const computed = computeClosureTrace(attrs, fds, schemaAttrs);
    traceCache.set(key, computed);
    return computed;
  };

  const closureBlocks: ClosureBlock[] = closureTargetSubsets.map((attrs) => {
    const trace = getTrace(attrs);
    const info = classifySubset(attrs, trace.closure, schemaAttrs, candidateKeys);
    return {
      id: nextBoardId("block"),
      targetSet: formatCompact(attrs, schemaAttrs) || "∅",
      rows: trace.rows,
      closureResult: formatSetBraces(trace.closure),
      equalsR: info.equalsR,
      explanation: info.closureExplanation,
      classification: info.classification,
    };
  });

  const minimalityRows: MinimalityRow[] = minimalityTargetSubsets.map((attrs) => {
    const trace = getTrace(attrs);
    const info = classifySubset(attrs, trace.closure, schemaAttrs, candidateKeys);
    return {
      id: nextBoardId("min"),
      candidateSet: formatCompact(attrs, schemaAttrs),
      closureNote: info.minimalityNote,
      conclusion: info.conclusion,
      classification: info.classification,
    };
  });

  const { superkeys, totalCount } = enumerateSuperkeys(schemaAttrs, candidateKeys);
  const candidateLabels = candidateKeys.map((k) => formatCompact(k, schemaAttrs));

  return {
    schemaAttrs: keepRawInputs ? schemaAttrsInput : formatCommaList(schemaAttrs),
    fdsText: keepRawInputs
      ? normalizeArrows(fdsInput)
      : fds.length > 0
        ? fds.map((fd) => fd.raw.replace(/\s*→\s*/, "→")).join(", ")
        : normalizeArrows(fdsInput),
    requirement: requirementInput || "Tìm tất cả khóa ứng viên và siêu khóa.",
    rhsAttrs: rhsAttrs.length > 0 ? formatCommaList(rhsAttrs) : "∅",
    notRhsAttrs: requiredAttrs.length > 0 ? formatCommaList(requiredAttrs) : "∅",
    requiredAttrs: requiredAttrs.length > 0 ? formatCommaList(requiredAttrs) : "∅",
    closureBlocks,
    minimalityRows,
    superkeys: superkeys.length > 0 ? superkeys : [""],
    candidateKeysConclusion: candidateLabels.join(", ") || "Không có",
    superkeyCount: totalCount >= 0 ? String(totalCount) : "Nhiều",
    totalSubsetCount,
  };
}

export function formatBoardAsPlainText(state: ClosureBoardState): string {
  const lines: string[] = [];
  lines.push(`Cho lược đồ quan hệ R(${state.schemaAttrs}) với tập phụ thuộc hàm:`);
  lines.push(`F = {${state.fdsText}}`);
  lines.push(`Yêu cầu: ${state.requirement}`);
  lines.push("");
  lines.push("Bước 1. Xác định thuộc tính bắt buộc");
  lines.push(`Các thuộc tính xuất hiện ở vế phải: ${state.rhsAttrs}.`);
  lines.push(`Các thuộc tính không xuất hiện ở vế phải: ${state.notRhsAttrs}.`);
  lines.push(`Vì vậy, mọi khóa ứng viên đều phải chứa: ${state.requiredAttrs}.`);
  lines.push("");
  lines.push("Bước 2. Tính bao đóng");
  if (state.closureBlocks.length <= 1) {
    lines.push("Lần\tPhụ thuộc hàm áp dụng\tTập thuộc tính sau khi áp dụng");
    for (const block of state.closureBlocks) {
      for (const row of block.rows) {
        lines.push(`${row.step}\t${row.fdApplied}\t${row.resultSet}`);
      }
      lines.push("");
      const cmp = block.equalsR === "equal" ? "= R" : "≠ R";
      const targetDisplay = block.targetSet.includes(",") || block.targetSet.length > 1 ? `(${block.targetSet})` : block.targetSet;
      lines.push(`${targetDisplay}⁺ = ${block.closureResult} ${cmp}.`);
      lines.push(block.explanation);
      lines.push("");
    }
  } else {
    lines.push("Tập xét\tLần\tPhụ thuộc hàm áp dụng\tTập thuộc tính sau khi áp dụng\tKết quả");
    for (const block of state.closureBlocks) {
      const cmp = block.equalsR === "equal" ? "= R" : "≠ R";
      const targetDisplay = block.targetSet.includes(",") || block.targetSet.length > 1 ? `(${block.targetSet})` : block.targetSet;
      block.rows.forEach((row, idx) => {
        const prefix = idx === 0 ? `${targetDisplay}⁺` : "";
        const suffix = idx === block.rows.length - 1 ? `${block.closureResult} ${cmp}` : "";
        lines.push(`${prefix}\t${row.step}\t${row.fdApplied}\t${row.resultSet}\t${suffix}`);
      });
    }
    lines.push("");
    for (const block of state.closureBlocks) {
      const cmp = block.equalsR === "equal" ? "= R" : "≠ R";
      const targetDisplay = block.targetSet.includes(",") || block.targetSet.length > 1 ? `(${block.targetSet})` : block.targetSet;
      lines.push(`• ${targetDisplay}⁺ = ${block.closureResult} ${cmp}. ${block.explanation}`);
    }
    lines.push("");
  }
  lines.push("Bước 3. Kiểm tra tính tối thiểu");
  lines.push("Tập thuộc tính thử\tBao đóng / nhận xét\tKết luận");
  for (const row of state.minimalityRows) {
    lines.push(`${row.candidateSet}\t${row.closureNote}\t${row.conclusion}`);
  }
  lines.push("");
  lines.push("Tập nào có bao đóng bằng R và không thể bỏ bớt thuộc tính mà vẫn có bao đóng bằng R thì là khóa ứng viên.");
  lines.push("");
  lines.push("Bước 4. Liệt kê siêu khóa");
  lines.push("Mọi siêu khóa phải chứa ít nhất một khóa ứng viên. Các siêu khóa của bài này:");
  lines.push(state.superkeys.filter(Boolean).join("\t"));
  lines.push("");
  lines.push(`Kết luận: Khóa ứng viên: ${state.candidateKeysConclusion}. Có ${state.superkeyCount} siêu khóa.`);
  return lines.join("\n");
}
