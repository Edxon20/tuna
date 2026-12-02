export const MEDIA_KEY_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(full|thumb)\.webp$/i;

export interface PutObjectInput {
  key: string; // Mandatory POSIX format: `${tenantId}/${assetId}-full.webp`
  body: Buffer | Uint8Array;
  contentType: "image/webp";
  cacheControl?: string;
}

export interface PutObjectResult {
  key: string;
  url: string;
  bytes: number;
}

export interface GetObjectResult {
  body: ReadableStream<Uint8Array> | Buffer;
  contentType: string;
}

export interface StorageAdapter {
  putObject(input: PutObjectInput): Promise<PutObjectResult>;
  getObjectStream(key: string): Promise<GetObjectResult | null>;
  deleteObject(key: string): Promise<void>;
  getPublicUrl(key: string): string;
}

export class StoragePathError extends Error {
  constructor(
    public readonly statusCode: 400 | 403,
    public readonly code: "BAD_REQUEST" | "FORBIDDEN",
    message: string
  ) {
    super(message);
    this.name = "StoragePathError";
  }
}

export function buildMediaKeys(tenantId: string, assetId: string): {
  fullKey: string;
  thumbKey: string;
} {
  return {
    fullKey: `${tenantId}/${assetId}-full.webp`,
    thumbKey: `${tenantId}/${assetId}-thumb.webp`,
  };
}

export function assertValidMediaKey(key: string): string {
  if (!key || typeof key !== "string") {
    throw new StoragePathError(400, "BAD_REQUEST", "Media key is required.");
  }
  if (key.includes("..") || key.includes("\\") || key.includes("\0")) {
    throw new StoragePathError(403, "FORBIDDEN", "Invalid media key path.");
  }
  if (!MEDIA_KEY_PATTERN.test(key)) {
    throw new StoragePathError(400, "BAD_REQUEST", "Invalid media key format.");
  }
  return key;
}
