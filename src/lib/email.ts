// Sends the "order received" email via Resend (https://resend.com).
// No-ops safely if RESEND_API_KEY isn't set, so the app works without it.

type OrderEmail = {
  to: string;
  name?: string;
  order?: string;
  notes?: string;
  amount?: number;
  currency?: string;
};

export async function sendOrderReceivedEmail(o: OrderEmail): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !o.to) return;
  const from = process.env.ORDER_EMAIL_FROM || "Crochet by Dami <onboarding@resend.dev>";
  const cur = o.currency === "USD" ? "$" : "₦";
  const greeting = o.name ? `Hi ${o.name},` : "Hi there,";

  const html = `
  <div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;color:#33232A">
    <div style="background:#4C2A3C;color:#FFF7F4;padding:22px 24px;border-radius:14px 14px 0 0">
      <div style="font-size:22px;font-weight:600">Crochet by Dami</div>
    </div>
    <div style="border:1px solid #F1DEE6;border-top:none;padding:26px 24px;border-radius:0 0 14px 14px">
      <p style="font-size:18px">${greeting}</p>
      <p>Thank you — <strong>we've received your order and it's now being worked on</strong> by hand in our Lagos studio.</p>
      ${o.order ? `<p style="background:#FCE9EF;padding:12px 14px;border-radius:8px"><strong>Your order:</strong><br>${o.order}</p>` : ""}
      ${o.amount ? `<p><strong>Total paid:</strong> ${cur}${Number(o.amount).toLocaleString()}</p>` : ""}
      ${o.notes ? `<p><strong>Your note:</strong> ${o.notes}</p>` : ""}
      <p>We'll be in touch on WhatsApp to confirm your colour, fit and delivery. Most made to order pieces are ready in two to three weeks.</p>
      <p style="color:#6E5560;font-size:14px;margin-top:22px">With love,<br>Dami 🧶</p>
    </div>
  </div>`;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: o.to,
        subject: "We've received your order 🧶",
        html,
      }),
    });
  } catch (err) {
    console.error("Order email failed:", err);
  }
}
