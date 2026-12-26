import { describe, expect, it } from 'vitest'
import { gaze, sector, SECTOR_CELL } from '../src/aim'

const polar = (degrees: number, distance: number) => {
  const a = (degrees * Math.PI) / 180
  return [Math.cos(a) * distance, Math.sin(a) * distance] as const
}

describe('gaze', () => {
  it('is zero when the pointer is on the centre', () => {
    expect(gaze(0, 0)).toEqual({ x: 0, y: 0 })
  })

  it('has magnitude 1 beyond the range', () => {
    const g = gaze(3000, -4000, 260)
    expect(Math.hypot(g.x, g.y)).toBeCloseTo(1)
    expect(g.x).toBeCloseTo(0.6)
    expect(g.y).toBeCloseTo(-0.8)
  })

  it('scales with distance inside the range', () => {
    const g = gaze(130, 0, 260)
    expect(g).toEqual({ x: 0.5, y: 0 })
  })
})

describe('sector', () => {
  it('is centre inside the dead zone', () => {
    expect(sector(30, 30, 2, 70)).toBe(-1)
  })

  it('finds all eight sectors clockwise from the right', () => {
    for (let s = 0; s < 8; s++) {
      expect(sector(...polar(s * 45, 200), -1)).toBe(s)
    }
  })

  it('holds the previous sector just past its border', () => {
    expect(sector(...polar(22.5 + 3, 200), 0)).toBe(0)
  })

  it('releases the previous sector well past its border', () => {
    expect(sector(...polar(22.5 + 10, 200), 0)).toBe(1)
  })

  it('handles the wrap between the last sector and the first', () => {
    expect(sector(...polar(-10, 200), 7)).toBe(0)
  })
})

describe('SECTOR_CELL', () => {
  it('maps sectors to row-major cells of a 3x3 sheet', () => {
    expect(SECTOR_CELL[0]).toBe(5) // right
    expect(SECTOR_CELL[2]).toBe(7) // down
    expect(SECTOR_CELL[4]).toBe(3) // left
    expect(SECTOR_CELL[5]).toBe(0) // up-left
    expect(SECTOR_CELL[6]).toBe(1) // up
    expect([...SECTOR_CELL].sort()).toEqual([0, 1, 2, 3, 5, 6, 7, 8])
  })
})
