import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import type { CollectionEntry } from 'astro:content';

type BlogPost = CollectionEntry<'blog'>;

const blogImages = import.meta.glob<ImageMetadata>(
  '/src/content/blog/**/*.{avif,gif,jpeg,jpg,png,svg,webp}',
  { eager: true, import: 'default' },
);

export async function getPostImageUrl(post: BlogPost, site: URL | undefined) {
  const imagePath = post.data.og_image ?? post.rendered?.metadata?.imagePaths[0];
  if (!imagePath) return undefined;
  if (!site) throw new Error('Astro.site must be configured to render blog image URLs.');
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  if (imagePath.startsWith('/')) return new URL(imagePath, site).href;

  const filePath = (post.filePath ?? `src/content/blog/${post.id}/index.md`).replace(/\\/g, '/');
  const directory = filePath.slice(0, filePath.lastIndexOf('/'));
  const relativeImagePath = imagePath.replace(/^\.\//, '');
  const resolvedImage = blogImages[`/${directory}/${relativeImagePath}`];

  if (!resolvedImage) {
    throw new Error(`Could not resolve blog image "${imagePath}" for post "${post.id}".`);
  }

  const optimizedImage = await getImage({ src: resolvedImage, width: 1200 });
  return new URL(optimizedImage.src, site).href;
}
