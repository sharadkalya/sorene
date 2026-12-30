"use client";

import Link from "next/link";
import type { StorefrontSettings } from "@/types/storefront";
import { useAnalytics } from "@/lib/analytics/useAnalytics";

export function SiteFooter({ settings }: { settings: StorefrontSettings }) {
  const f = settings.footer;
  const { trackFooterLinkClick, trackOutboundSocialClick } = useAnalytics();
  const link = "leading-[44px]";
  return (
    <footer className="sv sv-small px-5 md:px-8 min-[1080px]:px-14">
      <nav aria-label="Help" className="sv-line-t flex flex-wrap justify-center gap-x-[26px] py-7 md:gap-x-9 md:pt-11 md:pb-10">
        {f.links.map((l) => (
          <Link
            key={l.label}
            href={l.href}
            onClick={() => trackFooterLinkClick({ link_text: l.label, link_href: l.href, location: "storefront_footer" })}
            className={link}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="sv-line-t flex flex-col items-center justify-between gap-2 pt-6 pb-10 md:flex-row md:gap-8 md:pt-7 md:pb-9">
        <span className="font-serif text-[26px] font-medium tracking-[.05em]">SORvÈNE</span>
        <nav aria-label="Contact" className="flex flex-wrap justify-center gap-x-8">
          {f.instagram && (
            <a
              href={f.instagram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackOutboundSocialClick({ platform: "instagram", link_url: f.instagram, location: "storefront_footer" })}
              className={link}
            >
              Instagram
            </a>
          )}
          {f.pinterest && (
            <a
              href={f.pinterest}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackOutboundSocialClick({ platform: "pinterest", link_url: f.pinterest, location: "storefront_footer" })}
              className={link}
            >
              Pinterest
            </a>
          )}
          {f.email && (
            <a
              href={`mailto:${f.email}`}
              onClick={() => trackFooterLinkClick({ link_text: f.email, link_href: `mailto:${f.email}`, location: "storefront_footer" })}
              className={link}
            >
              {f.email}
            </a>
          )}
        </nav>
        <span>© {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
