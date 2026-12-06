import { z } from 'zod';
import type { Product } from '@/data/fashion';
import type { HealingOffering, HealingService } from '@/data/healing';
import type { Package } from '@/data/health';
import { requireSupabase } from '@/lib/supabase';

const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  mrp: z.number().nonnegative(),
  image: z.string().min(1),
  images: z.array(z.string()),
  colors: z.array(z.string()),
  colorNames: z.array(z.string()).optional(),
  sizes: z.array(z.string()),
  fabric: z.string(),
  description: z.string(),
  rating: z.number().nonnegative(),
  reviews: z.number().int().nonnegative(),
  collection: z.string().min(1),
  stock: z.number().int().nonnegative().optional(),
  isNew: z.boolean().optional(),
  isCouture: z.boolean().optional(),
});

const packageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  duration: z.string().min(1),
  price: z.number().nonnegative(),
  originalPrice: z.number().nonnegative(),
  features: z.array(z.string()),
  popular: z.boolean().optional(),
  accent: z.enum(['rose', 'olive', 'cream']),
});

const offeringSchema: z.ZodType<HealingOffering> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  duration: z.string().min(1),
  price: z.number().nonnegative(),
});

const healingServiceSchema: z.ZodType<HealingService> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string(),
  description: z.string(),
  icon: z.string().min(1),
  duration: z.string().min(1),
  price: z.number().nonnegative(),
  image: z.string().min(1),
  benefits: z.array(z.string()),
  offerings: z.array(offeringSchema).optional(),
  readingTopics: z.array(z.string().min(1)).optional(),
});

const catalogRowSchema = z.object({
  section: z.enum(['fashion', 'health', 'healing']),
  id: z.string().min(1),
  data: z.unknown(),
  is_active: z.boolean(),
});

export type CatalogSection = 'fashion' | 'health' | 'healing';

export type CatalogRow =
  | { section: 'fashion'; id: string; data: Product; is_active: boolean }
  | { section: 'health'; id: string; data: Package; is_active: boolean }
  | { section: 'healing'; id: string; data: HealingService; is_active: boolean };

export function parseCatalogItem(section: 'fashion', value: unknown): Product;
export function parseCatalogItem(section: 'health', value: unknown): Package;
export function parseCatalogItem(section: 'healing', value: unknown): HealingService;
export function parseCatalogItem(section: CatalogSection, value: unknown): Product | Package | HealingService;
export function parseCatalogItem(section: CatalogSection, value: unknown): Product | Package | HealingService {
  if (section === 'fashion') return productSchema.parse(value);
  if (section === 'health') return packageSchema.parse(value);
  return healingServiceSchema.parse(value);
}

export function parseCatalogRows(value: unknown): CatalogRow[] {
  const rows = z.array(catalogRowSchema).parse(value);
  return rows.map((row) => {
    if (row.section === 'fashion') {
      const data = parseCatalogItem(row.section, row.data);
      if (data.id !== row.id) throw new Error(`Catalog ID mismatch for fashion item "${row.id}".`);
      return { section: row.section, id: row.id, data, is_active: row.is_active };
    }
    if (row.section === 'health') {
      const data = parseCatalogItem(row.section, row.data);
      if (data.id !== row.id) throw new Error(`Catalog ID mismatch for health item "${row.id}".`);
      return { section: row.section, id: row.id, data, is_active: row.is_active };
    }
    const data = parseCatalogItem(row.section, row.data);
    if (data.id !== row.id) throw new Error(`Catalog ID mismatch for healing item "${row.id}".`);
    return { section: row.section, id: row.id, data, is_active: row.is_active };
  });
}

export function catalogSlug(name: string): string {
  const slug = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'catalog-item';
}

export async function uploadCatalogImage(file: File): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Choose a JPG, PNG or WebP image.');
  }
  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a non-empty image smaller than 5MB.');
  }

  const client = requireSupabase();
  const baseName = catalogSlug(file.name.replace(/\.[^.]+$/, ''));
  const path = `products/${crypto.randomUUID()}-${baseName}`;
  const { data, error } = await client.storage.from('catalog-images').upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;

  const { data: publicUrl } = client.storage.from('catalog-images').getPublicUrl(data.path);
  if (!publicUrl.publicUrl) throw new Error('The image uploaded, but a public URL could not be created.');
  return publicUrl.publicUrl;
}
