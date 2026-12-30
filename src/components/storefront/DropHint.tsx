"use client";

import { useState } from "react";
import type { StorefrontSettings } from "@/types/storefront";
import { hintMessage } from "@/lib/storefront/product";
import { ChevronIcon, CloseIcon } from "./icons";
import { Panel } from "./Panel";

/** The gift tag. A button on the product page, a WhatsApp link on the wishlist. */
export function HintTag({ title, line, cord, href, onClick }: { title: string; line: string; cord: string; href?: string; onClick?: () => void }) {
  const inside = (
    <>
      <span className="sv-tag-edge" aria-hidden />
      <svg className="sv-tag-tip" viewBox="0 0 18 100" preserveAspectRatio="none" fill="none" stroke="var(--sv-ink)" aria-hidden>
        <path d="M18 0L0 22V78L18 100" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg className="sv-tag-bow relative block h-[52px] w-11 overflow-visible" viewBox="0 0 44 52" fill="none" strokeLinecap="round" aria-hidden>
        <path d="M22 24C6 20 2 4 12 3S24 16 22 24C20 14 24 2 33 4S38 20 22 24M22 24C20 34 15 41 10 47M22 24C25 34 30 40 36 44" stroke={cord} strokeWidth="3" />
        <circle cx="22" cy="24" r="4" fill={cord} />
      </svg>
      <span>
        <span className="sv-serif block text-2xl leading-7">{title}</span>
        <span className="sv-muted mt-0.5 block text-sm leading-5">{line}</span>
      </span>
      <ChevronIcon size={20} />
    </>
  );
  return href ? (
    <a className="sv-tag" href={href} target="_blank" rel="noopener noreferrer">{inside}</a>
  ) : (
    <button type="button" className="sv-tag" aria-haspopup="dialog" onClick={onClick}>{inside}</button>
  );
}

type SheetProps = {
  bagName: string;
  slug?: string;
  path?: string;
  line?: string;
  extra?: string;
  cord: string;
  settings: StorefrontSettings;
  onClose: () => void;
};

export function HintSheet({ bagName, slug, path, line, extra, cord, settings, onClose }: SheetProps) {
  const messages = settings.hint.messages;
  const [tone, setTone] = useState(messages.length > 1 ? 1 : 0);
  const [name, setName] = useState("");
  const [said, setSaid] = useState("");
  const who = name.trim();
  const message = messages[tone] ? hintMessage(messages[tone], who) : "";
  const linkPath = path ?? `/hint/${slug ?? ""}`;
  const full = () =>
    `${message}${extra ? ` ${extra}` : ""} ${window.location.origin}${linkPath}${who ? `?from=${encodeURIComponent(who)}` : ""}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full());
      setSaid("Copied. Now drop it.");
    } catch {
      setSaid("Copying did not work here. Use WhatsApp instead.");
    }
  };

  return (
    <Panel label={settings.hint.title} side="right" width={460} onClose={onClose}>
      <div className="overflow-y-auto px-5 pt-3.5 pb-7 sm:px-10 sm:pt-6 sm:pb-10">
        <div className="flex items-center justify-between">
          <h2 className="sv-serif text-3xl leading-tight">{settings.hint.title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-3 flex size-11 items-center justify-center"><CloseIcon size={22} /></button>
        </div>
        <p className="sv-small sv-muted">{line ?? settings.hint.line}</p>
        <div key={tone} className="sv-swing relative mt-12 border bg-base-100 px-6 pt-12 pb-7 text-center" style={{ borderColor: "var(--sv-line)", boxShadow: "0 18px 40px -22px rgb(54 35 26 / .35)" }}>
          <span aria-hidden className="absolute top-[18px] left-1/2 -ml-[7px] size-3.5 rounded-full border" style={{ borderColor: "var(--sv-ink)" }} />
          <svg aria-hidden viewBox="0 0 60 64" width="60" height="64" fill="none" stroke={cord} strokeWidth="4" strokeLinecap="round" className="absolute -top-9 left-1/2 -ml-[30px]">
            <path d="M30 60C16 44 14 20 24 3M30 60C44 44 46 20 36 3" />
          </svg>
          <p className="sv-serif text-[26px] leading-tight text-balance">{message}</p>
          <p className="sv-small mt-3">{bagName}</p>
        </div>
        {messages.length > 1 && (
          <div role="group" aria-label="Choose the words" className="sv-small mt-4 flex justify-center gap-[26px]">
            {messages.map((m, i) => (
              <button key={m.label} type="button" aria-pressed={i === tone} onClick={() => setTone(i)} className={`min-h-11 ${i === tone ? "sv-under" : ""}`}>{m.label}</button>
            ))}
          </div>
        )}
        <label className="mt-2.5 block text-sm font-medium">
          Your name
          <input
            type="text"
            autoComplete="given-name"
            maxLength={24}
            value={name}
            onChange={(e) => (setName(e.target.value), setSaid(""))}
            className="sv-field"
          />
        </label>
        <div className="mt-[22px] grid gap-3">
          <button type="button" className="sv-go" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(full())}`, "_blank", "noopener")}>Send on WhatsApp</button>
          <button type="button" className="sv-out" onClick={copy}>Copy the hint</button>
        </div>
        <p role="status" className="sv-small mt-3 min-h-6 text-center">{said}</p>
      </div>
    </Panel>
  );
}
