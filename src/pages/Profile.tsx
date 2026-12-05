import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleHelp,
  ClipboardList,
  LoaderCircle,
  LogOut,
  MessageCircle,
  RotateCcw,
  Settings2,
  UserRound,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { requireSupabase } from '@/lib/supabase';
import { getFashionOrders, type FashionOrder } from '@/lib/fashionOrders';
import { createWhatsAppUrl } from '@/lib/bookingLinks';
import { isAdminEmail } from '@/lib/adminAccess';

const sections = [
  { id: 'account', label: 'My Profile', icon: UserRound },
  { id: 'orders', label: 'My Orders', icon: ClipboardList },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'help', label: 'Help Center', icon: CircleHelp },
];

const readMetadata = (value: unknown) => typeof value === 'string' ? value : '';

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSection = sections.some((section) => section.id === searchParams.get('section'))
    ? searchParams.get('section')!
    : 'account';
  const fullName = readMetadata(user?.user_metadata.full_name) || readMetadata(user?.user_metadata.name);
  const nameParts = fullName.split(' ');
  const [firstName, setFirstName] = useState(readMetadata(user?.user_metadata.first_name) || nameParts[0] || '');
  const [lastName, setLastName] = useState(readMetadata(user?.user_metadata.last_name) || nameParts.slice(1).join(' '));
  const [phone, setPhone] = useState(readMetadata(user?.user_metadata.phone));
  const [isSaving, setIsSaving] = useState(false);
  const [orders, setOrders] = useState<FashionOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnType, setReturnType] = useState<'return' | 'exchange'>('return');
  const [returnReason, setReturnReason] = useState('');

  useEffect(() => {
    const updatedFullName = readMetadata(user?.user_metadata.full_name) || readMetadata(user?.user_metadata.name);
    const updatedNameParts = updatedFullName.split(' ');
    setFirstName(readMetadata(user?.user_metadata.first_name) || updatedNameParts[0] || '');
    setLastName(readMetadata(user?.user_metadata.last_name) || updatedNameParts.slice(1).join(' '));
    setPhone(readMetadata(user?.user_metadata.phone));
  }, [user]);

  useEffect(() => {
    if (selectedSection !== 'orders' || !user) return;

    let active = true;
    setIsLoadingOrders(true);
    setOrdersError('');
    void getFashionOrders(user.id)
      .then((userOrders) => {
        if (active) setOrders(userOrders);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setOrdersError(error instanceof Error ? error.message : 'Could not load your orders.');
      })
      .finally(() => {
        if (active) setIsLoadingOrders(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSection, user?.id]);

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const { error } = await requireSupabase().auth.updateUser({
        data: {
          ...user?.user_metadata,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim(),
        },
      });
      if (error) throw error;
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const openSection = (section: string) => {
    setSearchParams({ section });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign out.');
    }
  };

  const displayName = [firstName, lastName].filter(Boolean).join(' ') || user?.email || 'Your account';

  return (
    <main className="min-h-[75vh] bg-gradient-to-br from-cream-100 via-rose-50/50 to-olive-100/20 px-6 pb-20 pt-32">
      <div className="container-lux">
        <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Your account</p>
            <h1 className="font-display text-4xl text-ink md:text-5xl">
              Welcome, <span className="text-gold-gradient">{firstName || 'back'}</span>
            </h1>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-cream-50/80 px-4 py-3 shadow-sm shadow-rose-900/5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-[#b5755f] text-white">
              <UserRound className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
              <p className="truncate text-xs text-ink/55">{user?.email}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="h-fit rounded-2xl border border-rose-100/80 bg-cream-50/80 p-3 shadow-sm shadow-rose-900/5 backdrop-blur-sm">
            <nav aria-label="Profile sections" className="space-y-1">
              {sections.map((section) => {
                const Icon = section.icon;
                const active = selectedSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => openSection(section.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm transition-colors ${
                      active ? 'bg-rose-500/10 font-medium text-rose-700' : 'text-ink/70 hover:bg-rose-50/70'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-rose-600' : 'text-[#b5755f]'}`} />
                    {section.label}
                  </button>
                );
              })}
              {isAdminEmail(user?.email) && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm text-ink/70 transition-colors hover:bg-rose-50/70"
                >
                  <Settings2 className="h-4 w-4 text-[#b5755f]" />
                  Admin
                </button>
              )}
              <div className="my-2 border-t border-rose-100" />
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </button>
            </nav>
          </aside>

          <section className="min-h-[360px] rounded-2xl border border-rose-100/80 bg-cream-50/90 p-6 shadow-sm shadow-rose-900/5 backdrop-blur-sm sm:p-8">
            {selectedSection === 'account' && (
              <>
                <div className="mb-7">
                  <p className="eyebrow">Personal details</p>
                  <h2 className="font-display text-2xl text-ink">Profile information</h2>
                </div>
                <form onSubmit={saveProfile} className="max-w-2xl space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-2 text-sm font-medium text-ink">
                      First name
                      <input required value={firstName} onChange={(event) => setFirstName(event.target.value)} className="h-11 w-full rounded-xl border border-rose-200/70 bg-white/80 px-4 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10" />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-ink">
                      Last name
                      <input required value={lastName} onChange={(event) => setLastName(event.target.value)} className="h-11 w-full rounded-xl border border-rose-200/70 bg-white/80 px-4 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10" />
                    </label>
                  </div>
                  <label className="block space-y-2 text-sm font-medium text-ink">
                    Email address
                    <input readOnly value={user?.email ?? ''} className="h-11 w-full rounded-xl border border-rose-100 bg-rose-50/60 px-4 text-sm text-ink/60" />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-ink">
                    Phone number
                    <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="h-11 w-full rounded-xl border border-rose-200/70 bg-white/80 px-4 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10" />
                  </label>
                  <button disabled={isSaving} className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-rose-600 px-6 text-sm font-medium text-white shadow-md shadow-rose-900/10 transition-all hover:from-rose-600 hover:to-rose-700 disabled:opacity-50">
                    {isSaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Save changes
                  </button>
                </form>
              </>
            )}

            {selectedSection === 'orders' && (
              <div>
                <div className="mb-6">
                  <p className="eyebrow">Fashion</p>
                  <h2 className="font-display text-2xl text-ink">Your orders</h2>
                </div>
                {isLoadingOrders && (
                  <div className="flex items-center gap-2 py-8 text-sm text-ink/60">
                    <LoaderCircle className="h-4 w-4 animate-spin" /> Loading your orders…
                  </div>
                )}
                {ordersError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{ordersError}</p>}
                {!isLoadingOrders && !ordersError && orders.length === 0 && (
                  <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                    <ClipboardList className="h-10 w-10 text-rose-600" />
                    <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/60">Your fashion orders and their confirmation status will appear here.</p>
                    <Link to="/fashion" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-rose-600 hover:underline">
                      Explore the fashion studio <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
                <div className="space-y-4">
                  {orders.map((order) => {
                    const statusLabel = order.status.replace('_', ' ');
                    const statusClass = order.status === 'confirmed'
                      ? 'bg-green-100 text-green-800'
                      : order.status === 'cancelled'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800';

                    return (
                      <article key={order.id} className="rounded-2xl border border-rose-100 bg-white/80 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-ink">{order.request_reference}</p>
                            <p className="mt-1 text-xs text-ink/55">
                              Requested {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusClass}`}>{statusLabel}</span>
                        </div>
                        <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
                          {order.items.map((item, index) => (
                            <div key={`${order.id}-${index}`} className="flex flex-wrap justify-between gap-2 text-ink/70">
                              <span>{item.name} · {item.size} · {item.color} × {item.quantity}</span>
                              <span>₹{item.lineTotal.toLocaleString('en-IN')}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-ink/10 pt-4 text-sm">
                          <span className="text-ink/55">Ship to {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.pincode}</span>
                          <span className="font-semibold text-ink">Total ₹{order.total.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="mt-4 border-t border-ink/10 pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              setReturnOrderId(returnOrderId === order.id ? null : order.id);
                              setReturnType('return');
                              setReturnReason('');
                            }}
                            aria-expanded={returnOrderId === order.id}
                            className="inline-flex items-center gap-2 rounded-full border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50"
                          >
                            <RotateCcw className="h-4 w-4" /> Request a return or exchange
                          </button>
                          {returnOrderId === order.id && (
                            <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr]">
                              <label className="space-y-2 text-sm font-medium text-ink">
                                Request type
                                <select
                                  value={returnType}
                                  onChange={(event) => setReturnType(event.target.value === 'exchange' ? 'exchange' : 'return')}
                                  className="h-11 w-full rounded-xl border border-rose-200/70 bg-white px-3 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10"
                                >
                                  <option value="return">Return</option>
                                  <option value="exchange">Exchange</option>
                                </select>
                              </label>
                              <label className="space-y-2 text-sm font-medium text-ink">
                                Reason
                                <textarea
                                  required
                                  rows={2}
                                  value={returnReason}
                                  onChange={(event) => setReturnReason(event.target.value)}
                                  placeholder="Which item and what would you like help with?"
                                  className="w-full rounded-xl border border-rose-200/70 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10"
                                />
                              </label>
                              <p className="text-xs leading-relaxed text-ink/55 sm:col-span-2">
                                Return eligibility depends on the item and delivery date. The team will confirm next steps in WhatsApp.
                              </p>
                              <a
                                href={createWhatsAppUrl([
                                  `Hello, I would like to request a ${returnType} for my Flaunt Berries Fashion order.`,
                                  `Order reference: ${order.request_reference}`,
                                  `Items: ${order.items.map((item) => `${item.name} · Size ${item.size} · ${item.color} × ${item.quantity}`).join('; ')}`,
                                  `Reason: ${returnReason.trim()}`,
                                  'Please let me know the next steps and eligibility.',
                                ].join('\n'))}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-disabled={!returnReason.trim()}
                                onClick={(event) => {
                                  if (!returnReason.trim()) event.preventDefault();
                                }}
                                className={`inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white sm:col-span-2 ${
                                  returnReason.trim() ? 'bg-[#25D366] hover:bg-[#1fb95a]' : 'cursor-not-allowed bg-[#25D366]/50'
                                }`}
                              >
                                <MessageCircle className="h-4 w-4" /> Continue in WhatsApp
                              </a>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSection === 'bookings' && (
              <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                <CalendarDays className="h-10 w-10 text-rose-600" />
                <h2 className="mt-4 font-display text-2xl text-ink">Your bookings</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/60">
                  Your health and healing appointments will appear here once they are connected to your account.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link to="/health/book" className="rounded-full bg-rose-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-600">Book a consultation</Link>
                  <Link to="/healing/book" className="rounded-full border border-rose-500 px-5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-500 hover:text-white">Book a healing session</Link>
                </div>
              </div>
            )}

            {selectedSection === 'wallet' && (
              <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                <Wallet className="h-10 w-10 text-rose-600" />
                <h2 className="mt-4 font-display text-2xl text-ink">Wallet</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/60">
                  Your wallet balance and transactions will show here when wallet payments are available.
                </p>
              </div>
            )}

            {selectedSection === 'help' && (
              <div className="mx-auto flex min-h-[300px] max-w-lg flex-col items-center justify-center text-center">
                <CircleHelp className="h-10 w-10 text-rose-600" />
                <h2 className="mt-4 font-display text-2xl text-ink">How can we help?</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/60">
                  Find answers about orders, nutrition plans, healing sessions, and your account.
                </p>
                <div className="mt-5 flex gap-3">
                  <Link to="/faq" className="rounded-full bg-rose-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-600">Visit FAQ</Link>
                  <Link to="/contact" className="rounded-full border border-rose-500 px-5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-500 hover:text-white">Contact us</Link>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
