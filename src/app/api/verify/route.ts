import { NextResponse } from "next/server";
import { sendOrderReceivedEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

// Confirms a payment with Flutterwave after the customer returns from checkout.
export async function GET(req: Request) {
  const secret = process.env.FLUTTERWAVE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json({ error: "Payments not configured" }, { status: 503 });
  }
  const url = new URL(req.url);
  const txId = url.searchParams.get("transaction_id");
  const redirectStatus = url.searchParams.get("status");

  if (redirectStatus && redirectStatus !== "successful" && redirectStatus !== "completed") {
    return NextResponse.json({ status: "failed", error: "Your payment was not completed." });
  }
  if (!txId) {
    return NextResponse.json({ status: "failed", error: "Missing transaction reference." });
  }

  const res = await fetch(
    `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(txId)}/verify`,
    { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" },
  );
  const data = await res.json();
  if (!res.ok || data.status !== "success") {
    return NextResponse.json({ status: "failed", error: data?.message || "Verification failed" });
  }

  const t = data.data;
  const ok = t.status === "successful";

  if (ok) {
    // best-effort confirmation email; never blocks the response on failure
    await sendOrderReceivedEmail({
      to: t.customer?.email,
      name: t.meta?.name || t.customer?.name,
      order: t.meta?.order,
      notes: t.meta?.notes,
      amount: t.amount,
      currency: t.currency,
    });
  }

  return NextResponse.json({
    status: ok ? "success" : "failed",
    reference: t.tx_ref,
    amount: t.amount,
    currency: t.currency,
    order: t.meta?.order || "",
    email: t.customer?.email || "",
  });
}
