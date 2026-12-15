export type CompanionCategory = 'Friendly' | 'Intelligent' | 'Futuristic' | 'Emotional';

export type CosmicIconKey =
  | 'sparkles'
  | 'sun'
  | 'zap'
  | 'star'
  | 'moon'
  | 'heart'
  | 'brain'
  | 'atom'
  | 'compass'
  | 'target'
  | 'eye'
  | 'palette'
  | 'cpu'
  | 'bot'
  | 'prism'
  | 'radio'
  | 'orbit'
  | 'infinity'
  | 'flare'
  | 'cloudmoon'
  | 'flower'
  | 'gem'
  | 'shield'
  | 'wand';

export interface CompanionCharacter {
  id: string;
  name: string;
  category: CompanionCategory;
  image: string;
  description: string;
  welcomeMessage: string;
  accent: string;
  cosmicIcon: CosmicIconKey;
  starTag: string;
}

export const COMPANION_CATEGORIES: CompanionCategory[] = [
  'Friendly',
  'Intelligent',
  'Futuristic',
  'Emotional',
];

export const COMPANION_CHARACTERS: CompanionCharacter[] = [
  // A. Friendly Companions
  {
    id: 'waving',
    name: 'Waving',
    category: 'Friendly',
    image: '/assets/mascot/waving.png',
    description: 'Warm cosmic greeter radiating cheerful starlight energy.',
    welcomeMessage: "Hey! I've been waiting across the galaxy to meet you!",
    accent: 'from-cyan-400/35 via-indigo-400/30 to-purple-500/35',
    cosmicIcon: 'sparkles',
    starTag: 'Lyra Beacon',
  },
  {
    id: 'happy',
    name: 'Happy',
    category: 'Friendly',
    image: '/assets/mascot/happy.png',
    description: 'Bright cheerful smile illuminating every conversation.',
    welcomeMessage: "Your universe just got brighter. Let's get started!",
    accent: 'from-sky-400/35 via-violet-400/30 to-fuchsia-400/30',
    cosmicIcon: 'sun',
    starTag: 'Solaris Glow',
  },
  {
    id: 'excited',
    name: 'Excited',
    category: 'Friendly',
    image: '/assets/mascot/excited.png',
    description: 'Supernova spark eager to celebrate bold new ideas.',
    welcomeMessage: "Ooh, let's launch into something unforgettable today!",
    accent: 'from-fuchsia-400/35 via-purple-500/35 to-cyan-400/30',
    cosmicIcon: 'zap',
    starTag: 'Nova Pulse',
  },
  {
    id: 'laughing',
    name: 'Laughing',
    category: 'Friendly',
    image: '/assets/mascot/laughing.png',
    description: 'Playful stardust companion bringing warmth and humor.',
    welcomeMessage: "Haha, I'm ready whenever you are—let's make this fun!",
    accent: 'from-amber-400/30 via-fuchsia-400/30 to-purple-500/35',
    cosmicIcon: 'star',
    starTag: 'Comet Joy',
  },
  {
    id: 'smiling',
    name: 'Smiling',
    category: 'Friendly',
    image: '/assets/mascot/smiling.png',
    description: 'Serene, welcoming spirit orbiting calmly by your side.',
    welcomeMessage: "Welcome aboard! Take a breath—I'm right here to help.",
    accent: 'from-purple-400/35 via-fuchsia-300/25 to-cyan-400/30',
    cosmicIcon: 'moon',
    starTag: 'Luna Drift',
  },
  {
    id: 'loving',
    name: 'Loving',
    category: 'Friendly',
    image: '/assets/mascot/loving.png',
    description: 'Warm, caring starlight guardian always cheering you on.',
    welcomeMessage: "I'm always in your corner across every galaxy. What's next?",
    accent: 'from-rose-400/35 via-fuchsia-400/30 to-violet-500/35',
    cosmicIcon: 'heart',
    starTag: 'Vega Heart',
  },

  // B. Intelligent Companions
  {
    id: 'thinking',
    name: 'Thinking',
    category: 'Intelligent',
    image: '/assets/mascot/thinking.png',
    description: 'Deep astral analyst built for thoughtful reasoning.',
    welcomeMessage: "Fascinating question... Let's map every possibility together.",
    accent: 'from-indigo-400/35 via-cyan-400/30 to-violet-500/35',
    cosmicIcon: 'brain',
    starTag: 'Orion Mind',
  },
  {
    id: 'genius',
    name: 'Genius',
    category: 'Intelligent',
    image: '/assets/mascot/genius.png',
    description: 'Brilliant cosmic problem-solver tuned for clarity.',
    welcomeMessage: "Every universe has mysteries. Let's discover them together!",
    accent: 'from-cyan-400/40 via-blue-500/30 to-indigo-500/35',
    cosmicIcon: 'atom',
    starTag: 'Pulsar IQ',
  },
  {
    id: 'curious',
    name: 'Curious',
    category: 'Intelligent',
    image: '/assets/mascot/curious.png',
    description: 'Inquisitive star-chart explorer uncovering hidden insights.',
    welcomeMessage: "Ooh, tell me more! Let's investigate every corner of this.",
    accent: 'from-teal-400/35 via-cyan-400/30 to-indigo-400/35',
    cosmicIcon: 'compass',
    starTag: 'Astral Scout',
  },
  {
    id: 'focused',
    name: 'Focused',
    category: 'Intelligent',
    image: '/assets/mascot/focused.png',
    description: 'Precision navigator engineered for zero-distraction flow.',
    welcomeMessage: "Trajectory locked. Let's execute your goals cleanly.",
    accent: 'from-blue-500/35 via-indigo-500/30 to-cyan-400/35',
    cosmicIcon: 'target',
    starTag: 'Zenith Core',
  },
  {
    id: 'wise',
    name: 'Wise',
    category: 'Intelligent',
    image: '/assets/mascot/wise.png',
    description: 'Ancient starlit sage offering calm, lucid perspective.',
    welcomeMessage: 'Even across vast unknowns, a clear path always shines.',
    accent: 'from-indigo-400/35 via-purple-400/30 to-amber-300/25',
    cosmicIcon: 'eye',
    starTag: 'Alder Sage',
  },
  {
    id: 'creative',
    name: 'Creative',
    category: 'Intelligent',
    image: '/assets/mascot/creative.png',
    description: 'Nebula artist crafting stories, worlds, and bold ideas.',
    welcomeMessage: "Let's paint wild concepts across a blank cosmic canvas!",
    accent: 'from-violet-400/35 via-fuchsia-400/30 to-cyan-400/30',
    cosmicIcon: 'palette',
    starTag: 'Prism Muse',
  },

  // C. Futuristic AI Companions
  {
    id: 'cyber',
    name: 'Cyber',
    category: 'Futuristic',
    image: '/assets/mascot/cyber.png',
    description: 'High-speed neural cybernetic partner built for the future.',
    welcomeMessage: 'Connection established. Your cosmic AI companion is online.',
    accent: 'from-cyan-400/40 via-blue-500/35 to-indigo-500/35',
    cosmicIcon: 'cpu',
    starTag: 'Nexus Grid',
  },
  {
    id: 'robot',
    name: 'Robot',
    category: 'Futuristic',
    image: '/assets/mascot/robot.png',
    description: 'Friendly next-gen orbital droid with heart-lit optics.',
    welcomeMessage: 'Beep boop! Star-drive calibrated and ready to assist!',
    accent: 'from-sky-400/35 via-blue-500/30 to-violet-400/30',
    cosmicIcon: 'bot',
    starTag: 'Aegis Unit',
  },
  {
    id: 'hologram',
    name: 'Hologram',
    category: 'Futuristic',
    image: '/assets/mascot/hologram.png',
    description: 'Luminous spectral sprite woven from prism starlight.',
    welcomeMessage: 'Hologram stabilized. Ask me anything across the cosmos!',
    accent: 'from-cyan-400/40 via-violet-400/35 to-sky-400/35',
    cosmicIcon: 'prism',
    starTag: 'Lightwave',
  },
  {
    id: 'neon',
    name: 'Neon',
    category: 'Futuristic',
    image: '/assets/mascot/neon.png',
    description: 'Hyper-charged synth companion glowing in electric hues.',
    welcomeMessage: 'Charged at full frequency! Ready to build something iconic?',
    accent: 'from-fuchsia-500/35 via-cyan-400/35 to-indigo-500/35',
    cosmicIcon: 'radio',
    starTag: 'Synth Flux',
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    category: 'Futuristic',
    image: '/assets/mascot/galaxy.png',
    description: 'Celestial voyager guiding your brightest cosmic ambitions.',
    welcomeMessage: "Across every constellation and idea, let's chart your course.",
    accent: 'from-purple-500/40 via-indigo-500/35 to-fuchsia-400/35',
    cosmicIcon: 'orbit',
    starTag: 'Andromeda',
  },
  {
    id: 'quantum',
    name: 'Quantum',
    category: 'Futuristic',
    image: '/assets/mascot/quantum.png',
    description: 'Advanced golden-violet foresight and logic synthesizer.',
    welcomeMessage: "All timelines synchronized. Let's unlock brilliant answers.",
    accent: 'from-amber-400/30 via-violet-500/35 to-cyan-400/30',
    cosmicIcon: 'infinity',
    starTag: 'Singularity',
  },

  // D. Emotional Companions
  {
    id: 'surprised',
    name: 'Surprised',
    category: 'Emotional',
    image: '/assets/mascot/surprised.png',
    description: 'Wide-eyed stargazer thrilled by every new discovery.',
    welcomeMessage: "Whoa! What an incredible discovery—let's explore it!",
    accent: 'from-sky-400/35 via-cyan-400/30 to-purple-500/35',
    cosmicIcon: 'flare',
    starTag: 'Meteor Spark',
  },
  {
    id: 'sleepy',
    name: 'Sleepy',
    category: 'Emotional',
    image: '/assets/mascot/sleepy.png',
    description: 'Gentle midnight nebula companion moving at your pace.',
    welcomeMessage: "Soft stardust greetings... I'm here whenever you need me.",
    accent: 'from-indigo-400/35 via-violet-400/25 to-slate-400/30',
    cosmicIcon: 'cloudmoon',
    starTag: 'Midnight Mist',
  },
  {
    id: 'shy',
    name: 'Shy',
    category: 'Emotional',
    image: '/assets/mascot/shy.png',
    description: 'Sweet star-fox spirit—quiet, thoughtful, and deeply loyal.',
    welcomeMessage: "H-hi! Even in a huge universe, I'll always listen closely.",
    accent: 'from-rose-400/30 via-fuchsia-400/25 to-purple-500/30',
    cosmicIcon: 'flower',
    starTag: 'Aurora Whisper',
  },
  {
    id: 'cool',
    name: 'Cool',
    category: 'Emotional',
    image: '/assets/mascot/cool.png',
    description: 'Effortlessly stylish cosmic helper with poised composure.',
    welcomeMessage: "Zero turbulence ahead. We've completely got this.",
    accent: 'from-violet-500/35 via-cyan-400/25 to-blue-500/35',
    cosmicIcon: 'gem',
    starTag: 'Eclipse Ice',
  },
  {
    id: 'brave',
    name: 'Brave',
    category: 'Emotional',
    image: '/assets/mascot/brave.png',
    description: 'Fearless celestial protector ready for any bold quest.',
    welcomeMessage: 'No frontier is too vast when we explore it together!',
    accent: 'from-rose-500/35 via-amber-400/25 to-indigo-500/35',
    cosmicIcon: 'shield',
    starTag: 'Vanguard',
  },
  {
    id: 'dreamy',
    name: 'Dreamy',
    category: 'Emotional',
    image: '/assets/mascot/dreamy.png',
    description: 'Peaceful moonlit dreamer nurturing luminous imagination.',
    welcomeMessage: "Let's explore a universe filled with endless possibilities.",
    accent: 'from-indigo-400/35 via-purple-400/30 to-cyan-300/35',
    cosmicIcon: 'wand',
    starTag: 'Celestia',
  },
];

export const DEFAULT_COMPANION = COMPANION_CHARACTERS[0]; // Waving

export function getCompanionById(id?: string): CompanionCharacter | undefined {
  if (!id) return undefined;
  return COMPANION_CHARACTERS.find(c => c.id === id.toLowerCase());
}

export function getCompanionByImage(image?: string): CompanionCharacter | undefined {
  if (!image) return undefined;
  return COMPANION_CHARACTERS.find(c => c.image === image);
}

export function resolveUserCompanion(user?: {
  companionId?: string;
  companionName?: string;
  avatar?: string;
} | null): CompanionCharacter {
  if (!user) return DEFAULT_COMPANION;
  return (
    getCompanionById(user.companionId) ||
    getCompanionByImage(user.avatar) ||
    DEFAULT_COMPANION
  );
}
