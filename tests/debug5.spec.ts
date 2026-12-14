import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: switch to 2D and click node', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)
    
    // Switch to 2D mode first
    const toggleBtn = page.locator('button:has-text("3D")')
    await expect(toggleBtn).toBeVisible()
    await toggleBtn.click()
    await page.waitForTimeout(1000)
    
    const canvas = page.locator('canvas').first()
    await expect(canvas).toBeVisible()
    
    // Try clicking different positions to find a node in 2D
    const positions = [
      { x: 200, y: 200 },
      { x: 300, y: 300 },
      { x: 400, y: 200 },
      { x: 500, y: 300 },
      { x: 150, y: 150 },
      { x: 250, y: 250 },
    ]
    
    for (const pos of positions) {
      await canvas.click({ position: pos })
      await page.waitForTimeout(1000)
      
      const drawer = page.locator('.absolute.top-0.right-0.h-full.w-80')
      const className = await drawer.getAttribute('class')
      console.log(`Click at (${pos.x}, ${pos.y}):`, className)
      
      if (className?.includes('translate-x-0')) {
        console.log('DRAWER OPENED!')
        break
      }
    }
    
    // Check drawer content if open
    const drawerContent = page.locator('.absolute.top-0.right-0.h-full.w-80 pre')
    const isVisible = await drawerContent.isVisible()
    console.log('Drawer content visible:', isVisible)
    if (isVisible) {
      const content = await drawerContent.textContent()
      console.log('Drawer content:', content?.substring(0, 200))
    }
    
    await page.screenshot({ path: '/tmp/debug-drawer-2d.png', fullPage: true })
  })
})
