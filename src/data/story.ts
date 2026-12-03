/** Story text for DINOWORLD. Edit freely. */
import { TOTAL_WORD } from './dinosaurs';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const GAME = {
  title: 'DINOWORLD',
  tagline: 'Little Eggs. Big Adventures.',
};

export const MAMA = {
  name: 'Mama Dino',
  role: 'The caring guardian of the Prehistoric Hatchery',
  intro: [
    { head: 'Oh no!', text: `My ${TOTAL_WORD} little eggs are missing!` },
    { head: 'Oh dear…', text: "They were supposed to be safely tucked in their nest, but now they've disappeared everywhere!" },
    { head: 'Please…', text: 'Can you help me find my little babies?' },
    { head: 'Thank you!', text: "I'll be waiting right here. Please bring them all home!" },
  ],
  reunion: [
    'YOU DID IT!',
    'You found all my little babies!',
    'Thank you for bringing my family back together.',
    "You're officially the best dinosaur explorer EVER!",
  ],
};

export const MISSION = {
  title: 'Your Mission',
  subtitle: `Find all ${TOTAL_WORD} babies!`,
  steps: [
    // each step gets a tiny spotted egg in its own colour (egg colour, spot colour)
    { egg: ['#FFC9A3', '#F28A5B'], text: 'Explore your surroundings.' },
    { egg: ['#FFE48A', '#F2B33D'], text: 'Discover a hidden egg.' },
    { egg: ['#C8EDA8', '#6FBF4A'], text: 'Tap to hatch it.' },
    { egg: ['#A9E6E0', '#3FB7AC'], text: 'Make a new dino friend.' },
    { egg: ['#CFD3FF', '#7C84E8'], text: `Collect all ${TOTAL_WORD} babies.` },
    { egg: ['#FFC4DC', '#EE6FA5'], text: 'Return to Mama Dino.' },
  ],
};

export const HINTS = {
  scanning: 'Scan your surroundings to find a dinosaur egg!',
  found: 'Something tiny might be hiding around here…',
  place: 'Tap the big button to uncover the egg!',
  tapEgg: 'An egg! Tap it to hatch.',
  marker: 'Point your camera at a DINOWORLD egg marker!',
  hatching: "It's Hatching!",
};

export const COMPLETE = {
  title: 'Adventure Complete!',
  checklist: [`All ${TOTAL_WORD} babies found`, 'Dino family reunited', 'Explorer status: LEGENDARY!'],
};

export { cap };
