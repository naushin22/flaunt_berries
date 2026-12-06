import { useLayoutEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, ChevronRight, Check, MessageCircle } from 'lucide-react';
import { getHealingOfferings, getTarotReadingTopics, healingTimeSlots, healingSessionFormats, isTarotService, tarotSessionFormats } from '@/data/healing';
import { useCatalog } from '@/contexts/CatalogContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createWhatsAppUrl, formatBookingDate } from '@/lib/bookingLinks';
import { getHealingIcon } from '@/lib/healingIcons';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';

const dates = Array.from({ length: 14 }).map((_, i) => {
  const d = new Date();
  d.setDate(d.getDate() + i + 1);
  return d;
});

function priceLabel(price: number) {
  return price > 0 ? `₹${price.toLocaleString('en-IN')}` : 'Price on request';
}

export default function HealingBooking() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { healingServices } = useCatalog();
  const requestedService = healingServices.find((item) => item.id === searchParams.get('service'));
  const requestedTopic = searchParams.get('topic');
  const availableTarotTopics = getTarotReadingTopics(
    isTarotService(requestedService) ? requestedService : undefined,
  );
  const [step, setStep] = useState(requestedService ? 2 : 1);
  const [service, setService] = useState(requestedService?.id ?? '');
  const [offeringId, setOfferingId] = useState('');
  const [focusArea, setFocusArea] = useState(
    requestedTopic && availableTarotTopics.includes(requestedTopic) ? requestedTopic : '',
  );
  const [sessionFormat, setSessionFormat] = useState('');
  const [practicePreferences, setPracticePreferences] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState<number | null>(null);
  const [time, setTime] = useState('');
  const [requestStarted, setRequestStarted] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [step]);

  const selected = healingServices.find((item) => item.id === service);
  const selectedIsTarot = isTarotService(selected);
  const selectedOffering = selected ? getHealingOfferings(selected).find((offering) => offering.id === offeringId) : undefined;
  const availableFormats = selectedIsTarot ? tarotSessionFormats : healingSessionFormats;
  const appointmentDate = date === null ? null : dates[date];

  const bookingMessage = selected && selectedOffering && appointmentDate && [
    'Hello, I would like to request an Aatmic Healing session.',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    `Email: ${email.trim()}`,
    `Service: ${selected.name}`,
    `Package: ${selectedOffering.name}`,
    `Duration: ${selectedOffering.duration}`,
    `Format: ${sessionFormat}`,
    ...(selectedIsTarot && focusArea ? [`Tarot focus: ${focusArea}`] : []),
    ...(practicePreferences.trim() ? [`Practice preferences / notes: ${practicePreferences.trim()}`] : []),
    `Session date: ${formatBookingDate(appointmentDate)}`,
    `Preferred time: ${time} (India time)`,
    `Price: ${priceLabel(selectedOffering.price)}`,
    'Payment: Please share an online payment link after confirming availability.',
  ].join('\n');

  const cancellationMessage = selected && selectedOffering && appointmentDate && [
    'Hello, I need to cancel or reschedule my Aatmic Healing session request.',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    `Service: ${selected.name}`,
    `Package: ${selectedOffering.name}`,
    `Scheduled date and time: ${formatBookingDate(appointmentDate)} at ${time} (India time)`,
    'Please help me cancel or choose another time.',
  ].join('\n');

  const next = () => {
    if (step === 1 && !service) {
      toast.error('Please choose a service');
      return;
    }
    if (step === 2 && (!selectedOffering || (selectedIsTarot && !focusArea))) {
      toast.error(selectedIsTarot && !focusArea ? 'Please choose a Tarot reading focus' : 'Please choose a package');
      return;
    }
    if (step === 3 && !sessionFormat) {
      toast.error('Please choose a consultation format');
      return;
    }
    if (step === 4 && (date === null || !time)) {
      toast.error('Please pick a date and time');
      return;
    }
    setStep((currentStep) => Math.min(currentStep + 1, 5));
  };

  const goBack = () => {
    setRequestStarted(false);
    setRequestSent(false);
    if (step > 1) {
      setStep((currentStep) => Math.max(1, currentStep - 1));
      return;
    }
    navigate(-1);
  };

  return (
    <div className="relative overflow-hidden bg-cream-50 pt-28 text-ink">
      <motion.div className="pointer-events-none absolute left-1/2 top-1/3 h-[40rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 opacity-[0.02]" animate={{ rotate: 360 }} transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}>
        <svg viewBox="0 0 200 200" className="h-full w-full text-rose-500">
          {Array.from({ length: 12 }).map((_, i) => (
            <g key={i} transform={`rotate(${i * 30} 100 100)`}>
              <ellipse cx="100" cy="40" rx="8" ry="30" fill="currentColor" />
            </g>
          ))}
        </svg>
      </motion.div>

      <section className="relative container-lux px-6 py-10 md:px-12">
        <button
          type="button"
          onClick={goBack}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-sm font-medium text-rose-700 shadow-sm transition-all hover:-translate-x-0.5 hover:border-rose-300 hover:bg-rose-50 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
        >
          <ArrowLeft className="h-4 w-4" />
          {step > 1 ? `Back to ${['Service', 'Package', 'Format', 'Schedule'][step - 2]}` : 'Back to previous page'}
        </button>
        <div className="mb-10 text-center">
          <p className="eyebrow text-rose-500">Booking</p>
          <h1 className="font-display text-4xl text-ink md:text-5xl">Book a <span className="text-gold-gradient">session</span></h1>
        </div>

        <div className="mb-10 flex flex-wrap items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.12em] md:gap-4 md:tracking-[0.2em]">
          {['Service', 'Package', 'Format', 'Schedule', 'Details & payment'].map((label, index) => (
            <div key={label} className="flex items-center gap-2 md:gap-4">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[0.7rem] ${
                step > index + 1 ? 'border-rose-500 bg-rose-500 text-white' : step === index + 1 ? 'border-rose-400 text-rose-500' : 'border-ink/20 text-ink/40'
              }`}>
                {step > index + 1 ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span className={step === index + 1 ? 'text-rose-500' : 'text-ink/40'}>{label}</span>
              {index < 4 && <ChevronRight className="h-4 w-4 text-ink/20" />}
            </div>
          ))}
        </div>

        <div className="mx-auto max-w-2xl">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="service" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
                {healingServices.map((item) => {
                  const Icon = getHealingIcon(item.icon);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setService(item.id);
                        setOfferingId('');
                        setFocusArea('');
                        setSessionFormat('');
                        setDate(null);
                        setTime('');
                      }}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition-all ${
                        service === item.id ? 'border-rose-500 bg-rose-500/10' : 'border-ink/15 hover:border-rose-400/50'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/15">
                        <Icon className="h-5 w-5 text-rose-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-display text-lg text-ink">{item.name}</p>
                        <p className="text-xs text-ink/60">{item.duration} · {priceLabel(item.price)}</p>
                      </div>
                      {service === item.id && <Check className="h-5 w-5 text-rose-500" />}
                    </button>
                  );
                })}
              </motion.div>
            )}

            {step === 2 && selected && (
              <motion.div key="package" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
                <div className="mb-5 text-center">
                  <p className="eyebrow text-rose-500">{selected.name}</p>
                  <h2 className="font-display text-2xl text-ink">Choose a package</h2>
                  <p className="mt-2 text-sm text-ink/60">Pricing can be confirmed or updated by the Aatmic Healing team.</p>
                </div>
                {selectedIsTarot && (
                  <div className="rounded-2xl border border-rose-200/50 bg-white p-5">
                    <Label htmlFor="tarot-focus" className="mb-2 text-ink">What would you like guidance on?</Label>
                    <Select
                      value={focusArea}
                      onValueChange={setFocusArea}
                    >
                      <SelectTrigger id="tarot-focus" className="h-12 rounded-xl border-rose-200 bg-white text-sm text-ink shadow-sm focus:ring-rose-300">
                        <SelectValue placeholder="Choose a reading focus" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72 border-rose-200 bg-white text-ink shadow-xl">
                        {getTarotReadingTopics(selected).map((topic) => (
                          <SelectItem key={topic} value={topic} className="focus:bg-rose-50 focus:text-rose-700">{topic}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="mt-2 text-xs text-ink/50">Tarot is for reflection and personal insight; it is not a substitute for professional advice.</p>
                  </div>
                )}
                {getHealingOfferings(selected).map((offering) => (
                  <button
                    key={offering.id}
                    type="button"
                    onClick={() => setOfferingId(offering.id)}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition-all ${
                      offeringId === offering.id ? 'border-rose-500 bg-rose-500/10' : 'border-ink/15 bg-white hover:border-rose-400/50'
                    }`}
                  >
                    <div className="flex-1">
                      <p className="font-display text-lg text-ink">{offering.name}</p>
                      <p className="mt-1 text-sm text-ink/60">{offering.description}</p>
                      <p className="mt-2 text-xs text-ink/60">{offering.duration} · {priceLabel(offering.price)}</p>
                    </div>
                    {offeringId === offering.id && <Check className="h-5 w-5 shrink-0 text-rose-500" />}
                  </button>
                ))}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="format" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-3">
                <div className="mb-5 text-center">
                  <p className="eyebrow text-rose-500">Consultation format</p>
                  <h2 className="font-display text-2xl text-ink">How would you like to meet?</h2>
                </div>
                {availableFormats.map((format) => (
                  <button
                    key={format}
                    type="button"
                    onClick={() => setSessionFormat(format)}
                    className={`flex w-full items-center justify-between rounded-2xl border bg-white p-5 text-left transition-all ${
                      sessionFormat === format ? 'border-rose-500 bg-rose-50' : 'border-ink/15 hover:border-rose-400/50'
                    }`}
                  >
                    <span className="font-medium text-ink">{format}</span>
                    {sessionFormat === format && <Check className="h-5 w-5 text-rose-500" />}
                  </button>
                ))}
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="schedule" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="rounded-3xl border border-rose-200/30 bg-white p-8">
                <Label className="mb-3 flex items-center gap-2 text-ink"><Calendar className="h-4 w-4 text-rose-500" /> Select a Date</Label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {dates.map((day, index) => (
                    <button key={index} type="button" onClick={() => setDate(index)} className={`flex flex-col items-center rounded-xl border p-3 transition-all ${date === index ? 'border-rose-500 bg-rose-500 text-white' : 'border-ink/15 hover:border-rose-400'}`}>
                      <span className="text-[0.65rem] uppercase">{day.toLocaleDateString('en', { weekday: 'short' })}</span>
                      <span className="font-display text-lg">{day.getDate()}</span>
                      <span className="text-[0.6rem] opacity-70">{day.toLocaleDateString('en', { month: 'short' })}</span>
                    </button>
                  ))}
                </div>
                <Label className="mb-3 mt-6 flex items-center gap-2 text-ink"><Clock className="h-4 w-4 text-rose-500" /> Select a Time</Label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {healingTimeSlots.map((slot) => (
                    <button key={slot} type="button" onClick={() => setTime(slot)} className={`rounded-full border py-2.5 text-sm transition-all ${time === slot ? 'border-rose-500 bg-rose-500 text-white' : 'border-ink/15 hover:border-rose-400'}`}>{slot}</button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="details" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="rounded-3xl border border-rose-200/30 bg-white p-8">
                {selected && (
                  <div className="mb-5 rounded-xl bg-rose-500/10 p-4">
                    <p className="font-display text-lg text-ink">{selected.name} · {selectedOffering?.name}</p>
                    <p className="text-sm text-ink/60">{selectedOffering?.duration} · {sessionFormat} · {priceLabel(selectedOffering?.price ?? 0)}</p>
                    {selectedIsTarot && focusArea && <p className="mt-1 text-sm text-ink/60">{focusArea}</p>}
                    <p className="mt-1 text-sm text-ink/60">{appointmentDate ? formatBookingDate(appointmentDate) : ''} at {time}</p>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label className="mb-2 text-ink">Name</Label><Input autoComplete="name" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} className="border-ink/15 bg-ink/5 text-ink placeholder:text-ink/40" /></div>
                  <div><Label className="mb-2 text-ink">Phone / WhatsApp</Label><Input autoComplete="tel" type="tel" placeholder="+91 ..." value={phone} onChange={(event) => setPhone(event.target.value)} className="border-ink/15 bg-ink/5 text-ink placeholder:text-ink/40" /></div>
                </div>
                <div className="mt-4"><Label className="mb-2 text-ink">Email</Label><Input autoComplete="email" type="email" placeholder="you@email.com" value={email} onChange={(event) => setEmail(event.target.value)} className="border-ink/15 bg-ink/5 text-ink placeholder:text-ink/40" /></div>
                <div className="mt-4">
                  <Label className="mb-2 text-ink">Practice preferences or anything you’d like us to know (optional)</Label>
                  <Textarea value={practicePreferences} onChange={(event) => setPracticePreferences(event.target.value)} className="min-h-24 border-ink/15 bg-ink/5 text-ink placeholder:text-ink/40" placeholder="Share a question, intention or practice preference" />
                </div>
                <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-ink/70">
                  <p className="font-medium text-ink">Payment method: online payment link</p>
                  <p className="mt-1">First send your booking request on WhatsApp. After the team confirms availability and the final price, they’ll share a payment link. Your session is confirmed after payment.</p>
                  <p className="mt-2 text-xs">Payment is not collected on this website.</p>
                </div>
                {bookingMessage && (
                  <div className="mt-5">
                    <a
                      href={createWhatsAppUrl(bookingMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(event) => {
                        if (!name.trim() || !phone.trim() || !email.trim() || !email.includes('@')) {
                          event.preventDefault();
                          toast.error('Enter your name, phone and a valid email first');
                          return;
                        }
                        setRequestStarted(true);
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-medium text-white hover:bg-[#1fb95a]"
                    >
                      <MessageCircle className="h-4 w-4" /> Send booking details on WhatsApp
                    </a>
                  </div>
                )}
                {requestStarted && !requestSent && (
                  <div role="status" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-ink/70">
                    WhatsApp opened with your request. Review it there and tap Send, then confirm below.
                    <button type="button" onClick={() => setRequestSent(true)} className="mt-3 block rounded-full bg-rose-500 px-4 py-2 text-sm font-medium text-white hover:bg-rose-600">
                      I’ve sent my booking request
                    </button>
                  </div>
                )}
                {requestSent && cancellationMessage && (
                  <div role="status" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-ink/70">
                    Your request is awaiting availability confirmation. The team will share the final price and payment link; your appointment is confirmed after payment.
                    <a href={createWhatsAppUrl(cancellationMessage)} target="_blank" rel="noopener noreferrer" className="mt-2 block font-medium text-rose-700 underline">
                      Need to cancel or change your request? Message us
                    </a>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 flex justify-between">
            <button
              type="button"
              onClick={goBack}
              className={`inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-6 py-3 text-sm font-medium text-rose-700 shadow-sm transition-all hover:border-rose-300 hover:bg-rose-50 hover:shadow ${step === 1 ? 'invisible' : ''}`}
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            {step < 5 && (
              <button type="button" onClick={next} className="rounded-full bg-rose-500 px-8 py-3 text-sm font-medium text-white hover:bg-rose-600">Continue</button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
