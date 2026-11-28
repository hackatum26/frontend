export interface MascotPack {
  id: string
  name: string
  description: string
  /** Points needed to unlock; 0 means you own it from the start. */
  price: number
}

export const DEFAULT_PACK = 'fox'

export const MASCOT_PACKS: MascotPack[] = [
  {
    id: 'fox',
    name: 'Fenn the Fox',
    description: 'Your study buddy from day one. Wiggles its ears when you’re right and droops them when you miss.',
    price: 0,
  },
  {
    id: 'pingu',
    name: 'Pingu pack',
    description: 'Pingu photo reactions: curious while you think, cheering when you’re right, very upset when you’re not.',
    price: 20000,
  },
]

export const packsById = new Map(MASCOT_PACKS.map((p) => [p.id, p]))
