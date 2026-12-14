import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Click at center of canvas', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    // Check initial drawer state
    let drawerState = await page.evaluate(() => {
      const drawer = document.querySelector('.absolute.top-0.right-0.h-full.w-80')
      return drawer ? drawer.className : 'NOT_FOUND'
    })
    console.log('Initial drawer state:', drawerState)

    // Click at center of canvas
    const canvas = await page.locator('canvas').first()
    const box = await canvas.boundingBox()
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    }
    await page.waitForTimeout(1000)

    // Check drawer state after click
    drawerState = await page.evaluate(() => {
      const drawer = document.querySelector('.absolute.top-0.right-0.h-full.w-80')
      return drawer ? drawer.className : 'NOT_FOUND'
    })
    console.log('Drawer state after center click:', drawerState)
  })
})
