// Aatmic Healing offerings; prices are configured in the admin catalog.
export type HealingService = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  duration: string;
  price: number;
  image: string;
  benefits: string[];
  offerings?: HealingOffering[];
  readingTopics?: string[];
};

export type HealingOffering = {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: number;
};

export const tarotReadingTopics = [
  'Love & Relationships',
  'Career & Professional Life',
  'Money & Abundance',
  'Spiritual Growth',
  'Self-Discovery & Personal Growth',
  'Future Possibilities',
  'Yes / No',
  'Soulmate & Twin Flame',
  'Feminine Energy',
  'Angel & Oracle Cards',
];

export function isTarotService(service?: Pick<HealingService, 'id' | 'name'> | null): boolean {
  return Boolean(service && (
    service.id === 'tarot'
    || service.name.toLocaleLowerCase().includes('tarot')
  ));
}

export function findTarotService(services: HealingService[]): HealingService | undefined {
  return services.find((service) => (
    isTarotService(service)
    && service.id !== 'tarot'
    && Boolean(service.readingTopics?.length)
  )) ?? services.find((service) => service.id === 'tarot') ?? services.find(isTarotService);
}

const img = (id: string, w = 800, h = 600) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop`;

export const healingServices: HealingService[] = [
  {
    id: 'tarot',
    name: 'Tarot Card Reading',
    tagline: 'Clarity from the cards',
    description: 'A guided reading to explore your questions, gain perspective and reconnect with your own intuition.',
    icon: 'Sparkles',
    duration: '45 min',
    price: 0,
    image: img('3052568'),
    benefits: ['Clarity on decisions', 'A fresh perspective', 'Intuitive insight'],
    readingTopics: tarotReadingTopics,
  },
  {
    id: 'reiki-healing',
    name: 'Reiki Healing',
    tagline: 'Restore energetic flow',
    description: 'A gentle energy-healing session to support relaxation, balance and a sense of inner calm.',
    icon: 'Heart',
    duration: '60 min',
    price: 0,
    image: img('3052478'),
    benefits: ['Deep relaxation', 'A sense of balance', 'Personalised intention'],
  },
  {
    id: 'pranic-healing',
    name: 'Pranic Healing',
    tagline: 'Work with life-force energy',
    description: 'A non-touch energy practice focused on cleansing and energising the subtle body.',
    icon: 'Wind',
    duration: '60 min',
    price: 0,
    image: img('3568354'),
    benefits: ['Relaxation', 'Energetic balance', 'Intentional self-care'],
  },
  {
    id: 'chakra-balancing-healing',
    name: 'Chakra Balancing',
    tagline: 'Align your energy centres',
    description: 'A personalised session to bring awareness and balance to your seven energy centres.',
    icon: 'Circle',
    duration: '70 min',
    price: 0,
    image: img('3052478'),
    benefits: ['Mind-body awareness', 'Emotional balance', 'Grounded intention'],
  },
  {
    id: 'aura-cleansing-energy-protection',
    name: 'Aura Cleansing & Energy Protection',
    tagline: 'Clear and protect your field',
    description: 'A supportive practice to release stagnant energy and set an intention for energetic boundaries.',
    icon: 'Sun',
    duration: '50 min',
    price: 0,
    image: img('3052362'),
    benefits: ['A lighter feeling', 'Clearer boundaries', 'Emotional clarity'],
  },
  {
    id: 'distance-energy-healing',
    name: 'Distance Energy Healing',
    tagline: 'Healing across space',
    description: 'Receive a personalised energy-healing session remotely, wherever you feel most comfortable.',
    icon: 'Radio',
    duration: '45 min',
    price: 0,
    image: img('3568354'),
    benefits: ['Join from home', 'Flexible setting', 'Personalised intention'],
  },
  {
    id: 'crystal-healing',
    name: 'Crystal Healing',
    tagline: 'Connect with crystal energy',
    description: 'A reflective session using crystals as supportive tools for grounding, focus and intention-setting.',
    icon: 'Gem',
    duration: '50 min',
    price: 0,
    image: img('3052568'),
    benefits: ['Grounding', 'Intention-setting', 'Mindful relaxation'],
  },
  {
    id: 'sound-healing',
    name: 'Sound Healing',
    tagline: 'Settle into stillness',
    description: 'A calming sound-based session to support relaxation and mindful awareness.',
    icon: 'Waves',
    duration: '45 min',
    price: 0,
    image: img('3822622'),
    benefits: ['Relaxation', 'Mindful presence', 'A restorative pause'],
  },
  {
    id: 'meditation-energy-alignment',
    name: 'Meditation & Energy Alignment',
    tagline: 'Stillness, found',
    description: 'A guided meditation and energy-alignment session tailored to your intention and experience.',
    icon: 'Brain',
    duration: '45 min',
    price: 0,
    image: img('3822622'),
    benefits: ['Mindful breathing', 'Inner calm', 'Personalised guidance'],
  },
  {
    id: 'emotional-wellness',
    name: 'Emotional Wellness & Inner Healing',
    tagline: 'Make space for yourself',
    description: 'A compassionate, reflective session to support emotional awareness and personal grounding.',
    icon: 'Flower2',
    duration: '60 min',
    price: 0,
    image: img('3822622'),
    benefits: ['Self-reflection', 'Emotional awareness', 'A supportive space'],
  },
  {
    id: 'feminine-energy-healing',
    name: 'Feminine Energy Healing',
    tagline: 'Reconnect with your inner wisdom',
    description: 'A gentle, intention-led session focused on self-connection, balance and feminine wellbeing.',
    icon: 'Sparkles',
    duration: '60 min',
    price: 0,
    image: img('3568354'),
    benefits: ['Self-connection', 'Grounding', 'Personal intention'],
  },
];

export const healingSessionFormats = ['In person', 'Online video', 'Distance session'];
export const tarotSessionFormats = ['Video call', 'Audio call', 'Chat'];

export function getTarotReadingTopics(service?: HealingService): string[] {
  return service?.readingTopics?.length ? service.readingTopics : tarotReadingTopics;
}

export const legacyHealingServiceIds = [
  'energy-healing',
  'prana-healing',
  'meditation',
  'aura-cleansing',
  'chakra-balancing',
  'distance-healing',
  'crystal-therapy',
  'holistic-wellness',
  'garba-sanskar',
  'angel-card-reading',
  'pebbles-therapy',
];

export function getHealingOfferings(serviceOrId: HealingService | string): HealingOffering[] {
  const service = typeof serviceOrId === 'string'
    ? healingServices.find((item) => item.id === serviceOrId)
    : serviceOrId;
  if (!service) return [];
  if (service.offerings?.length) return service.offerings;

  if (isTarotService(service)) {
    return [
      {
        id: 'one-question',
        name: 'One-Question Reading',
        description: 'A focused reading for one clear question.',
        duration: '20 min',
        price: 0,
      },
      {
        id: 'three-questions',
        name: 'Three-Question Reading',
        description: 'Explore up to three connected questions in one session.',
        duration: '40 min',
        price: 0,
      },
      {
        id: 'complete-reading',
        name: 'Complete Tarot Reading',
        description: 'A wider reading across the areas you want to explore.',
        duration: '60 min',
        price: 0,
      },
    ];
  }

  const baseDuration = Number.parseInt(service.duration, 10);
  const shortDuration = Math.max(20, Math.round(baseDuration / 10) * 5);
  const extendedDuration = Math.ceil((baseDuration * 1.5) / 15) * 15;
  const shortPrice = service.price > 0 ? Math.max(499, Math.round((service.price * 0.65) / 100) * 100) : 0;
  const extendedPrice = service.price > 0 ? Math.round((service.price * 1.4) / 100) * 100 : 0;

  return [
    {
      id: 'intro',
      name: `${service.name} · Intro`,
      description: 'A shorter, focused introduction to this service.',
      duration: `${shortDuration} min`,
      price: shortPrice,
    },
    {
      id: 'standard',
      name: `${service.name} · Standard`,
      description: service.tagline,
      duration: service.duration,
      price: service.price,
    },
    {
      id: 'extended',
      name: `${service.name} · Extended`,
      description: 'Extra time for a longer, more in-depth session.',
      duration: `${extendedDuration} min`,
      price: extendedPrice,
    },
  ];
}

export const healingTestimonials = [
  { name: 'Priya M.', text: 'I walked in anxious and walked out weightless. The energy healing was profound.', service: 'Energy Healing' },
  { name: 'Karan V.', text: 'The tarot reading was eerily accurate. It gave me the clarity I needed for a big decision.', service: 'Tarot Reading' },
  { name: 'Ananya S.', text: 'Distance healing worked. I felt the shift during the session and slept like a baby after.', service: 'Distance Healing' },
  { name: 'Devansh R.', text: 'Chakra balancing left me feeling aligned for weeks. I now go monthly.', service: 'Chakra Balancing' },
];

export const healingTimeSlots = [
  '09:00 AM', '10:30 AM', '12:00 PM',
  '02:30 PM', '04:00 PM', '05:30 PM', '07:00 PM',
];
