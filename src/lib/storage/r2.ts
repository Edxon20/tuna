import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  assertValidMediaKey,
  GetObjectResult,
  PutObjectInput,
  PutObjectResult,
  StorageAdapter,
} from "./adapter";

export interface R2StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
}

export function readR2ConfigFromEnv(): R2StorageConfig {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() ?? "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
  const bucketName = process.env.R2_BUCKET_NAME?.trim() ?? "";
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim() ?? "";

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicBaseUrl) {
    throw new Error(
      "Missing required R2 configuration (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_BASE_URL)."
    );
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicBaseUrl: publicBaseUrl.replace(/\/+$/, ""),
  };
}

export class R2StorageAdapter implements StorageAdapter {
  private readonly client: S3Client;
  private readonly bucketName: string;
  private readonly publicBaseUrl: string;

  constructor(options?: { config?: R2StorageConfig; client?: S3Client }) {
    const config = options?.config ?? readR2ConfigFromEnv();
    this.bucketName = config.bucketName;
    this.publicBaseUrl = config.publicBaseUrl.replace(/\/+$/, "");
    this.client =
      options?.client ??
      new S3Client({
        region: "auto",
        endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: config.accessKeyId,
          secretAccessKey: config.secretAccessKey,
        },
      });
  }

  async putObject(input: PutObjectInput): Promise<PutObjectResult> {
    const key = assertValidMediaKey(input.key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
        CacheControl: input.cacheControl ?? "public, max-age=31536000, immutable",
      })
    );

    return {
      key,
      url: this.getPublicUrl(key),
      bytes: input.body.byteLength,
    };
  }

  async getObjectStream(key: string): Promise<GetObjectResult | null> {
    const validKey = assertValidMediaKey(key);
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucketName,
          Key: validKey,
        })
      );

      if (!response.Body) {
        return null;
      }

      const bodyObj = response.Body as {
        transformToWebStream?: () => ReadableStream<Uint8Array>;
        transformToByteArray?: () => Promise<Uint8Array>;
      };

      if (typeof bodyObj.transformToWebStream === "function") {
        return {
          body: bodyObj.transformToWebStream(),
          contentType: response.ContentType ?? "image/webp",
        };
      }

      if (typeof bodyObj.transformToByteArray === "function") {
        const bytes = await bodyObj.transformToByteArray();
        return {
          body: Buffer.from(bytes),
          contentType: response.ContentType ?? "image/webp",
        };
      }

      return null;
    } catch (err) {
      const errorObj = err as { name?: string; $metadata?: { httpStatusCode?: number } };
      if (errorObj?.name === "NoSuchKey" || errorObj?.$metadata?.httpStatusCode === 404) {
        return null;
      }
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const validKey = assertValidMediaKey(key);
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: validKey,
      })
    );
  }

  getPublicUrl(key: string): string {
    return `${this.publicBaseUrl}/${key}`;
  }
}
