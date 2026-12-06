import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  CircleDollarSign,
  HeartPulse,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCatalog, type ManagedCatalogItem } from '@/contexts/CatalogContext';
import { useAuth } from '@/contexts/AuthContext';
import { getFashionColorName, type Product } from '@/data/fashion';
import { getHealingOfferings, getTarotReadingTopics, isTarotService, type HealingService } from '@/data/healing';
import type { Package as HealthPackage } from '@/data/health';
import CatalogEditor, { type CatalogEditorState, type CatalogSaveRequest } from '@/pages/admin/CatalogEditor';
import toast from 'react-hot-toast';

type AdminSection = 'overview' | 'fashion' | 'health' | 'healing';

const navigation: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'fashion', label: 'Fashion inventory', icon: Shirt },
  { id: 'health', label: 'Health packages', icon: HeartPulse },
  { id: 'healing', label: 'Aatmic services', icon: Sparkles },
];

const sectionTitles: Record<AdminSection, { title: string; subtitle: string; add: string }> = {
  overview: {
    title: 'Store overview',
    subtitle: 'A clear view of your products, stock and services.',
    add: 'Add product',
  },
  fashion: {
    title: 'Fashion inventory',
    subtitle: 'Manage product details, variants, pricing and stock.',
    add: 'Add product',
  },
  health: {
    title: 'Health packages',
    subtitle: 'Manage the consultations and nutrition plans customers can book.',
    add: 'Add package',
  },
  healing: {
    title: 'Aatmic Healing services',
    subtitle: 'Manage healing services, bookable options, durations, prices and storefront visibility.',
    add: 'Add service',
  },
};

function price(value: number) {
  return `₹${value.toLocaleString('en-IN')}`;
}

function matchesSearch(search: string, values: Array<string | number | undefined>) {
  const query = search.trim().toLowerCase();
  return !query || values.some((value) => String(value ?? '').toLowerCase().includes(query));
}

type RemovalTarget =
  | { section: 'fashion'; item: Product }
  | { section: 'health'; item: HealthPackage }
  | { section: 'healing'; item: HealingService };

