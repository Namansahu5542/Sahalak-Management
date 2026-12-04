"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const inputClass =
  "mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-[#101915] px-3.5 text-sm text-[#F5F5F2] outline-none placeholder:text-[#AEB9B2] focus-visible:border-[#F0A19C] focus-visible:ring-2 focus-visible:ring-[#A31C1B]/45 aria-invalid:border-[#ffb6ae] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]";

export default function WorkerActivationForm({
  initialName = "",
  initialPhone = "",
}) {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!preview) return undefined;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function handleFileChange(selectedFile) {
    setPreview("");
    setFile(selectedFile);
    if (
      selectedFile &&
      selectedFile.type.startsWith("image/") &&
      ALLOWED_TYPES.includes(selectedFile.type) &&
      selectedFile.size > 0 &&
      selectedFile.size <= MAX_DOCUMENT_BYTES
    ) {
      setPreview(URL.createObjectURL(selectedFile));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    setError("");
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const document = formData.get("document");
    const errors = {};

    if (!name) errors.name = "Enter your name.";
    if (!phone) errors.phone = "Enter your phone number.";

    if (!(document instanceof File) || document.size === 0) {
      errors.document = "Choose an identity or work document.";
    } else if (!ALLOWED_TYPES.includes(document.type)) {
      errors.document = "Choose a JPEG, PNG, WebP or PDF file.";
    } else if (document.size > MAX_DOCUMENT_BYTES) {
      errors.document = "Choose a file no larger than 5 MB.";
    }

    if (!formData.has("consent")) {
      errors.consent = "Please agree to the document review.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Please review the highlighted details.");
      return;
    }

    formData.set("name", name);
    formData.set("phone", phone);
    setBusy(true);

    try {
      const response = await fetch("/api/worker/application", {
        method: "POST",
        body: formData,
      });

      const result = await response.json().catch(() => null);

      if (response.redirected) {
        setError("Your session may have expired. Please sign in again and retry.");
        return;
      }

      if (!response.ok) {
        if (
          result?.fieldErrors &&
          typeof result.fieldErrors === "object" &&
          !Array.isArray(result.fieldErrors)
        ) {
          const safeErrors = {};

          for (const key of ["fullName", "name", "phone", "document", "consent"]) {
            if (typeof result.fieldErrors[key] === "string") {
              // Map fullName from API to name for the form field
              const fieldKey = key === "fullName" ? "name" : key;
              safeErrors[fieldKey] = result.fieldErrors[key];
            }
          }

          setFieldErrors(safeErrors);
        }

        if (typeof result?.error === "string") {
          setError(result.error);
        } else if (response.status === 413) {
          setError("The upload is too large. Choose a file no larger than 5 MB.");
        } else if (response.status === 404) {
          setError("Worker application submission is not available right now.");
        } else {
          setError("Your application could not be submitted. Please try again.");
        }
        return;
      }

      if (!result || typeof result !== "object") {
        setError(
          "The server returned an unexpected response. Check your application status before retrying."
        );
        return;
      }

      router.refresh();
    } catch {
      setError(
        "Could not reach the server. Check your connection and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.18)] sm:p-6"
      aria-labelledby="application-form-title"
    >
      <h2 id="application-form-title" className="mb-2 text-lg font-bold">
        Your application
      </h2>
      <p className="mb-5 text-sm leading-relaxed text-[#C3CBC6]">
        Enter your details and upload one identity or work document for admin
        review.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-5">
          <div>
            <label htmlFor="worker-name" className="text-sm font-semibold">
              Full name
            </label>
            <input
              id="worker-name"
              name="name"
              type="text"
              autoComplete="name"
              defaultValue={initialName}
              maxLength={120}
              required
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "worker-name-error" : undefined}
            />
            <FieldError id="worker-name-error" message={fieldErrors.name} />
          </div>

          <div>
            <label htmlFor="worker-phone" className="text-sm font-semibold">
              Phone number
            </label>
            <input
              id="worker-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={initialPhone}
              maxLength={30}
              required
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? "worker-phone-error" : undefined}
            />
            <FieldError id="worker-phone-error" message={fieldErrors.phone} />
          </div>

          <div>
            <label htmlFor="worker-document" className="text-sm font-semibold">
              Identity or work document
            </label>
            <p
              id="worker-document-help"
              className="mt-1 text-xs leading-relaxed text-[#AEB9B2]"
            >
              JPEG, PNG, WebP or PDF. Maximum 5 MB.
            </p>
            <input
              id="worker-document"
              name="document"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              required
              onChange={(event) => handleFileChange(event.target.files?.[0] || null)}
              className="mt-2 block w-full rounded-xl border border-white/15 bg-[#101915] p-3 text-sm text-[#C3CBC6] file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-[#A31C1B] file:px-4 file:font-semibold file:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]"
              aria-invalid={Boolean(fieldErrors.document)}
              aria-describedby={
                fieldErrors.document
                  ? "worker-document-help worker-document-error"
                  : "worker-document-help"
              }
            />
            <FieldError
              id="worker-document-error"
              message={fieldErrors.document}
            />

            {preview && (
              <div className="mt-3">
                <p className="mb-2 text-xs font-semibold text-[#C3CBC6]">
                  Image preview
                </p>
                {/* The object URL remains local to this browser until submission. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Preview of the selected document"
                  className="max-h-64 max-w-full rounded-xl border border-white/15 object-contain"
                />
              </div>
            )}

            {file?.type === "application/pdf" &&
              file.size > 0 &&
              file.size <= MAX_DOCUMENT_BYTES && (
                <p className="mt-3 text-xs text-[#C3CBC6]">
                  PDF selected. Check that it is the document you want to submit.
                </p>
              )}
          </div>

          <div>
            <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed">
              <input
                name="consent"
                type="checkbox"
                value="true"
                required
                className="mt-1 h-5 w-5 shrink-0 accent-[#A31C1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c]"
                aria-invalid={Boolean(fieldErrors.consent)}
                aria-describedby={
                  fieldErrors.consent ? "worker-consent-error" : undefined
                }
              />
              <span>
                I consent to an admin reviewing my document for worker
                activation.
              </span>
            </label>
            <FieldError
              id="worker-consent-error"
              message={fieldErrors.consent}
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Submitting…" : "Submit application"}
        </button>
      </form>
    </section>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;

  return (
    <p id={id} className="mt-1 text-xs font-medium text-[#ffb6ae]">
      {message}
    </p>
  );
}
