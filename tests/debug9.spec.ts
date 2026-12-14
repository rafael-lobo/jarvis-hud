import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check if onNodeClick fires', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)
    
    // Click on canvas via JavaScript to avoid interception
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
    await page.waitForTimeout(2000)
    
    // Check if onNodeClick was called (should appear in console)
    // Check drawer state
    const drawer = page.locator('.absolute.top-0.right-0.h-full.w-80')
    const className = await drawer.getAttribute('class')
    console.log('After click:', className)
    
    // Also check the force-graph instance
    const fgInstance = await page.evaluate(() => (window as any).__fgRef)
    console.log('Force-graph ref:', fgInstance ? 'exists' : 'null')
    if (fgInstance) {
      const methods = Object.keys(fgInstance).filter(k => typeof fgInstance[k] === 'function')
      console.log('Available methods:', methods)
    }
    
    await page.screenshot({ path: '/tmp/debug-onclick.png', fullPage: true })
  })
})
