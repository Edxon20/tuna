import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as mediaGet } from "@/app/api/media/[...key]/route";
import {
  buildMediaKeys,
  getLocalStorageRootDir,
  LocalDiskStorageAdapter,
  R2StorageAdapter,
  resolveSafeMediaPath,
  StoragePathError,
} from "@/lib/storage";

const TENANT_ID = "20000000-0000-4000-8000-000000000001";
const ASSET_ID = "40000000-0000-4000-8000-000000000001";

describe("F7 StorageAdapter & Media Proxy", () => {
  let tempDir: string;
  const origLocalDir = process.env.LOCAL_STORAGE_DIR;
  const origStorageDriver = process.env.STORAGE_DRIVER;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tuna-storage-test-"));
    process.env.LOCAL_STORAGE_DIR = tempDir;
    delete process.env.STORAGE_DRIVER;
  });

  afterEach(async () => {
    if (origLocalDir === undefined) {
      delete process.env.LOCAL_STORAGE_DIR;
    } else {
      process.env.LOCAL_STORAGE_DIR = origLocalDir;
    }
    if (origStorageDriver === undefined) {
      delete process.env.STORAGE_DRIVER;
    } else {
      process.env.STORAGE_DRIVER = origStorageDriver;
    }
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("rejects LOCAL_STORAGE_DIR inside public/ or .agents/teamwork/", () => {
    expect(() => getLocalStorageRootDir("public/uploads")).toThrow();
    expect(() => getLocalStorageRootDir(".agents/teamwork/media")).toThrow();
  });

  it("puts, reads, and deletes WebP objects in LocalDiskStorageAdapter using POSIX keys", async () => {
    const adapter = new LocalDiskStorageAdapter(tempDir);
    const { fullKey, thumbKey } = buildMediaKeys(TENANT_ID, ASSET_ID);
    expect(fullKey).toBe(`${TENANT_ID}/${ASSET_ID}-full.webp`);
    expect(thumbKey).toBe(`${TENANT_ID}/${ASSET_ID}-thumb.webp`);

    const payload = Buffer.from("RIFFxxxxWEBP", "ascii");
    const putRes = await adapter.putObject({
      key: fullKey,
      body: payload,
      contentType: "image/webp",
    });

    expect(putRes).toEqual({
      key: fullKey,
      url: `/api/media/${fullKey}`,
      bytes: payload.byteLength,
    });

    const fetched = await adapter.getObjectStream(fullKey);
    expect(fetched).not.toBeNull();
    expect(fetched?.contentType).toBe("image/webp");
    expect(Buffer.isBuffer(fetched?.body)).toBe(true);
    expect((fetched?.body as Buffer).toString("ascii")).toBe("RIFFxxxxWEBP");

    await adapter.deleteObject(fullKey);
    expect(await adapter.getObjectStream(fullKey)).toBeNull();
  });

  it("blocks path traversal probes with 403 FORBIDDEN before format checks", () => {
    expect(() =>
      resolveSafeMediaPath(tempDir, ["..", "secret.webp"])
    ).toThrowError(StoragePathError);

    try {
      resolveSafeMediaPath(tempDir, ["..", "secret.webp"]);
    } catch (err) {
      expect(err).toBeInstanceOf(StoragePathError);
      expect((err as StoragePathError).statusCode).toBe(403);
      expect((err as StoragePathError).code).toBe("FORBIDDEN");
    }

    try {
      resolveSafeMediaPath(
        tempDir,
        [TENANT_ID, `${ASSET_ID}-full.webp`],
        "http://localhost:3000/api/media/%2e%2e/secret.webp"
      );
      expect.unreachable("Should throw 403 for %2e%2e in raw URL");
    } catch (err) {
      expect((err as StoragePathError).statusCode).toBe(403);
    }

    try {
      resolveSafeMediaPath(tempDir, [TENANT_ID, "..\\secret.webp"]);
      expect.unreachable("Should throw 403 for backslash");
    } catch (err) {
      expect((err as StoragePathError).statusCode).toBe(403);
    }
  });

  it("rejects malformed non-traversal keys with 400 BAD_REQUEST", () => {
    try {
      resolveSafeMediaPath(tempDir, ["not-a-uuid", "photo.png"]);
      expect.unreachable("Should throw 400");
    } catch (err) {
      expect(err).toBeInstanceOf(StoragePathError);
      expect((err as StoragePathError).statusCode).toBe(400);
      expect((err as StoragePathError).code).toBe("BAD_REQUEST");
    }
  });

  it("serves GET /api/media/[...key] with 200 image/webp, 404 ENOENT, 400 BAD_REQUEST, and 403 FORBIDDEN", async () => {
    const adapter = new LocalDiskStorageAdapter(tempDir);
    const { fullKey, thumbKey } = buildMediaKeys(TENANT_ID, ASSET_ID);
    await adapter.putObject({
      key: fullKey,
      body: Buffer.from("WEBPDATA"),
      contentType: "image/webp",
    });

    const okRes = await mediaGet(
      new NextRequest(`http://localhost:3000/api/media/${fullKey}`),
      { params: Promise.resolve({ key: fullKey.split("/") }) }
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("image/webp");
    expect(okRes.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable"
    );
    expect(okRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await okRes.arrayBuffer()).toString()).toBe("WEBPDATA");

    const notFoundRes = await mediaGet(
      new NextRequest(`http://localhost:3000/api/media/${thumbKey}`),
      { params: Promise.resolve({ key: thumbKey.split("/") }) }
    );
    expect(notFoundRes.status).toBe(404);

    const badReqRes = await mediaGet(
      new NextRequest("http://localhost:3000/api/media/foo/bar.png"),
      { params: Promise.resolve({ key: ["foo", "bar.png"] }) }
    );
    expect(badReqRes.status).toBe(400);

    const traversalRes = await mediaGet(
      new NextRequest("http://localhost:3000/api/media/%2e%2e/etc/passwd"),
      { params: Promise.resolve({ key: ["..", "etc", "passwd"] }) }
    );
    expect(traversalRes.status).toBe(403);
    const traversalJson = await traversalRes.json();
    expect(traversalJson.error.code).toBe("FORBIDDEN");

    process.env.STORAGE_DRIVER = "r2";
    const r2DisabledRes = await mediaGet(
      new NextRequest(`http://localhost:3000/api/media/${fullKey}`),
      { params: Promise.resolve({ key: fullKey.split("/") }) }
    );
    expect(r2DisabledRes.status).toBe(404);
    const r2DisabledJson = await r2DisabledRes.json();
    expect(r2DisabledJson.error.code).toBe("NOT_FOUND");
  });

  it("executes S3 commands properly in R2StorageAdapter", async () => {
    const sendMock = vi.fn();
    const fakeClient = { send: sendMock } as unknown as ConstructorParameters<
      typeof R2StorageAdapter
    >[0] extends { client?: infer C }
      ? NonNullable<C>
      : never;

    const r2 = new R2StorageAdapter({
      config: {
        accountId: "acc123",
        accessKeyId: "key",
        secretAccessKey: "secret",
        bucketName: "tuna-media",
        publicBaseUrl: "https://media.tuna.app/",
      },
      client: fakeClient,
    });

    const { fullKey } = buildMediaKeys(TENANT_ID, ASSET_ID);
    sendMock.mockResolvedValueOnce({});
    const putRes = await r2.putObject({
      key: fullKey,
      body: Buffer.from("WEBP"),
      contentType: "image/webp",
    });
    expect(putRes.url).toBe(`https://media.tuna.app/${fullKey}`);
    expect(sendMock).toHaveBeenCalledTimes(1);

    sendMock.mockRejectedValueOnce({ name: "NoSuchKey" });
    const missing = await r2.getObjectStream(fullKey);
    expect(missing).toBeNull();

    sendMock.mockResolvedValueOnce({});
    await r2.deleteObject(fullKey);
    expect(sendMock).toHaveBeenCalledTimes(3);
  });
});
