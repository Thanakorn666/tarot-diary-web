export const TIERS = {
  common: {
    label: 'Common',
    thai: 'ผู้มาเยือน',
    level: 1,
    badge: 'bg-stone-800 text-stone-300 border-stone-600',
    glow: 'border-stone-700',
  },
  uncommon: {
    label: 'Uncommon',
    thai: 'ผู้ตื่นรู้',
    level: 2,
    badge: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70',
    glow: 'border-emerald-800/60',
  },
  rare: {
    label: 'Rare',
    thai: 'ผู้วิเศษ',
    level: 3,
    badge: 'bg-sky-950/80 text-sky-300 border-sky-700/70',
    glow: 'border-sky-800/60',
  },
  epic: {
    label: 'Epic',
    thai: 'ครึ่งเทพ',
    level: 4,
    badge: 'bg-purple-950/80 text-purple-300 border-purple-700/70',
    glow: 'border-purple-700/60',
  },
  legendary: {
    label: 'Legendary',
    thai: 'สมาคมไพ่ทาโรต์',
    level: 5,
    badge: 'bg-amber-950/80 text-amber-300 border-amber-500/70',
    glow: 'border-amber-600/60',
  },
  mythic: {
    label: 'Mythic',
    thai: 'The Fool (ผู้ดูแล)',
    level: 6,
    badge: 'bg-red-950/90 text-amber-200 border-amber-400',
    glow: 'border-amber-500/80',
  },
}

export const TIER_LIST = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']

export const MAJOR_ARCANA = [
  'I. The Magician',
  'II. The High Priestess',
  'III. The Empress',
  'IV. The Emperor',
  'V. The Hierophant',
  'VI. The Lovers',
  'VII. The Chariot',
  'VIII. Strength',
  'IX. The Hermit',
  'X. Wheel of Fortune',
  'XI. Justice',
  'XII. The Hanged Man',
  'XIII. Death',
  'XIV. Temperance',
  'XV. The Devil',
  'XVI. The Tower',
  'XVII. The Star',
  'XVIII. The Moon',
  'XIX. The Sun',
  'XX. Judgement',
  'XXI. The World',
]

export const getTierLevel = (tier) => TIERS[tier]?.level || 1