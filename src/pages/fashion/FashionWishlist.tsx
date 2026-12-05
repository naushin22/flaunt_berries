import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useFashionStore } from '@/contexts/FashionStoreContext';
import { useCatalog } from '@/contexts/CatalogContext';

export default function FashionWishlist() {
  const navigate = useNavigate();
  const { wishlistIds, toggleWishlist } = useFashionStore();
  const { fashionProducts } = useCatalog();
  const products = fashionProducts.filter((product) => wishlistIds.includes(product.id));

  const removeFromWishlist = (productId: string) => {
    toggleWishlist(productId);
  };

  return (
    <div className="min-h-screen bg-cream-100 pt-28">
      <section className="container-lux px-6 py-12 md:px-12 md:py-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-rose-600">Saved for later</p>
            <h1 className="mt-2 font-display text-4xl text-ink md:text-5xl">My Wishlist</h1>
          </div>
          <Link to="/fashion" className="inline-flex items-center gap-2 text-sm font-medium text-rose-600 hover:underline">
            <ShoppingBag className="h-4 w-4" />
            Continue shopping
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm">
            <Heart className="mx-auto h-10 w-10 text-rose-300" />
            <h2 className="mt-4 font-display text-2xl text-ink">Your wishlist is waiting</h2>
            <p className="mt-2 text-sm text-ink/60">Save pieces you love and they’ll be collected here.</p>
            <button
              onClick={() => navigate('/fashion')}
              className="mt-6 rounded-full bg-rose-500 px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-rose-600"
            >
              Explore fashion
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-7">
            {products.map((product) => (
              <article key={product.id} className="overflow-hidden rounded-2xl bg-white shadow-md shadow-rose-900/5">
                <button
                  type="button"
                  onClick={() => navigate(`/fashion/${product.id}`)}
                  className="block aspect-[4/5] w-full overflow-hidden"
                  aria-label={`View ${product.name}`}
                >
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                </button>
                <div className="p-4">
                  <p className="text-[0.65rem] uppercase tracking-[0.2em] text-rose-600">{product.collection}</p>
                  <h2 className="mt-1 font-display text-base text-ink">{product.name}</h2>
                  <p className="mt-2 font-display text-base font-semibold text-ink">₹{product.price.toLocaleString('en-IN')}</p>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => navigate(`/fashion/${product.id}`)}
                      className="flex-1 rounded-full bg-rose-500 py-2.5 text-xs font-medium text-white transition-colors hover:bg-rose-600"
                    >
                      View piece
                    </button>
                    <button
                      onClick={() => removeFromWishlist(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 text-ink/55 transition-colors hover:border-rose-300 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