function AdminDashboardContent() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const {
    managedFashionProducts,
    managedHealthPackages,
    managedHealingServices,
    isCatalogLoading,
    isCatalogReady,
    catalogError,
    refreshCatalog,
    saveFashionProduct,
    saveHealthPackage,
    saveHealingService,
  } = useCatalog();
  const [section, setSection] = useState<AdminSection>('overview');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<CatalogEditorState | null>(null);
  const [removalTarget, setRemovalTarget] = useState<RemovalTarget | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const activeProducts = managedFashionProducts.filter(({ isActive }) => isActive);
  const knownStockProducts = activeProducts.filter(({ item }) => item.stock !== undefined);
  const lowStockProducts = activeProducts.filter(({ item }) => item.stock !== undefined && item.stock <= 5);
  const totalUnits = knownStockProducts.reduce((total, { item }) => total + (item.stock ?? 0), 0);
  const activeHealthPackages = managedHealthPackages.filter(({ isActive }) => isActive);
  const activeHealingServices = managedHealingServices.filter(({ isActive }) => isActive);
  const heading = sectionTitles[section];

  const filteredProducts = useMemo(
    () => managedFashionProducts.filter(({ item }) => matchesSearch(search, [
      item.name, item.category, item.collection, item.sizes.join(' '),
      item.colors.map((hex) => getFashionColorName(hex, item)).join(' '),
    ])),
    [managedFashionProducts, search],
  );
  const filteredHealthPackages = useMemo(
    () => managedHealthPackages.filter(({ item }) => matchesSearch(search, [item.name, item.duration, item.features.join(' ')])),
    [managedHealthPackages, search],
  );
  const filteredHealingServices = useMemo(
    () => managedHealingServices.filter(({ item }) => matchesSearch(search, [
      item.name, item.tagline, item.duration, getHealingOfferings(item).map((offering) => offering.name).join(' '),
    ])),
    [managedHealingServices, search],
  );

  const openNewEditor = () => {
    if (!isCatalogReady) {
      toast.error(catalogError ?? 'Catalog setup is not ready yet.');
      return;
    }
    if (section === 'health') setEditor({ section, item: null, isActive: true });
    else if (section === 'healing') setEditor({ section, item: null, isActive: true });
    else setEditor({ section: 'fashion', item: null, isActive: true });
  };

  const saveCatalogItem = async (request: CatalogSaveRequest) => {
    setIsSaving(true);
    try {
      if (request.section === 'fashion') await saveFashionProduct(request.item, request.isActive);
      else if (request.section === 'health') await saveHealthPackage(request.item, request.isActive);
      else await saveHealingService(request.item, request.isActive);
      setEditor(null);
      toast.success(request.isActive ? 'Catalog item saved' : 'Catalog item hidden from the storefront');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save this catalog item.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmRemoval = async () => {
    if (!removalTarget) return;
    setIsRemoving(true);
    try {
      if (removalTarget.section === 'fashion') await saveFashionProduct(removalTarget.item, false);
      else if (removalTarget.section === 'health') await saveHealthPackage(removalTarget.item, false);
      else await saveHealingService(removalTarget.item, false);
      setRemovalTarget(null);
      toast.success('Item removed from the storefront. You can restore it later.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove this item.');
    } finally {
      setIsRemoving(false);
    }
  };

  const restoreItem = (request: CatalogSaveRequest) => {
    void saveCatalogItem({ ...request, isActive: true });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign out.');
    }
  };

  const openProductEditor = (entry: ManagedCatalogItem<Product>) => {
    setEditor({ section: 'fashion', item: entry.item, isActive: entry.isActive });
  };

  const openHealthEditor = (entry: ManagedCatalogItem<HealthPackage>) => {
    setEditor({ section: 'health', item: entry.item, isActive: entry.isActive });
  };

  const openHealingEditor = (entry: ManagedCatalogItem<HealingService>) => {
    setEditor({ section: 'healing', item: entry.item, isActive: entry.isActive });
  };

  const removeProduct = (item: Product) => setRemovalTarget({ section: 'fashion', item });
  const removeHealthPackage = (item: HealthPackage) => setRemovalTarget({ section: 'health', item });
  const removeHealingService = (item: HealingService) => setRemovalTarget({ section: 'healing', item });
  const changeSection = (nextSection: AdminSection) => {
    setSection(nextSection);
    setSearch('');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return (
    <div className="min-h-screen bg-[#f7f1eb] text-ink">
      <header className="sticky top-0 z-30 border-b border-rose-100/80 bg-cream-50/90 backdrop-blur-xl">
        <div className="flex h-[4.5rem] items-center justify-between px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-[#b8934f] text-white shadow-md shadow-rose-900/10">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg leading-tight">Flaunt Berries</p>
              <p className="text-[0.62rem] uppercase tracking-[0.2em] text-rose-600">Admin studio</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="hidden items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-xs font-medium text-ink/70 transition hover:border-rose-400 hover:text-rose-700 sm:inline-flex">
              View storefront <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <div className="hidden text-right sm:block">
              <p className="max-w-48 truncate text-xs font-medium">{user?.email}</p>
              <p className="text-[0.65rem] text-ink/45">Administrator</p>
            </div>
            <button type="button" onClick={handleSignOut} aria-label="Sign out" className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 text-ink/65 transition hover:bg-rose-50 hover:text-rose-700">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden min-h-[calc(100vh-4.5rem)] w-64 shrink-0 border-r border-rose-100/80 bg-cream-50/55 px-4 py-7 lg:block">
          <p className="mb-3 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-ink/40">Workspace</p>
          <nav className="space-y-1">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => changeSection(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                  section === id ? 'bg-gradient-to-r from-rose-600 to-rose-500 font-medium text-white shadow-md shadow-rose-900/10' : 'text-ink/65 hover:bg-rose-50 hover:text-rose-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {section === id && <ChevronRight className="ml-auto h-4 w-4" />}
              </button>
            ))}
          </nav>
          <div className="mt-10 rounded-2xl border border-[#dcc792]/60 bg-gradient-to-br from-amber-50 to-rose-50 p-4">
            <ShieldCheck className="h-5 w-5 text-[#a7833d]" />
            <p className="mt-3 text-sm font-medium">Protected workspace</p>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">Changes are written to the shared catalog and secured by Supabase admin policies.</p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          <div className="mb-7 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => changeSection(id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium ${
                  section === id ? 'bg-rose-600 text-white' : 'border border-rose-100 bg-white text-ink/65'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-rose-600">Store management</p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl">{heading.title}</h1>
              <p className="mt-2 text-sm text-ink/55">{heading.subtitle}</p>
            </div>
            {section !== 'overview' && (
              <button
                type="button"
                onClick={openNewEditor}
                disabled={!isCatalogReady}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-600 to-[#b8934f] px-5 py-3 text-sm font-medium text-white shadow-lg shadow-rose-900/10 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" /> {heading.add}
              </button>
            )}
          </div>

          {catalogError && (
            <div role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-950">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-medium">Catalog database needs setup</p>
                <p className="mt-1 leading-relaxed">{catalogError}</p>
                <p className="mt-2 text-xs text-amber-900/75">Apply the admin catalog migration in Supabase, then reload this page. Existing sample catalog data remains visible until then.</p>
              </div>
            </div>
          )}

          {isCatalogLoading && (
            <div role="status" className="mb-5 flex items-center gap-2 text-sm text-ink/55">
              <LoaderCircle className="h-4 w-4 animate-spin text-rose-600" /> Syncing the shared catalog…
            </div>
          )}

          {section === 'overview' && (
            <Overview
              productCount={activeProducts.length}
              totalUnits={totalUnits}
              trackedProductCount={knownStockProducts.length}
              healthCount={activeHealthPackages.length}
              healingCount={activeHealingServices.length}
              lowStock={lowStockProducts}
              onManageInventory={() => setSection('fashion')}
            />
          )}

          {section === 'fashion' && (
            <section className="overflow-hidden rounded-3xl border border-rose-100 bg-white shadow-sm shadow-rose-900/[0.03]">
              <ListToolbar search={search} onSearch={setSearch} placeholder="Search products, sizes or colors…" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-cream-100/70 text-[0.65rem] uppercase tracking-[0.15em] text-ink/45">
                    <tr><th className="px-5 py-4 font-medium">Product</th><th className="px-5 py-4 font-medium">Variants</th><th className="px-5 py-4 font-medium">Price</th><th className="px-5 py-4 font-medium">Stock</th><th className="px-5 py-4 font-medium">Status</th><th className="px-5 py-4 text-right font-medium">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-rose-50">
                    {filteredProducts.map((entry) => (
                      <ProductRow
                        key={entry.item.id}
                        entry={entry}
                        disabled={!isCatalogReady}
                        onEdit={() => openProductEditor(entry)}
                        onRemove={() => removeProduct(entry.item)}
                        onRestore={() => restoreItem({ section: 'fashion', item: entry.item, isActive: true })}
                      />
                    ))}
                  </tbody>
                </table>
                {filteredProducts.length === 0 && <EmptyList message="No products match this search." />}
              </div>
            </section>
          )}

          {section === 'health' && (
            <section className="overflow-hidden rounded-3xl border border-rose-100 bg-white shadow-sm shadow-rose-900/[0.03]">
              <ListToolbar search={search} onSearch={setSearch} placeholder="Search health packages…" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-cream-100/70 text-[0.65rem] uppercase tracking-[0.15em] text-ink/45">
                    <tr><th className="px-5 py-4 font-medium">Package</th><th className="px-5 py-4 font-medium">Duration</th><th className="px-5 py-4 font-medium">Price</th><th className="px-5 py-4 font-medium">Features</th><th className="px-5 py-4 font-medium">Status</th><th className="px-5 py-4 text-right font-medium">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-rose-50">
                    {filteredHealthPackages.map((entry) => (
                      <HealthRow
                        key={entry.item.id}
                        entry={entry}
                        disabled={!isCatalogReady}
                        onEdit={() => openHealthEditor(entry)}
                        onRemove={() => removeHealthPackage(entry.item)}
                        onRestore={() => restoreItem({ section: 'health', item: entry.item, isActive: true })}
                      />
                    ))}
                  </tbody>
                </table>
                {filteredHealthPackages.length === 0 && <EmptyList message="No packages match this search." />}
              </div>
            </section>
          )}

          {section === 'healing' && (
            <section className="overflow-hidden rounded-3xl border border-rose-100 bg-white shadow-sm shadow-rose-900/[0.03]">
              <ListToolbar search={search} onSearch={setSearch} placeholder="Search healing services…" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-cream-100/70 text-[0.65rem] uppercase tracking-[0.15em] text-ink/45">
                    <tr><th className="px-5 py-4 font-medium">Service</th><th className="px-5 py-4 font-medium">Base session</th><th className="px-5 py-4 font-medium">Service options</th><th className="px-5 py-4 font-medium">Starting price</th><th className="px-5 py-4 font-medium">Status</th><th className="px-5 py-4 text-right font-medium">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-rose-50">
                    {filteredHealingServices.map((entry) => (
                      <HealingRow
                        key={entry.item.id}
                        entry={entry}
                        disabled={!isCatalogReady}
                        onEdit={() => openHealingEditor(entry)}
                        onRemove={() => removeHealingService(entry.item)}
                        onRestore={() => restoreItem({ section: 'healing', item: entry.item, isActive: true })}
                      />
                    ))}
                  </tbody>
                </table>
                {filteredHealingServices.length === 0 && <EmptyList message="No services match this search." />}
              </div>
            </section>
          )}

          <div className="mt-6 flex items-center justify-between text-xs text-ink/45">
            <span>Flaunt Berries · Admin workspace</span>
            <button type="button" onClick={() => { void refreshCatalog().catch((error) => toast.error(error instanceof Error ? error.message : 'Catalog refresh failed.')); }} className="inline-flex items-center gap-1.5 hover:text-rose-700">
              <Undo2 className="h-3.5 w-3.5" /> Refresh catalog
            </button>
          </div>
        </main>
      </div>

      <CatalogEditor editor={editor} isSaving={isSaving} onClose={() => setEditor(null)} onSave={saveCatalogItem} />
      <Dialog open={Boolean(removalTarget)} onOpenChange={(open) => { if (!open && !isRemoving) setRemovalTarget(null); }}>
        <DialogContent overlayClassName="bg-ink/45 backdrop-blur-sm" className="max-w-md rounded-3xl border border-rose-200 bg-cream-50 text-ink">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Remove from storefront?</DialogTitle>
            <DialogDescription className="text-ink/60">
              This item will be hidden from customers, but retained in the admin catalog so it can be restored later.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setRemovalTarget(null)} disabled={isRemoving} className="rounded-full border border-rose-200 px-5 py-2.5 text-sm text-ink/70 hover:bg-rose-50">Cancel</button>
            <button type="button" onClick={() => { void confirmRemoval(); }} disabled={isRemoving} className="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50">
              {isRemoving ? 'Removing…' : 'Hide item'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Overview({
  productCount,
  totalUnits,
  trackedProductCount,
  healthCount,
  healingCount,
  lowStock,
  onManageInventory,
}: {
  productCount: number;
  totalUnits: number;
  trackedProductCount: number;
  healthCount: number;
  healingCount: number;
  lowStock: ManagedCatalogItem<Product>[];
  onManageInventory: () => void;
}) {
  const cards = [
    { title: 'Active fashion pieces', value: productCount, note: 'Customer-visible products', icon: Shirt, tone: 'rose' },
    { title: 'Tracked units in stock', value: totalUnits, note: `${trackedProductCount} products have stock tracking`, icon: Boxes, tone: 'gold' },
    { title: 'Health packages', value: healthCount, note: 'Available consultation plans', icon: HeartPulse, tone: 'olive' },
    { title: 'Healing services', value: healingCount, note: 'Available Aatmic sessions', icon: Sparkles, tone: 'rose' },
  ];

  return (
    <div className="space-y-7">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ title, value, note, icon: Icon, tone }) => (
          <div key={title} className="rounded-3xl border border-rose-100 bg-white p-5 shadow-sm shadow-rose-900/[0.03]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink/55">{title}</span>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                tone === 'gold' ? 'bg-amber-50 text-[#a7833d]' : tone === 'olive' ? 'bg-olive-100 text-olive-700' : 'bg-rose-50 text-rose-600'
              }`}><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-5 font-display text-3xl">{value}</p>
            <p className="mt-1 text-xs text-ink/45">{note}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-rose-100 bg-white p-6 shadow-sm shadow-rose-900/[0.03]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow text-rose-600">Inventory watch</p>
              <h2 className="mt-1 font-display text-2xl">Low stock</h2>
            </div>
            <button type="button" onClick={onManageInventory} className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800">
              Manage stock <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {lowStock.length ? (
            <div className="mt-5 divide-y divide-rose-50">
              {lowStock.slice(0, 5).map(({ item }) => (
                <div key={item.id} className="flex items-center gap-3 py-3">
                  <img src={item.image} alt="" className="h-12 w-10 rounded-lg bg-cream-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-ink/45">{item.category}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${item.stock === 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                    {item.stock === 0 ? 'Out of stock' : `${item.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-cream-100/70 p-5 text-sm text-ink/55">
              No tracked products are currently at or below 5 units. New inventory can be set while editing a product.
            </div>
          )}
        </section>
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4d3430] via-[#76534c] to-[#a77b54] p-6 text-cream-50 shadow-lg shadow-rose-950/10">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 top-0 h-32 w-32 rounded-full border border-white/10" />
          <CircleDollarSign className="h-7 w-7 text-[#ead39f]" />
          <p className="mt-7 text-xs uppercase tracking-[0.2em] text-cream-100/65">One connected storefront</p>
          <h2 className="mt-2 max-w-sm font-display text-3xl">Manage the details that make the experience yours.</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream-100/70">Product variants, stock counts, nutrition plans and healing options are managed from one place.</p>
          <button type="button" onClick={onManageInventory} className="mt-6 inline-flex items-center gap-2 rounded-full bg-cream-50 px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-white">
            Open fashion inventory <ArrowUpRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    </div>
  );
}

function ListToolbar({ search, onSearch, placeholder }: { search: string; onSearch: (value: string) => void; placeholder: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rose-100 px-5 py-4">
      <p className="text-sm text-ink/55">Catalog records</p>
      <label className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
        <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={placeholder} className="h-10 w-full rounded-full border border-rose-100 bg-cream-50 pl-10 pr-4 text-sm outline-none transition focus:border-rose-300 focus:ring-2 focus:ring-rose-200/50" />
      </label>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-medium ${
      active ? 'bg-emerald-50 text-emerald-700' : 'bg-ink/5 text-ink/45'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-ink/30'}`} />
      {active ? 'Active' : 'Hidden'}
    </span>
  );
}

function RowActions({
  active,
  disabled,
  onEdit,
  onRemove,
  onRestore,
}: {
  active: boolean;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  return (
    <div className="flex justify-end gap-1">
      <button type="button" onClick={onEdit} disabled={disabled} aria-label="Edit catalog item" title="Edit" className="flex h-9 w-9 items-center justify-center rounded-full text-ink/50 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30">
        <Pencil className="h-4 w-4" />
      </button>
      {active ? (
        <button type="button" onClick={onRemove} disabled={disabled} aria-label="Remove from storefront" title="Remove from storefront" className="flex h-9 w-9 items-center justify-center rounded-full text-ink/50 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30">
          <Trash2 className="h-4 w-4" />
        </button>
      ) : (
        <button type="button" onClick={onRestore} disabled={disabled} aria-label="Restore to storefront" title="Restore" className="flex h-9 w-9 items-center justify-center rounded-full text-ink/50 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-30">
          <Undo2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function ProductRow({
  entry,
  disabled,
  onEdit,
  onRemove,
  onRestore,
}: {
  entry: ManagedCatalogItem<Product>;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const { item } = entry;
  const colors = item.colors.map((hex) => getFashionColorName(hex, item));
  return (
    <tr className="transition hover:bg-cream-50/75">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <img src={item.image} alt="" className="h-14 w-11 rounded-xl bg-cream-100 object-cover" />
          <div className="min-w-0">
            <p className="max-w-56 truncate font-medium">{item.name}</p>
            <p className="mt-1 text-xs text-ink/45">{item.category} · {item.collection}</p>
          </div>
        </div>
      </td>
      <td className="max-w-52 px-5 py-4">
        <p className="text-xs text-ink/65">{item.sizes.join(', ')}</p>
        <p className="mt-1 truncate text-xs text-ink/40">{colors.join(', ')}</p>
      </td>
      <td className="px-5 py-4">
        <p className="font-medium">{price(item.price)}</p>
        <p className="text-xs text-ink/40 line-through">{price(item.mrp)}</p>
      </td>
      <td className="px-5 py-4">
        {item.stock === undefined ? <span className="text-xs text-ink/40">Not tracked</span> : (
          <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${item.stock <= 5 ? 'text-rose-700' : 'text-ink/75'}`}>
            <Package className="h-4 w-4" /> {item.stock}
          </span>
        )}
      </td>
      <td className="px-5 py-4"><StatusBadge active={entry.isActive} /></td>
      <td className="px-5 py-4">
        <RowActions active={entry.isActive} disabled={disabled} onEdit={onEdit} onRemove={onRemove} onRestore={onRestore} />
      </td>
    </tr>
  );
}

function HealthRow({
  entry,
  disabled,
  onEdit,
  onRemove,
  onRestore,
}: {
  entry: ManagedCatalogItem<HealthPackage>;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const { item } = entry;
  return (
    <tr className="transition hover:bg-cream-50/75">
      <td className="px-5 py-4">
        <p className="font-medium">{item.name}</p>
        {item.popular && <span className="mt-1 inline-flex items-center gap-1 text-[0.68rem] text-rose-600"><Check className="h-3 w-3" /> Popular</span>}
      </td>
      <td className="px-5 py-4 text-ink/65">{item.duration}</td>
      <td className="px-5 py-4"><p className="font-medium">{price(item.price)}</p><p className="text-xs text-ink/40 line-through">{price(item.originalPrice)}</p></td>
      <td className="px-5 py-4 text-ink/55">{item.features.length} included</td>
      <td className="px-5 py-4"><StatusBadge active={entry.isActive} /></td>
      <td className="px-5 py-4"><RowActions active={entry.isActive} disabled={disabled} onEdit={onEdit} onRemove={onRemove} onRestore={onRestore} /></td>
    </tr>
  );
}

function HealingRow({
  entry,
  disabled,
  onEdit,
  onRemove,
  onRestore,
}: {
  entry: ManagedCatalogItem<HealingService>;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  const { item } = entry;
  const offerings = getHealingOfferings(item);
  const startingPrice = Math.min(...offerings.map((offering) => offering.price));
  return (
    <tr className="transition hover:bg-cream-50/75">
      <td className="px-5 py-4">
        <p className="font-medium">{item.name}</p>
        <p className="mt-1 max-w-48 truncate text-xs text-ink/45">{item.tagline}</p>
      </td>
      <td className="px-5 py-4 text-ink/65">{item.duration}</td>
      <td className="px-5 py-4 text-ink/65">
        <p>{offerings.length} options</p>
        {isTarotService(item) && (
          <button
            type="button"
            onClick={onEdit}
            disabled={disabled}
            className="mt-1 text-left text-xs font-medium text-rose-700 underline decoration-rose-200 underline-offset-2 transition hover:decoration-rose-500 disabled:opacity-40"
          >
            Manage {getTarotReadingTopics(item).length} focus choices
          </button>
        )}
      </td>
      <td className="px-5 py-4 font-medium">{Number.isFinite(startingPrice) ? price(startingPrice) : price(item.price)}</td>
      <td className="px-5 py-4"><StatusBadge active={entry.isActive} /></td>
      <td className="px-5 py-4"><RowActions active={entry.isActive} disabled={disabled} onEdit={onEdit} onRemove={onRemove} onRestore={onRestore} /></td>
    </tr>
  );
}

function EmptyList({ message }: { message: string }) {
  return <div className="px-5 py-14 text-center text-sm text-ink/45">{message}</div>;
}

export default function AdminDashboard() {
  return <AdminDashboardContent />;
}
