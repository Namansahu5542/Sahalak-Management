"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ageOnDate, WORKER_MAX_AGE, WORKER_MIN_AGE } from "@/app/lib/validation/age";

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const inputClass =
  "mt-2 min-h-12 w-full rounded-lg border border-white/10 bg-white/5 px-4 text-sm text-white/95 shadow-[inset_0_1px_2px_rgba(0,0,0,.2)] outline-none placeholder:text-white/40 transition-[color,background-color,border-color,box-shadow] duration-150 hover:bg-white/[.07] focus:border-white/20 focus:bg-white/[.08] focus:shadow-[inset_0_1px_2px_rgba(0,0,0,.2),0_0_0_3px_rgba(255,255,255,.08)] aria-invalid:border-red-400/40 aria-invalid:bg-red-500/5";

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

    const dateOfBirth = String(formData.get("dateOfBirth") || "");
    const age = ageOnDate(dateOfBirth);
    if (!dateOfBirth || age === null) errors.dateOfBirth = "Enter a valid date of birth.";
    else if (age < WORKER_MIN_AGE) errors.dateOfBirth = `You must be ${WORKER_MIN_AGE} or older to work through Sahalak.`;
    else if (age > WORKER_MAX_AGE) errors.dateOfBirth = "Check the year of your date of birth.";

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

          for (const key of ["fullName", "name", "phone", "dateOfBirth", "document", "consent"]) {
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
      className="group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[.07] to-white/[.02] p-6 shadow-[0_8px_32px_rgba(0,0,0,.12)] backdrop-blur-2xl before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,.04),transparent_70%)] sm:p-8"
      aria-labelledby="application-form-title"
    >
      <div className="mb-6">
        <h2 id="application-form-title" className="mb-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Your application
        </h2>
        <p className="text-sm leading-relaxed text-white/60">
          Enter your details and upload one identity or work document for admin
          review.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-6">
          <div>
            <label htmlFor="worker-name" className="block text-sm font-semibold tracking-wide text-white/90">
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
            <label htmlFor="worker-phone" className="block text-sm font-semibold tracking-wide text-white/90">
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
            <label htmlFor="worker-dob" className="block text-sm font-semibold tracking-wide text-white/90">
              Date of birth
            </label>
            <p id="worker-dob-help" className="mt-1 text-xs leading-relaxed text-white/50">
              You must be {WORKER_MIN_AGE} or older. Only Sahalak admins can see this.
            </p>
            <input
              id="worker-dob"
              name="dateOfBirth"
              type="date"
              autoComplete="bday"
              required
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.dateOfBirth)}
              aria-describedby={fieldErrors.dateOfBirth ? "worker-dob-help worker-dob-error" : "worker-dob-help"}
            />
            <FieldError id="worker-dob-error" message={fieldErrors.dateOfBirth} />
          </div>

          <div>
            <label htmlFor="worker-document" className="block text-sm font-semibold tracking-wide text-white/90">
              Identity or work document
            </label>
            <p
              id="worker-document-help"
              className="mt-1 text-xs leading-relaxed text-white/50"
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
              className="mt-2 block w-full cursor-pointer rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-white/80 shadow-[inset_0_1px_2px_rgba(0,0,0,.2)] transition-[color,background-color,border-color,box-shadow] duration-150 file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:bg-white/90 file:px-5 file:py-2.5 file:text-sm file:font-semibold file:text-black file:shadow-sm file:transition-colors hover:file:bg-white hover:border-white/15 hover:bg-white/[.07] focus-visible:border-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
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
              <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-black/20 p-3">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-white/50">
                  Preview
                </p>
                {/* The object URL remains local to this browser until submission. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Preview of the selected document"
                  className="max-h-64 max-w-full rounded-xl object-contain"
                />
              </div>
            )}

            {file?.type === "application/pdf" &&
              file.size > 0 &&
              file.size <= MAX_DOCUMENT_BYTES && (
                <p className="mt-3 flex items-center gap-2 text-xs text-white/60">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/></svg>
                  PDF selected. Check that it is the document you want to submit.
                </p>
              )}
          </div>

          <div>
            <label className="group/check flex cursor-pointer items-start gap-3.5 rounded-xl p-3 text-sm leading-relaxed transition-colors hover:bg-white/[.03]">
              <input
                name="consent"
                type="checkbox"
                value="true"
                required
                className="peer mt-0.5 h-5 w-5 shrink-0 cursor-pointer appearance-none rounded border-2 border-white/20 bg-white/5 transition-all checked:border-white checked:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                aria-invalid={Boolean(fieldErrors.consent)}
                aria-describedby={
                  fieldErrors.consent ? "worker-consent-error" : undefined
                }
              />
              <span className="text-white/80 peer-checked:text-white/95">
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
          <div
            role="alert"
            className="mt-6 overflow-hidden rounded-2xl border border-red-400/20 bg-gradient-to-br from-red-500/10 to-red-600/5 p-4 backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <svg className="mt-0.5 h-5 w-5 shrink-0 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
              </svg>
              <p className="text-sm leading-relaxed text-red-200">
                {error}
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="group/btn relative mt-6 inline-flex min-h-12 items-center justify-center overflow-hidden rounded-2xl bg-white px-8 text-sm font-bold text-black shadow-lg shadow-black/20 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent active:scale-100 disabled:cursor-wait disabled:opacity-50 disabled:hover:scale-100"
        >
          <span className="relative z-10">{busy ? "Submitting…" : "Submit application"}</span>
          <div className="absolute inset-0 -z-0 bg-gradient-to-r from-white to-gray-100 opacity-0 transition-opacity group-hover/btn:opacity-100" />
        </button>
      </form>
    </section>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;

  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-300">
      <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
      </svg>
      {message}
    </p>
  );
}
