import { createContext, useContext, useEffect, type ReactNode, useState } from 'react';
import { useCatalog } from '@/contexts/CatalogContext';

export type FashionCartItem = {
  key: string;
  productId: string;
  size: string;
  color: string;
  quantity: number;
};

type FashionStoreContextValue = {
  cartItems: FashionCartItem[];
  wishlistIds: string[];
  cartCount: number;
  addToCart: (item: Omit<FashionCartItem, 'key'>) => boolean;
  removeFromCart: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => boolean;
};

const CART_STORAGE_KEY = 'flaunt-berries-fashion-cart';
const WISHLIST_STORAGE_KEY = 'flaunt-berries-fashion-wishlist';
const FashionStoreContext = createContext<FashionStoreContextValue | null>(null);

function isCartItem(value: unknown): value is FashionCartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.key === 'string' &&
    typeof item.productId === 'string' &&
    typeof item.size === 'string' &&
    typeof item.color === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  );
}

function readStorage<T>(key: string, isValid: (value: unknown) => value is T): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new Error('Stored fashion data must be an array.');
    return parsed.filter(isValid);
  } catch (error) {
    console.error(`Could not read ${key} from local storage.`, error);
    return [];
  }
}

function isWishlistId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

export function FashionStoreProvider({ children }: { children: ReactNode }) {
  const { fashionProducts } = useCatalog();
  const [cartItems, setCartItems] = useState<FashionCartItem[]>(() => readStorage(CART_STORAGE_KEY, isCartItem));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => readStorage(WISHLIST_STORAGE_KEY, isWishlistId));

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (error) {
      console.error('Could not save the fashion cart to local storage.', error);
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch (error) {
      console.error('Could not save the fashion wishlist to local storage.', error);
    }
  }, [wishlistIds]);

  const addToCart = ({ productId, size, color, quantity }: Omit<FashionCartItem, 'key'>) => {
    const product = fashionProducts.find((item) => item.id === productId);
    if (!product) return false;
    const key = `${productId}:${size}:${color}`;
    const existing = cartItems.find((item) => item.key === key);
    if (product.stock !== undefined && (existing?.quantity ?? 0) + quantity > product.stock) return false;
    setCartItems((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) => (
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item
        ));
      }
      return [...current, { key, productId, size, color, quantity }];
    });
    return true;
  };

  const removeFromCart = (key: string) => {
    setCartItems((current) => current.filter((item) => item.key !== key));
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setCartItems((current) => current.map((item) => (
      item.key === key ? { ...item, quantity } : item
    )));
  };

  const toggleWishlist = (productId: string) => {
    const isWishlisted = wishlistIds.includes(productId);
    setWishlistIds(isWishlisted
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId]);
    return !isWishlisted;
  };

  return (
    <FashionStoreContext.Provider
      value={{
        cartItems,
        wishlistIds,
        cartCount: cartItems.reduce((total, item) => total + item.quantity, 0),
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart: () => setCartItems([]),
        toggleWishlist,
      }}
    >
      {children}
    </FashionStoreContext.Provider>
  );
}

export function useFashionStore() {
  const context = useContext(FashionStoreContext);
  if (!context) throw new Error('useFashionStore must be used within FashionStoreProvider');
  return context;
}
