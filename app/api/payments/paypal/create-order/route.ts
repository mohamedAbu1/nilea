import { getCurrentUser } from "../../../../lib/auth-server";
import { query } from "../../../../lib/mysql";
import { createPayPalOrder } from "../../../../lib/paypal";
import { getPayPalBookingSummary, normalizeBookingDate } from "../../../../lib/paypal-booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BookingRow = {
  id: string;
  user_id: string;
  trip_id: string | null;
  full_name: string;
  start_date: string | Date | null;
  guests: number;
  status: string;
  notes: string | null;
};

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please sign in before paying for a booking.", 401);

  let body: { bookingId?: unknown; tourSlug?: unknown };
  try {
    body = await request.json() as { bookingId?: unknown; tourSlug?: unknown };
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
  const tourSlug = typeof body.tourSlug === "string" ? body.tourSlug.trim() : "";
  if (!/^[a-f0-9-]{36}$/i.test(bookingId) || !tourSlug) return jsonError("A valid booking is required.", 400);

  try {
    const rows = await query<BookingRow[]>("SELECT id, user_id, trip_id, full_name, start_date, guests, status, notes FROM trip_bookings WHERE id = ? AND user_id = ? LIMIT 1", [bookingId, user.id]);
    const booking = rows[0];
    if (!booking) return jsonError("The booking could not be found.", 404);
    if (booking.status === "paid") return jsonError("This booking has already been paid.", 409);

    const storedSlug = booking.notes?.match(/Experience slug:\s*([a-z0-9-]+)\./i)?.[1] ?? "";
    if (storedSlug && storedSlug !== tourSlug) return jsonError("The selected experience does not match the booking.", 400);
    const startDate = normalizeBookingDate(booking.start_date);
    const summary = getPayPalBookingSummary(storedSlug || tourSlug, startDate, Number(booking.guests));
    if (booking.trip_id && summary.tour.id && booking.trip_id !== summary.tour.id) return jsonError("The booking details do not match the selected experience.", 400);

    const order = await createPayPalOrder({
      bookingId,
      amount: summary.amount,
      currency: summary.currency,
      description: `${summary.tour.name} · ${booking.guests} guest${booking.guests === 1 ? "" : "s"}`,
    });
    return Response.json({ id: order.id, amount: summary.amount.toFixed(2), currency: summary.currency });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "PayPal could not create the order.", 503);
  }
}

