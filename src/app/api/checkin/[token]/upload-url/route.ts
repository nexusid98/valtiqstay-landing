import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { CheckinSessionData } from "@/lib/checkin/types";

export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isValidGuestRef(value: string): boolean {
  return isUuid(value) || (value.startsWith("pending-") && isUuid(value.slice(8)));
}

function sanitizeFileName(value: string): string {
  return value
    .replace(/[/\\\x00-\x1f]/g, "")
    .replace(/^\.+/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 100);
}

function jsonError(error: string, status: number) {
  return NextResponse.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Issues a short-lived signed upload URL only after validating the bearer
 * session, guest reference, MIME type, extension and declared file size.
 * Supabase Storage independently enforces the bucket MIME and size limits.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;

  if (!token || token.length > 128) {
    return jsonError("invalid_token", 401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 8 * 1024) {
    return jsonError("invalid_body", 413);
  }

  let body: {
    guestRef?: unknown;
    fileName?: unknown;
    fileType?: unknown;
    fileSize?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("invalid_body", 400);
  }

  const guestRef = typeof body.guestRef === "string" ? body.guestRef : "";
  const fileName = typeof body.fileName === "string" ? body.fileName : "";
  const fileType = typeof body.fileType === "string" ? body.fileType : "";
  const fileSize = typeof body.fileSize === "number" ? body.fileSize : 0;

  if (!isValidGuestRef(guestRef)) {
    return jsonError("invalid_guest_ref", 400);
  }

  const safeFileName = sanitizeFileName(fileName);
  const extension = safeFileName.includes(".")
    ? `.${safeFileName.split(".").pop()!.toLowerCase()}`
    : "";
  const allowedExtensions = ALLOWED_TYPES[fileType];

  if (
    !safeFileName ||
    !allowedExtensions ||
    !allowedExtensions.includes(extension) ||
    !Number.isSafeInteger(fileSize) ||
    fileSize < 1 ||
    fileSize > MAX_UPLOAD_BYTES
  ) {
    return jsonError("invalid_file", 400);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonError("upload_unavailable", 503);
  }

  const supabase = createClient(
    supabaseUrl,
    serviceRoleKey,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data, error } = (await supabase.rpc("get_stay_by_session_token", {
    p_token: token,
  })) as {
    data: CheckinSessionData | { error: string } | null;
    error: { message: string } | null;
  };

  if (error || !data || "error" in data) {
    return jsonError("invalid_token", 401);
  }

  const { data: quotaAllowed, error: quotaError } = await supabase.rpc(
    "consume_checkin_upload_quota",
    { p_token: token },
  );
  if (quotaError) {
    return jsonError("upload_unavailable", 503);
  }
  if (quotaAllowed !== true) {
    return jsonError("upload_limit_reached", 429);
  }

  const path = `${data.hotel.id}/${guestRef}/${Date.now()}-${crypto.randomUUID()}-${safeFileName}`;
  const { data: signed, error: signedError } = await supabase.storage
    .from("documents")
    .createSignedUploadUrl(path, { upsert: false });

  if (signedError || !signed) {
    return jsonError("upload_url_failed", 503);
  }

  return NextResponse.json(
    { path: signed.path, token: signed.token },
    { headers: { "Cache-Control": "no-store" } },
  );
}
