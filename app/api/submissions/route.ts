import { randomUUID } from "node:crypto";
import { getCurrentUser } from "../../lib/auth-server";
import { query } from "../../lib/mysql";
import { notifyAdmins } from "../../lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(error: unknown, status = 400) {
  return Response.json({ error: error instanceof Error ? error.message : "The request could not be saved." }, { status });
}

function recordUserEvent(userId: string | undefined, eventType: string, entityType: string, entityId: string | null, metadata: Record<string, unknown> = {}) {
  if (!userId) return;
  void query("INSERT INTO catalog_events (id, user_id, event_type, entity_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?, ?)", [randomUUID(), userId, eventType, entityType, entityId, JSON.stringify(metadata)]).catch(() => undefined);
}

export async function GET(request: Request) {
  try {
    const type = new URL(request.url).searchParams.get("type");
    if (type !== "reviews") return jsonError(new Error("Unknown submission query."));
    const user = await getCurrentUser();
    const rows = user
      ? await query("SELECT id, full_name, city_country, rating, journey, body, avatar_url, like_count, status FROM reviews WHERE status = 'published' OR (status = 'pending' AND user_id = ?) ORDER BY created_at DESC LIMIT 1000", [user.id])
      : await query("SELECT id, full_name, city_country, rating, journey, body, avatar_url, like_count, status FROM reviews WHERE status = 'published' ORDER BY created_at DESC LIMIT 1000");
    return Response.json({ data: rows });
  } catch (error) {
    return jsonError(error, 503);
  }
}

