"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

type Result =
  | { state: "loading" }
  | { state: "success"; amount: number; currency: string; reference: string; order: string }
  | { state: "failed"; message: string };

function Callback() {
  const params = useSearchParams();
  const txId = params.get("transaction_id");
  const status = params.get("status");
  const [result, setResult] = useState<Result>({ state: "loading" });

  useEffect(() => {
    if (status === "cancelled" || (!txId && !status)) {
      setResult({ state: "failed", message: "Your payment was not completed." });
      return;
    }
    fetch(`/api/verify?transaction_id=${encodeURIComponent(txId || "")}&status=${encodeURIComponent(status || "")}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "success") {
          try {
            localStorage.removeItem("cbd_cart");
          } catch {}
          setResult({ state: "success", amount: d.amount, currency: d.currency, reference: d.reference, order: d.order });
        } else {
          setResult({ state: "failed", message: d.error || "Your payment was not completed." });
        }
      })
      .catch(() => setResult({ state: "failed", message: "Could not verify your payment." }));
  }, [txId, status]);

  return (
    <div style={wrap}>
      <div style={card}>
        {result.state === "loading" && <p>Confirming your payment…</p>}

        {result.state === "success" && (
          <>
            <div style={{ fontSize: 52 }}>🧶</div>
            <h1 style={h1}>Thank you!</h1>
            <p style={p}>
              Your payment of{" "}
              <strong>
                {result.currency === "USD" ? "$" : "₦"}
                {result.amount.toLocaleString()}
              </strong>{" "}
              came through. Dami will be in touch on WhatsApp to confirm your size, colour and delivery.
            </p>
            {result.order && <p style={{ ...p, color: "var(--muted)" }}>Order: {result.order}</p>}
            <p style={{ ...p, fontSize: 13, color: "var(--muted)" }}>Reference: {result.reference}</p>
            <a href="/" style={btn}>Back to the shop</a>
          </>
        )}

        {result.state === "failed" && (
          <>
            <div style={{ fontSize: 52 }}>💔</div>
            <h1 style={h1}>Payment not completed</h1>
            <p style={p}>{result.message}</p>
            <a href="/#shop" style={btn}>Back to the shop</a>
          </>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div style={wrap}><div style={card}><p>Loading…</p></div></div>}>
      <Callback />
    </Suspense>
  );
}

const wrap: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "var(--paper, #FFF7F4)",
  padding: 24,
};
const card: React.CSSProperties = {
  maxWidth: 460,
  textAlign: "center",
  background: "#fff",
  border: "1px solid var(--line, #F1DEE6)",
  borderRadius: 16,
  padding: "44px 32px",
  boxShadow: "0 20px 50px rgba(166,69,107,.12)",
};
const h1: React.CSSProperties = { fontFamily: "'Fraunces',serif", fontSize: 34, margin: "10px 0 8px", fontWeight: 500 };
const p: React.CSSProperties = { color: "var(--ink, #33232A)", margin: "10px 0", lineHeight: 1.6 };
const btn: React.CSSProperties = {
  display: "inline-block",
  marginTop: 18,
  background: "var(--clay, #C6557E)",
  color: "#fff",
  borderRadius: 999,
  padding: "13px 26px",
  fontWeight: 700,
  fontFamily: "'Mulish',sans-serif",
};
