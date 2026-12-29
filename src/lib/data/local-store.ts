import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  createEmptyDatabaseState,
  createSyntheticDemoState,
  type DatabaseState,
} from "@/lib/data/synthetic-seed";

let customDataDir: string | null = null;

export function setLocalDataDirForTesting(dir: string | null): void {
  customDataDir = dir;
}

export function getLocalDataDir(): string {
  if (customDataDir) return customDataDir;
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), ".agritrace-data");
  }
  return path.join(process.cwd(), ".agritrace-data");
}

function getDbFilePath(): string {
  return path.join(getLocalDataDir(), "db.json");
}

export function getUploadsDir(): string {
  const dir = path.join(getLocalDataDir(), "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function ensureLocalDbInitialized(): DatabaseState {
  const dir = getLocalDataDir();
  const dbPath = getDbFilePath();
  fs.mkdirSync(dir, { recursive: true });

  if (!fs.existsSync(dbPath)) {
    const initial = createSyntheticDemoState();
    writeLocalDb(initial);
    return initial;
  }

  const raw = fs.readFileSync(dbPath, "utf-8");
  return JSON.parse(raw) as DatabaseState;
}

export function readLocalDb(): DatabaseState {
  return ensureLocalDbInitialized();
}

export function writeLocalDb(state: DatabaseState): void {
  const dir = getLocalDataDir();
  const dbPath = getDbFilePath();
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf-8");
  fs.renameSync(tmpPath, dbPath);
}

export function resetLocalDb(mode: "synthetic_demo" | "empty"): DatabaseState {
  const next = mode === "empty" ? createEmptyDatabaseState() : createSyntheticDemoState();
  writeLocalDb(next);
  return next;
}

export function mutateLocalDb<T>(updater: (state: DatabaseState) => T): T {
  const current = readLocalDb();
  const result = updater(current);
  writeLocalDb(current);
  return result;
}
