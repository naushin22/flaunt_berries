export const whatsAppNumber = '918800879577';
export const contactEmail = 'flauntberriesbykajal@gmail.com';

export function createWhatsAppUrl(message: string) {
  return `https://wa.me/${whatsAppNumber}?text=${encodeURIComponent(message)}`;
}

type CalendarEvent = {
  title: string;
  details: string;
  date: Date;
  time: string;
  durationMinutes: number;
};

function googleDateTime(date: Date, minutesFromMidnight: number) {
  const eventDate = new Date(date);
  eventDate.setHours(0, 0, 0, 0);
  eventDate.setMinutes(minutesFromMidnight);

  const pad = (value: number) => String(value).padStart(2, '0');
  return `${eventDate.getFullYear()}${pad(eventDate.getMonth() + 1)}${pad(eventDate.getDate())}T${pad(eventDate.getHours())}${pad(eventDate.getMinutes())}00`;
}

export function createGoogleCalendarUrl({ title, details, date, time, durationMinutes }: CalendarEvent) {
  const match = time.match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!match) throw new Error('The selected time is not valid.');

  const [, hourText, minuteText, meridiem] = match;
  const hour = Number(hourText) % 12 + (meridiem === 'PM' ? 12 : 0);
  const startMinutes = hour * 60 + Number(minuteText);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details,
    dates: `${googleDateTime(date, startMinutes)}/${googleDateTime(date, startMinutes + durationMinutes)}`,
    ctz: 'Asia/Kolkata',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function formatBookingDate(date: Date) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
