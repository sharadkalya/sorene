import { getMongoConnection } from '@/backend/integrations/database/connection';
import BlogPostModel from '@/backend/integrations/database/models/BlogPost';
import CategoryModel from '@/backend/integrations/database/models/Category';
import CollectionModel from '@/backend/integrations/database/models/Collection';
import CustomerModel from '@/backend/integrations/database/models/Customer';
import MediaImageModel from '@/backend/integrations/database/models/MediaImage';
import OrderModel from '@/backend/integrations/database/models/Order';
import ProductModel from '@/backend/integrations/database/models/Product';
import StorefrontSettingsModel from '@/backend/integrations/database/models/StorefrontSettings';

/** Collect every image URL referenced by stored records, including order snapshots. */
export async function listReferencedImageUrls(): Promise<string[]> {
  await getMongoConnection();

  const [products, categories, collections, posts, customers, orders, mediaImages, storefrontSettings] =
    await Promise.all([
      ProductModel.find({})
        .select('images hoverImage lifestyleImage cutoutImage pouchImage')
        .exec(),
      CategoryModel.find({ imageUrl: { $ne: '' } }).select('imageUrl').exec(),
      CollectionModel.find({ imageUrl: { $ne: '' } }).select('imageUrl').exec(),
      BlogPostModel.find({ coverImageUrl: { $ne: '' } }).select('coverImageUrl').exec(),
      CustomerModel.find({ profilePicUrl: { $ne: '' } }).select('profilePicUrl').exec(),
      OrderModel.find({ 'items.image': { $ne: '' } }).select('items.image').exec(),
      MediaImageModel.find().select('originalUrl variants.url').exec(),
      StorefrontSettingsModel.find({})
        .select('settings.shop.feature.imageUrl settings.pouches.imageUrl')
        .exec(),
    ]);

  const urls = new Set<string>();

  for (const product of products) {
    for (const image of product.images ?? []) {
      if (image) urls.add(image);
    }
    for (const image of [
      product.hoverImage,
      product.lifestyleImage,
      product.cutoutImage,
      product.pouchImage,
    ]) {
      if (image) urls.add(image);
    }
  }
  for (const category of categories) {
    if (category.imageUrl) urls.add(category.imageUrl);
  }
  for (const collection of collections) {
    if (collection.imageUrl) urls.add(collection.imageUrl);
  }
  for (const post of posts) {
    if (post.coverImageUrl) urls.add(post.coverImageUrl);
  }
  for (const customer of customers) {
    if (customer.profilePicUrl) urls.add(customer.profilePicUrl);
  }
  for (const order of orders) {
    for (const item of order.items ?? []) {
      if (item.image) urls.add(item.image);
    }
  }
  for (const mediaImage of mediaImages) {
    if (mediaImage.originalUrl) urls.add(mediaImage.originalUrl);
    for (const variant of mediaImage.variants ?? []) {
      if (variant.url) urls.add(variant.url);
    }
  }
  for (const doc of storefrontSettings) {
    const settings = (doc as { settings?: { shop?: { feature?: { imageUrl?: string } }; pouches?: { imageUrl?: string }[] } }).settings;
    if (settings?.shop?.feature?.imageUrl) urls.add(settings.shop.feature.imageUrl);
    for (const pouch of settings?.pouches ?? []) {
      if (pouch.imageUrl) urls.add(pouch.imageUrl);
    }
  }

  return [...urls];
}
