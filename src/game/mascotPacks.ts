export interface MascotPack {
  id: string
  name: string
  description: string
  /** Points needed to unlock; 0 means you own it from the start. */
  price: number
  /** Photo pack: pictures come from src/assets/<id>/<happy|sad|neutral>/. */
  photos?: boolean
  /** Extra income when this mascot manages a Market department (0.2 = +20%). */
  managerBonus: number
}

export const DEFAULT_PACK = 'fox'

export const MASCOT_PACKS: MascotPack[] = [
  {
    id: 'fox',
    name: 'Fenn the Fox',
    description: 'Your study buddy from day one. Wiggles its ears when you’re right and droops them when you miss.',
    price: 0,
    managerBonus: 0.1,
  },
  {
    id: 'cat',
    name: 'Miso the Cat',
    description: 'A cozy grey tabby. Wiggles its ears when you’re right and lets them flop when you miss.',
    price: 1500,
    managerBonus: 0.2,
  },
  {
    id: 'sprout',
    name: 'Sprout the Plant',
    description: 'Grows with your knowledge: waves its leaves and blooms when you’re right, wilts when you miss.',
    price: 3000,
    managerBonus: 0.3,
  },
  {
    id: 'axolotl',
    name: 'Lumi the Axolotl',
    description: 'Always smiling, even underwater. Flutters its gills when you’re right and droops them when you miss.',
    price: 6000,
    managerBonus: 0.4,
  },
  {
    // The id must match the folder name: src/assets/unicorn/.
    id: 'unicorn',
    name: 'Unicorn pack',
    description: 'A photo pack with its own reactions: curious, cheering and upset.',
    price: 10000,
    managerBonus: 0.6,
    photos: true,
  },
  {
    id: 'pingu',
    name: 'Pingu pack',
    description: 'Pingu photo reactions: curious while you think, cheering when you’re right, very upset when you’re not.',
    price: 20000,
    managerBonus: 1,
    photos: true,
  },
]

export const packsById = new Map(MASCOT_PACKS.map((p) => [p.id, p]))
