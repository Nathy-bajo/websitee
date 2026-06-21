"use client";

import { useEffect, useMemo, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import type { SiteContent } from "@/lib/content";
import { formatMoney, type Currency } from "@/lib/money";

const spring = { type: "spring", stiffness: 320, damping: 18 } as const;
const reveal: Variants = {
  hidden: { opacity: 0, y: 34 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 90, damping: 16 } },
};
const slideVariants: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d > 0 ? 90 : -90 }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d > 0 ? -90 : 90 }),
};

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={reveal}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
    >
      {children}
    </motion.div>
  );
}

// turn "Crochet, made slowly and {em}by hand{/em}" into JSX with an italic accent
function Title({ text }: { text: string }) {
  const parts = text.split(/(\{em\}.*?\{\/em\})/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("{em}") ? (
          <em key={i}>{p.replace("{em}", "").replace("{/em}", "")}</em>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function PublicSite({ content }: { content: SiteContent }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [email, setEmail] = useState("");
  const [paying, setPaying] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [checkout, setCheckout] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [newsOpen, setNewsOpen] = useState(false);
  const [newsEmail, setNewsEmail] = useState("");
  const [newsMsg, setNewsMsg] = useState("");

  const products = content.products;
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // unique categories, in the order they first appear
  const catOf = (p: (typeof products)[number]) => (p.cat || "Other").trim() || "Other";
  const cats = useMemo(() => {
    const seen: string[] = [];
    for (const p of products) {
      const k = catOf(p);
      if (!seen.includes(k)) seen.push(k);
    }
    return seen;
  }, [products]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const visible = activeCat ? products.filter((p) => catOf(p) === activeCat) : products;

  // slider: 6 products per slide
  const PER_SLIDE = 6;
  const [page, setPage] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  useEffect(() => {
    setPage(0);
  }, [activeCat]);
  const pages: (typeof products)[] = [];
  for (let i = 0; i < visible.length; i += PER_SLIDE) pages.push(visible.slice(i, i + PER_SLIDE));
  const pageCount = Math.max(1, pages.length);
  const curPage = Math.min(page, pageCount - 1);
  const nextPage = () => {
    setSlideDir(1);
    setPage((curPage + 1) % pageCount);
  };
  const prevPage = () => {
    setSlideDir(-1);
    setPage((curPage - 1 + pageCount) % pageCount);
  };
  const goDot = (idx: number) => {
    setSlideDir(idx > curPage ? 1 : -1);
    setPage(idx);
  };

  // restore cart + currency
  useEffect(() => {
    try {
      const c = localStorage.getItem("cbd_cart");
      if (c) setCart(JSON.parse(c));
      const cur = localStorage.getItem("cbd_cur");
      if (cur === "USD" || cur === "NGN") setCurrency(cur);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("cbd_cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);
  useEffect(() => {
    try {
      localStorage.setItem("cbd_cur", currency);
    } catch {}
  }, [currency]);

  // newsletter popup: show once, a few seconds after first visit
  useEffect(() => {
    if (!content.newsletterEnabled) return;
    let seen = false;
    try {
      seen = localStorage.getItem("cbd_news_seen") === "1";
    } catch {}
    if (seen) return;
    const t = setTimeout(() => setNewsOpen(true), 6000);
    return () => clearTimeout(t);
  }, [content.newsletterEnabled]);
  const closeNews = () => {
    setNewsOpen(false);
    try {
      localStorage.setItem("cbd_news_seen", "1");
    } catch {}
  };

  const unitPrice = (p: (typeof products)[number]) => {
    const base = currency === "USD" ? p.priceUsd : p.priceNgn;
    return p.discountPercent && p.discountPercent > 0 ? Math.round(base * (1 - p.discountPercent / 100)) : base;
  };
  const price = (id: string) => {
    const p = byId.get(id);
    return p ? unitPrice(p) : 0;
  };
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = Object.entries(cart).reduce((t, [id, q]) => t + price(id) * q, 0);
  const deliveryFee = currency === "USD" ? content.deliveryFeeUsd || 0 : content.deliveryFeeNgn || 0;
  const grandTotal = total + (count > 0 ? deliveryFee : 0);
  const openProduct = openId ? byId.get(openId) : null;
  const colorOpts = openProduct?.colorOptions || [];
  const swatches = colorOpts.length
    ? colorOpts.map((co) => ({ img: co.img, name: co.name }))
    : [openProduct?.img, ...(openProduct?.images || [])].filter(Boolean).map((src) => ({ img: src as string, name: "" }));
  const mainImg = swatches[galleryIdx]?.img || openProduct?.img || "";
  const colourName = colorOpts.length ? colorOpts[galleryIdx]?.name || "" : openProduct?.colors || "As shown";
  useEffect(() => {
    setGalleryIdx(0);
    setSizeIdx(0);
  }, [openId]);
  const openDetail = (id: string) => {
    setGalleryIdx(0);
    setSizeIdx(0);
    setOpenId(id);
  };

  const add = (id: string) => {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
    setOpen(true);
  };
  const change = (id: string, d: number) =>
    setCart((c) => {
      const n = (c[id] || 0) + d;
      const next = { ...c };
      if (n <= 0) delete next[id];
      else next[id] = n;
      return next;
    });
  const remove = (id: string) =>
    setCart((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });

  const wa = (text: string) =>
    `https://wa.me/${content.whatsapp}?text=${encodeURIComponent(text)}`;

  const orderText = () => {
    const lines = ["Hello Crochet by Dami, I would like to order:"];
    for (const [id, q] of Object.entries(cart)) {
      const p = byId.get(id);
      if (p) lines.push(`- ${p.name} x${q} (${formatMoney(price(id) * q, currency)})`);
    }
    lines.push(`Subtotal: ${formatMoney(total, currency)}`);
    if (deliveryFee > 0) lines.push(`Delivery: ${formatMoney(deliveryFee, currency)}`);
    lines.push(`Total: ${formatMoney(grandTotal, currency)}`);
    if (name || phone || address || email) {
      lines.push("", "Delivery details:");
      if (name) lines.push(`Name: ${name}`);
      if (phone) lines.push(`Phone: ${phone}`);
      if (address) lines.push(`Address: ${address}`);
      if (email) lines.push(`Email: ${email}`);
    }
    if (notes.trim()) lines.push("", `Note: ${notes.trim()}`);
    return lines.join("\n");
  };

  const payNow = async () => {
    if (count === 0) return;
    if (!name.trim() || !phone.trim() || !address.trim()) {
      alert("Please fill your delivery name, phone and address.");
      return;
    }
    if (!email.trim()) {
      alert("Please add your email for the receipt and confirmation.");
      return;
    }
    setPaying(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          notes: notes.trim(),
          currency,
          items: Object.entries(cart).map(([id, qty]) => ({ id, qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Could not start payment.");
        return;
      }
      window.location.href = data.link;
    } catch {
      alert("Network error. Please try again or order on WhatsApp.");
    } finally {
      setPaying(false);
    }
  };

  const renderPrice = (p: (typeof products)[number]) => {
    const isUsd = currency === "USD";
    const base = isUsd ? p.priceUsd : p.priceNgn;
    const max = isUsd ? p.priceUsdMax : p.priceNgnMax;
    if (p.discountPercent && p.discountPercent > 0) {
      const eff = Math.round(base * (1 - p.discountPercent / 100));
      return (
        <span className="pricewrap">
          <s>{formatMoney(base, currency)}</s> <span className="now">{formatMoney(eff, currency)}</span>{" "}
          <span className="off">{p.discountPercent}% off</span>
        </span>
      );
    }
    if (max && max > base) return <>{formatMoney(base, currency)} – {formatMoney(max, currency)}</>;
    return <>{formatMoney(base, currency)}</>;
  };

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsMsg("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsEmail.trim() }),
      });
      const d = await res.json();
      if (res.ok) {
        setNewsMsg("You're on the list — thank you! 🧶");
        setNewsEmail("");
        try {
          localStorage.setItem("cbd_news_seen", "1");
        } catch {}
      } else {
        setNewsMsg(d.error || "Could not sign you up.");
      }
    } catch {
      setNewsMsg("Network error, please try again.");
    }
  };

  const renderCard = (p: (typeof products)[number], i: number) => (
    <motion.div
      className="card"
      key={p.id}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: "spring", stiffness: 120, damping: 16, delay: (i % 3) * 0.05 }}
      whileHover={{ y: -8, transition: spring }}
    >
      <div className="ph" onClick={() => openDetail(p.id)} style={{ cursor: "pointer" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.img} alt={p.name} />
        {p.images && p.images.length > 0 ? <span className="gallerytag">{p.images.length + 1} photos</span> : null}
        {p.soldOut ? <span className="soldtag">Sold out</span> : null}
        {p.discountPercent && p.discountPercent > 0 && !p.soldOut ? <span className="saletag">Sale {p.discountPercent}% off</span> : null}
      </div>
      <div className="body">
        <div className="cat">{p.cat}</div>
        <h3>{p.name}</h3>
        <div className="price">{renderPrice(p)}</div>
        <button className="detail-link" onClick={() => openDetail(p.id)}>View piece, size & colour ›</button>
        <motion.button className="add" disabled={p.soldOut} onClick={() => add(p.id)} whileTap={{ scale: 0.9 }} transition={spring}>
          {p.soldOut ? "Sold out" : "Add to bag"}
        </motion.button>
      </div>
    </motion.div>
  );

  // hero parallax
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 600], [0, 120]);
  const y2 = useTransform(scrollY, [0, 600], [0, -90]);

  return (
    <>
      <div className="topbar">{content.topbar}</div>

      <header className="site">
        <div className="wrap nav">
          <div className="brand">
            {content.brandName} <span>{content.brandAccent}</span>
          </div>
          <nav className="nav-links">
            <a href="#shop">Shop</a>
            <a href="#story">Story</a>
            <a href="#training">Learn</a>
            <a href="#lookbook">Lookbook</a>
            <a href="#contact">Contact</a>
          </nav>
          <button className="cartbtn" onClick={() => setOpen(true)}>
            Bag{" "}
            <motion.span className="count" key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={spring}>
              {count}
            </motion.span>
          </button>
        </div>
      </header>

      {/* HERO */}
      <div className="wrap">
        <div className="hero">
          <div className="hero-stage" aria-hidden>
            <motion.div className="blob" style={{ y: y1, background: "var(--blush)", width: 360, height: 360, left: -70, top: 10, opacity: 0.6 }} animate={{ x: [0, 26, 0], y: [0, -20, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
            <motion.div className="blob" style={{ y: y2, background: "var(--butter)", width: 240, height: 240, left: "32%", top: -40, opacity: 0.45 }} animate={{ x: [0, -22, 0], y: [0, 22, 0] }} transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }} />
            <motion.div className="blob" style={{ background: "var(--clay)", width: 200, height: 200, right: -30, bottom: 20, opacity: 0.3 }} animate={{ x: [0, 18, 0], y: [0, -16, 0] }} transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }} />
          </div>

          {/* foreground 3D crochet motifs — float in front of everything */}
          <div className="hero-deco" aria-hidden>
            <motion.div
              className="yarn"
              style={{ width: 104, height: 104, right: "5%", top: "6%" }}
              animate={{ rotate: 360, y: [0, -14, 0] }}
              transition={{ rotate: { duration: 24, repeat: Infinity, ease: "linear" }, y: { duration: 5, repeat: Infinity, ease: "easeInOut" } }}
            />
            <motion.div
              className="yarn small"
              style={{ width: 62, height: 62, right: "9%", bottom: "9%" }}
              animate={{ rotate: -360, y: [0, 12, 0] }}
              transition={{ rotate: { duration: 30, repeat: Infinity, ease: "linear" }, y: { duration: 6, repeat: Infinity, ease: "easeInOut" } }}
            />
            <motion.span className="dot" style={{ right: "34%", top: "30%" }} animate={{ y: [0, -16, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }} />
            <motion.span className="dot d2" style={{ right: "12%", bottom: "18%" }} animate={{ y: [0, 14, 0], opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }} />
            <motion.span className="dot d3" style={{ right: "28%", top: "12%" }} animate={{ y: [0, -12, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.1 }} />
          </div>

          <div className="hero-text">
            <motion.div className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              {content.heroEyebrow}
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.1 }}>
              <Title text={content.heroTitle} />
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
              {content.heroBody}
            </motion.p>
            <div className="hero-cta">
              <motion.a className="btn btn-primary" href="#shop" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={spring}>
                Shop the pieces
              </motion.a>
              <motion.a className="btn btn-ghost" href="#training" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={spring}>
                Learn to crochet
              </motion.a>
            </div>
          </div>

          <motion.div className="hero-img" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={content.heroImg} alt="Handmade crochet piece by Crochet by Dami" />
            <div className="hero-tag">{content.heroTag}</div>
          </motion.div>
        </div>
      </div>

      {/* STATS */}
      <div className="wrap">
        <div className="stats">
          {content.stats.map((s, i) => (
            <motion.div className="stat" key={s.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ ...spring, delay: i * 0.06 }}>
              <div className="n">
                {s.n}
                {s.sup ? <sup>{s.sup}</sup> : null}
              </div>
              <div className="l">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* SHOP */}
      <section className="sec" id="shop">
        <div className="wrap">
          <Reveal className="sec-head">
            <div className="eyebrow">{content.shopEyebrow}</div>
            <h2>{content.shopTitle}</h2>
            <p>{content.shopBody}</p>
          </Reveal>
          {cats.length > 1 && (
            <div className="cat-bar">
              <button className={activeCat === null ? "active" : ""} onClick={() => setActiveCat(null)}>
                All pieces
              </button>
              {cats.map((cat) => (
                <button key={cat} className={activeCat === cat ? "active" : ""} onClick={() => setActiveCat(activeCat === cat ? null : cat)}>
                  {cat}
                </button>
              ))}
            </div>
          )}

          {activeCat && (
            <motion.div className="active-cat-head" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
              <h3>{activeCat}</h3>
              <button className="close" onClick={() => setActiveCat(null)}>✕ Close</button>
            </motion.div>
          )}

          <div className="shop-slider">
            <div className="slide-viewport">
              <AnimatePresence mode="wait" custom={slideDir}>
                <motion.div
                  key={`${activeCat || "all"}-${curPage}`}
                  className="grid"
                  custom={slideDir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.16}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -80 && pageCount > 1) nextPage();
                    else if (info.offset.x > 80 && pageCount > 1) prevPage();
                  }}
                >
                  {pages[curPage]?.map((p, i) => renderCard(p, i))}
                </motion.div>
              </AnimatePresence>
            </div>

            {pageCount > 1 && (
              <div className="slider-nav">
                <button className="arrow" onClick={prevPage} aria-label="Previous">‹</button>
                <div className="dots">
                  {pages.map((_, idx) => (
                    <button
                      key={idx}
                      className={idx === curPage ? "dot active" : "dot"}
                      onClick={() => goDot(idx)}
                      aria-label={`Slide ${idx + 1}`}
                    />
                  ))}
                </div>
                <button className="arrow" onClick={nextPage} aria-label="Next">›</button>
              </div>
            )}
          </div>
        </div>
      </section>

      <StitchDivider />

      {/* STORY */}
      <section className="sec story" id="story">
        <div className="wrap story-grid">
          <Reveal className="imgwrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={content.storyImg} alt="A handmade crochet set" />
          </Reveal>
          <Reveal className="story-body">
            <div className="eyebrow">{content.storyEyebrow}</div>
            <h2>{content.storyTitle}</h2>
            {content.storyBody.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            <div className="signoff">{content.storySignoff}</div>
          </Reveal>
        </div>
      </section>

      {/* TRAINING */}
      <section className="sec training" id="training">
        <div className="wrap training-grid">
          <Reveal>
            <div className="eyebrow">{content.trainingEyebrow}</div>
            <h2>{content.trainingTitle}</h2>
            <p className="lead">{content.trainingLead}</p>
            <motion.a className="btn btn-primary" href={wa("Hello Dami, I would love to join a crochet class. Please tell me more.")} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={spring}>
              Join a class
            </motion.a>
          </Reveal>
          <div className="classes">
            {content.classes.map((c, i) => (
              <motion.div className="cl" key={c.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ ...spring, delay: i * 0.08 }}>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* LOOKBOOK */}
      <section className="sec look" id="lookbook">
        <div className="wrap">
          <Reveal className="sec-head">
            <div className="eyebrow">{content.lookEyebrow}</div>
            <h2>{content.lookTitle}</h2>
          </Reveal>
        </div>
        <div className="look-marquee" aria-hidden>
          <div className="look-track">
            {[...content.lookbook, ...content.lookbook].map((l, i) => (
              <div className="look-photo" key={`${l.id}-${i}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.img} alt={l.alt || "crochet piece"} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="sec contact" id="contact">
        <div className="contact-stage" aria-hidden>
          <motion.div className="blob" style={{ background: "#fff", width: 280, height: 280, left: "8%", top: "-40px", opacity: 0.18 }} animate={{ x: [0, 30, 0], y: [0, 20, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
          <motion.div className="blob" style={{ background: "var(--butter)", width: 220, height: 220, right: "6%", bottom: "-30px", opacity: 0.25 }} animate={{ x: [0, -24, 0], y: [0, -18, 0] }} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} />
        </div>
        <div className="wrap" style={{ position: "relative", zIndex: 2 }}>
          <div className="eyebrow" style={{ color: "#fff" }}>{content.contactEyebrow}</div>
          <h2>{content.contactTitle}</h2>
          <p>{content.contactBody}</p>
          <div className="contact-row">
            <a className="btn btn-light" href={wa("Hello Dami, I would like a custom crochet piece. Here is what I have in mind:")}>Request a custom piece</a>
            <a className="btn btn-light" href={wa("Hello Dami, I would love to learn to crochet. Please tell me about your classes.")}>Learn to crochet</a>
          </div>
          <div className="contact-row socials">
            <a className="btn" href={content.instagramUrl} target="_blank" rel="noopener">Instagram</a>
            {content.tiktokUrl ? <a className="btn" href={content.tiktokUrl} target="_blank" rel="noopener">TikTok</a> : null}
            {content.pinterestUrl ? <a className="btn" href={content.pinterestUrl} target="_blank" rel="noopener">Pinterest</a> : null}
            <a className="btn" href={`mailto:${content.email}`}>Email</a>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap foot">
          <div className="b">{content.brandName} {content.brandAccent}</div>
          <div>
            Handmade in Lagos &nbsp;&middot;&nbsp;{" "}
            <a href={content.instagramUrl} target="_blank" rel="noopener">Instagram</a>{" "}
            {content.tiktokUrl ? <>&nbsp;&middot;&nbsp; <a href={content.tiktokUrl} target="_blank" rel="noopener">TikTok</a>{" "}</> : null}
            {content.pinterestUrl ? <>&nbsp;&middot;&nbsp; <a href={content.pinterestUrl} target="_blank" rel="noopener">Pinterest</a>{" "}</> : null}
            &nbsp;&middot;&nbsp;{" "}
            <a href={wa("Hello Crochet by Dami, I have an enquiry.")} target="_blank" rel="noopener">
              WhatsApp {content.whatsapp.replace(/^234/, "0")}
            </a>
          </div>
        </div>
      </footer>

      {/* CART */}
      <div className={`overlay${open ? " open" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`drawer${open ? " open" : ""}`} aria-label="Shopping bag">
        <div className="drawer-head">
          <h3>Your bag</h3>
          <button onClick={() => setOpen(false)} aria-label="Close">&times;</button>
        </div>

        <div className="cur-toggle">
          <button className={currency === "NGN" ? "active" : ""} onClick={() => setCurrency("NGN")}>Pay in ₦</button>
          <button className={currency === "USD" ? "active" : ""} onClick={() => setCurrency("USD")}>Pay in $</button>
        </div>

        <div className="items">
          {count === 0 ? (
            <div className="empty">Your bag is empty.<br />Add a piece to begin.</div>
          ) : (
            <AnimatePresence>
              {Object.entries(cart).map(([id, q]) => {
                const p = byId.get(id);
                if (!p) return null;
                return (
                  <motion.div
                    className="item"
                    key={id}
                    layout
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 30 }}
                    transition={spring}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.img} alt={p.name} />
                    <div className="meta">
                      <h4>{p.name}</h4>
                      <div className="p">{formatMoney(price(id), currency)}</div>
                      <div className="qty">
                        <button onClick={() => change(id, -1)}>-</button>
                        <span>{q}</span>
                        <button onClick={() => change(id, 1)}>+</button>
                      </div>
                      <button className="rm" onClick={() => remove(id)}>Remove</button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {count > 0 && (
          <div className="drawer-foot">
            <div className="subrow"><span>Subtotal</span><span>{formatMoney(total, currency)}</span></div>
            <div className="paynote" style={{ textAlign: "left", marginBottom: 12 }}>Delivery is added on the next step.</div>
            <motion.button className="btn btn-primary" onClick={() => { setOpen(false); setCheckout(true); }} whileTap={{ scale: 0.97 }}>
              Proceed to checkout
            </motion.button>
            <a className="btn btn-wa" href={wa(orderText())} target="_blank" rel="noopener">Order on WhatsApp</a>
          </div>
        )}
      </aside>

      {/* CHECKOUT PAGE */}
      <AnimatePresence>
        {checkout && (
          <motion.div className="checkout-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="checkout-inner">
              <button className="co-back" onClick={() => { setCheckout(false); setOpen(true); }}>‹ Back to bag</button>
              <h2 className="co-title">Checkout</h2>

              {count === 0 ? (
                <div className="empty" style={{ padding: "40px 0" }}>Your bag is empty.<br />Add a piece to begin.</div>
              ) : (
                <div className="checkout-grid">
                  <div className="co-card co-summary">
                    <h3>Your order</h3>
                    {Object.entries(cart).map(([id, q]) => {
                      const p = byId.get(id);
                      if (!p) return null;
                      return (
                        <div className="co-item" key={id}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.img} alt={p.name} />
                          <div className="co-item-meta">
                            <h4>{p.name}</h4>
                            <div className="p">{formatMoney(price(id), currency)}</div>
                            <div className="qty">
                              <button onClick={() => change(id, -1)}>-</button>
                              <span>{q}</span>
                              <button onClick={() => change(id, 1)}>+</button>
                              <button className="rm" onClick={() => remove(id)}>Remove</button>
                            </div>
                          </div>
                          <div className="co-line">{formatMoney(price(id) * q, currency)}</div>
                        </div>
                      );
                    })}
                    <div className="cur-toggle" style={{ padding: "14px 0 0" }}>
                      <button className={currency === "NGN" ? "active" : ""} onClick={() => setCurrency("NGN")}>Pay in ₦</button>
                      <button className={currency === "USD" ? "active" : ""} onClick={() => setCurrency("USD")}>Pay in $</button>
                    </div>
                    <div className="subrow"><span>Subtotal</span><span>{formatMoney(total, currency)}</span></div>
                    <div className="subrow"><span>Delivery</span><span>{deliveryFee > 0 ? formatMoney(deliveryFee, currency) : "Free"}</span></div>
                    <div className="totrow"><span>Total</span><span>{formatMoney(grandTotal, currency)}</span></div>
                  </div>

                  <div className="co-card co-form">
                    <h3>Delivery details</h3>
                    <input className="email-in" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
                    <input className="email-in" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    <input className="email-in" placeholder="Delivery address" value={address} onChange={(e) => setAddress(e.target.value)} />
                    <input className="email-in" type="email" placeholder="Email address (for confirmation)" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <textarea className="email-in" placeholder="Anything to add to your piece? Colour, size, a message. Tell Dami here (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ minHeight: 80, resize: "vertical" }} />

                    <motion.button className="btn btn-primary" onClick={payNow} disabled={paying} whileTap={{ scale: 0.97 }} style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>
                      {paying ? "Starting payment…" : `Pay ${formatMoney(grandTotal, currency)} now`}
                    </motion.button>
                    <a className="btn btn-wa" href={wa(orderText())} target="_blank" rel="noopener" style={{ width: "100%", justifyContent: "center", marginTop: 10 }}>Order on WhatsApp</a>
                    <div className="paynote" style={{ marginTop: 10 }}>Secure payment by Flutterwave. Cards, bank transfer & USSD{currency === "USD" ? " in USD" : " in naira"}. You'll get a confirmation email when your order is received.</div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PRODUCT DETAIL MODAL */}
      <AnimatePresence>
        {openProduct && (
          <motion.div className="modal-overlay pmodal-overlay" onClick={() => setOpenId(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="pmodal"
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={spring}
            >
              <button className="pmodal-x" onClick={() => setOpenId(null)} aria-label="Close">&times;</button>
              <div className="pmodal-gallery">
                <div className="pmain">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mainImg} alt={openProduct.name} />
                  {openProduct.discountPercent && openProduct.discountPercent > 0 ? <span className="saletag">Sale {openProduct.discountPercent}% off</span> : null}
                </div>
              </div>
              <div className="pmodal-body">
                <div className="cat">{openProduct.cat}</div>
                <h3>{openProduct.name}</h3>
                <div className="price big">{renderPrice(openProduct)}</div>
                {openProduct.description ? <p className="pmodal-desc">{openProduct.description}</p> : null}

                <div className="opt">
                  <div className="opt-label">Colour: <strong>{colourName}</strong></div>
                  {swatches.length > 1 && (
                    <div className="swatches">
                      {swatches.map((sw, idx) => (
                        <button
                          key={idx}
                          className={`${colorOpts.length ? "swatch dot" : "swatch"}${idx === galleryIdx ? " active" : ""}`}
                          onClick={() => setGalleryIdx(idx)}
                          title={sw.name || undefined}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={sw.img} alt={sw.name || `${openProduct.name} ${idx + 1}`} />
                        </button>
                      ))}
                    </div>
                  )}
                  {content.colorGuide ? <p className="opt-note">{content.colorGuide}</p> : null}
                </div>

                <div className="opt">
                  <div className="opt-label">Size {openProduct.sizes && openProduct.sizes.length > 0 && openProduct.sizes[sizeIdx]?.label ? <span className="opt-sub">{openProduct.sizes[sizeIdx].label}</span> : null}</div>
                  {openProduct.sizes && openProduct.sizes.length > 0 ? (
                    <>
                      <div className="size-chips">
                        {openProduct.sizes.map((s, idx) => (
                          <button key={idx} className={idx === sizeIdx ? "size-chip active" : "size-chip"} onClick={() => setSizeIdx(idx)}>
                            {s.label}
                          </button>
                        ))}
                      </div>
                      {openProduct.sizes[sizeIdx]?.measurements?.length ? (
                        <div className="size-detail">
                          {openProduct.sizes[sizeIdx].measurements.map((m, mi) => {
                            const val = [m.cm ? `${m.cm} cm` : null, m.inches ? `${m.inches} in` : null].filter(Boolean).join(" / ");
                            return (
                              <span key={mi} className="meas">
                                <span className="mn">{m.name}:</span> <span className="mv">{val}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="size-detail">
                      {openProduct.measurements || "Made to order in your size. Share your measurements on WhatsApp and we will fit it to you."}
                    </div>
                  )}
                </div>

                <button
                  className="btn btn-primary pmodal-add"
                  disabled={openProduct.soldOut}
                  onClick={() => {
                    add(openProduct.id);
                    setOpenId(null);
                  }}
                >
                  {openProduct.soldOut ? "Sold out" : "Add to bag"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NEWSLETTER POPUP */}
      <AnimatePresence>
        {newsOpen && (
          <>
            <motion.div className="modal-overlay" onClick={closeNews} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div className="news-modal" initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={spring}>
              <button className="pmodal-x" onClick={closeNews} aria-label="Close">&times;</button>
              <div className="news-yarn" aria-hidden />
              <h3>{content.newsletterTitle || "Join the list"}</h3>
              <p>{content.newsletterBody || "Hear about new pieces and class dates first."}</p>
              <form onSubmit={subscribe}>
                <input className="email-in" type="email" required placeholder="Your email address" value={newsEmail} onChange={(e) => setNewsEmail(e.target.value)} />
                <button className="btn btn-primary" type="submit">Keep me posted</button>
              </form>
              {newsMsg ? <div className="news-msg">{newsMsg}</div> : <button className="news-skip" onClick={closeNews}>No thanks</button>}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function StitchDivider() {
  const cx = Array.from({ length: 55 }, (_, i) => 6 + i * 22);
  return (
    <svg className="stitch" viewBox="0 0 1200 18" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="currentColor" strokeWidth="2.4">
        {cx.map((x, i) => (
          <ellipse key={i} cx={x} cy="9" rx="12" ry="7" />
        ))}
      </g>
    </svg>
  );
}
