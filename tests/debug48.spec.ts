import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check if click handler is attached', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      const renderer = fgRef.renderer?.()
      const canvas = renderer?.domElement
      
      // Check event listeners on canvas
      const eventListeners = (canvas as any)?.__reactEventHandlers || {}
      
      return {
        canvas: !!canvas,
        canvasListeners: Object.keys(eventListeners),
        // Check if our manual listener was added
        clickListener: (canvas as any)?.onclick ? 'direct' : 'unknown',
      }
    })
    console.log('Event listeners:', JSON.stringify(result, null, 2))
  })
})
