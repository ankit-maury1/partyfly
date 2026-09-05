import { NextResponse } from "next/server";

export interface StandardApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
}

/**
 * Standardized successful API JSON response
 */
export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  );
}

/**
 * Standardized error API JSON response with logging
 */
export function apiError(message: string, status = 500, details?: any) {
  if (status >= 500) {
    console.error(`[API ERROR ${status}]:`, message, details || "");
  }
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

/**
 * Validates that an incoming request body contains all required fields
 */
export function validateRequiredFields(
  body: Record<string, any>,
  requiredFields: string[]
): { valid: boolean; missingField?: string } {
  if (!body || typeof body !== "object") {
    return { valid: false, missingField: "request_body" };
  }
  for (const field of requiredFields) {
    const value = body[field];
    if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
      return { valid: false, missingField: field };
    }
  }
  return { valid: true };
}
