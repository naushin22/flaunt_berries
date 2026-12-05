import { Brain, Circle, Flower2, Gem, Heart, Radio, Sparkles, Sun, Waves, Wind, type LucideIcon } from 'lucide-react';

const healingIcons: Record<string, LucideIcon> = {
  Brain,
  Circle,
  Flower2,
  Gem,
  Heart,
  Radio,
  Sparkles,
  Sun,
  Waves,
  Wind,
};

export function getHealingIcon(name: string): LucideIcon {
  return healingIcons[name] ?? Sparkles;
}
