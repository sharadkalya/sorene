import { z } from 'zod';

/** Zod schema for admin storefront-settings input; defaults are applied afterward. */

const shortText = z.string().max(300);
const longText = z.string().max(2000);
const linkText = z.string().max(1000);

const navLinkSchema = z.object({
  label: shortText,
  href: linkText,
});

export const storefrontSettingsInputSchema = z.object({
  heartColor: z.string().max(20).optional(),
  shop: z
    .object({
      title: shortText.optional(),
      note: longText.optional(),
      noteActive: longText.optional(),
      showCords: z.boolean().optional(),
      feature: z
        .object({
          enabled: z.boolean().optional(),
          imageUrl: linkText.optional(),
          alt: shortText.optional(),
          productSlug: z.string().max(200).optional(),
        })
        .optional(),
    })
    .optional(),
  labels: z
    .object({
      addToCart: shortText.optional(),
      buyNow: shortText.optional(),
      wishlist: shortText.optional(),
      inWishlist: shortText.optional(),
      comingSoon: shortText.optional(),
      outOfStock: shortText.optional(),
      joinWaitlist: shortText.optional(),
      notifyMe: shortText.optional(),
      taxNote: shortText.optional(),
      related: shortText.optional(),
      favourites: shortText.optional(),
    })
    .optional(),
  links: z
    .object({
      checkout: linkText.optional(),
      waitlist: linkText.optional(),
    })
    .optional(),
  hint: z
    .object({
      enabled: z.boolean().optional(),
      title: shortText.optional(),
      line: longText.optional(),
      wishlistLine: longText.optional(),
      messages: z
        .array(
          z.object({
            label: shortText,
            named: longText,
            anonymous: longText,
          }),
        )
        .max(20)
        .optional(),
    })
    .optional(),
  daylight: z
    .object({
      enabled: z.boolean().optional(),
      words: z.array(shortText).max(20).optional(),
    })
    .optional(),
  pouches: z
    .array(
      z.object({
        name: shortText,
        hex: z.string().max(20),
        imageUrl: linkText,
      }),
    )
    .max(30)
    .optional(),
  wishlist: z
    .object({
      title: shortText.optional(),
      empty: longText.optional(),
    })
    .optional(),
  cart: z
    .object({
      title: shortText.optional(),
      note: longText.optional(),
      empty: longText.optional(),
    })
    .optional(),
  menu: z
    .object({
      links: z.array(navLinkSchema).max(50).optional(),
    })
    .optional(),
  footer: z
    .object({
      email: z.string().max(300).optional(),
      instagram: linkText.optional(),
      pinterest: linkText.optional(),
      links: z.array(navLinkSchema).max(50).optional(),
    })
    .optional(),
});

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join('; ');
}
