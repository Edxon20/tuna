import { NextRequest, NextResponse } from "next/server";
import { AppError, errorResponse } from "@/lib/http/errors";
import { createTenantOnboarding, onboardingBodySchema } from "@/lib/onboarding/service";

export async function POST(request: NextRequest) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "El cuerpo de la petición no es JSON válido.");
    }

    const parsed = onboardingBodySchema.parse(rawBody);
    const result = await createTenantOnboarding(parsed, request.headers);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
