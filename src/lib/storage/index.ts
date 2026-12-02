import type { StorageAdapter } from "./adapter";
import { LocalDiskStorageAdapter } from "./local";
import { R2StorageAdapter } from "./r2";

export * from "./adapter";
export { LocalDiskStorageAdapter, getLocalStorageRootDir, resolveSafeMediaPath } from "./local";
export { R2StorageAdapter, readR2ConfigFromEnv } from "./r2";

export type StorageDriver = "local" | "r2";

export function getStorageDriver(): StorageDriver {
  return process.env.STORAGE_DRIVER === "r2" ? "r2" : "local";
}

export function getStorageAdapter(): StorageAdapter {
  if (getStorageDriver() === "r2") {
    return new R2StorageAdapter();
  }
  return new LocalDiskStorageAdapter();
}
