import { NextResponse } from "next/server";
import crypto from "crypto";
import { getContent } from "@/lib/store";
import type { Currency } from "@/lib/money";

export const dynamic = "force-dynamic";

type CartLine = { id: string; qty: number };

function siteUrl(req: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  return new URL(req.url).origin;
}

export async function POST(req: Request) {
  const secret = process.env.FLUTTERWAVE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json(
      { error: "Card payment is not switched on yet. Please order on WhatsApp for now." },
      { status: 503 },
    );
  }

  let body: {
    items?: CartLine[];
    email?: string;
    currency?: Currency;
    name?: string;
    phone?: string;
    address?: string;
    notes?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = (body.email || "").trim();
  const name = (body.name || "").trim();
  const phone = (body.phone || "").trim();
  const address = (body.address || "").trim();
  const notes = (body.notes || "").trim().slice(0, 1000);
  const currency: Currency = body.currency === "USD" ? "USD" : "NGN";
  const items = Array.isArray(body.items) ? body.items : [];
  if (!name || !phone || !address) {
    return NextResponse.json({ error: "Please fill your delivery name, phone and address." }, { status: 400 });
  }
  if (!email) return NextResponse.json({ error: "Please add your email for the receipt." }, { status: 400 });
  if (!items.length) return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });

  // Prices come from the server, never trusted from the client.
  const content = await getContent();
  const byId = new Map(content.products.map((p) => [p.id, p]));

  let total = 0;
  const summary: string[] = [];
  for (const line of items) {
    const p = byId.get(line.id);
    const qty = Math.max(1, Math.floor(Number(line.qty) || 0));
    if (!p || p.soldOut) continue;
    let unit = currency === "USD" ? p.priceUsd : p.priceNgn;
    if (p.discountPercent && p.discountPercent > 0) {
      unit = Math.round(unit * (1 - p.discountPercent / 100));
    }
    total += unit * qty;
    summary.push(`${p.name} x${qty}`);
  }
  if (total <= 0) {
    return NextResponse.json({ error: "Nothing payable in your bag." }, { status: 400 });
  }

  // delivery fee (computed on the server from the editable setting)
  const deliveryFee = currency === "USD" ? content.deliveryFeeUsd || 0 : content.deliveryFeeNgn || 0;
  total += deliveryFee;
  if (deliveryFee > 0) summary.push(`Delivery (${deliveryFee})`);

  const tx_ref = `cbd-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  // Flutterwave Standard: create a payment and get a hosted checkout link.
  const res = await fetch("https://api.flutterwave.com/v3/payments", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tx_ref,
      amount: total, // Flutterwave uses major units (naira / dollars), not subunits
      currency,
      redirect_url: `${siteUrl(req)}/checkout/callback`,
      customer: { email, name, phonenumber: phone },
      customizations: {
        title: "Crochet by Dami",
        description: summary.join(", "),
      },
      meta: { order: summary.join(", "), name, phone, address, notes },
    }),
  });

  const data = await res.json();
  if (!res.ok || data.status !== "success" || !data.data?.link) {
    const msg = String(data?.message || "").toLowerCase().includes("currency")
      ? "This currency isn't enabled on the Flutterwave account yet. Switch to ₦, or order on WhatsApp."
      : data?.message || "Could not start payment. Please try again.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  return NextResponse.json({ link: data.data.link, reference: tx_ref });
}
