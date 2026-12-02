import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError, z } from "zod";

export type ErrorCode =
  | "BAD_REQUEST"
  | "INVALID_JSON"
  | "INVALID_QUERY"
  | "INVALID_MULTIPART"
  | "UNAUTHORIZED"
  | "INVALID_TOKEN"
  | "FORBIDDEN"
  | "ROLE_INSUFFICIENT"
  | "TENANT_SUSPENDED"
  | "FEATURE_DISABLED"
  | "IMPERSONATION_RESTRICTED"
  | "NOT_FOUND"
  | "TENANT_NOT_FOUND"
  | "ORDER_NOT_FOUND"
  | "CONFLICT"
  | "SLUG_TAKEN"
  | "SLUG_RESERVED"
  | "DUPLICATE_SKU"
  | "INVALID_ORDER_TRANSITION"
  | "INSUFFICIENT_STOCK"
  | "LAST_OWNER_PROTECTED"
  | "PAYLOAD_TOO_LARGE"
  | "QUOTA_EXCEEDED"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR"
  | "STORAGE_ERROR"
  | "BCV_UNAVAILABLE";

export interface ErrorEnvelope {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  toEnvelope(): ErrorEnvelope {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details !== undefined ? { details: this.details } : {}),
      },
    };
  }
}

export function errorResponse(err: unknown): NextResponse<ErrorEnvelope> {
  if (err instanceof AppError) {
    return NextResponse.json(err.toEnvelope(), { status: err.status });
  }

  if (err instanceof ZodError) {
    const flattened = z.flattenError(err);
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Los datos enviados contienen errores de validación.",
          details: {
            fieldErrors: flattened.fieldErrors,
            formErrors: flattened.formErrors,
          },
        },
      },
      { status: 422 }
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return NextResponse.json(
        {
          error: {
            code: "CONFLICT",
            message: "Ya existe un registro con los valores únicos proporcionados.",
            details: { target: err.meta?.target },
          },
        },
        { status: 409 }
      );
    }
    if (err.code === "P2025") {
      return NextResponse.json(
        {
          error: {
            code: "NOT_FOUND",
            message: "El recurso solicitado no fue encontrado.",
          },
        },
        { status: 404 }
      );
    }
    if (err.code === "P2023") {
      return NextResponse.json(
        {
          error: {
            code: "BAD_REQUEST",
            message: "Identificador o parámetro con formato inválido.",
          },
        },
        { status: 400 }
      );
    }
  }

  console.error("[TUNA_INTERNAL_ERROR]", err);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Ocurrió un error interno inesperado.",
      },
    },
    { status: 500 }
  );
}

export async function parseJsonBody<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema
): Promise<z.infer<TSchema>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new AppError(400, "INVALID_JSON", "El cuerpo de la solicitud no es un JSON válido.");
  }
  return schema.parse(raw);
}

export function parseSearchParams<TSchema extends z.ZodTypeAny>(
  url: string | URL,
  schema: TSchema
): z.infer<TSchema> {
  const parsedUrl = typeof url === "string" ? new URL(url) : url;
  const raw = Object.fromEntries(parsedUrl.searchParams.entries());
  const result = schema.safeParse(raw);
  if (!result.success) {
    const flattened = z.flattenError(result.error);
    throw new AppError(422, "VALIDATION_ERROR", "Parámetros de consulta inválidos.", {
      fieldErrors: flattened.fieldErrors,
      formErrors: flattened.formErrors,
    });
  }
  return result.data;
}
