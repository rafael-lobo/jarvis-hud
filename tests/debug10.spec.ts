import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check force-graph internals', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)

    // Check the force-graph internals more deeply
    const internals = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }

      // Check the parent div (scene-container)
      const parent = canvas.parentElement
      if (!parent) return { error: 'no parent' }

      // Look for force-graph instance on the parent or canvas
      const keys = Object.keys(parent).filter(k => k.includes('force') || k.includes('graph') || k.includes('__'))
      const canvasKeys = Object.keys(canvas).filter(k => k.includes('force') || k.includes('graph') || k.includes('__'))

      // Check for any object with zoomToFit method
      let foundInstance = null
      for (const key of [...keys, ...canvasKeys]) {
        const val = (parent as any)[key] || (canvas as any)[key]
        if (val && typeof val.zoomToFit === 'function') {
          foundInstance = { key, methods: Object.keys(val).filter(k => typeof val[k] === 'function') }
          break
        }
      }

      return { parentKeys: keys, canvasKeys, foundInstance }
    })
    console.log('Internals:', internals)

    await page.screenshot({ path: '/tmp/debug-internals.png', fullPage: true })
  })
})