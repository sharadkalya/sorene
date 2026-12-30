"use client";

import { useState, type ReactNode } from "react";
import type { StorefrontSettings } from "@/types/storefront";
import ImageUploader from "@/frontend/features/admin/catalog/ImageUploader";
import { saveStorefrontSettings } from "@/frontend/features/admin/storefront/api";

type Option = { slug: string; name: string };
type Props = {
  initial: StorefrontSettings;
  products: Option[];
  /** Saves the whole settings object. Return an error message, or nothing when it worked. */
  onSave?: (next: StorefrontSettings) => Promise<string | void>;
};

const Box = ({ title, help, children }: { title: string; help?: string; children: ReactNode }) => (
  <section className="card border border-base-300 bg-base-100">
    <div className="card-body gap-4">
      <h2 className="card-title">{title}</h2>
      {help && <p className="text-sm opacity-70">{help}</p>}
      {children}
    </div>
  </section>
);

const Text = ({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) => (
  <label className="grid gap-1 text-sm">
    <span className="font-medium">{label}</span>
    <input type={type} className={type === "color" ? "h-10 w-20" : "input w-full"} value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
);

const Switch = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <label className="flex items-center gap-3 text-sm font-medium">
    <input type="checkbox" className="toggle" checked={value} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

const pretty = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

/** Rows that can be added, removed and moved: messages, pouches and links. */
function Rows<T extends Record<string, string>>({ rows, blank, onChange }: { rows: T[]; blank: T; onChange: (rows: T[]) => void }) {
  const keys = Object.keys(blank) as (keyof T & string)[];
  const move = (i: number, by: number) => {
    const next = [...rows];
    const [row] = next.splice(i, 1);
    next.splice(i + by, 0, row);
    onChange(next);
  };
  return (
    <div className="grid gap-4">
      {rows.map((row, i) => (
        <div key={i} className="grid gap-3 border-b border-base-300 pb-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {keys.map((k) =>
              k === "imageUrl" ? (
                <div key={k} className="grid gap-2 text-sm">
                  <span className="font-medium">{pretty(k)}</span>
                  <ImageUploader
                    images={row[k] ? [row[k]] : []}
                    max={1}
                    onChange={(images) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: images[0] || "" } : r)))}
                  />
                </div>
              ) : (
                <Text key={k} label={pretty(k)} type={k === "hex" ? "color" : "text"} value={row[k]} onChange={(v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))} />
              ),
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-sm" disabled={!i} onClick={() => move(i, -1)}>Move up</button>
            <button type="button" className="btn btn-sm" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>Move down</button>
            <button type="button" className="btn btn-sm" onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-sm justify-self-start" onClick={() => onChange([...rows, blank])}>Add</button>
    </div>
  );
}

