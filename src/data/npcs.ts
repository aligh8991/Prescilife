import { PALETTE } from '../core/config';
import type { CharacterOpts } from '../art/characters/character';
import type { TileCoord } from '../world/WorldMap';

export interface ScheduleEntry {
  from: number;
  to: number;
  spot: TileCoord;
  patrol?: TileCoord[];
}

export interface DialogueChoice {
  label: string;
  next?: string;
  friendship?: number;
}

export interface DialogueNode {
  text: string;
  choices?: DialogueChoice[];
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  appearance: CharacterOpts;
  schedule: ScheduleEntry[];
  dialogue: Record<string, DialogueNode>;
  start: (hour: number, friendship: number) => string;
}

const t = (tx: number, ty: number): TileCoord => ({ tx, ty });

const kira: NpcDef = {
  id: 'kira',
  name: 'Kira',
  role: 'Noodle vendor',
  appearance: { skin: 0xd9a47c, hair: PALETTE.magenta, jacket: 0x5a1f4f, pants: 0x1b1030, accent: PALETTE.cyan, cyberEye: false, cyberArm: false, hairStyle: 1, jacketStyle: 1 },
  schedule: [{ from: 6, to: 23, spot: t(28, 19) }],
  start: (hour, f) => (f === 0 ? 'intro' : hour >= 18 ? 'evening' : 'day'),
  dialogue: {
    intro: {
      text: 'Fresh off the lift, huh? You have that dazed look. I am Kira. Best synth-noodles on Midway, and the only ones that do not taste like battery acid.',
      choices: [
        { label: 'Sounds good.', next: 'advice', friendship: 1 },
        { label: 'Just looking around.', next: 'bye' },
      ],
    },
    advice: {
      text: 'Word of advice: Midway is friendly, Lowlight is not, and the Drain will eat you alive. Rook, the fixer, works the plaza and the east side. He pays cash for quiet work.',
      choices: [{ label: 'Thanks, Kira.', next: 'bye' }],
    },
    bye: { text: 'Come back hungry.' },
    day: {
      text: 'Bowl of the day is spicy kelp and neon eel. Do not ask what the eel was before.',
      choices: [
        { label: 'Any news?', next: 'news' },
        { label: 'See you.', next: 'bye' },
      ],
    },
    news: {
      text: 'Couriers say the lifts up to Skyline Terrace are locked down again. The corps never like us wandering up there.',
      choices: [{ label: 'Good to know.', next: 'bye', friendship: 1 }],
    },
    evening: {
      text: 'Last bowls before the night shift. The neon looks nicer after dark, I think.',
      choices: [{ label: 'Night, Kira.', next: 'bye' }],
    },
  },
};

const rook: NpcDef = {
  id: 'rook',
  name: 'Rook',
  role: 'Fixer',
  appearance: { skin: 0x8a553a, hair: 0x1b1030, jacket: 0x3a3a3f, pants: 0x2a2f5a, accent: 0xffe45e, cyberEye: true, cyberArm: true, hairStyle: 3, jacketStyle: 2 },
  schedule: [
    { from: 9, to: 18, spot: t(50, 21) },
    { from: 18, to: 2, spot: t(68, 26) },
  ],
  start: (hour, f) => (f === 0 ? 'intro' : hour >= 18 || hour < 6 ? 'night' : 'day'),
  dialogue: {
    intro: {
      text: 'You are the new face. Name is Rook. I connect people who need things done with people who do not ask why. Gigs open up once you have gear and a reputation.',
      choices: [
        { label: 'I want in.', next: 'in', friendship: 1 },
        { label: 'Not yet.', next: 'bye' },
      ],
    },
    in: { text: 'Patience. Get your gear sorted, then find me. I will have something small first: data runs, nothing loud.' },
    bye: { text: 'Do not linger in the open too long.' },
    day: {
      text: 'Quiet day. Quiet is bad for business and good for your health.',
      choices: [
        { label: 'Any work?', next: 'work' },
        { label: 'Later.', next: 'bye' },
      ],
    },
    work: {
      text: 'Not yet. The gig board opens soon. Keep your head down and your cred up.',
      choices: [{ label: 'Understood.', next: 'bye', friendship: 1 }],
    },
    night: {
      text: 'After dark the arcade strip gets interesting. Watch your back near the vending machines.',
      choices: [{ label: 'Noted.', next: 'bye' }],
    },
  },
};

