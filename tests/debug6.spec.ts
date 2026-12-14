import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check if nodes rendered', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)
    
    // Check graph data in the component
    const nodeCount = await page.evaluate(() => {
      // Find the GraphPanel component instance via React DevTools or by inspecting
      // Just check if canvas has any rendering
      const canvas = document.querySelector('canvas')
      return canvas ? { width: canvas.width, height: canvas.height } : null
    })
    console.log('Canvas size:', nodeCount)
    
    // Try clicking via JavaScript to avoid interception
    await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (canvas) {
        const rect = canvas.getBoundingClientRect()
        const event = new MouseEvent('click', {
          clientX: rect.left + 200,
          clientY: rect.top + 200,
          bubbles: true
        })
        canvas.dispatchEvent(event)
      }
    })
    await page.waitForTimeout(1000)
    
    const drawer = page.locator('.absolute.top-0.right-0.h-full.w-80')
    const className = await drawer.getAttribute('class')
    console.log('After JS click:', className)
    
    await page.screenshot({ path: '/tmp/debug-js-click.png', fullPage: true })
  })
})
