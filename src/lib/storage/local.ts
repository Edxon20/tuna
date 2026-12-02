import fs from "node:fs/promises";
import path from "node:path";
import {
  GetObjectResult,
  MEDIA_KEY_PATTERN,
  PutObjectInput,
  PutObjectResult,
  StorageAdapter,
  StoragePathError,
} from "./adapter";

export function getLocalStorageRootDir(customDir?: string): string {
  const configured = customDir ?? process.env.LOCAL_STORAGE_DIR ?? ".local-storage/media";
  const resolved = path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
  const publicDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public");
  const teamworkDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), ".agents", "teamwork");

  if (
    resolved === publicDir ||
    resolved.startsWith(publicDir + path.sep) ||
    resolved === teamworkDir ||
    resolved.startsWith(teamworkDir + path.sep)
  ) {
    throw new Error(
      `LOCAL_STORAGE_DIR cannot reside inside public/ or .agents/teamwork/: ${resolved}`
    );
  }

  return resolved;
}

export function resolveSafeMediaPath(
  rootDir: string,
  rawSegments: string[],
  rawRequestUrl?: string
): { posixKey: string; absolutePath: string } {
  const resolvedRoot = path.resolve(rootDir);

  // 1. Inspect raw URL (pre-normalization) for encoded traversal / backslashes
  if (rawRequestUrl) {
    const rawPathPart = rawRequestUrl.split("?")[0] ?? "";
    if (/(%2e%2e|%5c|\.\.|\\)/i.test(rawPathPart)) {
      throw new StoragePathError(403, "FORBIDDEN", "Path traversal attempt detected.");
    }
  }

  if (!Array.isArray(rawSegments) || rawSegments.length === 0) {
    throw new StoragePathError(400, "BAD_REQUEST", "Empty media key.");
  }

  // 2. Decode segments safely and check literal/decoded traversal BEFORE regex check
  const decodedSegments: string[] = [];
  for (const rawSeg of rawSegments) {
    if (/(%2e%2e|%5c|\.\.|\\)/i.test(rawSeg)) {
      throw new StoragePathError(403, "FORBIDDEN", "Path traversal segment forbidden.");
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawSeg);
    } catch {
      throw new StoragePathError(400, "BAD_REQUEST", "Malformed URI segment.");
    }
    if (decoded.includes("\0")) {
      throw new StoragePathError(400, "BAD_REQUEST", "Null byte forbidden.");
    }
    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("..") ||
      decoded.includes("\\") ||
      decoded.includes("/") ||
      decoded.startsWith("~")
    ) {
      throw new StoragePathError(403, "FORBIDDEN", "Path traversal attempt detected.");
    }
    decodedSegments.push(decoded);
  }

  // 3. Verify resolved filesystem containment
  const candidatePath = path.resolve(resolvedRoot, ...decodedSegments);
  if (!candidatePath.startsWith(resolvedRoot + path.sep)) {
    throw new StoragePathError(403, "FORBIDDEN", "Resolved path escapes storage root.");
  }

  // 4. Validate strict POSIX key format (${tenantId}/${assetId}-(full|thumb).webp)
  const posixKey = decodedSegments.join("/");
  if (!MEDIA_KEY_PATTERN.test(posixKey)) {
    throw new StoragePathError(400, "BAD_REQUEST", "Invalid media key format.");
  }

  return { posixKey, absolutePath: candidatePath };
}

export class LocalDiskStorageAdapter implements StorageAdapter {
  public readonly rootDir: string;

  constructor(rootDir?: string) {
    if (process.env.VERCEL === "1" && process.env.NODE_ENV === "production") {
      throw new Error(
        "LocalDiskStorageAdapter cannot be used on Vercel production; configure STORAGE_DRIVER=r2."
      );
    }
    this.rootDir = getLocalStorageRootDir(rootDir);
  }

  private resolveKey(key: string): { posixKey: string; absolutePath: string } {
    if (typeof key !== "string" || key.includes("\\") || key.includes("\0")) {
      throw new StoragePathError(403, "FORBIDDEN", "Invalid storage key.");
    }
    const segments = key.split("/");
    return resolveSafeMediaPath(this.rootDir, segments);
  }

  async putObject(input: PutObjectInput): Promise<PutObjectResult> {
    const { posixKey, absolutePath } = this.resolveKey(input.key);
    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, input.body);
    return {
      key: posixKey,
      url: this.getPublicUrl(posixKey),
      bytes: input.body.byteLength,
    };
  }

  async getObjectStream(key: string): Promise<GetObjectResult | null> {
    const { absolutePath } = this.resolveKey(key);
    try {
      const realRoot = await fs.realpath(this.rootDir);
      const realFile = await fs.realpath(absolutePath);
      if (!realFile.startsWith(realRoot + path.sep)) {
        throw new StoragePathError(403, "FORBIDDEN", "Symlink escape forbidden.");
      }
      const buffer = await fs.readFile(realFile);
      return {
        body: buffer,
        contentType: "image/webp",
      };
    } catch (err) {
      if (err instanceof StoragePathError) {
        throw err;
      }
      if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
        return null;
      }
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const { absolutePath } = this.resolveKey(key);
    await fs.rm(absolutePath, { force: true });
  }

  getPublicUrl(key: string): string {
    return `/api/media/${key}`;
  }
}
