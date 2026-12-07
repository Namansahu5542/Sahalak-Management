import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { sql } from "@/app/lib/db";
import { PhotoProcessingError, processPhoto } from "@/app/lib/images/process-photo";
import { saveOwnerShop, assertNotWorker, assertShopSelection, getOwnerShopForEdit, ShopFormError } from "@/app/lib/shops/owner-shop";
import { deleteOwnerPhoto, uploadOwnerPhoto } from "@/app/lib/storage/private-photos";
import { deleteShopImage, ShopImageStorageError, uploadShopImage } from "@/app/lib/storage/shop-images";
import { fieldErrorsFromIssues, shopEditSchema, shopFormToObject, shopSetupSchema } from "@/app/lib/validation/shop";
import { unstable_update } from "@/app/lib/auth/auth";

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  try {
    return Boolean(origin) && new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function getImageTypeFromBytes(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

async function cleanup(fn, path) {
  try {
    await fn(path);
  } catch (error) {
    console.error("Photo cleanup failed", { name: error?.name, code: error?.code });
  }
}

/** Reads an uploaded file, checks its real type, and re-encodes it (rotation applied, metadata removed). */
async function readPhoto(file, field, label) {
  const raw = Buffer.from(await file.arrayBuffer());
  if (getImageTypeFromBytes(raw) !== file.type) {
    throw new ShopFormError(400, `The ${label} does not match its image type.`, { [field]: "Choose a valid JPG, PNG, or WebP image." });
  }
  try {
    return await processPhoto(raw);
  } catch (error) {
    if (error instanceof PhotoProcessingError) {
      const message = error.reason === "too_large" ? "This photo is too large. Choose a smaller one." : "This photo could not be read. Choose another one.";
      throw new ShopFormError(400, `The ${label} could not be used.`, { [field]: message });
    }
    throw error;
  }
}

export const POST = withRole([ROLES.USER, ROLES.OWNER], async (request, { user }) => {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Submit the shop details as a form." }, { status: 400 });
  }

  // A first save needs both photos. When the owner edits a saved shop, an empty photo field keeps the current photo.
  let existingShop = null;
  try {
    existingShop = await getOwnerShopForEdit(user.id);
    // Quick pre-check before any photo work. saveOwnerShop checks again inside its transaction.
    if (!existingShop) await assertNotWorker(sql, user.id);
  } catch (error) {
    if (error instanceof ShopFormError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Could not look up the owner shop", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not save your shop details right now. Please try again." }, { status: 500 });
  }

  const parsed = (existingShop ? shopEditSchema : shopSetupSchema).safeParse(shopFormToObject(formData));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Review the highlighted shop details.", fieldErrors: fieldErrorsFromIssues(parsed.error.issues) },
      { status: 400 },
    );
  }

  const { photo, ownerPhoto, ...data } = parsed.data;
  let uploadedPublic = null;
  let uploadedPrivate = null;

  try {
    const publicPhoto = photo ? await readPhoto(photo, "photo", "shop photo") : null;
    const privatePhoto = ownerPhoto ? await readPhoto(ownerPhoto, "ownerPhoto", "owner photo") : null;

    // Reject a bad market, category or location BEFORE spending time uploading.
    // saveOwnerShop checks again inside the transaction.
    await assertShopSelection(sql, { marketId: data.marketId, categoryIds: data.categoryIds, location: data.location });

    if (publicPhoto) uploadedPublic = await uploadShopImage({ ownerId: user.id, bytes: publicPhoto.bytes, contentType: publicPhoto.contentType });
    if (privatePhoto) uploadedPrivate = await uploadOwnerPhoto({ ownerId: user.id, bytes: privatePhoto.bytes, contentType: privatePhoto.contentType });

    const saved = await saveOwnerShop({
      user,
      data,
      image: publicPhoto
        ? {
            ...uploadedPublic,
            contentType: publicPhoto.contentType,
            fileName: photo.name.split(/[\\/]/).pop().slice(0, 100),
            size: publicPhoto.size,
          }
        : null,
      ownerPhoto: privatePhoto ? { ...uploadedPrivate, contentType: privatePhoto.contentType, size: privatePhoto.size } : null,
    });

    await cleanup(deleteShopImage, saved.previousImagePath);
    await cleanup(deleteOwnerPhoto, saved.previousOwnerPhotoPath);
    try {
      await unstable_update({ user: { role: "owner" } });
    } catch (sessionError) {
      console.error("Shop was saved but the owner session refresh failed", sessionError?.name || "UnknownError");
    }

    return NextResponse.json({
      message: saved.sentForReview ? "Shop profile submitted for review." : "Shop details updated.",
      shopId: saved.shopId,
      status: saved.status,
      sentForReview: saved.sentForReview,
    });
  } catch (error) {
    if (uploadedPublic) await cleanup(deleteShopImage, uploadedPublic.path);
    if (uploadedPrivate) await cleanup(deleteOwnerPhoto, uploadedPrivate.path);

    if (error instanceof ShopFormError) {
      return NextResponse.json({ error: error.message, fieldErrors: error.fieldErrors }, { status: error.status });
    }

    if (error instanceof ShopImageStorageError) {
      console.error("Shop image storage failed", { kind: error.kind, message: error.message });
      const status = error.kind === "configuration" ? 503 : 502;
      const message = error.kind === "configuration"
        ? "Photo storage is not configured on the server."
        : "Could not upload your photos. Check the Storage buckets (run script/ensure-shop-image-bucket.mjs) and try again.";
      return NextResponse.json({ error: message }, { status });
    }

    const code = error?.code || "";
    const safeMessage = String(error?.message || "").replace(/postgres(?:ql)?:\/\/\S+/gi, "[database URL]");
    console.error("Could not save owner shop details", { name: error?.name, code, message: safeMessage });

    if (code === "42703" || code === "42P01" || code === "42883") {
      return NextResponse.json(
        { error: "Owner setup database schema is out of date. Apply db/003, db/006, db/007 and db/008, then retry." },
        { status: 503 },
      );
    }
    if (code === "23505") return NextResponse.json({ error: "A shop profile is already linked to this account." }, { status: 409 });
    if (code === "23514" || code === "23502" || code === "22001") {
      return NextResponse.json({ error: "Some shop details did not pass database validation. Review the form." }, { status: 400 });
    }
    if (["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "CONNECT_TIMEOUT", "CONNECTION_CLOSED", "CONNECTION_DESTROYED", "CONNECTION_ENDED"].includes(code)) {
      return NextResponse.json({ error: "Could not connect to the database. Check DATABASE_URL and the database status." }, { status: 503 });
    }

    const message = process.env.NODE_ENV === "development"
      ? `Shop details could not be saved (${error?.name || "UnknownError"}). Check the server log for details.`
      : "Could not save your shop details right now. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
});