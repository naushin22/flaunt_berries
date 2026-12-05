import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { fashionCollections, fashionCategories, getFashionColorName, type Product } from '@/data/fashion';
import { getHealingOfferings, type HealingOffering, type HealingService } from '@/data/healing';
import type { Package } from '@/data/health';
import { catalogSlug, uploadCatalogImage } from '@/lib/catalog';
import toast from 'react-hot-toast';

export type CatalogEditorState =
  | { section: 'fashion'; item: Product | null; isActive: boolean }
  | { section: 'health'; item: Package | null; isActive: boolean }
  | { section: 'healing'; item: HealingService | null; isActive: boolean };

export type CatalogSaveRequest =
  | { section: 'fashion'; item: Product; isActive: boolean }
  | { section: 'health'; item: Package; isActive: boolean }
  | { section: 'healing'; item: HealingService; isActive: boolean };

type CatalogEditorProps = {
  editor: CatalogEditorState | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (request: CatalogSaveRequest) => Promise<void>;
};

const fieldClass = 'mt-1 h-11 rounded-xl border-rose-200 bg-white text-ink placeholder:text-ink/35 focus-visible:ring-rose-300';
const areaClass = 'mt-1 min-h-24 rounded-xl border-rose-200 bg-white text-ink placeholder:text-ink/35 focus-visible:ring-rose-300';

function splitList(value: string) {
  return value.split(/[,\n]/).map((part) => part.trim()).filter(Boolean);
}

function ActiveToggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 rounded-xl border border-rose-100 bg-white px-4 py-3 text-sm text-ink">
      <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 accent-rose-600" />
      Visible in the customer storefront
    </label>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs font-medium uppercase tracking-wide text-ink/65">{label}</Label>
      {children}
    </div>
  );
}

