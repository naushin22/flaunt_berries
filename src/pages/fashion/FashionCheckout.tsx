import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, MessageCircle, Minus, PartyPopper, Plus, ShieldCheck, Trash2, Truck } from 'lucide-react';
import { getFashionColorName } from '@/data/fashion';
import { useFashionStore } from '@/contexts/FashionStoreContext';
import { useCatalog } from '@/contexts/CatalogContext';
import { createWhatsAppUrl } from '@/lib/bookingLinks';
import { useAuth } from '@/contexts/AuthContext';
import { createFashionOrder, type FashionOrderItem, type FashionShippingAddress } from '@/lib/fashionOrders';
import toast from 'react-hot-toast';

type PostalOffice = {
  Name: string;
  District: string;
  State: string;
};

type PostalLookupResult = {
  Status: string;
  PostOffice: PostalOffice[] | null;
};

export default function FashionCheckout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { fashionProducts } = useCatalog();
  const { cartItems, removeFromCart, updateQuantity, clearCart } = useFashionStore();
  const [step, setStep] = useState<'cart' | 'shipping' | 'whatsapp' | 'success'>('cart');
  const [placed, setPlaced] = useState(false);
  const [requestReference] = useState(() => `FB-${Date.now().toString(36).toUpperCase()}`);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [pincode, setPincode] = useState('');
  const [area, setArea] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincodeLookup, setPincodeLookup] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [whatsappOpened, setWhatsappOpened] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [saveOrderError, setSaveOrderError] = useState('');
  const [savedOrderId, setSavedOrderId] = useState('');

  useEffect(() => {
    if (pincode.length !== 6) return;

    const controller = new AbortController();
    const lookupPincode = async () => {
      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('PIN lookup request failed');

        const results = await response.json() as PostalLookupResult[];
        const postOffices = results[0]?.Status === 'Success' ? results[0].PostOffice : null;
        const firstOffice = postOffices?.find((office) => office.Name && office.District && office.State);
        if (!firstOffice || !postOffices) throw new Error('No matching post office found');

        setAreas([...new Set(postOffices.map((office) => office.Name).filter(Boolean))]);
        setArea(firstOffice.Name);
        setCity(firstOffice.District);
        setState(firstOffice.State);
        setPincodeLookup('success');
      } catch {
        if (controller.signal.aborted) return;

        setAreas([]);
        setArea('');
        setCity('');
        setState('');
        setPincodeLookup('error');
      }
    };

    void lookupPincode();
    return () => controller.abort();
  }, [pincode]);

  const handlePincodeChange = (value: string) => {
    const nextPincode = value.replace(/\D/g, '').slice(0, 6);
    setPincode(nextPincode);
    setAreas([]);
    setArea('');
    setCity('');
    setState('');
    setPincodeLookup(nextPincode.length === 6 ? 'loading' : 'idle');
  };

  const cart = cartItems.flatMap((item) => {
    const product = fashionProducts.find((entry) => entry.id === item.productId);
    return product ? [{ ...item, product }] : [];
  });
  const stockIssue = cart.find((item) => item.product.stock !== undefined && item.quantity > item.product.stock);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shipping = 0;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + shipping + tax;
  const orderMessage = cart.length > 0
    ? [
        'Hello, I would like to place a Flaunt Berries Fashion order and arrange payment through WhatsApp.',
        `Request reference: ${requestReference}`,
        'Items:',
        ...cart.map((item) => `- ${item.product.name} · Size ${item.size} · Color ${getFashionColorName(item.color, item.product)} · Qty ${item.quantity} · ₹${(item.product.price * item.quantity).toLocaleString('en-IN')}`),
        `Subtotal: ₹${subtotal.toLocaleString('en-IN')}`,
        `Shipping: ${shipping === 0 ? 'Free' : `₹${shipping}`}`,
        `Tax: ₹${tax.toLocaleString('en-IN')}`,
        `Total: ₹${total.toLocaleString('en-IN')}`,
        `Name: ${firstName.trim()} ${lastName.trim()}`.trim(),
        `Shipping address: ${address.trim()}, ${area.trim()}, ${city.trim()}, ${state.trim()} ${pincode}`,
        `Phone: ${phone.trim()}`,
        'Please confirm availability and share an official secure payment link or verified payment instructions here. I will complete payment using the method provided.',
      ].join('\n')
    : '';
  const continueToWhatsApp = () => {
    if (!firstName.trim() || !lastName.trim() || !address.trim() || !phone.trim() || pincode.length !== 6 || !area.trim() || !city.trim() || !state.trim()) {
      toast.error('Complete your name, phone and full shipping address before continuing');
      return;
    }
    if (stockIssue) {
      toast.error(`${stockIssue.product.name} has only ${stockIssue.product.stock} available`);
      return;
    }
    setWhatsappOpened(false);
    setRequestSent(false);
    setStep('whatsapp');
  };

  const saveOrderRequest = async () => {
    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent('/fashion/checkout')}`);
      return;
    }
    if (!cart.length) {
      toast.error('Your cart is empty.');
      return;
    }
    if (stockIssue) {
      toast.error(`${stockIssue.product.name} has only ${stockIssue.product.stock} available`);
      return;
    }

    setIsSavingOrder(true);
    setSaveOrderError('');
    const items: FashionOrderItem[] = cart.map((item) => ({
      productId: item.product.id,
      name: item.product.name,
      collection: item.product.collection,
      size: item.size,
      color: getFashionColorName(item.color, item.product),
      quantity: item.quantity,
      unitPrice: item.product.price,
      lineTotal: item.product.price * item.quantity,
    }));
    const shippingAddress: FashionShippingAddress = {
      fullName: `${firstName.trim()} ${lastName.trim()}`,
      address: address.trim(),
      area: area.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode,
      phone: phone.trim(),
    };

    try {
      const orderId = await createFashionOrder({
        user_id: user.id,
        request_reference: requestReference,
        items,
        shipping_address: shippingAddress,
        subtotal,
        shipping,
        tax,
        total,
        status: 'awaiting_confirmation',
      });
      setSavedOrderId(orderId);
      setRequestSent(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save your order to your account.';
      setSaveOrderError(message);
      toast.error('Your order could not be saved. Please try again.');
    } finally {
      setIsSavingOrder(false);
    }
  };

  const confirmWhatsAppOrderSent = () => {
    if (user) {
      void saveOrderRequest();
      return;
    }
    if (!cart.length) {
      toast.error('Your cart is empty.');
      return;
    }
    if (stockIssue) {
      toast.error(`${stockIssue.product.name} has only ${stockIssue.product.stock} available`);
      return;
    }

    setRequestSent(true);
    setPlaced(true);
    clearCart();
    setStep('success');
    toast.success('Order request marked as sent');
  };

  const finishOrderRequest = () => {
    if (!savedOrderId) {
      toast.error('Save the order request before finishing.');
      return;
    }
    setPlaced(true);
    setStep('success');
    clearCart();
    setTimeout(() => toast.success('Order request sent'), 400);
  };

  return (
    <div className="pt-28">
      <section className="container-lux px-6 py-10 md:px-12">
        {/* Stepper */}
        <div className="mb-10 flex items-center justify-center gap-3 text-xs font-medium uppercase tracking-[0.2em] md:gap-6">
          {(['cart', 'shipping', 'whatsapp'] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-3 md:gap-6">
              <button
                onClick={() => !placed && !requestSent && (s === 'cart' || cart.length > 0) && setStep(s)}
                className={`flex items-center gap-2 transition-colors ${
                  step === s ? 'text-rose-600' : 'text-ink/40'
                }`}
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                  step === s ? 'border-rose-500 bg-rose-500 text-white' : 'border-ink/20'
                }`}>
                  {i + 1}
                </span>
                {s === 'whatsapp' ? 'WhatsApp' : s}
              </button>
              {i < 2 && <ChevronRight className="h-4 w-4 text-ink/20" />}
            </div>
          ))}
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          {/* Main panel */}
          <div>
            <AnimatePresence mode="wait">
              {step === 'cart' && (
                <motion.div key="cart" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <h2 className="mb-6 font-display text-3xl">Your Cart</h2>
                  <div className="space-y-4">
                    {cart.map((item) => (
                      <div key={item.key} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm">
                        <img src={item.product.image} alt={item.product.name} className="h-28 w-24 rounded-xl object-cover" />
                        <div className="flex flex-1 flex-col">
                          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-rose-600">{item.product.collection}</p>
                          <h3 className="font-display text-lg">{item.product.name}</h3>
                          <p className="text-xs text-ink/50">Size: {item.size} · Color: {getFashionColorName(item.color, item.product)}</p>
                          <div className="mt-auto flex items-center justify-between gap-3">
                            <div className="inline-flex items-center gap-3 rounded-full border border-ink/10 px-3 py-1">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                                aria-label={`Decrease ${item.product.name} quantity`}
                                className="text-ink/60 disabled:opacity-30"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-4 text-center text-sm">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                disabled={item.product.stock !== undefined && item.quantity >= item.product.stock}
                                aria-label={`Increase ${item.product.name} quantity`}
                                className="text-ink/60 disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="font-display text-lg font-semibold">₹{(item.product.price * item.quantity).toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label={`Remove ${item.product.name} from cart`}
                          className="self-start rounded-full p-2 text-ink/40 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  {cart.length === 0 && (
                    <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
                      <p className="font-display text-xl text-ink/70">Your cart is empty.</p>
                      <button onClick={() => navigate('/fashion')} className="mt-4 text-sm font-medium text-rose-600 hover:underline">
                        Browse fashion
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => setStep('shipping')}
                    disabled={cart.length === 0 || Boolean(stockIssue)}
                    className="mt-6 rounded-full bg-rose-500 px-8 py-3 text-sm font-medium text-white hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Continue to Shipping
                  </button>
                  {!user && cart.length > 0 && (
                    <p className="mt-3 text-sm text-ink/60">You can order as a guest. Sign in is optional if you want to save orders to your account.</p>
                  )}
                </motion.div>
              )}

              {step === 'shipping' && (
                <motion.div key="ship" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <h2 className="mb-6 font-display text-3xl">Shipping Details</h2>
                  <div className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <input autoComplete="given-name" placeholder="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none" />
                      <input autoComplete="family-name" placeholder="Last name" value={lastName} onChange={(event) => setLastName(event.target.value)} className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none" />
                    </div>
                    <input autoComplete="street-address" placeholder="Address" value={address} onChange={(event) => setAddress(event.target.value)} className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none" />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <input
                        aria-label="PIN code"
                        autoComplete="postal-code"
                        inputMode="numeric"
                        maxLength={6}
                        onChange={(event) => handlePincodeChange(event.target.value)}
                        placeholder="PIN (6 digits)"
                        value={pincode}
                        className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none"
                      />
                      <input
                        aria-label="Area or locality"
                        list="shipping-areas"
                        onChange={(event) => setArea(event.target.value)}
                        placeholder="Area / Locality"
                        value={area}
                        className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none"
                      />
                      <datalist id="shipping-areas">
                        {areas.map((postalArea) => <option key={postalArea} value={postalArea} />)}
                      </datalist>
                      <input
                        aria-label="City or district"
                        onChange={(event) => setCity(event.target.value)}
                        placeholder="City / District"
                        value={city}
                        className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none"
                      />
                      <input
                        aria-label="State"
                        onChange={(event) => setState(event.target.value)}
                        placeholder="State"
                        value={state}
                        className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none"
                      />
                    </div>
                    <p aria-live="polite" className="text-xs text-ink/55">
                      {pincodeLookup === 'loading' && 'Looking up your area…'}
                      {pincodeLookup === 'success' && 'Area, city and state filled from your PIN code.'}
                      {pincodeLookup === 'error' && 'PIN lookup failed. Check the code or enter your area, city and state manually.'}
                    </p>
                    <input autoComplete="tel" type="tel" placeholder="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} className="h-11 rounded-lg border border-ink/15 bg-cream-100 px-4 text-sm focus:border-rose-500 focus:outline-none" />
                  </div>
                  <div className="mt-6 flex gap-3">
                    <button onClick={() => setStep('cart')} className="rounded-full border border-ink/15 px-6 py-3 text-sm hover:bg-rose-500/5">Back</button>
                    <button onClick={continueToWhatsApp} className="rounded-full bg-rose-500 px-8 py-3 text-sm font-medium text-white hover:bg-rose-600">Continue to WhatsApp</button>
                  </div>
                </motion.div>
              )}

              {step === 'whatsapp' && (
                <motion.div key="whatsapp" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <h2 className="mb-6 font-display text-3xl">Review your order</h2>
                  <div className="rounded-2xl bg-white p-6 shadow-sm">
                    <p className="text-sm text-ink/60">Request reference: <span className="font-medium text-ink">{requestReference}</span></p>
                    <div className="mt-4 space-y-3">
                      {cart.map((item) => (
                        <div key={item.key} className="flex justify-between gap-4 text-sm">
                          <span>{item.product.name} · {item.size} · {getFashionColorName(item.color, item.product)} × {item.quantity}</span>
                          <span className="shrink-0 font-medium">₹{(item.product.price * item.quantity).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 border-t border-ink/10 pt-4 text-sm">
                      <p className="font-medium text-ink">Ship to {firstName} {lastName}</p>
                      <p className="mt-1 text-ink/60">{address}, {area}, {city}, {state} {pincode}</p>
                      <p className="mt-1 text-ink/60">Phone: {phone}</p>
                    </div>
                    <p className="mt-5 rounded-xl bg-cream-100 p-4 text-sm text-ink/70">
                      Total: <span className="font-semibold text-ink">₹{total.toLocaleString('en-IN')}</span>. Payment will be arranged through WhatsApp with the team. Never send your card number, CVV, password or UPI PIN in chat.
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button onClick={() => { setWhatsappOpened(false); setRequestSent(false); setStep('shipping'); }} className="rounded-full border border-ink/15 px-6 py-3 text-sm hover:bg-rose-500/5">Back</button>
                    {orderMessage && !requestSent && (
                      <a
                        href={createWhatsAppUrl(orderMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setWhatsappOpened(true)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-7 py-3 text-sm font-medium text-white hover:bg-[#1fb95a]"
                      >
                        <MessageCircle className="h-4 w-4" /> Send order and payment request
                      </a>
                    )}
                  </div>
                  {whatsappOpened && !requestSent && (
                    <div role="status" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-ink/70">
                      WhatsApp opened with your order details. Review them and tap Send, then confirm below.
                      <button type="button" disabled={isSavingOrder} onClick={confirmWhatsAppOrderSent} className="mt-3 block rounded-full bg-rose-500 px-4 py-2 text-sm font-medium text-white hover:bg-rose-600 disabled:cursor-wait disabled:opacity-60">
                        {isSavingOrder ? 'Saving order to your account…' : 'I’ve sent my order request'}
                      </button>
                    </div>
                  )}
                  {saveOrderError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{saveOrderError} Check that the fashion_orders migration has been applied in Supabase.</p>}
                  {requestSent && (
                    <div role="status" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-ink/70">
                      Order request saved to your account as awaiting confirmation. The team will confirm availability and payment through WhatsApp.
                      <button type="button" onClick={finishOrderRequest} className="mt-3 block rounded-full bg-rose-500 px-4 py-2 text-sm font-medium text-white hover:bg-rose-600">
                        Finish
                      </button>
                    </div>
                  )}
                </motion.div>
              )}

              {step === 'success' && (
                <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center rounded-3xl bg-white py-16 text-center shadow-sm">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }}
                    className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/10"
                  >
                    <PartyPopper className="h-10 w-10 text-rose-500" />
                  </motion.div>
                  <h2 className="mt-6 font-display text-3xl">{savedOrderId ? 'Order request saved' : 'Order request sent'}</h2>
                  <p className="mt-2 max-w-sm text-sm text-ink/60">
                    Request reference <span className="font-medium text-rose-600">{requestReference}</span>.{' '}
                    {savedOrderId
                      ? 'It is saved in My Orders as awaiting confirmation. The team will confirm availability and payment in WhatsApp.'
                      : 'Your request was sent to WhatsApp. It is not saved in My Orders because you checked out as a guest. The team will confirm availability and payment there.'}
                  </p>
                  <div className="mt-6 flex gap-3">
                    <button onClick={() => navigate('/fashion')} className="rounded-full border border-rose-500 px-6 py-2.5 text-sm text-rose-600 hover:bg-rose-500 hover:text-white">Continue Shopping</button>
                    {savedOrderId && (
                      <button onClick={() => navigate('/profile?section=orders')} className="rounded-full bg-rose-500 px-6 py-2.5 text-sm text-white hover:bg-rose-600">View My Orders</button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Summary */}
          {step !== 'success' && (
            <div className="h-fit">
              <div className="sticky top-28 rounded-2xl bg-ink p-6 text-cream-100">
                <h3 className="font-display text-xl">Order Summary</h3>
                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between text-cream-100/70">
                    <span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-cream-100/70">
                    <span>Shipping</span><span>{shipping === 0 ? 'Free' : `₹${shipping}`}</span>
                  </div>
                  <div className="flex justify-between text-cream-100/70">
                    <span>Tax (5%)</span><span>₹{tax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="my-3 h-px bg-cream-100/10" />
                  <div className="flex justify-between font-display text-lg">
                    <span>Total</span><span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="mt-6 space-y-2 text-xs text-cream-100/60">
                  <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-rose-300" /> Free worldwide shipping</div>
                  <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-rose-300" /> Insured delivery</div>
                  <div className="flex items-center gap-2"><Check className="h-4 w-4 text-rose-300" /> 7-day returns on ready-to-wear</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
