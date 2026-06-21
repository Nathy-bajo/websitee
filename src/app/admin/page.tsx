"use client";

import { useEffect, useState, useCallback } from "react";
import "./admin.css";
import type { SiteContent, Product, LookItem, ClassItem, Stat } from "@/lib/content";

type SizeOption = NonNullable<Product["sizes"]>[number];
type ColorOption = NonNullable<Product["colorOptions"]>[number];

const genId = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

export default function Admin() {
  const [phase, setPhase] = useState<"checking" | "login" | "editing">("checking");
  const [content, setContent] = useState<SiteContent | null>(null);
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch("/api/session")
      .then((r) => r.json())
      .then((d) => (d.authed ? loadContent() : setPhase("login")))
      .catch(() => setPhase("login"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadContent = useCallback(async () => {
    const res = await fetch("/api/content", { cache: "no-store" });
    setContent(await res.json());
    setPhase("editing");
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setPassword("");
      loadContent();
    } else {
      const d = await res.json().catch(() => ({}));
      setLoginErr(d.error || "Could not log in.");
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    setContent(null);
    setPhase("login");
  }

  async function save() {
    if (!content) return;
    setStatus("Saving…");
    const res = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
    });
    setStatus(res.ok ? "Saved! Changes are live." : "Save failed — please try again.");
    setTimeout(() => setStatus(""), 4000);
  }

  if (phase === "checking") {
    return <div className="login"><div className="login-card"><p>Loading…</p></div></div>;
  }

  if (phase === "login") {
    return (
      <div className="login">
        <form className="login-card" onSubmit={login}>
          <div className="brand">Crochet by <span>Dami</span></div>
          <p>Admin sign in</p>
          <div className="err">{loginErr}</div>
          <input
            type="password"
            placeholder="Password"
            value={password}
            autoFocus
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">Sign in</button>
        </form>
      </div>
    );
  }

  if (!content) return null;
  const c = content;
  const set = (patch: Partial<SiteContent>) => setContent({ ...c, ...patch });

  return (
    <div className="adm">
      <div className="adm-bar">
        <h1>Crochet by Dami — Admin</h1>
        <div className="right">
          <a className="btn btn-ghost btn-sm" href="/" target="_blank">View site ↗</a>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="adm-wrap">
        {/* BRAND & CONTACT */}
        <section className="adm-card">
          <h2>Brand & contact</h2>
          <p className="hint">These show in the header, footer, and contact buttons.</p>
          <div className="row">
            <Field label="Brand name" value={c.brandName} onChange={(v) => set({ brandName: v })} />
            <Field label="Accent word" value={c.brandAccent} onChange={(v) => set({ brandAccent: v })} />
          </div>
          <Field label="Top banner text" value={c.topbar} onChange={(v) => set({ topbar: v })} />
          <div className="row">
            <Field label="WhatsApp (intl, e.g. 2347042548439)" value={c.whatsapp} onChange={(v) => set({ whatsapp: v })} />
            <Field label="Email" value={c.email} onChange={(v) => set({ email: v })} />
          </div>
          <div className="row">
            <Field label="Instagram handle (no @)" value={c.instagram} onChange={(v) => set({ instagram: v })} />
            <Field label="Instagram link" value={c.instagramUrl} onChange={(v) => set({ instagramUrl: v })} />
          </div>
          <div className="row">
            <Field label="TikTok link" value={c.tiktokUrl || ""} onChange={(v) => set({ tiktokUrl: v })} />
            <Field label="Pinterest link" value={c.pinterestUrl || ""} onChange={(v) => set({ pinterestUrl: v })} />
          </div>
        </section>

        {/* HERO */}
        <section className="adm-card">
          <h2>Hero (top of the page)</h2>
          <p className="hint">Wrap a word in {"{em} … {/em}"} to make it italic pink, e.g. “made by hand → made {"{em}"}by hand{"{/em}"}”.</p>
          <Field label="Eyebrow" value={c.heroEyebrow} onChange={(v) => set({ heroEyebrow: v })} />
          <Field label="Headline" value={c.heroTitle} onChange={(v) => set({ heroTitle: v })} />
          <TextArea label="Sub text" value={c.heroBody} onChange={(v) => set({ heroBody: v })} />
          <Field label="Image tag (small pill on photo)" value={c.heroTag} onChange={(v) => set({ heroTag: v })} />
          <ImageInput label="Hero image" value={c.heroImg} onChange={(v) => set({ heroImg: v })} setStatus={setStatus} />
        </section>

        {/* STATS */}
        <section className="adm-card">
          <h2>Stats strip</h2>
          <p className="hint">The four small numbers under the hero.</p>
          {c.stats.map((s, i) => (
            <ItemEdit
              key={s.id}
              title={s.n || "Stat"}
              onRemove={() => set({ stats: c.stats.filter((_, j) => j !== i) })}
              onUp={i > 0 ? () => set({ stats: move(c.stats, i, -1) }) : undefined}
              onDown={i < c.stats.length - 1 ? () => set({ stats: move(c.stats, i, 1) }) : undefined}
            >
              <div className="row3">
                <Field label="Number" value={s.n} onChange={(v) => set({ stats: patch(c.stats, i, { n: v }) })} />
                <Field label="Superscript (e.g. +)" value={s.sup || ""} onChange={(v) => set({ stats: patch(c.stats, i, { sup: v }) })} />
                <Field label="Label" value={s.label} onChange={(v) => set({ stats: patch(c.stats, i, { label: v }) })} />
              </div>
            </ItemEdit>
          ))}
          <button className="addbtn" onClick={() => set({ stats: [...c.stats, { id: genId(), n: "New", label: "Label" } as Stat] })}>+ Add stat</button>
        </section>

        {/* SHOP */}
        <section className="adm-card">
          <h2>Shop heading</h2>
          <Field label="Eyebrow" value={c.shopEyebrow} onChange={(v) => set({ shopEyebrow: v })} />
          <Field label="Title" value={c.shopTitle} onChange={(v) => set({ shopTitle: v })} />
          <TextArea label="Intro text" value={c.shopBody} onChange={(v) => set({ shopBody: v })} />
        </section>

        {/* PRODUCTS */}
        <section className="adm-card">
          <h2>Products</h2>
          <p className="hint">Add, edit, reorder or remove pieces. Prices: ₦ in Naira, $ in whole dollars. The <strong>Category</strong> decides which section a piece shows under on the shop (Dresses, Tops, Skirts, Bags…). Use the same spelling to keep them together.</p>
          {c.products.map((p, i) => (
            <ItemEdit
              key={p.id}
              title={p.name || "Product"}
              onRemove={() => set({ products: c.products.filter((_, j) => j !== i) })}
              onUp={i > 0 ? () => set({ products: move(c.products, i, -1) }) : undefined}
              onDown={i < c.products.length - 1 ? () => set({ products: move(c.products, i, 1) }) : undefined}
            >
              <ImageInput label="Cover photo (shown on the card)" value={p.img} onChange={(v) => set({ products: patch(c.products, i, { img: v }) })} setStatus={setStatus} />
              <ColorOptions values={p.colorOptions || []} onChange={(arr) => set({ products: patch(c.products, i, { colorOptions: arr }) })} setStatus={setStatus} />
              <div className="row">
                <Field label="Name" value={p.name} onChange={(v) => set({ products: patch(c.products, i, { name: v }) })} />
                <CatField value={p.cat} onChange={(v) => set({ products: patch(c.products, i, { cat: v }) })} />
              </div>
              <p className="hint" style={{ margin: "2px 0 8px" }}>Leave the “to” boxes at 0 for a single price. Set them for a range, e.g. ₦20,000 → ₦25,000 shows as “₦20,000 – ₦25,000”.</p>
              <div className="row">
                <NumField label="Price ₦ (from)" value={p.priceNgn} onChange={(v) => set({ products: patch(c.products, i, { priceNgn: v }) })} />
                <NumField label="₦ to (optional)" value={p.priceNgnMax || 0} onChange={(v) => set({ products: patch(c.products, i, { priceNgnMax: v }) })} />
              </div>
              <div className="row3">
                <NumField label="Price $ (from)" value={p.priceUsd} onChange={(v) => set({ products: patch(c.products, i, { priceUsd: v }) })} />
                <NumField label="$ to (optional)" value={p.priceUsdMax || 0} onChange={(v) => set({ products: patch(c.products, i, { priceUsdMax: v }) })} />
                <NumField label="Discount % (0 = none)" value={p.discountPercent || 0} onChange={(v) => set({ products: patch(c.products, i, { discountPercent: Math.min(100, v) }) })} />
              </div>
              <TextArea label="Description (optional)" value={p.description || ""} onChange={(v) => set({ products: patch(c.products, i, { description: v }) })} />

              <SizesEditor sizes={p.sizes || []} onChange={(arr) => set({ products: patch(c.products, i, { sizes: arr }) })} />
              <TextArea label="Size text (used only if no sizes added above)" value={p.measurements || ""} onChange={(v) => set({ products: patch(c.products, i, { measurements: v }) })} />

              <div className="row">
                <Field label="Colour label (used if no colour options above)" value={p.colors || ""} onChange={(v) => set({ products: patch(c.products, i, { colors: v }) })} />
                <div className="fld">
                  <label>Availability</label>
                  <select value={p.soldOut ? "sold" : "avail"} onChange={(e) => set({ products: patch(c.products, i, { soldOut: e.target.value === "sold" }) })}>
                    <option value="avail">Available</option>
                    <option value="sold">Sold out</option>
                  </select>
                </div>
              </div>
            </ItemEdit>
          ))}
          <button
            className="addbtn"
            onClick={() => set({ products: [...c.products, { id: genId(), name: "New piece", cat: "Dress", priceNgn: 0, priceUsd: 0, img: "" } as Product] })}
          >+ Add product</button>
        </section>

        {/* STORY */}
        <section className="adm-card">
          <h2>Story section</h2>
          <Field label="Eyebrow" value={c.storyEyebrow} onChange={(v) => set({ storyEyebrow: v })} />
          <Field label="Title" value={c.storyTitle} onChange={(v) => set({ storyTitle: v })} />
          <TextArea label="Body (one paragraph per line)" value={c.storyBody.join("\n")} onChange={(v) => set({ storyBody: v.split("\n").filter((x) => x.trim() !== "") })} />
          <Field label="Sign off (italic name)" value={c.storySignoff} onChange={(v) => set({ storySignoff: v })} />
          <ImageInput label="Story image" value={c.storyImg} onChange={(v) => set({ storyImg: v })} setStatus={setStatus} />
        </section>

        {/* TRAINING */}
        <section className="adm-card">
          <h2>Learn / training section</h2>
          <Field label="Eyebrow" value={c.trainingEyebrow} onChange={(v) => set({ trainingEyebrow: v })} />
          <Field label="Title" value={c.trainingTitle} onChange={(v) => set({ trainingTitle: v })} />
          <TextArea label="Lead text" value={c.trainingLead} onChange={(v) => set({ trainingLead: v })} />
          {c.classes.map((cl, i) => (
            <ItemEdit
              key={cl.id}
              title={cl.title || "Class"}
              onRemove={() => set({ classes: c.classes.filter((_, j) => j !== i) })}
              onUp={i > 0 ? () => set({ classes: move(c.classes, i, -1) }) : undefined}
              onDown={i < c.classes.length - 1 ? () => set({ classes: move(c.classes, i, 1) }) : undefined}
            >
              <Field label="Title" value={cl.title} onChange={(v) => set({ classes: patch(c.classes, i, { title: v }) })} />
              <TextArea label="Description" value={cl.body} onChange={(v) => set({ classes: patch(c.classes, i, { body: v }) })} />
            </ItemEdit>
          ))}
          <button className="addbtn" onClick={() => set({ classes: [...c.classes, { id: genId(), title: "New class", body: "" } as ClassItem] })}>+ Add class</button>
        </section>

        {/* LOOKBOOK */}
        <section className="adm-card">
          <h2>Lookbook gallery</h2>
          <Field label="Eyebrow" value={c.lookEyebrow} onChange={(v) => set({ lookEyebrow: v })} />
          <Field label="Title" value={c.lookTitle} onChange={(v) => set({ lookTitle: v })} />
          <p className="hint">Mark a couple as “tall” for the magazine-style grid.</p>
          {c.lookbook.map((l, i) => (
            <ItemEdit
              key={l.id}
              title={`Image ${i + 1}`}
              onRemove={() => set({ lookbook: c.lookbook.filter((_, j) => j !== i) })}
              onUp={i > 0 ? () => set({ lookbook: move(c.lookbook, i, -1) }) : undefined}
              onDown={i < c.lookbook.length - 1 ? () => set({ lookbook: move(c.lookbook, i, 1) }) : undefined}
            >
              <ImageInput label="Image" value={l.img} wide onChange={(v) => set({ lookbook: patch(c.lookbook, i, { img: v }) })} setStatus={setStatus} />
              <div className="row">
                <Field label="Alt text (description)" value={l.alt || ""} onChange={(v) => set({ lookbook: patch(c.lookbook, i, { alt: v }) })} />
                <div className="fld">
                  <label>Size</label>
                  <select value={l.tall ? "tall" : "normal"} onChange={(e) => set({ lookbook: patch(c.lookbook, i, { tall: e.target.value === "tall" }) })}>
                    <option value="normal">Normal</option>
                    <option value="tall">Tall</option>
                  </select>
                </div>
              </div>
            </ItemEdit>
          ))}
          <button className="addbtn" onClick={() => set({ lookbook: [...c.lookbook, { id: genId(), img: "" } as LookItem] })}>+ Add image</button>
        </section>

        {/* CONTACT */}
        <section className="adm-card">
          <h2>Contact section</h2>
          <Field label="Eyebrow" value={c.contactEyebrow} onChange={(v) => set({ contactEyebrow: v })} />
          <Field label="Title" value={c.contactTitle} onChange={(v) => set({ contactTitle: v })} />
          <TextArea label="Body" value={c.contactBody} onChange={(v) => set({ contactBody: v })} />
        </section>

        {/* DELIVERY & GUIDES */}
        <section className="adm-card">
          <h2>Delivery & colour guide</h2>
          <p className="hint">The delivery fee is added at checkout and shown to the client on the same page where they enter their delivery details.</p>
          <div className="row">
            <NumField label="Delivery fee ₦" value={c.deliveryFeeNgn || 0} onChange={(v) => set({ deliveryFeeNgn: v })} />
            <NumField label="Delivery fee $" value={c.deliveryFeeUsd || 0} onChange={(v) => set({ deliveryFeeUsd: v })} />
          </div>
          <TextArea label="Colour guide (shown on every product)" value={c.colorGuide || ""} onChange={(v) => set({ colorGuide: v })} />
        </section>

        {/* NEWSLETTER */}
        <section className="adm-card">
          <h2>Newsletter</h2>
          <p className="hint">The pop-up that invites visitors to leave their email. Collected emails are listed below to copy into your email/announcement tool.</p>
          <div className="fld">
            <label>Show the sign-up pop-up?</label>
            <select value={c.newsletterEnabled === false ? "off" : "on"} onChange={(e) => set({ newsletterEnabled: e.target.value === "on" })}>
              <option value="on">On</option>
              <option value="off">Off</option>
            </select>
          </div>
          <Field label="Heading" value={c.newsletterTitle || ""} onChange={(v) => set({ newsletterTitle: v })} />
          <TextArea label="Message" value={c.newsletterBody || ""} onChange={(v) => set({ newsletterBody: v })} />
          <Subscribers />
        </section>
      </div>

      <div className="save-bar">
        <span className="status">{status}</span>
        <button className="btn btn-primary" onClick={save}>Save changes</button>
      </div>
    </div>
  );
}

/* ---------- helpers ---------- */
function patch<T>(arr: T[], i: number, p: Partial<T>): T[] {
  return arr.map((x, j) => (j === i ? { ...x, ...p } : x));
}
function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const next = [...arr];
  const j = i + dir;
  if (j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="fld">
      <label>{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
function ColorOptions({
  values,
  onChange,
  setStatus,
}: {
  values: ColorOption[];
  onChange: (v: ColorOption[]) => void;
  setStatus: (s: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setStatus("Uploading colour photos…");
    const added: ColorOption[] = [];
    for (const file of files) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const d = await res.json();
        if (res.ok && d.url) added.push({ name: "", img: d.url });
      } catch {}
    }
    if (added.length) {
      onChange([...values, ...added]);
      setStatus("Uploaded. Name each colour, then Save.");
    } else {
      setStatus("Upload failed.");
    }
    setUploading(false);
    e.target.value = "";
  }

  return (
    <div className="fld">
      <label>Colour options — each colour shows its own photo when picked</label>
      {values.map((co, idx) => (
        <div key={idx} style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={co.img} alt="" style={{ width: 48, height: 60, objectFit: "cover", borderRadius: 8, border: "1px solid #EAD9E0", flex: "none" }} />
          <input
            style={{ flex: 1, padding: "10px 12px", border: "1.5px solid #EAD9E0", borderRadius: 9, fontFamily: "inherit" }}
            placeholder="Colour name e.g. Orange"
            value={co.name}
            onChange={(e) => onChange(values.map((x, j) => (j === idx ? { ...x, name: e.target.value } : x)))}
          />
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(values.filter((_, j) => j !== idx))}>✕</button>
        </div>
      ))}
      <input type="file" accept="image/*" multiple onChange={onFiles} />
      {uploading && <span className="uploading">Uploading…</span>}
    </div>
  );
}

function SizesEditor({ sizes, onChange }: { sizes: SizeOption[]; onChange: (v: SizeOption[]) => void }) {
  const setSize = (si: number, partial: Partial<SizeOption>) => onChange(sizes.map((s, j) => (j === si ? { ...s, ...partial } : s)));
  const setMeas = (si: number, mi: number, partial: Partial<{ name: string; cm?: string; inches?: string }>) =>
    onChange(sizes.map((s, j) => (j === si ? { ...s, measurements: (s.measurements || []).map((m, k) => (k === mi ? { ...m, ...partial } : m)) } : s)));

  return (
    <div className="fld">
      <label>Sizes & measurements</label>
      {sizes.map((s, si) => (
        <div key={si} className="size-block">
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <input
              style={{ flex: "0 0 110px", padding: "10px 12px", border: "1.5px solid #EAD9E0", borderRadius: 9, fontFamily: "inherit", fontWeight: 700 }}
              placeholder="Size e.g. S"
              value={s.label}
              onChange={(e) => setSize(si, { label: e.target.value })}
            />
            <span style={{ flex: 1 }} />
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(sizes.filter((_, j) => j !== si))}>Remove size</button>
          </div>
          {(s.measurements || []).map((m, mi) => (
            <div key={mi} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
              <input style={{ flex: "0 0 120px", padding: "9px 11px", border: "1.5px solid #EAD9E0", borderRadius: 8, fontFamily: "inherit" }} placeholder="Bust" value={m.name} onChange={(e) => setMeas(si, mi, { name: e.target.value })} />
              <input style={{ flex: 1, padding: "9px 11px", border: "1.5px solid #EAD9E0", borderRadius: 8, fontFamily: "inherit" }} placeholder="cm" value={m.cm || ""} onChange={(e) => setMeas(si, mi, { cm: e.target.value })} />
              <input style={{ flex: 1, padding: "9px 11px", border: "1.5px solid #EAD9E0", borderRadius: 8, fontFamily: "inherit" }} placeholder="inches" value={m.inches || ""} onChange={(e) => setMeas(si, mi, { inches: e.target.value })} />
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setSize(si, { measurements: (s.measurements || []).filter((_, k) => k !== mi) })}>✕</button>
            </div>
          ))}
          <button type="button" className="btn btn-light btn-sm" onClick={() => setSize(si, { measurements: [...(s.measurements || []), { name: "", cm: "", inches: "" }] })}>+ Add measurement</button>
        </div>
      ))}
      <button type="button" className="btn btn-light btn-sm" style={{ alignSelf: "flex-start", marginTop: 6 }} onClick={() => onChange([...sizes, { label: "", measurements: [] }])}>+ Add size</button>
    </div>
  );
}