function ProductForm({
  item,
  active,
  isSaving,
  onSave,
}: {
  item: Product | null;
  active: boolean;
  isSaving: boolean;
  onSave: CatalogEditorProps['onSave'];
}) {
  const [id] = useState(() => item?.id ?? crypto.randomUUID());
  const [isActive, setIsActive] = useState(active);
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState(item?.category ?? fashionCategories[0]);
  const [collection, setCollection] = useState(item?.collection ?? fashionCollections[0]);
  const [price, setPrice] = useState(String(item?.price ?? ''));
  const [mrp, setMrp] = useState(String(item?.mrp ?? ''));
  const [stock, setStock] = useState(item ? String(item.stock ?? '') : '0');
  const [sizes, setSizes] = useState(item?.sizes.join(', ') ?? '');
  const [colors, setColors] = useState(item?.colors.map((hex) => `${getFashionColorName(hex, item ?? undefined)} | ${hex}`).join('\n') ?? '');
  const [image, setImage] = useState(item?.image ?? '');
  const [gallery, setGallery] = useState(item?.images.slice(1).join('\n') ?? '');
  const [fabric, setFabric] = useState(item?.fabric ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [isNew, setIsNew] = useState(item?.isNew ?? false);
  const [isCouture, setIsCouture] = useState(item?.isCouture ?? false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const mainImageInput = useRef<HTMLInputElement>(null);
  const galleryImageInput = useRef<HTMLInputElement>(null);

  const handleMainImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    setIsUploadingImage(true);
    void uploadCatalogImage(file)
      .then((url) => {
        setImage(url);
        toast.success('Main image uploaded');
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Could not upload this image.'))
      .finally(() => setIsUploadingImage(false));
  };

  const handleGalleryImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;

    setIsUploadingImage(true);
    const uploadedUrls: string[] = [];
    try {
      for (const file of files) uploadedUrls.push(await uploadCatalogImage(file));
      setGallery((current) => [...current.split(/\r?\n/).map((url) => url.trim()).filter(Boolean), ...uploadedUrls].join('\n'));
      toast.success(`${uploadedUrls.length} gallery image${uploadedUrls.length === 1 ? '' : 's'} uploaded`);
    } catch (error) {
      if (uploadedUrls.length) {
        setGallery((current) => [...current.split(/\r?\n/).map((url) => url.trim()).filter(Boolean), ...uploadedUrls].join('\n'));
      }
      toast.error(error instanceof Error ? error.message : 'Could not upload the gallery images.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isUploadingImage) return;
    const colorPairs = colors.split(/\r?\n/).map((line) => {
      const [colorName, hex] = line.split('|').map((part) => part.trim());
      return { colorName, hex };
    }).filter((entry) => entry.colorName || entry.hex);
    const validColorPairs = colorPairs.flatMap(({ colorName, hex }) => (
      colorName && hex && /^#[\da-f]{6}$/i.test(hex) ? [{ colorName, hex }] : []
    ));
    if (!colorPairs.length || validColorPairs.length !== colorPairs.length) {
      toast.error('Enter each color as a name and 6-digit hex value, for example Rose Gold | #C98B79');
      return;
    }

    const sizeList = splitList(sizes);
    if (!sizeList.length) {
      toast.error('Add at least one size or fit option');
      return;
    }

    const salePrice = Number(price);
    const listedPrice = Number(mrp);
    if (salePrice > listedPrice) {
      toast.error('The sale price cannot be higher than the actual price');
      return;
    }

    const mainImage = image.trim();
    const images = [mainImage, ...gallery.split(/\r?\n/).map((url) => url.trim()).filter(Boolean)];
    void onSave({
      section: 'fashion',
      isActive,
      item: {
        id,
        name: name.trim(),
        category: category.trim(),
        collection: collection.trim(),
        price: salePrice,
        mrp: listedPrice,
        stock: stock.trim() === '' ? undefined : Number(stock),
        sizes: sizeList,
        colors: validColorPairs.map(({ hex }) => hex),
        colorNames: validColorPairs.map(({ colorName }) => colorName),
        image: mainImage,
        images,
        fabric: fabric.trim(),
        description: description.trim(),
        rating: item?.rating ?? 0,
        reviews: item?.reviews ?? 0,
        isNew,
        isCouture,
      },
    });
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="Product name *"><Input required value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} placeholder="e.g. Rose Silk Anarkali" /></Field>
          <Field label="Auto-generated slug"><Input readOnly value={catalogSlug(name)} className={`${fieldClass} bg-cream-100 text-ink/50`} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category *"><Input required value={category} onChange={(event) => setCategory(event.target.value)} className={fieldClass} placeholder="Bridal, Ethnic..." /></Field>
            <Field label="Collection *"><Input required value={collection} onChange={(event) => setCollection(event.target.value)} className={fieldClass} placeholder="Collection name" /></Field>
          </div>
          <Field label="Description"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} className={areaClass} placeholder="Describe the garment, fit and occasion." /></Field>
          <Field label="Fabric"><Input value={fabric} onChange={(event) => setFabric(event.target.value)} className={fieldClass} placeholder="e.g. Raw silk with hand embroidery" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sizes (comma or line separated) *"><Input required value={sizes} onChange={(event) => setSizes(event.target.value)} className={fieldClass} placeholder="XS, S, M, L" /></Field>
            <Field label="Stock quantity (blank = not tracked)"><Input type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} className={fieldClass} /></Field>
          </div>
        </div>
        <div className="space-y-4">
          <div className="grid gap-4 rounded-2xl border border-rose-100 bg-white p-4 sm:grid-cols-2">
            <Field label="Actual price (INR) *"><Input required type="number" min="0" step="1" value={mrp} onChange={(event) => setMrp(event.target.value)} className={fieldClass} placeholder="2000" /></Field>
            <Field label="Discounted price (INR) *"><Input required type="number" min="0" step="1" value={price} onChange={(event) => setPrice(event.target.value)} className={fieldClass} placeholder="1500" /></Field>
          </div>
          <Field label="Colors (one per line: name | #hex) *">
            <Textarea required value={colors} onChange={(event) => setColors(event.target.value)} className={`${areaClass} min-h-28`} placeholder={'Rose Gold | #C98B79\nOlive | #7B7A4D'} />
          </Field>
          <Field label="Main product image *">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input required value={image} onChange={(event) => setImage(event.target.value)} className={fieldClass} placeholder="Paste an image URL or upload a file" />
              <button type="button" onClick={() => mainImageInput.current?.click()} disabled={isUploadingImage} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">
                <Upload className="h-4 w-4" /> Upload
              </button>
              <input ref={mainImageInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleMainImageUpload} className="hidden" />
            </div>
            <p className="mt-1 text-[0.7rem] text-ink/45">JPG, PNG or WebP · up to 5MB</p>
          </Field>
          {image && <img src={image} alt="Product preview" className="h-36 w-28 rounded-xl border border-rose-100 bg-cream-100 object-cover" />}
          <Field label="Additional gallery images (URLs, one per line)">
            <Textarea value={gallery} onChange={(event) => setGallery(event.target.value)} className={areaClass} placeholder="https://.../image-2.jpg" />
          </Field>
          <div>
            <input ref={galleryImageInput} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleGalleryImageUpload} className="hidden" />
            <button type="button" onClick={() => galleryImageInput.current?.click()} disabled={isUploadingImage} className="inline-flex items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">
              <ImagePlus className="h-4 w-4" /> Add gallery images
            </button>
          </div>
          <div className="flex flex-wrap gap-5 rounded-xl border border-rose-100 bg-white px-4 py-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isNew} onChange={(event) => setIsNew(event.target.checked)} className="accent-rose-600" /> New arrival</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isCouture} onChange={(event) => setIsCouture(event.target.checked)} className="accent-rose-600" /> Couture</label>
          </div>
        </div>
      </div>
      <ActiveToggle value={isActive} onChange={setIsActive} />
      <EditorActions isSaving={isSaving} isDisabled={isUploadingImage} />
    </form>
  );
}

