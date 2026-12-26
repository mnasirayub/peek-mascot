/** Where the mascot should look, as a vector inside the unit disc. */
export function gaze(dx: number, dy: number, range = 260): { x: number; y: number } {
  const distance = Math.hypot(dx, dy)
  if (distance === 0) return { x: 0, y: 0 }
  const reach = Math.min(1, distance / range) / distance
  return { x: dx * reach, y: dy * reach }
}

const COUNT = 8
const STEP = (Math.PI * 2) / COUNT
const HOLD = 0.12

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

/**
 * Eight-way direction for sprite sheets: -1 is centre, otherwise 0-7 clockwise from the
 * right (screen y points down). The previous sector is held a little past its border so
 * the head does not flicker when the pointer rides the line between two.
 */
export function sector(dx: number, dy: number, previous: number, deadZone = 70): number {
  if (Math.hypot(dx, dy) < deadZone) return -1
  const angle = Math.atan2(dy, dx)
  if (previous >= 0 && Math.abs(wrap(angle - previous * STEP)) < STEP / 2 + HOLD) return previous
  return (Math.round(angle / STEP) + COUNT) % COUNT
}

/** Sector 0-7 to the row-major cell of a 3x3 sheet whose middle cell (4) faces the viewer. */
export const SECTOR_CELL: readonly number[] = [5, 8, 7, 6, 3, 0, 1, 2]
