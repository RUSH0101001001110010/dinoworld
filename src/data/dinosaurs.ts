/**
 * DINOWORLD character data.
 * Edit names, colours, dialogue and facts here — the game logic reads everything from this file.
 *
 * Colours are sampled from the approved character lineup (reference/character-lineup.jpg)
 * and drive both the 2D UI accents and the procedural 3D AR models.
 * Personalities and dialogue are playful fiction; `facts` are real palaeontology.
 */

export type DinoId = 'tricky' | 'chompy' | 'spike' | 'noodles' | 'pebble' | 'bubbles' | 'floppy';

export interface DinoColors {
  body: string;
  belly: string;
  accent: string;   // horns / plates / crest / wings
  spot: string;     // spots, stripes, darker details
  cheek: string;
  face?: string;    // lighter face (Tricky)
  armor?: string;   // armoured back (Pebble)
}

export interface DinoVoice { pitch: number; syllables: number; wave: OscillatorType; speechPitch: number; speechRate: number }
export interface Trait { label: string; icon: string }

export interface Dinosaur {
  id: DinoId;
  order: number;
  name: string;
  species: string;
  scientificName: string;
  meaning: string;
  period: string;
  diet: 'Herbivore' | 'Carnivore';
  personality: string;
  traits: Trait[];
  colors: DinoColors;
  /** soft background tint used behind the character on profile / friend screens */
  tint: string;
  hatchGreeting: string;
  introduction: string;
  tapLines: string[];
  facts: string[];
  funFact: string;
  voice: DinoVoice;
  marker: { bg: string; ink: string };
  art: string;
  thumb: string;
  /** true for characters that fly (hover + wing flaps) */
  flies?: boolean;
}

const art = (id: string) => `/assets/characters/${id}/${id}.png`;
const thumb = (id: string) => `/assets/characters/${id}/${id}-thumb.png`;

