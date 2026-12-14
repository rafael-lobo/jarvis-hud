import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check filtered data passed to force-graph', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    // Evaluate the filtered data in the React component
    const result = await page.evaluate(() => {
      // Find the React fiber for GraphPanel and get its state
      const elements = document.querySelectorAll('[class*="absolute"][class*="inset-0"][class*="z-10"]')
      return {
        containerCount: elements.length,
        hasCanvas: document.querySelector('canvas') !== null,
      }
    })
    console.log('Container check:', JSON.stringify(result, null, 2))
    
    // Also check by looking at console logs
    // The [GraphPanel] Render log shows filtered data is passed
  })
})
