// The single source of truth for everything editable on the site.
// The admin dashboard reads and writes this shape; the public site renders it.

export type Product = {
  id: string;
  name: string;
  cat: string;
  priceNgn: number;
  priceUsd: number;
  // optional upper end of a price range; when set and greater than the base,
  // the shop shows e.g. "₦20,000 – ₦25,000"
  priceNgnMax?: number;
  priceUsdMax?: number;
  // optional % off (0–100). When set, the shop shows the original struck through.
  discountPercent?: number;
  description?: string;
  measurements?: string; // fallback Size text when no sizes[] are set
  // structured sizes: each size has its own list of measurements (Bust, Waist…)
  sizes?: { label: string; measurements: { name: string; cm?: string; inches?: string }[] }[];
  colors?: string; // fallback colour label when no colorOptions
  // each colour has a name + the photo to show when that colour is picked
  colorOptions?: { name: string; img: string }[];
  img: string; // cover photo (used on the card)
  images?: string[]; // extra gallery photos shown on the product page
  soldOut?: boolean;
};

export type LookItem = {
  id: string;
  img: string;
  tall?: boolean;
  alt?: string;
};

export type ClassItem = { id: string; title: string; body: string };
export type Stat = { id: string; n: string; sup?: string; label: string };

export type SiteContent = {
  // brand / contact
  brandName: string;
  brandAccent: string;
  topbar: string;
  whatsapp: string; // full intl number, no +
  instagram: string; // handle without @
  instagramUrl: string;
  tiktokUrl?: string;
  pinterestUrl?: string;
  email: string;

  // currency
  usdPerNgn?: number; // reference rate, only used as a hint in admin

  // delivery + guides
  deliveryFeeNgn?: number;
  deliveryFeeUsd?: number;
  colorGuide?: string; // shown on every product's colour guide

  // newsletter
  newsletterEnabled?: boolean;
  newsletterTitle?: string;
  newsletterBody?: string;

  // hero
  heroEyebrow: string;
  heroTitle: string; // may contain {em}...{/em} for the italic accent word
  heroBody: string;
  heroImg: string;
  heroTag: string;

  stats: Stat[];

  // shop
  shopEyebrow: string;
  shopTitle: string;
  shopBody: string;
  products: Product[];

  // story
  storyEyebrow: string;
  storyTitle: string;
  storyBody: string[]; // paragraphs
  storySignoff: string;
  storyImg: string;

  // training
  trainingEyebrow: string;
  trainingTitle: string;
  trainingLead: string;
  classes: ClassItem[];

  // lookbook
  lookEyebrow: string;
  lookTitle: string;
  lookbook: LookItem[];

  // contact
  contactEyebrow: string;
  contactTitle: string;
  contactBody: string;
};

