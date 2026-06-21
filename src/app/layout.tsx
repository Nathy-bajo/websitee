import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Crochet by Dami | Handmade crochet, Lagos",
  description:
    "Crochet by Dami is a handmade crochet studio in Lagos. Shop beachwear and statement pieces, order custom work, and learn to crochet with Dami.",
  openGraph: {
    title: "Crochet by Dami | Handmade crochet, Lagos",
    description:
      "Handmade beachwear and statement crochet pieces, made slowly by hand in Lagos.",
    images: ["/seed/maxi.jpg"],
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="light dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&family=Mulish:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
