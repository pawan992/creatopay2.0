const SUBJECTS = [
  'A quiet street-corner tea stall during monsoon rain',
  'An old brass lantern resting on weathered wooden stairs',
  'A stray cat watching neon reflections on wet asphalt',
  'An explorer sketching ruins inside a sunlit cavern',
  'A bustling night market lit only by paper lanterns',
  'Hands holding a fragile glowing origami crane',
  'A lone cyclist crossing a misty stone bridge at dawn',
  'An artist’s cluttered desk with spilled ink and brushes',
  'A miniature treehouse built inside a giant library',
  'A vintage train window looking out at twilight hills',
  'A classical portrait illuminated by a single candle',
  'A floating rooftop garden above a dense cyberpunk city',
  'An antique pocket watch opening into a starry sky',
  'A fisherman untangling nets under golden-hour clouds',
  'A sleeping dragon curled around a forgotten clocktower',
  'Two musicians playing on an empty subway platform',
  'A botanical greenhouse overgrown with bioluminescent vines',
  'A stormy lighthouse beam cutting through coastal fog',
];

const MOODS = [
  'Warm & Nostalgic',
  'Dramatic Chiaroscuro',
  'Peaceful & Minimal',
  'Cinematic & Moody',
  'Dreamy & Ethereal',
  'High-Contrast Monochrome',
  'Vibrant Golden Hour',
  'Mysterious Twilight',
];

const MEDIUMS = [
  { label: 'Graphite or Charcoal Sketch', category: 'Sketches' },
  { label: 'Ink Fineliner & Cross-Hatching', category: 'Sketches' },
  { label: 'Watercolor Wash', category: 'Paintings' },
  { label: 'Acrylic or Gouache Study', category: 'Paintings' },
  { label: 'Digital Painting (Limited 3 Colors)', category: 'Digital Art' },
  { label: 'Stylized Digital Lineart', category: 'Digital Art' },
  { label: 'Mixed Media Traditional', category: 'Traditional Art' },
];

const CONSTRAINTS = [
  'Use only 3 dominant colors (or pure monochrome).',
  'Finish the rough sketch in under 30 minutes.',
  'Include strong rim lighting from one clear direction.',
  'Leave at least 30% of the canvas as negative space.',
  'Focus heavily on texture—fabric, stone, or brushwork.',
  'Frame the scene from a dramatic low-angle perspective.',
  'Hide one tiny storytelling detail in the background.',
];

function hashSeed(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyPrompt(seedOffset = 0) {
  const dateKey = getTodayKey();
  const baseSeed = hashSeed(`${dateKey}-${seedOffset}`);

  const subject = SUBJECTS[baseSeed % SUBJECTS.length];
  const mood = MOODS[Math.floor(baseSeed / 7) % MOODS.length];
  const mediumObj = MEDIUMS[Math.floor(baseSeed / 19) % MEDIUMS.length];
  const constraint = CONSTRAINTS[Math.floor(baseSeed / 37) % CONSTRAINTS.length];

  return {
    id: `${dateKey}-${seedOffset}`,
    dateKey,
    isTodayOfficial: seedOffset === 0,
    subject,
    mood,
    medium: mediumObj.label,
    suggestedCategory: mediumObj.category,
    constraint,
  };
}