export const DINOSAURS: Dinosaur[] = [
  {
    id: 'tricky', order: 1, name: 'Tricky', species: 'Triceratops', scientificName: 'Triceratops horridus', meaning: '“Three-horned face”',
    period: 'Late Cretaceous · about 68–66 million years ago', diet: 'Herbivore',
    personality: 'Sweet, confident, cheeky and slightly bossy.',
    traits: [{ label: 'Confident', icon: '👑' }, { label: 'Cheeky', icon: '😊' }, { label: 'Bossy', icon: '⚡' }],
    colors: { body: '#7DC243', belly: '#F6D84A', accent: '#FBE7B5', spot: '#68AE36', cheek: '#FF9E9E', face: '#B9E06C' },
    tint: '#F9C46B',
    hatchGreeting: "HIIII! Is that you?! I've been waiting inside that egg FOREVER. Anyway, I'm Tricky. Wanna be friends?",
    introduction: "Three horns, one big attitude and absolutely no understanding of personal space. That's me!",
    tapLines: ['Did someone say snacks?', 'Boop me again. I dare you.', 'I am the boss of this table now.'],
    facts: [
      'Lived during the Late Cretaceous, about 68–66 million years ago, in western North America.',
      'Had three facial horns: two long brow horns and a shorter one on its nose.',
      'Had a large bony frill at the back of its skull.',
      'Was a herbivore that sliced tough plants with a parrot-like beak.',
    ],
    funFact: 'Its skull is one of the largest of any land animal ever found.',
    voice: { pitch: 700, syllables: 3, wave: 'triangle', speechPitch: 1.8, speechRate: 1.1 },
    marker: { bg: '#E7F5D2', ink: '#24501A' }, art: art('tricky'), thumb: thumb('tricky'),
  },
  {
    id: 'chompy', order: 2, name: 'Chompy', species: 'Tyrannosaurus rex', scientificName: 'Tyrannosaurus rex', meaning: '“Tyrant lizard king”',
    period: 'Late Cretaceous · about 68–66 million years ago', diet: 'Carnivore',
    personality: 'Cheerful, dramatic, energetic and playful.',
    traits: [{ label: 'Dramatic', icon: '🎭' }, { label: 'Energetic', icon: '⚡' }, { label: 'Playful', icon: '🎈' }],
    colors: { body: '#F7953B', belly: '#FFD27A', accent: '#FFFFFF', spot: '#E2792C', cheek: '#FF8A8A' },
    tint: '#FFD9A0',
    hatchGreeting: "RAAAWR! ...Wait, why aren't you running? Hi, I'm Chompy. I'm VERY scary. Wanna be friends?",
    introduction: "Rawr! Did I scare you? No? Okay, I'll practise.",
    tapLines: ['RAWR! That means hello.', 'My arms are small but my dreams are HUGE.', 'Was that scary? Be honest.'],
    facts: [
      'Was a large carnivorous theropod dinosaur.',
      'Had extremely powerful jaws — one of the strongest bites of any land animal.',
      'Had very small forelimbs with just two fingers each.',
      'Lived during the Late Cretaceous, about 68–66 million years ago, in North America.',
    ],
    funFact: 'Its teeth could grow longer than a banana, root included.',
    voice: { pitch: 480, syllables: 2, wave: 'triangle', speechPitch: 1.55, speechRate: 1.12 },
    marker: { bg: '#FFE3BC', ink: '#6B2E0B' }, art: art('chompy'), thumb: thumb('chompy'),
  },
  {
    id: 'spike', order: 3, name: 'Spike', species: 'Stegosaurus', scientificName: 'Stegosaurus stenops', meaning: '“Roof lizard”',
    period: 'Late Jurassic · about 155–145 million years ago', diet: 'Herbivore',
    personality: 'Shy, sweet and slightly awkward.',
    traits: [{ label: 'Shy', icon: '🙈' }, { label: 'Sweet', icon: '🍬' }, { label: 'Awkward', icon: '🤭' }],
    colors: { body: '#A6AEEC', belly: '#E9ECFF', accent: '#F6D27A', spot: '#8790DC', cheek: '#FF9EC4' },
    tint: '#D6DAFF',
    hatchGreeting: "Oh! Um... hi. Sorry, I wasn't expecting company. I'm Spike. Would you... maybe... be my friend?",
    introduction: "I'm not spiky. I'm just naturally fashionable.",
    tapLines: ["Please don't touch my fabulous back plates.", "Eep! Oh, it's just you.", 'Do my plates look okay today?'],
    facts: [
      'Had two rows of large, distinctive plates along its back.',
      'Had four long spikes on the end of its tail for defence.',
      'Was a herbivore that ate low-growing plants.',
      'Lived during the Late Jurassic Period, about 155–145 million years ago.',
    ],
    funFact: 'Its brain was tiny compared with its body — roughly the size of a lime.',
    voice: { pitch: 860, syllables: 2, wave: 'sine', speechPitch: 1.9, speechRate: 1.0 },
    marker: { bg: '#E6E8FF', ink: '#2E3170' }, art: art('spike'), thumb: thumb('spike'),
  },
  {
    id: 'noodles', order: 4, name: 'Noodles', species: 'Brachiosaurus', scientificName: 'Brachiosaurus altithorax', meaning: '“Arm lizard”',
    period: 'Late Jurassic · about 154–150 million years ago', diet: 'Herbivore',
    personality: 'Gentle, curious and slightly clumsy.',
    traits: [{ label: 'Gentle', icon: '🌿' }, { label: 'Curious', icon: '🔍' }, { label: 'Clumsy', icon: '🙃' }],
    colors: { body: '#8DCB6C', belly: '#F6E9C2', accent: '#76B957', spot: '#73B556', cheek: '#FFA9B5' },
    tint: '#CDEBB5',
    hatchGreeting: "Whoooa, the world is so BIG! Oh, hello down there! I'm Noodles. Can we be friends?",
    introduction: 'Hello down there! Sorry, I sometimes forget how tall I am.',
    tapLines: ['I can see everything from up here!', 'Oops, did I bump the ceiling again?', 'Is that a cloud or a snack?'],
    facts: [
      'Had a very long neck that it probably held high to reach tall trees.',
      'Had front legs that were longer than its hind legs.',
      'Was a herbivore that ate leaves from the tops of trees.',
      'Lived during the Late Jurassic, about 154–150 million years ago, in North America.',
    ],
    funFact: 'An adult could be about as tall as a four-storey building.',
    voice: { pitch: 560, syllables: 4, wave: 'sine', speechPitch: 1.65, speechRate: 0.95 },
    marker: { bg: '#E4F4D8', ink: '#1D4A16' }, art: art('noodles'), thumb: thumb('noodles'),
  },
  {
    id: 'pebble', order: 5, name: 'Pebble', species: 'Ankylosaurus', scientificName: 'Ankylosaurus magniventris', meaning: '“Fused lizard”',
    period: 'Late Cretaceous · about 68–66 million years ago', diet: 'Herbivore',
    personality: 'Protective, sleepy and adorable.',
    traits: [{ label: 'Protective', icon: '🛡️' }, { label: 'Sleepy', icon: '😴' }, { label: 'Huggable', icon: '🤗' }],
    colors: { body: '#F6C657', belly: '#FFE6A8', accent: '#F7E6C2', spot: '#E2A93A', cheek: '#FFAE8F', armor: '#4B4F68' },
    tint: '#FFE3A3',
    hatchGreeting: "*yaaawn* ...Five more minutes... Oh! Hello. I'm Pebble. I'll protect you. Friends?",
    introduction: "Don't worry. I'm tiny, tough and professionally huggable.",
    tapLines: ["I'm basically a walking tank. A cute one.", 'Zzz... huh? I was resting my eyes.', 'Nobody messes with my friends.'],
    facts: [
      'Was covered in extensive body armour made of bony plates called osteoderms.',
      'Had a heavy, powerful club at the end of its tail.',
      'Was a herbivore that ate low-growing plants.',
      'Lived during the Late Cretaceous, about 68–66 million years ago, in North America.',
    ],
    funFact: 'Even its eyelids had bony armour.',
    voice: { pitch: 520, syllables: 2, wave: 'triangle', speechPitch: 1.5, speechRate: 0.92 },
    marker: { bg: '#FFF0C8', ink: '#3E3A1A' }, art: art('pebble'), thumb: thumb('pebble'),
  },
  {
    id: 'bubbles', order: 6, name: 'Bubbles', species: 'Parasaurolophus', scientificName: 'Parasaurolophus walkeri', meaning: '“Near crested lizard”',
    period: 'Late Cretaceous · about 76–73 million years ago', diet: 'Herbivore',
    personality: 'Musical, bubbly and cheerful.',
    traits: [{ label: 'Musical', icon: '🎵' }, { label: 'Bubbly', icon: '🫧' }, { label: 'Cheerful', icon: '😄' }],
    colors: { body: '#F89F4E', belly: '#FFDDAE', accent: '#E2623D', spot: '#E5823A', cheek: '#FF8FA0' },
    tint: '#FFC9B5',
    hatchGreeting: "Toot-toot! Ta-daaa! I made it! I'm Bubbles and this is my big debut. Be my friend?",
    introduction: 'I have a built-in trumpet. Concert tickets are available.',
    tapLines: ['Should I sing you a song?', 'Toot! That was a high note.', 'La la laaa! Encore? Encore!'],
    facts: [
      'Had a long, hollow crest that curved backwards from its head.',
      'Scientists think the crest may have helped it make deep, trumpet-like calls.',
      'Was a herbivore with a duck-like beak.',
      'Lived during the Late Cretaceous, about 76–73 million years ago, in North America.',
    ],
    funFact: 'It could walk on two legs or on all four.',
    voice: { pitch: 640, syllables: 5, wave: 'sine', speechPitch: 1.85, speechRate: 1.08 },
    marker: { bg: '#FFE4D2', ink: '#6B2416' }, art: art('bubbles'), thumb: thumb('bubbles'),
  },
  {
    id: 'floppy', order: 7, name: 'Floppy', species: 'Pterodactylus', scientificName: 'Pterodactylus antiquus', meaning: '“Winged finger”',
    period: 'Late Jurassic · about 150 million years ago', diet: 'Carnivore',
    personality: 'Adventurous, chatty and a bit of a show-off flyer.',
    traits: [{ label: 'Adventurous', icon: '🧭' }, { label: 'Chatty', icon: '💬' }, { label: 'Show-off', icon: '✨' }],
    colors: { body: '#FFC845', belly: '#FFF0C9', accent: '#F7A04C', spot: '#F2AE33', cheek: '#FF9E8A' },
    tint: '#FFE6A0',
    hatchGreeting: "Wheee! I'm out! I'm Floppy, and technically I'm not a dinosaur — but I AM fabulous. Friends?",
    introduction: "I'm a pterosaur, not a dinosaur. But I'll let it slide because you're cute.",
    tapLines: ['Wheee! Watch me loop-de-loop!', "Bird? Plane? Nope, it's Floppy!", 'Got any fish? Asking for me.'],
    facts: [
      'Was a pterosaur — a flying reptile and a close cousin of the dinosaurs, not a dinosaur itself.',
      'Its wings were made of skin stretched from one very long fourth finger.',
      'Had a long, narrow beak with small teeth for catching fish and small animals.',
      'Lived during the Late Jurassic, about 150 million years ago, in what is now Germany.',
    ],
    funFact: 'It was described in 1784 — one of the very first flying reptiles ever discovered.',
    voice: { pitch: 960, syllables: 3, wave: 'sine', speechPitch: 2.0, speechRate: 1.15 },
    marker: { bg: '#FFF2C8', ink: '#5A3A08' }, art: art('floppy'), thumb: thumb('floppy'), flies: true,
  },
];

/** `worried` is made by tools/mama_worried.py for the "Meet Mama" screen — her eggs are missing */
export const MAMA_ART = { art: art('mama'), thumb: thumb('mama'), worried: '/assets/characters/mama/mama-worried.png' };

export const DINO_BY_ID: Record<DinoId, Dinosaur> = Object.fromEntries(DINOSAURS.map((d) => [d.id, d])) as Record<DinoId, Dinosaur>;

export const TOTAL_DINOS = DINOSAURS.length;
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const TOTAL_WORD = WORDS[TOTAL_DINOS] ?? String(TOTAL_DINOS);
