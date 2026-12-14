import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check onNodeClick callback is called', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    // Check if onNodeClick is registered
    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check internal state of the kapsule instance
      const internal = fgRef._engine || fgRef._graph || fgRef
      return {
        hasOnNodeClick: typeof fgRef.onNodeClick === 'function',
        // Check if there's an internal click handler
        onNodeClick: fgRef.onNodeClick?.toString?.().slice(0, 100)
      }
    })
    console.log('onNodeClick check:', JSON.stringify(result, null, 2))
  })
})