export const DEFAULT_CONTENT: SiteContent = {
  brandName: "Crochet by",
  brandAccent: "Dami",
  topbar:
    "Handmade to order in two to three weeks or less. Ready to wear pieces now and then.",
  whatsapp: "2347042548439",
  instagram: "shop.crochetbydami1",
  instagramUrl:
    "https://www.instagram.com/shop.crochetbydami1?igsh=MXg2endiMnZzbXBuZw%3D%3D&utm_source=qr",
  tiktokUrl:
    "https://www.tiktok.com/@shop.crochetbydami",
  pinterestUrl: "https://pin.it/1Um5fQpr5",
  email: "bydami12@gmail.com",
  usdPerNgn: 1600,

  deliveryFeeNgn: 3000,
  deliveryFeeUsd: 15,
  colorGuide:
    "Every piece is made to order, so you can request almost any colour. We will match your choice as closely as our yarns allow and send a photo before posting.",

  newsletterEnabled: true,
  newsletterTitle: "Join the Crochet by Dami list",
  newsletterBody:
    "Be the first to know about new pieces, restocks, sales and class dates. No spam, just the good stuff.",

  heroEyebrow: "Handmade in Lagos since 2020",
  heroTitle: "Crochet, made slowly and {em}by hand{/em}",
  heroBody:
    "Beachwear and statement pieces, each one looped stitch by stitch in our Lagos studio. Ready to wear, made to order, and yours to learn.",
  heroImg: "/seed/taupe.jpg",
  heroTag: "Made by hand",

  stats: [
    { id: "s1", n: "2020", label: "Self taught since" },
    { id: "s2", n: "500", sup: "+", label: "Orders fulfilled" },
    { id: "s3", n: "50", sup: "+", label: "People trained" },
    { id: "s4", n: "Beach & bold", label: "What we are known for" },
  ],

  shopEyebrow: "The shop",
  shopTitle: "Pieces ready to wear",
  shopBody:
    "Most pieces are made to order in two to three weeks or less, remade in your size and colour. A few ready to wear pieces appear now and then. Add to your bag and check out by card, transfer, or WhatsApp.",

  products: [
    { id: "p1", name: "Golden Hour Mini", cat: "Dress", priceNgn: 85000, priceUsd: 55, img: "/seed/butter.jpg" },
    { id: "p2", name: "Diamond Granny Maxi", cat: "Dress", priceNgn: 120000, priceUsd: 75, img: "/seed/maxi.jpg" },
    { id: "p3", name: "Rosette Skirt Set", cat: "Set", priceNgn: 95000, priceUsd: 60, img: "/seed/rose.jpg" },
    { id: "p4", name: "Taupe Tassel Mini", cat: "Dress", priceNgn: 70000, priceUsd: 45, img: "/seed/taupe.jpg" },
    { id: "p5", name: "Sunset Fringe Dress", cat: "Dress", priceNgn: 90000, priceUsd: 58, img: "/seed/stripe.jpg" },
    { id: "p6", name: "Sea Net Cover Up", cat: "Beachwear", priceNgn: 55000, priceUsd: 35, img: "/seed/greennet.jpg" },
    { id: "p7", name: "Verde Open Back Top", cat: "Top", priceNgn: 35000, priceUsd: 22, img: "/seed/green.jpg" },
    { id: "p8", name: "Cocoa Halter Set", cat: "Set", priceNgn: 80000, priceUsd: 50, img: "/seed/brown.jpg" },
    { id: "p9", name: "Bluebell Granny Top", cat: "Top", priceNgn: 30000, priceUsd: 20, img: "/seed/blue.jpg" },
    { id: "p10", name: "Bloom Bow Top", cat: "Top", priceNgn: 28000, priceUsd: 18, img: "/seed/greenpink.jpg" },
    { id: "p11", name: "Sunflower Tote", cat: "Bag", priceNgn: 20000, priceUsd: 13, img: "/seed/bag.jpg" },
  ],

  storyEyebrow: "The studio",
  storyTitle: "One hook, one loop, one piece at a time",
  storyBody: [
    "Crochet by Dami began in 2020 as a self taught passion. Since then it has grown into a small Lagos studio known for beachwear and statement pieces, with more than five hundred orders made for women who want something handmade and entirely their own.",
    "Nothing here is mass produced. Each piece is worked slowly by hand, in your colour and your fit, so it feels made for you because it is.",
  ],
  storySignoff: "Dami",
  storyImg: "/seed/rose.jpg",

  trainingEyebrow: "Learn with Dami",
  trainingTitle: "Learn to crochet, from your first stitch",
  trainingLead:
    "More than fifty people have learned to crochet with me, in person in Lagos and online from anywhere. Whether you want a relaxing new skill or a craft you can sell, I will take you from your very first loop to a finished piece you are proud of.",
  classes: [
    { id: "c1", title: "Beginner foundations", body: "Hooks, yarn, and the core stitches. Leave able to read a pattern and make your first piece." },
    { id: "c2", title: "Make a finished piece", body: "Choose a top, bag, or bralette and make it start to finish with guidance at every step." },
    { id: "c3", title: "In person or online", body: "Join me at the Lagos studio, or learn live online from wherever you are. Small groups and one to one." },
  ],

  lookEyebrow: "Lookbook",
  lookTitle: "A glimpse of the work",
  lookbook: [
    { id: "l1", img: "/seed/greennet.jpg", alt: "crochet cover up" },
    { id: "l2", img: "/seed/butter.jpg", alt: "crochet dress" },
    { id: "l3", img: "/seed/green.jpg", alt: "crochet top" },
    { id: "l4", img: "/seed/brown.jpg", alt: "crochet set" },
    { id: "l5", img: "/seed/maxi.jpg", alt: "crochet maxi dress" },
    { id: "l6", img: "/seed/stripe.jpg", alt: "crochet fringe dress" },
    { id: "l7", img: "/seed/bag.jpg", alt: "crochet bag" },
    { id: "l8", img: "/seed/rose.jpg", alt: "crochet rosette set" },
    { id: "l9", img: "/seed/blue.jpg", alt: "crochet granny top" },
    { id: "l10", img: "/seed/greenpink.jpg", alt: "crochet bow top" },
    { id: "l11", img: "/seed/taupe.jpg", alt: "crochet tassel mini" },
  ],

  contactEyebrow: "Custom pieces & classes",
  contactTitle: "Made for you, or made by you",
  contactBody:
    "Want a piece made just for you, in your size and your colour? Or ready to learn to crochet yourself, in person in Lagos or online? Tell me what you have in mind and let us begin.",
};
