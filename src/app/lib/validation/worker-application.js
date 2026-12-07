import { z } from "zod";
import { ageOnDate, parseDateOnly, WORKER_MAX_AGE, WORKER_MIN_AGE } from "./age.js";

export const WORKER_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

// Detected from the file signature, never from the client-supplied MIME type.
export const WORKER_DOCUMENT_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

// Same rule as the shop contact number so both forms accept the same input.
const PHONE_PATTERN = /^\+?[0-9][0-9\s()-]{7,17}$/;

export const workerDateOfBirthValueSchema = z
  .string({ error: "Enter your date of birth." })
  .trim()
  .superRefine((value, ctx) => {
    if (!parseDateOnly(value)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date of birth." });
      return;
    }
    const age = ageOnDate(value);
    if (age === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date of birth." });
    } else if (age < WORKER_MIN_AGE) {
      ctx.addIssue({ code: "custom", message: `You must be ${WORKER_MIN_AGE} or older to work through Sahalak.` });
    } else if (age > WORKER_MAX_AGE) {
      ctx.addIssue({ code: "custom", message: `You must be ${WORKER_MAX_AGE} or younger to work through Sahalak.` });
    }
  });

export const workerDateOfBirthRecordSchema = z.object({
  dateOfBirth: z.string({ error: "Enter your date of birth." }).trim().superRefine((value, ctx) => {
    if (!parseDateOnly(value) || ageOnDate(value) === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date of birth that is not in the future." });
    }
  }),
}).strict();

export const workerApplicationFieldsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(100, "Name is too long."),
  phone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, "Enter a valid contact number, including country code if needed."),
  dateOfBirth: workerDateOfBirthValueSchema,
  consent: z.string().refine((value) => value === "true", {
    message: "You must accept the consent line to apply.",
  }),
});

export function workerApplicationFormToObject(formData) {
  return {
    fullName: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
    consent: String(formData.get("consent") ?? ""),
  };
}

export function fieldErrorsFromIssues(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

function startsWith(bytes, signature, offset = 0) {
  return signature.every((byte, i) => bytes[offset + i] === byte);
}

export function detectDocumentType(bytes) {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  return null;
}

/**
 * Validates an uploaded File. Returns { ok: true, buffer, contentType, size }
 * or { ok: false, status, message }. Never includes the file name in messages.
 */
export async function validateWorkerDocument(file) {
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return { ok: false, status: 400, message: "Upload one identity or work document." };
  }
  if (file.size === 0) {
    return { ok: false, status: 400, message: "The document is empty." };
  }
  if (file.size > WORKER_DOCUMENT_MAX_BYTES) {
    return { ok: false, status: 413, message: "The document must be 5 MB or smaller." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > WORKER_DOCUMENT_MAX_BYTES) {
    return { ok: false, status: 413, message: "The document must be 5 MB or smaller." };
  }

  const contentType = detectDocumentType(buffer);
  if (!contentType) {
    return { ok: false, status: 415, message: "Use a JPEG, PNG, WebP or PDF file." };
  }

  return { ok: true, bytes: buffer, contentType, size: buffer.length };
}