function HealthPackageForm({
  item,
  active,
  isSaving,
  onSave,
}: {
  item: Package | null;
  active: boolean;
  isSaving: boolean;
  onSave: CatalogEditorProps['onSave'];
}) {
  const [id] = useState(() => item?.id ?? crypto.randomUUID());
  const [isActive, setIsActive] = useState(active);
  const [name, setName] = useState(item?.name ?? '');
  const [duration, setDuration] = useState(item?.duration ?? '');
  const [price, setPrice] = useState(String(item?.price ?? ''));
  const [originalPrice, setOriginalPrice] = useState(String(item?.originalPrice ?? ''));
  const [features, setFeatures] = useState(item?.features.join('\n') ?? '');
  const [accent, setAccent] = useState<Package['accent']>(item?.accent ?? 'rose');
  const [popular, setPopular] = useState(item?.popular ?? false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSave({
      section: 'health',
      isActive,
      item: {
        id,
        name: name.trim(),
        duration: duration.trim(),
        price: Number(price),
        originalPrice: Number(originalPrice),
        features: splitList(features),
        accent,
        popular,
      },
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Package name *"><Input required value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} placeholder="1 Month Plan" /></Field>
        <Field label="Duration *"><Input required value={duration} onChange={(event) => setDuration(event.target.value)} className={fieldClass} placeholder="30 days" /></Field>
        <Field label="Price (INR) *"><Input required type="number" min="0" step="1" value={price} onChange={(event) => setPrice(event.target.value)} className={fieldClass} /></Field>
        <Field label="Original price (INR) *"><Input required type="number" min="0" step="1" value={originalPrice} onChange={(event) => setOriginalPrice(event.target.value)} className={fieldClass} /></Field>
        <Field label="Card accent">
          <select value={accent} onChange={(event) => setAccent(event.target.value as Package['accent'])} className={fieldClass}>
            <option value="rose">Rose</option><option value="olive">Olive</option><option value="cream">Cream</option>
          </select>
        </Field>
        <label className="flex items-center gap-3 self-end rounded-xl border border-rose-100 bg-white px-4 py-3 text-sm">
          <input type="checkbox" checked={popular} onChange={(event) => setPopular(event.target.checked)} className="h-4 w-4 accent-rose-600" />
          Mark as popular
        </label>
      </div>
      <Field label="Package features (one per line) *"><Textarea required value={features} onChange={(event) => setFeatures(event.target.value)} className={`${areaClass} min-h-40`} placeholder={'Personalised nutrition plan\nWeekly progress review'} /></Field>
      <ActiveToggle value={isActive} onChange={setIsActive} />
      <EditorActions isSaving={isSaving} />
    </form>
  );
}

function HealingServiceForm({
  item,
  active,
  isSaving,
  onSave,
}: {
  item: HealingService | null;
  active: boolean;
  isSaving: boolean;
  onSave: CatalogEditorProps['onSave'];
}) {
  const [id] = useState(() => item?.id ?? crypto.randomUUID());
  const [isActive, setIsActive] = useState(active);
  const [name, setName] = useState(item?.name ?? '');
  const [tagline, setTagline] = useState(item?.tagline ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [duration, setDuration] = useState(item?.duration ?? '');
  const [price, setPrice] = useState(String(item?.price ?? ''));
  const [icon, setIcon] = useState(item?.icon ?? 'Sparkles');
  const [image, setImage] = useState(item?.image ?? '');
  const [benefits, setBenefits] = useState(item?.benefits.join('\n') ?? '');
  const [offerings, setOfferings] = useState(() => item
    ? getHealingOfferings(item).map(({ name: optionName, duration: optionDuration, price: optionPrice, description: optionDescription }) =>
        `${optionName} | ${optionDuration} | ${optionPrice} | ${optionDescription}`)
      .join('\n')
    : '');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const offeringItems: HealingOffering[] = offerings.split(/\r?\n/).map((line, index) => {
      const [optionName, optionDuration, optionPrice, ...descriptionParts] = line.split('|').map((part) => part.trim());
      return {
        id: `option-${index + 1}`,
        name: optionName ?? '',
        duration: optionDuration ?? '',
        price: Number(optionPrice),
        description: descriptionParts.join(' | '),
      };
    }).filter((offering) => offering.name || offering.duration || offering.price);

    if (!offeringItems.length || offeringItems.some((offering) => !offering.name || !offering.duration || !Number.isFinite(offering.price) || offering.price < 0)) {
      toast.error('Add service options as Name | Duration | Price | Description, one per line');
      return;
    }

    void onSave({
      section: 'healing',
      isActive,
      item: {
        id,
        name: name.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        duration: duration.trim(),
        price: Number(price),
        icon: icon.trim() || 'Sparkles',
        image: image.trim(),
        benefits: splitList(benefits),
        offerings: offeringItems,
      },
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Service name *"><Input required value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} placeholder="Tarot Reading" /></Field>
        <Field label="Short tagline"><Input value={tagline} onChange={(event) => setTagline(event.target.value)} className={fieldClass} placeholder="Clarity from the cards" /></Field>
        <Field label="Base duration *"><Input required value={duration} onChange={(event) => setDuration(event.target.value)} className={fieldClass} placeholder="45 min" /></Field>
        <Field label="Base price (INR) *"><Input required type="number" min="0" step="1" value={price} onChange={(event) => setPrice(event.target.value)} className={fieldClass} /></Field>
        <Field label="Lucide icon name"><Input value={icon} onChange={(event) => setIcon(event.target.value)} className={fieldClass} placeholder="Sparkles" /></Field>
        <Field label="Image URL *"><Input required value={image} onChange={(event) => setImage(event.target.value)} className={fieldClass} placeholder="https://..." /></Field>
      </div>
      <Field label="Description"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} className={areaClass} /></Field>
      <Field label="Benefits (one per line)"><Textarea value={benefits} onChange={(event) => setBenefits(event.target.value)} className={areaClass} /></Field>
      <Field label="Service options (Name | Duration | Price | Description, one per line) *">
        <Textarea required value={offerings} onChange={(event) => setOfferings(event.target.value)} className={`${areaClass} min-h-36`} placeholder={'One-Question Reading | 20 min | 799 | A focused reading for one question.'} />
      </Field>
      <ActiveToggle value={isActive} onChange={setIsActive} />
      <EditorActions isSaving={isSaving} />
    </form>
  );
}

function EditorActions({ isSaving, isDisabled = false }: { isSaving: boolean; isDisabled?: boolean }) {
  return (
    <div className="flex justify-end gap-3 border-t border-rose-100 pt-5">
      <button type="submit" disabled={isSaving || isDisabled} className="rounded-full bg-gradient-to-r from-rose-600 to-[#b8934f] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-rose-900/10 transition hover:brightness-105 disabled:opacity-50">
        {isSaving ? 'Saving…' : 'Save changes'}
      </button>
    </div>
  );
}

export default function CatalogEditor({ editor, isSaving, onClose, onSave }: CatalogEditorProps) {
  if (!editor) return null;
  const title = editor.item ? 'Edit catalog item' : `Add ${editor.section === 'fashion' ? 'product' : editor.section === 'health' ? 'health package' : 'healing service'}`;

  return (
    <Dialog open={Boolean(editor)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        overlayClassName="bg-ink/45 backdrop-blur-sm"
        className="max-h-[92vh] max-w-5xl overflow-y-auto rounded-3xl border border-rose-200/80 bg-cream-50 p-0 text-ink shadow-2xl shadow-rose-950/15 sm:rounded-3xl"
      >
        <div className="border-b border-rose-100 bg-gradient-to-r from-cream-50 via-rose-50/60 to-amber-50/60 px-6 py-6 pr-14 sm:px-8">
          <DialogHeader>
            <p className="eyebrow text-rose-600">{editor.section === 'fashion' ? 'Fashion inventory' : editor.section === 'health' ? 'Flaunt Berries Health' : 'Aatmic Healing'}</p>
            <DialogTitle className="font-display text-2xl text-ink">{title}</DialogTitle>
            <DialogDescription className="text-ink/55">
              Catalog updates are saved to Supabase and appear in the customer storefront.
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="px-6 py-6 sm:px-8">
          {editor.section === 'fashion' && (
            <ProductForm key={editor.item?.id ?? 'new-fashion'} item={editor.item} active={editor.isActive} isSaving={isSaving} onSave={onSave} />
          )}
          {editor.section === 'health' && (
            <HealthPackageForm key={editor.item?.id ?? 'new-health'} item={editor.item} active={editor.isActive} isSaving={isSaving} onSave={onSave} />
          )}
          {editor.section === 'healing' && (
            <HealingServiceForm key={editor.item?.id ?? 'new-healing'} item={editor.item} active={editor.isActive} isSaving={isSaving} onSave={onSave} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
