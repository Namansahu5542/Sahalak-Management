import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import { createShopReview, deleteShopReview, getPublicShopReviews, ShopReviewError } from "@/app/lib/shops/customer-reviews";
import { auth } from "@/app/lib/auth/auth";

const bodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().trim().min(1).max(1000),
}).strict();

export async function GET(request, { params }) {
  const { shopId } = await params;
  const parsedId = z.uuid().safeParse(shopId);
  if (!parsedId.success) return NextResponse.json({ error: "Invalid shop." }, { status: 400 });

  try {
    const session = await auth();
    const viewerId = session?.user?.role === ROLES.USER ? session.user.id : null;
    const url = new URL(request.url);
    const parsedOffset = z.coerce.number().int().min(0).safeParse(url.searchParams.get("offset") ?? 0);
    if (!parsedOffset.success) return NextResponse.json({ error: "Invalid review page." }, { status: 400 });
    const result = await getPublicShopReviews({ shopId: parsedId.data, viewerId, offset: parsedOffset.data });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof ShopReviewError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Public shop reviews could not be loaded", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not load reviews right now." }, { status: 500 });
  }
}

function withCustomerReview(handler) {
  return withRole(ROLES.USER, async (request, { user, params }) => {
    if (!isSameOrigin(request)) {
      return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
    }
    const { shopId } = await params;
    const parsedId = z.uuid().safeParse(shopId);
    if (!parsedId.success) return NextResponse.json({ error: "Invalid shop." }, { status: 400 });

    try {
      return await handler(request, user, parsedId.data);
    } catch (error) {
      if (error instanceof ShopReviewError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error("Customer shop review action failed", { name: error?.name, code: error?.code });
      return NextResponse.json({ error: "Could not update your review right now." }, { status: 500 });
    }
  });
}

export const POST = withCustomerReview(async (request, user, shopId) => {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Enter a rating from 1 to 5 and a review up to 1,000 characters." }, { status: 400 });
  }
  const review = await createShopReview({ shopId, customerId: user.id, ...body.data });
  return NextResponse.json({ review }, { status: 201 });
});

export const DELETE = withCustomerReview(async (_request, user, shopId) => {
  const result = await deleteShopReview({ shopId, customerId: user.id });
  return NextResponse.json(result);
});
