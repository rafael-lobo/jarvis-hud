import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check node click handling', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    // Click on the canvas to try to select a node
    const canvas = page.locator('canvas')
    await canvas.click({ position: { x: 200, y: 300 } })
    await page.waitForTimeout(2000)

    const result = await page.evaluate(() => {
      // Check if selectedNode was set
      const fgRef = (window as any).__fgRef
      return {
        // Check React state by looking at the drawer
        drawerClass: document.querySelector('.absolute.top-0.right-0.h-full.w-80')?.className,
        canvasCount: document.querySelectorAll('canvas').length,
      }
    })
    console.log('After canvas click:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-after-click.png', fullPage: true })
  })
})
