import { getCurrentUser } from "../../../../lib/auth-server";
import { query } from "../../../../lib/mysql";
import { capturePayPalOrder, getPayPalCapture, getPayPalOrder } from "../../../../lib/paypal";
import { amountsMatch, getPayPalBookingSummary, normalizeBookingDate } from "../../../../lib/paypal-booking";
import { notifyAdmins } from "../../../../lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BookingRow = {
  id: string;
  trip_id: string | null;
  start_date: string | Date | null;
  guests: number;
  status: string;
  notes: string | null;
};

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function validOrderId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z0-9]+$/.test(value.trim());
}

async function markBookingPaid(bookingId: string, orderId: string, captureId: string | null) {
  const paymentNote = `PayPal payment completed. Order: ${orderId}${captureId ? ` · Capture: ${captureId}` : ""}.`;
  await query("UPDATE trip_bookings SET status = 'paid', notes = CONCAT(COALESCE(notes, ''), ' ', ?) WHERE id = ?", [paymentNote, bookingId]);
  notifyAdmins({
    eventType: "trip_payment_completed",
    title: "Trip payment completed",
    body: `A traveler completed a PayPal payment for booking ${bookingId}.`,
    entityType: "trip_booking",
    entityId: bookingId,
    metadata: { provider: "paypal", orderId, captureId },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please sign in before completing payment.", 401);

  let body: { bookingId?: unknown; orderId?: unknown };
  try {
    body = await request.json() as { bookingId?: unknown; orderId?: unknown };
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  if (!/^[a-f0-9-]{36}$/i.test(bookingId) || !validOrderId(orderId)) return jsonError("A valid PayPal order and booking are required.", 400);

  try {
    const rows = await query<BookingRow[]>("SELECT id, trip_id, start_date, guests, status, notes FROM trip_bookings WHERE id = ? AND user_id = ? LIMIT 1", [bookingId, user.id]);
    const booking = rows[0];
    if (!booking) return jsonError("The booking could not be found.", 404);
    if (booking.status === "paid") return Response.json({ data: { status: "COMPLETED", orderId, alreadyCaptured: true } });
    const tripRows = booking.trip_id ? await query<{ slug: string }[]>("SELECT slug FROM trips WHERE id = ? LIMIT 1", [booking.trip_id]) : [];
    const tourSlug = tripRows[0]?.slug ?? booking.notes?.match(/Experience slug:\s*([a-z0-9-]+)\./i)?.[1];
    if (!tourSlug) return jsonError("The selected experience could not be found.", 404);

    const startDate = normalizeBookingDate(booking.start_date);
    const summary = getPayPalBookingSummary(tourSlug, startDate, Number(booking.guests));
    const existingOrder = await getPayPalOrder(orderId);
    const purchaseUnit = existingOrder.purchase_units?.[0];
    const orderAmount = purchaseUnit?.amount;
    if (purchaseUnit?.custom_id !== bookingId && purchaseUnit?.reference_id !== bookingId) return jsonError("This PayPal order is not linked to the booking.", 400);
    if (orderAmount?.currency_code !== summary.currency || !amountsMatch(orderAmount.value, summary.amount)) return jsonError("The PayPal amount does not match the booking total.", 400);

    let result = existingOrder;
    if (existingOrder.status !== "COMPLETED") {
      if (existingOrder.status !== "APPROVED") return jsonError("The PayPal payment has not been approved yet.", 409);
      result = await capturePayPalOrder(orderId);
    }

    const capture = getPayPalCapture(result);
    const capturedAmount = capture?.amount;
    if (result.status !== "COMPLETED" || capturedAmount?.currency_code !== summary.currency || !amountsMatch(capturedAmount.value, summary.amount)) {
      return jsonError("PayPal did not confirm the payment.", 502);
    }

    const captureId = typeof capture?.id === "string" ? capture.id : null;
    await markBookingPaid(bookingId, orderId, captureId);
    return Response.json({ data: { status: "COMPLETED", orderId, captureId } });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "PayPal could not capture the payment.", 503);
  }
}