function Subscribers() {
  const [subs, setSubs] = useState<{ email: string; at: string }[] | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/subscribers")
      .then((r) => r.json())
      .then((d) => setSubs(d.subscribers || []))
      .catch(() => setSubs([]));
  }, []);

  const copyAll = async () => {
    if (!subs?.length) return;
    try {
      await navigator.clipboard.writeText(subs.map((s) => s.email).join(", "));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  return (
    <div className="fld">
      <label>Subscribers {subs ? `(${subs.length})` : ""}</label>
      {subs === null ? (
        <p className="muted">Loading…</p>
      ) : subs.length === 0 ? (
        <p className="muted">No sign-ups yet.</p>
      ) : (
        <>
          <textarea readOnly value={subs.map((s) => s.email).join("\n")} style={{ minHeight: 110 }} />
          <button type="button" className="btn btn-light btn-sm" style={{ marginTop: 8, alignSelf: "flex-start" }} onClick={copyAll}>
            {copied ? "Copied!" : "Copy all emails"}
          </button>
        </>
      )}
    </div>
  );
}

function CatField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="fld">
      <label>Category — groups it on the shop</label>
      <input list="cbd-cats" value={value} placeholder="e.g. Dresses, Tops, Skirts, Bags" onChange={(e) => onChange(e.target.value)} />
      <datalist id="cbd-cats">
        <option value="Dresses" />
        <option value="Tops" />
        <option value="Skirts" />
        <option value="Bags" />
        <option value="Sets" />
        <option value="Beachwear" />
        <option value="Accessories" />
      </datalist>
    </div>
  );
}
function NumField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="fld">
      <label>{label}</label>
      <input type="number" min={0} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
    </div>
  );
}
function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="fld">
      <label>{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ItemEdit({
  title,
  children,
  onRemove,
  onUp,
  onDown,
}: {
  title: string;
  children: React.ReactNode;
  onRemove: () => void;
  onUp?: () => void;
  onDown?: () => void;
}) {
  return (
    <div className="item-edit">
      <div className="topline">
        <span className="ttl">{title}</span>
        <div className="tools">
          {onUp && <button className="btn btn-light btn-sm" onClick={onUp} title="Move up">↑</button>}
          {onDown && <button className="btn btn-light btn-sm" onClick={onDown} title="Move down">↓</button>}
          <button className="btn btn-danger btn-sm" onClick={onRemove}>Remove</button>
        </div>
      </div>
      {children}
    </div>
  );
}

function ImageInput({
  label,
  value,
  onChange,
  wide,
  setStatus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  wide?: boolean;
  setStatus: (s: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatus("Uploading image…");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (res.ok && d.url) {
        onChange(d.url);
        setStatus("Image uploaded. Remember to Save.");
      } else {
        setStatus(d.error || "Upload failed.");
      }
    } catch {
      setStatus("Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="fld">
      <label>{label}</label>
      <div className="imgpick">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img className={`thumb${wide ? " wide" : ""}`} src={value} alt="" /> : <div className={`thumb${wide ? " wide" : ""}`} />}
        <div className="ctrls">
          <input type="file" accept="image/*" onChange={onFile} />
          {uploading && <span className="uploading">Uploading…</span>}
          <input placeholder="…or paste an image URL" value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
      </div>
    </div>
  );
}
