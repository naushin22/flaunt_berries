import { useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { Upload, Check, Calendar, CalendarPlus, Clock, ChevronRight, MessageCircle } from 'lucide-react';
import { healthCategories } from '@/data/health';
import { healingTimeSlots } from '@/data/healing';
import { useCatalog } from '@/contexts/CatalogContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createGoogleCalendarUrl, createWhatsAppUrl, formatBookingDate } from '@/lib/bookingLinks';
import toast from 'react-hot-toast';

const dates = Array.from({ length: 14 }).map((_, i) => {
  const d = new Date();
  d.setDate(d.getDate() + i + 1);
  return d;
});

export default function HealthBooking() {
  const [searchParams] = useSearchParams();
  const { healthPackages } = useCatalog();
  const [step, setStep] = useState(1);
  const [disease, setDisease] = useState(() => searchParams.get('condition') ?? '');
  const [pkg, setPkg] = useState(() => searchParams.get('package') ?? '');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState<number | null>(null);
  const [time, setTime] = useState('');
  const [report, setReport] = useState<File | null>(null);
  const reportInputRef = useRef<HTMLInputElement>(null);
  const [requestStarted, setRequestStarted] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [step]);

  const selectedDisease = healthCategories.find((condition) => condition.id === disease);
  const selectedPackage = healthPackages.find((healthPackage) => healthPackage.id === pkg);
  const appointmentDate = date === null ? null : dates[date];

  const bookingMessage = selectedDisease && selectedPackage && appointmentDate && [
    'Hello, I would like to request a Flaunt Berries Health consultation.',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    `Email: ${email.trim()}`,
    `Condition: ${selectedDisease.name}`,
    `Package: ${selectedPackage.name} (${selectedPackage.duration})`,
    `Session date: ${formatBookingDate(appointmentDate)}`,
    `Preferred time: ${time} (India time)`,
    `Package price: ₹${selectedPackage.price.toLocaleString('en-IN')}`,
    `Medical report: ${report ? `${report.name} (not attached; I will attach it in WhatsApp if needed)` : 'Not provided'}`,
  ].join('\n');

  const cancellationMessage = selectedDisease && selectedPackage && appointmentDate && [
    'Hello, I need to cancel or reschedule my Flaunt Berries Health consultation request.',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    `Condition: ${selectedDisease.name}`,
    `Package: ${selectedPackage.name}`,
    `Scheduled date and time: ${formatBookingDate(appointmentDate)} at ${time} (India time)`,
    'Please help me cancel or choose another time.',
  ].join('\n');

  const calendarUrl = selectedDisease && selectedPackage && appointmentDate && time
    ? createGoogleCalendarUrl({
        title: 'Flaunt Berries Health consultation',
        details: `Nutrition consultation · ${selectedPackage.name} · ${selectedPackage.duration}`,
        date: appointmentDate,
        time,
        durationMinutes: 60,
      })
    : '';

  const next = () => {
    if (step === 1 && (!selectedDisease || !selectedPackage || !name.trim() || !phone.trim() || !email.trim() || !email.includes('@'))) {
      toast.error('Enter your name, phone and a valid email, then select a condition and package');
      return;
    }
    if (step === 2 && (date === null || !time)) { toast.error('Please pick a date and time'); return; }
    setStep((currentStep) => Math.min(currentStep + 1, 3));
  };

  return (
    <div className="pt-28">
      <section className="container-lux px-6 py-10 md:px-12">
        <div className="mb-10 text-center">
          <p className="eyebrow">Booking</p>
          <h1 className="font-display text-4xl md:text-5xl">Book your <span className="text-gold-gradient">consultation</span></h1>
        </div>

        {/* Stepper */}
        <div className="mb-10 flex items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.2em] md:gap-4">
          {['Details', 'Schedule', 'Request'].map((s, i) => (
            <div key={s} className="flex items-center gap-2 md:gap-4">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-[0.7rem] ${
                step > i + 1 ? 'border-rose-500 bg-rose-500 text-white' : step === i + 1 ? 'border-rose-500 text-rose-600' : 'border-ink/20 text-ink/40'
              }`}>
                {step > i + 1 ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={step === i + 1 ? 'text-rose-600' : 'text-ink/40'}>{s}</span>
              {i < 2 && <ChevronRight className="h-4 w-4 text-ink/20" />}
            </div>
          ))}
        </div>

        <div className="mx-auto max-w-2xl">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5 rounded-3xl bg-white p-8 shadow-sm">
                <div>
                  <Label className="mb-2">Select Condition</Label>
                  <Select value={disease} onValueChange={setDisease}>
                    <SelectTrigger><SelectValue placeholder="Choose a condition" /></SelectTrigger>
                    <SelectContent>
                      {healthCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="mb-2">Select Package</Label>
                  <Select value={pkg} onValueChange={setPkg}>
                    <SelectTrigger><SelectValue placeholder="Choose a package" /></SelectTrigger>
                    <SelectContent>
                      {healthPackages.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — ₹{p.price.toLocaleString('en-IN')}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label className="mb-2">Full Name</Label><Input autoComplete="name" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} /></div>
                  <div><Label className="mb-2">Phone</Label><Input autoComplete="tel" type="tel" placeholder="+91 ..." value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
                </div>
                <div><Label className="mb-2">Email</Label><Input autoComplete="email" type="email" placeholder="you@email.com" value={email} onChange={(event) => setEmail(event.target.value)} /></div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="rounded-3xl bg-white p-8 shadow-sm">
                <Label className="mb-3 flex items-center gap-2"><Calendar className="h-4 w-4 text-rose-500" /> Select a Date</Label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {dates.map((d, i) => (
                    <button
                      key={i}
                      onClick={() => setDate(i)}
                      className={`flex flex-col items-center rounded-xl border p-3 transition-all ${
                        date === i ? 'border-rose-500 bg-rose-500 text-white' : 'border-ink/10 hover:border-rose-500'
                      }`}
                    >
                      <span className="text-[0.65rem] uppercase">{d.toLocaleDateString('en', { weekday: 'short' })}</span>
                      <span className="font-display text-lg">{d.getDate()}</span>
                      <span className="text-[0.6rem] opacity-70">{d.toLocaleDateString('en', { month: 'short' })}</span>
                    </button>
                  ))}
                </div>

                <Label className="mb-3 mt-6 flex items-center gap-2"><Clock className="h-4 w-4 text-rose-500" /> Select a Time</Label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {healingTimeSlots.map((t) => (
                    <button
                      key={t}
                      onClick={() => setTime(t)}
                      className={`rounded-full border py-2.5 text-sm transition-all ${
                        time === t ? 'border-rose-500 bg-rose-500 text-white' : 'border-ink/10 hover:border-rose-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="rounded-3xl bg-white p-8 shadow-sm">
                <div className="mb-6 rounded-xl bg-rose-50 p-4 text-sm">
                  <p className="font-medium text-ink">{selectedDisease?.name} · {selectedPackage?.name}</p>
                  <p className="mt-1 text-ink/60">
                    {appointmentDate ? formatBookingDate(appointmentDate) : ''} at {time} · ₹{selectedPackage?.price.toLocaleString('en-IN')}
                  </p>
                </div>
                <Label className="mb-3 flex items-center gap-2"><Upload className="h-4 w-4 text-rose-500" /> Upload Medical Reports (optional)</Label>
                <input
                  ref={reportInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;

                    const validType =
                      ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
                      /\.(pdf|jpe?g|png)$/i.test(file.name);
                    if (!validType || file.size === 0 || file.size > 10 * 1024 * 1024) {
                      setReport(null);
                      event.target.value = '';
                      toast.error('Choose a non-empty PDF, JPG or PNG file up to 10MB');
                      return;
                    }

                    setReport(file);
                    toast.success('Report selected');
                  }}
                />
                <button
                  type="button"
                  onClick={() => reportInputRef.current?.click()}
                  className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 transition-all ${
                    report ? 'border-rose-500 bg-rose-500/5' : 'border-ink/15 hover:border-rose-500'
                  }`}
                >
                  {report ? <Check className="h-8 w-8 text-rose-500" /> : <Upload className="h-8 w-8 text-ink/40" />}
                  <p className="text-sm font-medium">{report ? 'File selected' : 'Choose a file'}</p>
                  <p className="break-all text-xs text-ink/50">{report ? report.name : 'PDF, JPG, PNG up to 10MB'}</p>
                </button>
                <p className="mt-4 text-xs text-ink/50">Reports are optional. WhatsApp can’t attach this local file automatically; if you want to share it, attach it manually in WhatsApp.</p>
                <p className="mt-5 text-sm text-ink/60">No online payment is taken here. Your request details will be prepared in WhatsApp for you to review and send.</p>
                {bookingMessage && (
                  <div className="mt-5">
                    <a
                      href={createWhatsAppUrl(bookingMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setRequestStarted(true)}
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
                    Your booking request has been sent and is awaiting confirmation.
                    <a href={calendarUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-full border border-rose-300 px-4 py-2 font-medium text-rose-700 hover:bg-white">
                      <CalendarPlus className="h-4 w-4" /> Add to Google Calendar
                    </a>
                    <a href={createWhatsAppUrl(cancellationMessage)} target="_blank" rel="noopener noreferrer" className="mt-2 block font-medium text-rose-700 underline">
                      Need to cancel or reschedule? Message us
                    </a>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Nav */}
          <div className="mt-6 flex justify-between">
            <button
              onClick={() => {
                setRequestStarted(false);
                setRequestSent(false);
                setStep((currentStep) => Math.max(1, currentStep - 1));
              }}
              className={`rounded-full border border-ink/15 px-6 py-3 text-sm ${step === 1 ? 'invisible' : 'hover:bg-rose-500/5'}`}
            >
              Back
            </button>
            {step < 3 && (
              <button onClick={next} className="rounded-full bg-rose-500 px-8 py-3 text-sm font-medium text-white hover:bg-rose-600">
                Continue
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
