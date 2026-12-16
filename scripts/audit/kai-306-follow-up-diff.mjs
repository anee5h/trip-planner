#!/usr/bin/env node
// Prints the field-path patch between two catalogue snapshots for chosen IDs,
// in the shape qa/kai-306/follow-up-ledger.json expects. Objects are descended;
// arrays and scalars are replaced whole. Usage:
//   node scripts/audit/kai-306-follow-up-diff.mjs <before.json> <after.json> <id,id,...>
//   node scripts/audit/kai-306-follow-up-diff.mjs --maintenance <before.json> <after.json> <id,id,...> [--reverts <entry-id>]
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function diffPaths(before, after, prefix = []) {
  const changes = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    const beforePresent = Object.hasOwn(before, key);
    const afterPresent = Object.hasOwn(after, key);
    const path = [...prefix, key];
    if (beforePresent && afterPresent) {
      if (isDeepStrictEqual(before[key], after[key])) continue;
      if (isObject(before[key]) && isObject(after[key])) {
        changes.push(...diffPaths(before[key], after[key], path));
        continue;
      }
    }
    changes.push({
      path,
      beforePresent,
      before: beforePresent ? before[key] : null,
      afterPresent,
      after: afterPresent ? after[key] : null,
    });
  }
  const beforeParentKeys = Object.keys(before);
  const afterParentKeys = Object.keys(after);
  if (!isDeepStrictEqual(beforeParentKeys, afterParentKeys)) {
    const directChange = changes.find(
      (change) =>
        change.path.length === prefix.length + 1 &&
        prefix.every((segment, index) => change.path[index] === segment),
    );
    const orderChange =
      directChange ??
      (beforeParentKeys.length
        ? {
            path: [...prefix, beforeParentKeys[0]],
            beforePresent: true,
            before: before[beforeParentKeys[0]],
            afterPresent: true,
            after: after[beforeParentKeys[0]],
            orderOnly: true,
          }
        : null);
    if (!orderChange) throw new Error("Cannot record empty-object key order");
    if (!directChange) changes.unshift(orderChange);
    orderChange.beforeParentKeys = beforeParentKeys;
    orderChange.afterParentKeys = afterParentKeys;
  }
  return changes;
}

export function diffCatalogues(beforeRows, afterRows, ids) {
  const afterById = new Map(afterRows.map((row) => [row.id, row]));
  const beforeById = new Map(beforeRows.map((row) => [row.id, row]));
  for (const id of ids) {
    if (!beforeById.has(id) && !afterById.has(id)) {
      throw new Error(
        `Requested ID must exist in at least one snapshot: ${id}`,
      );
    }
  }
  const changedOutsideIds = afterRows
    .filter((row) => !ids.includes(row.id))
    .filter((row) => !isDeepStrictEqual(row, beforeById.get(row.id)))
    .map((row) => row.id);
  const removedOutsideIds = beforeRows
    .filter((row) => !ids.includes(row.id))
    .filter((row) => !afterById.has(row.id))
    .map((row) => row.id);
  if (changedOutsideIds.length || removedOutsideIds.length) {
    throw new Error(
      `Changes outside requested IDs: ${[...changedOutsideIds, ...removedOutsideIds]}`,
    );
  }
  return ids.map((id) => {
    if (!beforeById.has(id)) {
      return {
        id,
        changes: [
          {
            path: [],
            beforePresent: false,
            before: null,
            afterPresent: true,
            after: afterById.get(id),
            arrayIndex: afterRows.findIndex((row) => row.id === id),
          },
        ],
      };
    }
    if (!afterById.has(id)) {
      return {
        id,
        changes: [
          {
            path: [],
            beforePresent: true,
            before: beforeById.get(id),
            afterPresent: false,
            after: null,
            arrayIndex: beforeRows.findIndex((row) => row.id === id),
          },
        ],
      };
    }
    return {
      id,
      changes: diffPaths(beforeById.get(id), afterById.get(id)),
    };
  });
}

if (process.argv[1]?.endsWith("kai-306-follow-up-diff.mjs")) {
  const args = process.argv.slice(2);
  const maintenance = args[0] === "--maintenance";
  const offset = maintenance ? 1 : 0;
  const [beforeFile, afterFile, idList, ...options] = args.slice(offset);
  if (!beforeFile || !afterFile || !idList) {
    throw new Error(
      "Usage: kai-306-follow-up-diff.mjs [--maintenance] <before.json> <after.json> <id,id,...> [--reverts <entry-id>]",
    );
  }
  let reverts;
  for (let index = 0; index < options.length; index += 1) {
    if (options[index] !== "--reverts" || !options[index + 1] || reverts) {
      throw new Error("Expected at most one --reverts <entry-id> option");
    }
    reverts = options[index + 1];
    index += 1;
  }
  if (reverts && !maintenance) {
    throw new Error("--reverts is only valid with --maintenance");
  }
  const read = (file) => JSON.parse(readFileSync(file, "utf8"));
  const ids = idList.split(",").map((id) => id.trim());
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
    throw new Error("Requested IDs must be non-empty and unique");
  }
  const hash = (file) =>
    createHash("sha256").update(readFileSync(file)).digest("hex");
  const beforeCanonicalSha256 = hash(beforeFile);
  const afterCanonicalSha256 = hash(afterFile);
  const records = diffCatalogues(read(beforeFile), read(afterFile), ids);
  const result = maintenance
    ? {
        kind: "catalogue-maintenance",
        ...(reverts ? { reverts } : {}),
        beforeCanonicalSha256,
        afterCanonicalSha256,
        records,
      }
    : { beforeCanonicalSha256, afterCanonicalSha256, records };
  console.log(JSON.stringify(result, null, 2));
}
