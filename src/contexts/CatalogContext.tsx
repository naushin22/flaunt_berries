import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fashionProducts as defaultFashionProducts, type Product } from '@/data/fashion';
import { healingServices as defaultHealingServices, legacyHealingServiceIds, type HealingService } from '@/data/healing';
import { healthPackages as defaultHealthPackages, type Package } from '@/data/health';
import { catalogSlug, parseCatalogItem, parseCatalogRows, type CatalogRow } from '@/lib/catalog';
import { requireSupabase, supabase } from '@/lib/supabase';

export type ManagedCatalogItem<T> = {
  item: T;
  isActive: boolean;
};

type CatalogContextValue = {
  fashionProducts: Product[];
  healthPackages: Package[];
  healingServices: HealingService[];
  managedFashionProducts: ManagedCatalogItem<Product>[];
  managedHealthPackages: ManagedCatalogItem<Package>[];
  managedHealingServices: ManagedCatalogItem<HealingService>[];
  isCatalogLoading: boolean;
  isCatalogReady: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
  saveFashionProduct: (item: Product, isActive: boolean) => Promise<void>;
  saveHealthPackage: (item: Package, isActive: boolean) => Promise<void>;
  saveHealingService: (item: HealingService, isActive: boolean) => Promise<void>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

function mergeItems<T extends { id: string }>(
  defaults: T[],
  records: Array<{ id: string; data: T; is_active: boolean }>,
): ManagedCatalogItem<T>[] {
  const recordById = new Map(records.map((record) => [record.id, record]));
  const defaultIds = new Set(defaults.map((item) => item.id));
  const merged = defaults.map((item) => {
    const record = recordById.get(item.id);
    return record
      ? { item: record.data, isActive: record.is_active }
      : { item, isActive: true };
  });

  records.forEach((record) => {
    if (!defaultIds.has(record.id)) merged.push({ item: record.data, isActive: record.is_active });
  });

  return merged;
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(Boolean(supabase));
  const [catalogError, setCatalogError] = useState<string | null>(() => (
    supabase ? null : 'Supabase is not configured. Catalog changes cannot be saved.'
  ));

  const refreshCatalog = useCallback(async () => {
    if (!supabase) {
      setIsCatalogLoading(false);
      setCatalogError('Supabase is not configured. Catalog changes cannot be saved.');
      return;
    }

    setIsCatalogLoading(true);
    setCatalogError(null);
    try {
      const { data, error } = await supabase
        .from('catalog_entries')
        .select('section,id,data,is_active');
      if (error) throw error;
      setRows(parseCatalogRows(data));
    } catch (error) {
      setCatalogError(error instanceof Error ? error.message : 'Catalog could not be loaded.');
      throw error;
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    void refreshCatalog().catch((error) => {
      console.error('Could not load the shared catalog.', error);
    });
  }, [refreshCatalog]);

  const managedFashionProducts = useMemo(
    () => mergeItems(defaultFashionProducts, rows.filter((row) => row.section === 'fashion')),
    [rows],
  );
  const managedHealthPackages = useMemo(
    () => mergeItems(defaultHealthPackages, rows.filter((row) => row.section === 'health')),
    [rows],
  );
  const managedHealingServices = useMemo(
    () => mergeItems(
      defaultHealingServices,
      rows.filter((row): row is Extract<CatalogRow, { section: 'healing' }> => (
        row.section === 'healing' && !legacyHealingServiceIds.includes(row.id)
      )),
    ),
    [rows],
  );

  const saveItem = useCallback(async (
    section: 'fashion' | 'health' | 'healing',
    item: Product | Package | HealingService,
    isActive: boolean,
  ) => {
    const client = requireSupabase();
    const validatedItem = parseCatalogItem(section, item);
    if (validatedItem.id !== item.id) throw new Error('Catalog item IDs cannot be changed while saving.');
    const { error } = await client.from('catalog_entries').upsert({
      section,
      id: item.id,
      slug: catalogSlug(item.name),
      data: validatedItem,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'section,id' });
    if (error) throw error;
    await refreshCatalog();
  }, [refreshCatalog]);

  const value = useMemo<CatalogContextValue>(() => ({
    managedFashionProducts,
    managedHealthPackages,
    managedHealingServices,
    fashionProducts: managedFashionProducts.filter(({ isActive }) => isActive).map(({ item }) => item),
    healthPackages: managedHealthPackages.filter(({ isActive }) => isActive).map(({ item }) => item),
    healingServices: managedHealingServices.filter(({ isActive }) => isActive).map(({ item }) => item),
    isCatalogLoading,
    isCatalogReady: Boolean(supabase) && !isCatalogLoading && !catalogError,
    catalogError,
    refreshCatalog,
    saveFashionProduct: (item, isActive) => saveItem('fashion', item, isActive),
    saveHealthPackage: (item, isActive) => saveItem('health', item, isActive),
    saveHealingService: (item, isActive) => saveItem('healing', item, isActive),
  }), [
    catalogError,
    isCatalogLoading,
    managedFashionProducts,
    managedHealthPackages,
    managedHealingServices,
    refreshCatalog,
    saveItem,
  ]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog must be used within CatalogProvider');
  return context;
}