export async function POST(request: Request) {
  try {
    const input = await request.json() as Record<string, unknown>;
    const action = String(input.action ?? "");
    const user = await getCurrentUser();
    if (["inquiry", "trip-booking", "car-booking", "review"].includes(action) && !user) throw new Error("Please sign in before sending this request.");
    if (action === "cancel-inquiry") {
      if (!user) throw new Error("Please sign in before cancelling this request.");
      const inquiryId = String(input.id ?? "").trim();
      if (!/^[a-f0-9-]{36}$/i.test(inquiryId)) throw new Error("Invalid request reference.");
      const rows = await query<{ id: string; status: string }[]>("SELECT id, status FROM inquiries WHERE id = ? AND user_id = ? AND request_type = 'stay' LIMIT 1", [inquiryId, user.id]);
      if (!rows[0]) throw new Error("This stay request could not be found in your account.");
      if (rows[0].status !== "cancelled") {
        await query("UPDATE inquiries SET status = 'cancelled' WHERE id = ? AND user_id = ?", [inquiryId, user.id]);
        notifyAdmins({ eventType: "inquiry_cancelled", title: "Stay request cancelled", body: `${user.name} cancelled a stay request.`, userId: user.id, entityType: "inquiry", entityId: inquiryId, metadata: { requestType: "stay" } });
      }
      return Response.json({ data: { cancelled: true } });
    }
    if (action === "inquiry") {
      const id = randomUUID();
      await query("INSERT INTO inquiries (id, user_id, request_type, full_name, email, phone, message, details, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, user?.id ?? null, input.request_type, input.full_name, input.email || null, input.phone || null, input.message || null, JSON.stringify(input.details ?? {}), input.source || "website"]);
      recordUserEvent(user?.id, "inquiry", "site", id, { requestType: input.request_type, source: input.source || "website" });
      notifyAdmins({ eventType: "inquiry_created", title: "New guest request", body: `${String(input.full_name || user?.name || "A traveler")} sent a new ${String(input.request_type || "site")} request.`, userId: user?.id, entityType: "inquiry", entityId: id, metadata: { source: input.source || "website" } });
      return Response.json({ data: { id, saved: true } });
    }
    if (action === "trip-booking") {
      const id = randomUUID();
      await query("INSERT INTO trip_bookings (id, user_id, trip_id, full_name, email, phone, start_date, end_date, guests, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, user?.id ?? null, input.trip_id || null, input.full_name, input.email || null, input.phone || null, input.start_date || null, input.end_date || null, Number(input.guests) || 1, input.notes || null]);
      recordUserEvent(user?.id, "booking", "trip", String(input.trip_id || "") || null, { bookingId: id, guests: Number(input.guests) || 1 });
      notifyAdmins({ eventType: "trip_booking", title: "New trip booking", body: `${String(input.full_name || user?.name || "A traveler")} requested a trip booking.`, userId: user?.id, entityType: "trip_booking", entityId: id, metadata: { tripId: input.trip_id || null } });
      return Response.json({ data: { id, saved: true } });
    }
    if (action === "car-booking") {
      const id = randomUUID();
      await query("INSERT INTO car_bookings (id, user_id, vehicle_id, pickup_city_id, dropoff_city_id, full_name, phone, email, pickup_label, dropoff_label, dropoff_details, pickup_date, pickup_time, return_date, return_time, passengers, driver_service, luggage, extras, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, user?.id ?? null, input.vehicle_id || null, input.pickup_city_id || null, input.dropoff_city_id || null, input.full_name, input.phone, input.email || null, input.pickup_label, input.dropoff_label, input.dropoff_details || null, input.pickup_date, input.pickup_time || null, input.return_date || null, input.return_time || null, Number(input.passengers) || 1, input.driver_service || "private_driver", input.luggage || null, JSON.stringify(input.extras ?? []), input.notes || null]);
      recordUserEvent(user?.id, "booking", "vehicle", String(input.vehicle_id || "") || null, { bookingId: id, passengers: Number(input.passengers) || 1 });
      notifyAdmins({ eventType: "car_booking", title: "New vehicle booking", body: `${String(input.full_name || user?.name || "A traveler")} requested a private vehicle.`, userId: user?.id, entityType: "car_booking", entityId: id, metadata: { vehicleId: input.vehicle_id || null } });
      return Response.json({ data: { saved: true } });
    }
    if (action === "review") {
      const id = randomUUID();
      await query("INSERT INTO reviews (id, user_id, full_name, city_country, rating, journey, body, avatar_url, status, like_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)", [id, user?.id ?? null, input.full_name, input.city_country, Math.max(1, Math.min(5, Number(input.rating) || 5)), input.journey, input.body, input.avatar_url || null]);
      recordUserEvent(user?.id, "review", "site", id, { rating: Math.max(1, Math.min(5, Number(input.rating) || 5)), journey: input.journey });
      notifyAdmins({ eventType: "review_submitted", title: "New review to moderate", body: `${String(input.full_name || user?.name || "A traveler")} submitted a new review.`, userId: user?.id, entityType: "review", entityId: id, metadata: { rating: Number(input.rating) || 5 } });
      return Response.json({ data: { id } });
    }
    if (action === "like") {
      const reviewId = String(input.reviewId ?? "");
      const visitorKey = String(input.visitorKey ?? "");
      if (visitorKey.length < 16 || visitorKey.length > 128) throw new Error("Invalid visitor key.");
      const rows = await query<{ liked: number }[]>("SELECT 1 AS liked FROM review_likes WHERE review_id = ? AND visitor_key = ? LIMIT 1", [reviewId, visitorKey]);
      if (rows.length) await query("DELETE FROM review_likes WHERE review_id = ? AND visitor_key = ?", [reviewId, visitorKey]);
      else await query("INSERT INTO review_likes (review_id, visitor_key) SELECT ?, ? FROM reviews WHERE id = ? AND status = 'published'", [reviewId, visitorKey, reviewId]);
      const count = await query<{ like_count: number }[]>("SELECT COUNT(*) AS like_count FROM review_likes WHERE review_id = ?", [reviewId]);
      await query("UPDATE reviews SET like_count = ? WHERE id = ?", [Number(count[0]?.like_count ?? 0), reviewId]);
      if (!rows.length) {
        recordUserEvent(user?.id, "like", "site", reviewId, { reviewId });
        notifyAdmins({ eventType: "review_liked", title: "A review received a like", body: `${user?.name || "A visitor"} liked a published review.`, userId: user?.id, entityType: "review", entityId: reviewId });
      }
      return Response.json({ data: { liked: !rows.length, count: Number(count[0]?.like_count ?? 0) } });
    }
    if (action === "newsletter") {
      const email = String(input.email ?? "").trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Please enter a valid email address.");
      await query("INSERT INTO newsletter_subscribers (id, user_id, email, is_active) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE is_active = 1, user_id = COALESCE(user_id, VALUES(user_id)), updated_at = UTC_TIMESTAMP(6)", [randomUUID(), user?.id ?? null, email]);
      return Response.json({ data: { saved: true } });
    }
    return jsonError(new Error("Unknown submission action."));
  } catch (error) {
    return jsonError(error, 500);
  }
}
