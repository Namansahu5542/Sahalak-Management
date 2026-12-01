import { z } from "zod";

export const MAX_CATEGORIES = 3;
export const MAX_GPS_ACCURACY_M = 30;

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

/** "26.84670, 80.94620" -> { lat, lng }, or null when it is not a valid pair. Latitude comes first. */
export function parseCoordinates(text) {
  const match = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*(?:,|;|\s)\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(text ?? ""));
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

// Rough box around India. Catches swapped or mistyped values even before a market area is configured.
const looksLikeIndia = ({ lat, lng }) => lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98;

const imageFile = (message) =>
  z.custom(
    (value) =>
      typeof File !== "undefined" && value instanceof File && value.size > 0 && value.size <= MAX_IMAGE_BYTES && allowedImageTypes.includes(value.type),
    { error: message },
  );

// When editing an existing shop the owner may leave a photo empty to keep the current one.
// An empty file input arrives as a zero-byte File, so that counts as "no new photo".
const optionalImageFile = (message) =>
  z.preprocess(
    (value) => (typeof File !== "undefined" && value instanceof File && value.size === 0 ? undefined : value),
    imageFile(message).optional(),
  );

// Shared by the browser form and the API route, so both apply exactly the same rules.
// photosRequired is true for a first save and false when the owner edits a shop that already has photos.
function buildShopSchema({ photosRequired }) {
  return z
  .object({
    shopName: z.string().trim().min(2, "Enter at least 2 characters.").max(100, "Keep the shop name under 100 characters."),
    marketId: z.uuid({ error: "Choose your market." }),
    categoryIds: z
      .array(z.uuid(), { error: "Choose at least one category." })
      .min(1, "Choose at least one category.")
      .max(MAX_CATEGORIES, `Choose up to ${MAX_CATEGORIES} categories.`),
    address: z.string().trim().min(5, "Enter a more complete address.").max(240, "Keep the address under 240 characters."),
    roadName: z.string().trim().max(120, "Keep the road name under 120 characters.").optional().transform((value) => value || undefined),
    phone: z.string().trim().regex(/^\+?[0-9][0-9\s()-]{7,17}$/, "Enter a valid contact number, including country code if needed."),
    location: z
      .string({ error: "Enter your shop coordinates." })
      .transform((value, ctx) => {
        const point = parseCoordinates(value);
        if (!point) {
          ctx.addIssue({ code: "custom", message: "Enter coordinates like 26.84670, 80.94620 (latitude first)." });
          return z.NEVER;
        }
        if (!looksLikeIndia(point)) {
          ctx.addIssue({ code: "custom", message: "These coordinates are not in India. Check that latitude comes first." });
          return z.NEVER;
        }
        return point;
      }),
    locationSource: z.enum(["gps", "pasted"]).catch("pasted"),
    locationAccuracy: z
      .preprocess((value) => (value === "" || value == null ? undefined : value), z.coerce.number().min(0).max(100000).optional())
      .catch(undefined),
    photo: (photosRequired ? imageFile : optionalImageFile)("Add a clear photo of your shop front (JPG, PNG, or WebP, under 2 MB)."),
    ownerPhoto: (photosRequired ? imageFile : optionalImageFile)("Add a photo of the shop front with you standing in front (JPG, PNG, or WebP, under 2 MB)."),
  })
  .superRefine((data, ctx) => {
    if (data.locationSource === "gps" && !(data.locationAccuracy <= MAX_GPS_ACCURACY_M)) {
      ctx.addIssue({
        code: "custom",
        path: ["location"],
        message: `Your phone location is not accurate enough (it needs ${MAX_GPS_ACCURACY_M} m or better). Move outdoors and try again, or paste coordinates from Google Maps.`,
      });
    }
  });
}

export const shopSetupSchema = buildShopSchema({ photosRequired: true });
export const shopEditSchema = buildShopSchema({ photosRequired: false });

/** FormData -> plain object. Preserve every checkbox value for the categories field. */
export function shopFormToObject(formData) {
  return { ...Object.fromEntries(formData.entries()), categoryIds: formData.getAll("categoryIds") };
}

/** Zod issues -> { fieldName: firstMessage }. */
export function fieldErrorsFromIssues(issues) {
  const errors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}