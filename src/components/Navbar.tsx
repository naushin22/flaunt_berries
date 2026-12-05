import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarDays, ChevronRight, CircleHelp, ClipboardList, Heart, LogOut, Menu, Settings2, ShoppingBag, UserRound, Wallet } from 'lucide-react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useFashionStore } from '@/contexts/FashionStoreContext';
import { isAdminEmail } from '@/lib/adminAccess';
import Logo from './Logo';
import toast from 'react-hot-toast';

const links = [
  { label: 'Home', to: '/' },
  { label: 'Fashion', to: '/fashion' },
  { label: 'Health', to: '/health' },
  { label: 'Aatmic Healing', to: '/healing' },
  { label: 'Journal', to: '/blog' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

const isActiveLink = (pathname: string, to: string) =>
  to === '/'
    ? pathname === '/'
    : pathname === to || pathname.startsWith(`${to}/`);

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();
  const { cartCount } = useFashionStore();
  const isFashionPage = location.pathname.startsWith('/fashion');
  const profileName = [user?.user_metadata.first_name, user?.user_metadata.last_name]
    .filter((name): name is string => typeof name === 'string' && name.length > 0)
    .join(' ') ||
    (typeof user?.user_metadata.full_name === 'string' ? user.user_metadata.full_name : '') ||
    (typeof user?.user_metadata.name === 'string' ? user.user_metadata.name : '') ||
    user?.email ||
    'Your account';

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign out.');
    }
  };

  const openWishlist = () => {
    const destination = '/fashion/wishlist';
    if (isAuthenticated) {
      navigate(destination);
      return;
    }

    toast.error('Sign in to view and manage your wishlist');
    navigate(`/login?returnTo=${encodeURIComponent(destination)}`);
  };

  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 40);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      className={`fixed inset-x-0 top-0 z-50 py-3 transition-all duration-300 lg:py-4 ${
        scrolled
          ? isFashionPage
            ? 'border-b border-white/10 bg-[#100e0b]/65 shadow-lg shadow-black/10 backdrop-blur-xl'
            : 'border-b border-white/50 bg-cream-50/75 shadow-md shadow-rose-900/5 backdrop-blur-xl'
          : 'bg-transparent'
      }`}
    >
      <nav
        className="container-lux flex items-center justify-between gap-4 px-4 md:px-8 xl:px-12"
        aria-label="Main navigation"
      >
        <button onClick={() => navigate('/')} className="shrink-0" aria-label="Home">
          <Logo animated={false} light={isFashionPage} />
        </button>

        <div className="hidden items-center justify-end gap-x-4 lg:flex xl:gap-x-8">
          {links.map((link) => {
            const active = isActiveLink(location.pathname, link.to);

            return (
              <button
                key={link.to}
                onClick={() => navigate(link.to)}
                aria-current={active ? 'page' : undefined}
                className={`link-underline whitespace-nowrap text-xs font-medium tracking-wide transition-colors xl:text-sm ${
                  active
                    ? isFashionPage
                      ? 'text-[#d7b56f]'
                      : 'text-rose-500'
                    : isFashionPage
                      ? 'text-cream-100/90 hover:text-white'
                      : 'text-ink/75 hover:text-ink'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {isFashionPage && (
            <button
              onClick={openWishlist}
              className={`hidden h-10 w-10 items-center justify-center transition-colors sm:flex ${
                isFashionPage ? 'text-cream-100/90 hover:text-rose-400' : 'text-ink/75 hover:text-rose-500'
              }`}
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
            </button>
          )}
          <button
            onClick={() => navigate('/fashion/checkout')}
            className={`relative hidden h-10 w-10 items-center justify-center transition-colors sm:flex ${
              isFashionPage ? 'text-cream-100/90 hover:text-rose-400' : 'text-ink/75 hover:text-rose-500'
            }`}
            aria-label={`Cart (${cartCount} items)`}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[0.6rem] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </button>

          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open account menu"
                  className={`flex h-10 w-10 items-center justify-center transition-colors ${
                    isFashionPage
                      ? 'text-cream-100/90 hover:text-rose-400'
                      : 'text-ink/75 hover:text-rose-500'
                  }`}
                >
                  <UserRound className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-1rem)] rounded-2xl border-rose-100 bg-cream-50 p-2 text-ink shadow-xl shadow-rose-900/10">
                <DropdownMenuItem onSelect={() => navigate('/profile')} className="flex cursor-pointer items-center gap-3 rounded-xl bg-cream-100 px-3 py-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-[#b5755f] text-white">
                    <UserRound className="h-6 w-6" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{profileName}</span>
                    <span className="block truncate text-xs font-normal text-ink/55">{user.email}</span>
                  </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-2 bg-rose-100" />
                <DropdownMenuItem onSelect={() => navigate('/profile?section=orders')} className="cursor-pointer gap-3 rounded-xl px-3 py-3 text-sm text-ink/75 focus:bg-cream-100">
                  <ClipboardList className="h-4 w-4 text-rose-600" /> My Orders
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/profile?section=bookings')} className="cursor-pointer gap-3 rounded-xl px-3 py-3 text-sm text-ink/75 focus:bg-cream-100">
                  <CalendarDays className="h-4 w-4 text-rose-600" /> Bookings
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/profile?section=wallet')} className="cursor-pointer gap-3 rounded-xl px-3 py-3 text-sm text-ink/75 focus:bg-cream-100">
                  <Wallet className="h-4 w-4 text-rose-600" /> Wallet
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/profile?section=help')} className="cursor-pointer gap-3 rounded-xl px-3 py-3 text-sm text-ink/75 focus:bg-cream-100">
                  <CircleHelp className="h-4 w-4 text-rose-600" /> Help Center
                </DropdownMenuItem>
                {isAdminEmail(user.email) && (
                  <DropdownMenuItem onSelect={() => navigate('/admin')} className="cursor-pointer gap-3 rounded-xl px-3 py-3 text-sm text-ink/75 focus:bg-cream-100">
                    <Settings2 className="h-4 w-4 text-rose-600" /> Admin workspace
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="my-2 bg-rose-100" />
                <DropdownMenuItem onSelect={() => void handleSignOut()} className="cursor-pointer gap-3 rounded-xl px-3 py-3 text-sm text-red-600 focus:bg-red-50 focus:text-red-600">
                  <LogOut className="h-4 w-4" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className={`flex h-10 w-10 items-center justify-center transition-colors ${
                isFashionPage
                  ? 'text-cream-100/90 hover:text-rose-400'
                  : 'text-ink/75 hover:text-rose-500'
              }`}
              aria-label="Sign in"
            >
              <UserRound className="h-5 w-5" />
            </button>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open navigation menu"
                className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors lg:hidden ${
                  isFashionPage
                    ? 'border-[#d7b56f]/30 bg-white/5 text-cream-100 hover:bg-white/10'
                    : 'border-rose-200/80 bg-white/70 text-ink hover:bg-white'
                }`}
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="top"
              overlayClassName="bg-ink/35 backdrop-blur-sm"
              className={`top-[4.75rem] max-h-[calc(100dvh-4.75rem)] overflow-y-auto overscroll-contain rounded-b-3xl border-x-0 p-5 shadow-2xl lg:hidden ${
                isFashionPage
                  ? 'border-[#d7b56f]/20 bg-[#181510] text-cream-100'
                  : 'border-rose-100 bg-[#fffaf6] text-ink'
              }`}
            >
              <SheetHeader className="mb-4 pr-8 text-left">
                <SheetTitle className={isFashionPage ? 'text-cream-100' : 'text-ink'}>
                  Explore Flaunt Berries
                </SheetTitle>
                <SheetDescription className={isFashionPage ? 'text-cream-100/60' : 'text-ink/55'}>
                  Fashion, health and healing — all under one roof.
                </SheetDescription>
              </SheetHeader>
              <div className="grid gap-1">
                {links.map((link) => {
                  const active = isActiveLink(location.pathname, link.to);

                  return (
                    <SheetClose asChild key={link.to}>
                      <button
                        type="button"
                        onClick={() => navigate(link.to)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-12 w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                          active
                            ? isFashionPage
                              ? 'bg-[#d7b56f]/15 text-[#f1d18b]'
                              : 'bg-rose-100/70 text-rose-800'
                            : isFashionPage
                              ? 'text-cream-100/85 hover:bg-white/5'
                              : 'text-ink/75 hover:bg-rose-50'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ChevronRight className="h-4 w-4 opacity-50" />
                      </button>
                    </SheetClose>
                  );
                })}
                {isAdminEmail(user?.email) && (
                  <SheetClose asChild>
                    <button
                      type="button"
                      onClick={() => navigate('/admin')}
                      className={`flex min-h-12 w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium ${
                        isFashionPage ? 'text-cream-100/85 hover:bg-white/5' : 'text-ink/75 hover:bg-rose-50'
                      }`}
                    >
                      <span className="flex items-center gap-3"><Settings2 className="h-4 w-4" /> Admin workspace</span>
                      <ChevronRight className="h-4 w-4 opacity-50" />
                    </button>
                  </SheetClose>
                )}
                <SheetClose asChild>
                  <button
                    type="button"
                    onClick={openWishlist}
                    className={`flex min-h-12 w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                      isFashionPage ? 'text-cream-100/85 hover:bg-white/5' : 'text-ink/75 hover:bg-rose-50'
                    }`}
                  >
                    <span className="flex items-center gap-3"><Heart className="h-4 w-4" /> My Wishlist</span>
                    <ChevronRight className="h-4 w-4 opacity-50" />
                  </button>
                </SheetClose>
                <SheetClose asChild>
                  <button
                    type="button"
                    onClick={() => navigate('/fashion/checkout')}
                    className={`flex min-h-12 w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                      isFashionPage ? 'text-cream-100/85 hover:bg-white/5' : 'text-ink/75 hover:bg-rose-50'
                    }`}
                  >
                    <span className="flex items-center gap-3"><ShoppingBag className="h-4 w-4" /> Cart ({cartCount})</span>
                    <ChevronRight className="h-4 w-4 opacity-50" />
                  </button>
                </SheetClose>
                {isAuthenticated && user && (
                  <SheetClose asChild>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="flex min-h-12 w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                    >
                      <span className="flex items-center gap-3"><LogOut className="h-4 w-4" /> Log Out</span>
                      <ChevronRight className="h-4 w-4 opacity-50" />
                    </button>
                  </SheetClose>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </motion.header>
  );
}
