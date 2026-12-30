import mongoose, { Schema } from 'mongoose';
import type { StorefrontSettings } from '@/types/storefront';

export interface IStorefrontSettings {
  settings: StorefrontSettings;
  createdAt?: Date;
  updatedAt?: Date;
}

const NavLinkSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const StorefrontSettingsDataSchema = new Schema(
  {
    heartColor: { type: String, required: true },
    shop: {
      title: { type: String, required: true },
      note: { type: String, required: true },
      noteActive: { type: String, required: true },
      showCords: { type: Boolean, required: true },
      feature: {
        enabled: { type: Boolean, required: true },
        imageUrl: { type: String, required: true },
        alt: { type: String, required: true },
        productSlug: { type: String, required: true },
      },
    },
    labels: {
      addToCart: { type: String, required: true },
      buyNow: { type: String, required: true },
      wishlist: { type: String, required: true },
      inWishlist: { type: String, required: true },
      comingSoon: { type: String, required: true },
      outOfStock: { type: String, required: true },
      joinWaitlist: { type: String, required: true },
      notifyMe: { type: String, required: true },
      taxNote: { type: String, required: true },
      related: { type: String, required: true },
      favourites: { type: String, required: true },
    },
    links: {
      checkout: { type: String, required: true },
      waitlist: { type: String, required: true },
    },
    hint: {
      enabled: { type: Boolean, required: true },
      title: { type: String, required: true },
      line: { type: String, required: true },
      wishlistLine: { type: String, required: true },
      messages: {
        type: [
          new Schema(
            {
              label: { type: String, required: true },
              named: { type: String, required: true },
              anonymous: { type: String, required: true },
            },
            { _id: false },
          ),
        ],
        default: [],
      },
    },
    daylight: {
      enabled: { type: Boolean, required: true },
      words: { type: [String], default: [] },
    },
    pouches: {
      type: [
        new Schema(
          {
            name: { type: String, required: true },
            hex: { type: String, required: true },
            imageUrl: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    wishlist: {
      title: { type: String, required: true },
      empty: { type: String, required: true },
    },
    cart: {
      title: { type: String, required: true },
      note: { type: String, required: true },
      empty: { type: String, required: true },
    },
    menu: {
      links: { type: [NavLinkSchema], default: [] },
    },
    footer: {
      email: { type: String, required: true },
      instagram: { type: String, required: true },
      pinterest: { type: String, required: true },
      links: { type: [NavLinkSchema], default: [] },
    },
  },
  { _id: false },
);

const StorefrontSettingsSchema = new Schema<IStorefrontSettings>(
  {
    settings: {
      type: StorefrontSettingsDataSchema,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.models.StorefrontSettings ||
  mongoose.model<IStorefrontSettings>('StorefrontSettings', StorefrontSettingsSchema);
