// @vitest-environment node
import { describe, expect, it } from 'vitest'

describe('server-side import', () => {
  it('has no DOM in this environment', () => {
    expect(typeof HTMLElement).toBe('undefined')
    expect(typeof customElements).toBe('undefined')
  })

  it.each(['index', 'core', 'react', 'vue'])('importing %s does not throw', async (entry) => {
    await expect(import(`../src/${entry}.ts`)).resolves.toBeDefined()
  })

  it('define() is a no-op', async () => {
    const { define } = await import('../src/core')
    expect(() => define()).not.toThrow()
  })
})
