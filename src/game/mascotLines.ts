export type Mood = 'idle' | 'happy' | 'sad'

// Kept general so they fit every lecture.
const LINES: Record<Mood, string[]> = {
  idle: [
    'You’ve got this!',
    'Take your time… well, a little time.',
    'Read carefully, then go!',
    'I believe in you!',
  ],
  happy: [
    'Nailed it!',
    'Brilliant!',
    'Commit that to memory!',
    'You’re on fire!',
    'Exactly right!',
  ],
  sad: [
    'Oof… not this time!',
    'No worries, we’ll retry that one.',
    'Even experts miss sometimes.',
    'That one goes back in the queue.',
  ],
}

/** Picks a line for the mood. `seed` keeps the line stable while a card is on screen. */
export function mascotLine(mood: Mood, seed: number): string {
  const lines = LINES[mood]
  return lines[seed % lines.length]
}
