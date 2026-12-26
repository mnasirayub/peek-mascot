// Runs in a browser page (canvas does the image work). Turns two raw 3x3 source sheets
// into two aligned 1080px atlases: every frame is pinned on its shoulders so the body
// stays put while the head turns, and the reactions sheet is scaled to match.
//
//   const { directions, reactions, report } = await buildSheets('/path/name')
//   // expects /path/name-directions.png and /path/name-reactions.png
//   // optional second argument: { reactionScale: 1 }
window.buildSheets = async function buildSheets(base, options = {}) {
  const TILE = 360
  const BAND = 0.05
  const BOTTOM = 0.93
  const FADE = 0.12

  const load = (url) =>
    new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('cannot load ' + url))
      image.src = url
    })

  // Largest connected opaque blob: the character, without floating hearts or slivers
  // that leaked in from a neighbouring cell.
  function mainBlob(alpha, size) {
    const labels = new Int32Array(size * size)
    const stack = new Int32Array(size * size)
    let best = 0
    let bestCount = 0
    let next = 0
    for (let start = 0; start < alpha.length; start++) {
      if (alpha[start] < 128 || labels[start]) continue
      const label = ++next
      let top = 0
      let count = 0
      stack[top++] = start
      labels[start] = label
      while (top) {
        const p = stack[--top]
        count++
        const x = p % size
        if (x > 0 && alpha[p - 1] >= 128 && !labels[p - 1]) (labels[p - 1] = label), (stack[top++] = p - 1)
        if (x < size - 1 && alpha[p + 1] >= 128 && !labels[p + 1]) (labels[p + 1] = label), (stack[top++] = p + 1)
        if (p >= size && alpha[p - size] >= 128 && !labels[p - size]) (labels[p - size] = label), (stack[top++] = p - size)
        if (p < alpha.length - size && alpha[p + size] >= 128 && !labels[p + size]) (labels[p + size] = label), (stack[top++] = p + size)
      }
      if (count > bestCount) (bestCount = count), (best = label)
    }
    return { labels, best }
  }

  function tiles(image) {
    const size = Math.floor(image.naturalWidth / 3)
    const out = []
    for (let i = 0; i < 9; i++) {
      const canvas = new OffscreenCanvas(size, size)
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(image, (i % 3) * size, Math.floor(i / 3) * size, size, size, 0, 0, size, size)
      const data = context.getImageData(0, 0, size, size)
      const alpha = new Uint8Array(size * size)
      for (let p = 0; p < alpha.length; p++) alpha[p] = data.data[p * 4 + 3]
      const { labels, best } = mainBlob(alpha, size)

      // Erase leaked fragments: any other blob that touches the edge of the cell.
      const leaked = new Set()
      for (let k = 0; k < size; k++) {
        for (const p of [k, (size - 1) * size + k, k * size, k * size + size - 1]) {
          if (labels[p] && labels[p] !== best) leaked.add(labels[p])
        }
      }
      if (leaked.size) {
        for (let p = 0; p < alpha.length; p++) if (leaked.has(labels[p])) data.data[p * 4 + 3] = 0
        context.putImageData(data, 0, 0)
      }

      let floor = 0
      let top = size
      for (let p = 0; p < alpha.length; p++) {
        if (labels[p] !== best) continue
        const y = (p / size) | 0
        if (y > floor) floor = y
        if (y < top) top = y
      }
      let left = size
      let right = 0
      for (let y = Math.max(0, floor - Math.round(size * BAND)); y <= floor; y++) {
        for (let x = 0; x < size; x++) {
          if (labels[y * size + x] !== best) continue
          if (x < left) left = x
          if (x > right) right = x
        }
      }
      out.push({ canvas, size, floor, top, cx: (left + right) / 2, width: right - left })
    }
    return out
  }

  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
  const spread = (values) => (Math.max(...values) - Math.min(...values)) / mean(values)

  const [directions, reactions] = await Promise.all([
    load(base + '-directions.png').then(tiles),
    load(base + '-reactions.png').then(tiles),
  ])
  const size = directions[0].size
  const shoulders = mean(directions.map((t) => t.width))
  // Shoulder width is the default yardstick. When a reactions sheet draws the shoulders
  // differently but the head the same size, pass { reactionScale } to override it.
  const match = options.reactionScale ?? Math.min(1.2, Math.max(0.8, shoulders / mean(reactions.map((t) => t.width))))

  // Place every frame so its shoulders sit at the same spot, then find one square crop
  // that holds all eighteen, with the body's bottom edge at a fixed height.
  const placed = [...directions.map((t) => ({ t, scale: 1 })), ...reactions.map((t) => ({ t, scale: match }))].map(
    ({ t, scale }) => ({
      t,
      scale,
      x: -t.cx * scale,
      y: -t.floor * scale,
      topEdge: (t.top - t.floor) * scale - size * 0.14,
    }),
  )
  const height = -Math.min(...placed.map((p) => p.topEdge))
  const side = Math.max(height / BOTTOM, size * 0.8)

  function atlas(frames) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = TILE * 3
    const context = canvas.getContext('2d')
    context.imageSmoothingQuality = 'high'
    const k = TILE / side
    frames.forEach((frame, i) => {
      const cell = new OffscreenCanvas(TILE, TILE)
      const c = cell.getContext('2d')
      c.imageSmoothingQuality = 'high'
      const drawn = frame.t.size * frame.scale * k
      c.drawImage(frame.t.canvas, TILE / 2 + frame.x * k, TILE * BOTTOM + frame.y * k, drawn, drawn)
      // Dissolve the square cut at the bottom of the bust.
      // One fill over the whole cell: with destination-in, anything outside the filled
      // shape is erased, so the opaque part and the ramp have to be a single gradient.
      const fade = c.createLinearGradient(0, 0, 0, TILE)
      fade.addColorStop(0, 'rgba(0,0,0,1)')
      fade.addColorStop(BOTTOM - FADE, 'rgba(0,0,0,1)')
      fade.addColorStop(BOTTOM, 'rgba(0,0,0,0)')
      fade.addColorStop(1, 'rgba(0,0,0,0)')
      c.globalCompositeOperation = 'destination-in'
      c.fillStyle = fade
      c.fillRect(0, 0, TILE, TILE)
      context.drawImage(cell, (i % 3) * TILE, Math.floor(i / 3) * TILE)
    })
    return canvas.toDataURL('image/webp', 0.92)
  }

  return {
    directions: atlas(placed.slice(0, 9)),
    reactions: atlas(placed.slice(9)),
    report: {
      shoulderSpread: +(spread(directions.map((t) => t.width)) * 100).toFixed(1),
      reactionScale: +match.toFixed(3),
    },
  }
}
