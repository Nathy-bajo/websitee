export type Currency = "NGN" | "USD";

export function formatMoney(amount: number, currency: Currency): string {
  if (currency === "USD") {
    return "$" + amount.toLocaleString("en-US");
  }
  return "₦" + amount.toLocaleString("en-NG");
}

// Some processors use the smallest unit (kobo/cents). Flutterwave uses major
// units, so this is kept only as a helper if ever needed.
export function toSubunit(amount: number): number {
  return Math.round(amount * 100);
}