const mox: NpcDef = {
  id: 'mox',
  name: 'Doc Mox',
  role: 'Ripperdoc',
  appearance: { skin: 0xe8d8f0, hair: 0xe8e0c8, jacket: 0xd8d4ee, pants: 0x1f4a55, accent: 0x3dff9a, cyberEye: true, cyberArm: false, hairStyle: 4, jacketStyle: 2 },
  schedule: [{ from: 10, to: 20, spot: t(75, 26) }],
  start: (_hour, f) => (f === 0 ? 'intro' : 'day'),
  dialogue: {
    intro: {
      text: 'Doc Mox. Chrome, chips, the occasional emergency stitch. I work cheap if you do not bleed on my floor.',
      choices: [
        { label: 'What can you install?', next: 'chrome', friendship: 1 },
        { label: 'Just passing.', next: 'bye' },
      ],
    },
    chrome: { text: 'Optics, reflex boosters, a decent arm if you are patient. Come back when you can pay. The clinic opens up soon.' },
    bye: { text: 'Mind the street. People here forget to look up.' },
    day: {
      text: 'Slow shift. Everyone wants upgrades, nobody wants the bill.',
      choices: [
        { label: 'Tell me about cyberware.', next: 'chrome' },
        { label: 'Take care.', next: 'bye' },
      ],
    },
  },
};

const juno: NpcDef = {
  id: 'juno',
  name: 'Juno',
  role: 'Courier',
  appearance: { skin: 0xb67a56, hair: PALETTE.cyan, jacket: 0x1f4a55, pants: 0x3a3a3f, accent: PALETTE.magenta, cyberEye: false, cyberArm: true, hairStyle: 2, jacketStyle: 0 },
  schedule: [{ from: 7, to: 22, spot: t(3, 28), patrol: [t(3, 28), t(76, 28), t(76, 29), t(3, 29)] }],
  start: (_hour, f) => (f === 0 ? 'intro' : 'day'),
  dialogue: {
    intro: {
      text: 'Cannot talk long, I am on the clock. Juno, courier. If it fits in a bag, I will get it across Neoluna before you finish blinking.',
      choices: [
        { label: 'Any tips for a newcomer?', next: 'tips', friendship: 1 },
        { label: 'Go, go.', next: 'bye' },
      ],
    },
    tips: { text: 'Learn the street grid. Sidewalks are safe, the avenue is fast, and the vending machines never give change.' },
    bye: { text: 'Catch you on the next lap.' },
    day: {
      text: 'Three drops left today. Rain makes the neon pretty and my boots wet.',
      choices: [{ label: 'Keep moving.', next: 'bye' }],
    },
  },
};

const vex: NpcDef = {
  id: 'vex',
  name: 'Vex',
  role: 'Hacker kid',
  appearance: { skin: 0xf1c9a5, hair: 0x9b5cff, jacket: 0x2a2f5a, pants: 0x1b1030, accent: 0x3dff9a, cyberEye: true, cyberArm: false, hairStyle: 4, jacketStyle: 1 },
  schedule: [{ from: 14, to: 3, spot: t(5, 44) }],
  start: (_hour, f) => (f === 0 ? 'intro' : 'day'),
  dialogue: {
    intro: {
      text: 'Shh. I am in the middle of something. ...Fine. Vex. I break into things so the corps can improve their security. They do not pay me for it.',
      choices: [
        { label: 'Teach me?', next: 'teach', friendship: 1 },
        { label: 'Good luck.', next: 'bye' },
      ],
    },
    teach: { text: 'Netrunning is patterns. Find the rhythm and the lock opens. I will show you the basics once you have a deck.' },
    bye: { text: 'Do not tell anyone you saw me.' },
    day: {
      text: 'Their firewall has a heartbeat. Sixty-two beats a minute. Almost sweet.',
      choices: [{ label: 'Creepy. Bye.', next: 'bye' }],
    },
  },
};

export const NPCS: NpcDef[] = [kira, rook, mox, juno, vex];
