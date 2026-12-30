"use client";

import { useState, type ReactNode } from "react";
import type { Product } from "@/types/storefront";
import { detailsOf, returnsLine } from "@/lib/storefront/product";
import { Drawing } from "./icons";

function Section({ title, start = false, children }: { title: string; start?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(start);
  return (
    <div className="sv-line-b">
      <h2>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[58px] w-full items-center justify-between text-left font-serif text-[23px] leading-tight font-light">
          <span>{title}</span>
          <span className="sv-plus" aria-hidden />
        </button>
      </h2>
      {open && <div className="sv-small sv-rise pb-[26px]">{children}</div>}
    </div>
  );
}

/** Every section comes from the product. A section with nothing in it does not show. */
export function ProductDetails({ product: p, pouch }: { product: Product; pouch: string }) {
  const { size, details } = detailsOf(p);
  const included = (p.whatsIncluded || []).filter(Boolean);
  const faqs = (p.faqs || []).filter((f) => f.question && f.answer);
  const returns = returnsLine(p);
  const delivery = [p.deliveryInfo, returns && `${returns}.`, p.warrantyInfo].filter(Boolean) as string[];
  if (!size.length && !details.length && !p.materialInfo && !p.manufacturingInfo && !included.length && !delivery.length && !faqs.length) return null;

  return (
    <div className="sv-line-t mt-7">
      {(size.length > 0 || details.length > 0) && (
        <Section title="Details" start>
          {size.length > 0 && (
            <dl className="sv-line-t grid grid-cols-3 py-[22px] text-center">
              {size.map((s, i) => (
                <div key={s.name} className="flex flex-col-reverse" style={i ? { borderLeft: "1px solid var(--sv-line)" } : undefined}>
                  <dt>{s.name}</dt>
                  <dd><span className="sv-serif text-[38px] leading-[1.05]">{s.n}</span><span className="ml-1">{s.unit}</span></dd>
                </div>
              ))}
            </dl>
          )}
          {details.length > 0 && (
            <ul className="sv-details">
              {details.map((d) => (
                <li key={d.name + d.value}>
                  <Drawing d={d.drawing} />
                  <span className="block font-medium">{d.name}</span>
                  {d.value && <span className="sv-muted block leading-5 text-pretty">{d.value}</span>}
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
      {(p.materialInfo || p.manufacturingInfo) && (
        <Section title="Material and making">
          {p.materialInfo && <p className="mb-2.5 whitespace-pre-line">{p.materialInfo}</p>}
          {p.manufacturingInfo && <p className="whitespace-pre-line">{p.manufacturingInfo}</p>}
        </Section>
      )}
      {included.length > 0 && (
        <Section title="What comes with it">
          <div className="flex items-center justify-between gap-5">
            <ul className="grid gap-2">{included.map((x) => <li key={x}>{x}</li>)}</ul>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pouch && included.some((x) => /pouch|dust/i.test(x)) && <img src={pouch} alt="" className="w-[104px] flex-none" />}
          </div>
        </Section>
      )}
      {delivery.length > 0 && <Section title="Delivery and returns">{delivery.map((x) => <p key={x} className="mb-2.5 whitespace-pre-line last:mb-0">{x}</p>)}</Section>}
      {faqs.length > 0 && (
        <Section title="Questions">
          {faqs.map((f, i) => (
            <div key={f.question} className={i ? "sv-line-t py-5 last:pb-0" : "pt-1.5 pb-5 last:pb-0"}>
              <h3 className="font-medium">{f.question}</h3>
              <p className="sv-muted mt-2 border-l pl-[18px] whitespace-pre-line" style={{ borderColor: "var(--sv-line)" }}>{f.answer}</p>
            </div>
          ))}
        </Section>
      )}
    </div>
  );
}