export function StorefrontSettingsForm({ initial, products, onSave = saveStorefrontSettings }: Props) {
  const [s, setS] = useState(initial);
  const [state, setState] = useState<{ busy: boolean; text: string }>({ busy: false, text: "" });
  const set = <K extends keyof StorefrontSettings>(key: K, part: Partial<StorefrontSettings[K]>) => {
    setS((old) => ({ ...old, [key]: { ...(old[key] as object), ...part } }));
    setState({ busy: false, text: "" });
  };

  const save = async () => {
    setState({ busy: true, text: "" });
    try {
      const problem = await onSave(s);
      setState({ busy: false, text: problem || "Saved" });
    } catch {
      setState({ busy: false, text: "Not saved. Check your connection and try again." });
    }
  };

  return (
    <form className="grid gap-6" onSubmit={(e) => (e.preventDefault(), save())}>
      <Box title="Shop page">
        <Text label="Title" value={s.shop.title} onChange={(title) => set("shop", { title })} />
        <Switch label="Show the coloured cords" value={s.shop.showCords} onChange={(showCords) => set("shop", { showCords })} />
        <Text label="Line under the title" value={s.shop.note} onChange={(note) => set("shop", { note })} />
        <Text label="Line when a colour is chosen" value={s.shop.noteActive} onChange={(noteActive) => set("shop", { noteActive })} />
      </Box>

      <Box title="Large photo on the shop page" help="Use a portrait photo at least 1600 px wide.">
        <Switch label="Show it" value={s.shop.feature.enabled} onChange={(enabled) => set("shop", { feature: { ...s.shop.feature, enabled } })} />
        <div className="grid gap-2 text-sm">
          <span className="font-medium">Photo address</span>
          <ImageUploader
            images={s.shop.feature.imageUrl ? [s.shop.feature.imageUrl] : []}
            max={1}
            onChange={(images) => set("shop", { feature: { ...s.shop.feature, imageUrl: images[0] || "" } })}
          />
        </div>
        <Text label="Describe the photo" value={s.shop.feature.alt} onChange={(alt) => set("shop", { feature: { ...s.shop.feature, alt } })} />
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Bag it opens</span>
          <select className="select w-full" value={s.shop.feature.productSlug} onChange={(e) => set("shop", { feature: { ...s.shop.feature, productSlug: e.target.value } })}>
            <option value="">Shop page</option>
            {products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
        </label>
      </Box>

      <Box title="Words on buttons and labels">
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(s.labels) as (keyof StorefrontSettings["labels"])[]).map((k) => (
            <Text key={k} label={pretty(k)} value={s.labels[k]} onChange={(v) => set("labels", { [k]: v })} />
          ))}
        </div>
        <Text label="Heart colour" type="color" value={s.heartColor} onChange={(heartColor) => setS((old) => ({ ...old, heartColor }))} />
      </Box>

      <Box title="Drop a hint" help="Write {name} where the sender's name should go.">
        <Switch label="Show Drop a hint" value={s.hint.enabled} onChange={(enabled) => set("hint", { enabled })} />
        <Text label="Title" value={s.hint.title} onChange={(title) => set("hint", { title })} />
        <Text label="Line on the product page" value={s.hint.line} onChange={(line) => set("hint", { line })} />
        <Text label="Line on the wishlist" value={s.hint.wishlistLine} onChange={(wishlistLine) => set("hint", { wishlistLine })} />
        <Rows rows={s.hint.messages} blank={{ label: "", named: "", anonymous: "" }} onChange={(messages) => set("hint", { messages })} />
      </Box>

      <Box title="Pouches" help="Each bag uses the pouch whose colour is closest to its own.">
        <Rows rows={s.pouches} blank={{ name: "", hex: "#A79A88", imageUrl: "" }} onChange={(pouches) => setS((old) => ({ ...old, pouches }))} />
      </Box>

      <Box title="Morning to evening light" help="Shows on bags that have a photo with a transparent background.">
        <Switch label="Show it" value={s.daylight.enabled} onChange={(enabled) => set("daylight", { enabled })} />
      </Box>

      <Box title="Wishlist and cart">
        <Text label="Wishlist title" value={s.wishlist.title} onChange={(title) => set("wishlist", { title })} />
        <Text label="Empty wishlist" value={s.wishlist.empty} onChange={(empty) => set("wishlist", { empty })} />
        <Text label="Cart title" value={s.cart.title} onChange={(title) => set("cart", { title })} />
        <Text label="Cart line" value={s.cart.note} onChange={(note) => set("cart", { note })} />
        <Text label="Empty cart" value={s.cart.empty} onChange={(empty) => set("cart", { empty })} />
      </Box>

      <Box title="Links">
        <Text label="Checkout" value={s.links.checkout} onChange={(checkout) => set("links", { checkout })} />
        <Text label="Waitlist" value={s.links.waitlist} onChange={(waitlist) => set("links", { waitlist })} />
        <h3 className="font-medium">Menu</h3>
        <Rows rows={s.menu.links} blank={{ label: "", href: "" }} onChange={(links) => set("menu", { links })} />
      </Box>

      <Box title="Footer">
        <Text label="Email" type="email" value={s.footer.email} onChange={(email) => set("footer", { email })} />
        <Text label="Instagram" value={s.footer.instagram} onChange={(instagram) => set("footer", { instagram })} />
        <Text label="Pinterest" value={s.footer.pinterest} onChange={(pinterest) => set("footer", { pinterest })} />
        <Rows rows={s.footer.links} blank={{ label: "", href: "" }} onChange={(links) => set("footer", { links })} />
      </Box>

      <div className="sticky bottom-0 flex items-center gap-4 border-t border-base-300 bg-base-100 py-4">
        <button type="submit" className="btn btn-primary" disabled={state.busy}>{state.busy ? "Saving" : "Save changes"}</button>
        <span role="status">{state.text}</span>
      </div>
    </form>
  );
}
