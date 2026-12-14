import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Test click handler and drawer', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    // Check initial drawer state
    let drawerState = await page.evaluate(() => {
      const drawer = document.querySelector('.absolute.top-0.right-0.h-full.w-80')
      return drawer ? drawer.className : 'NOT_FOUND'
    })
    console.log('Initial drawer state:', drawerState)

    // Click on the canvas
    const canvas = await page.locator('canvas').first()
    await canvas.click({ position: { x: 100, y: 200 } })
    await page.waitForTimeout(1000)

    // Check drawer state after click
    drawerState = await page.evaluate(() => {
      const drawer = document.querySelector('.absolute.top-0.right-0.h-full.w-80')
      return drawer ? drawer.className : 'NOT_FOUND'
    })
    console.log('Drawer state after click:', drawerState)

    // Check selectedNode in React
    const selectedNode = await page.evaluate(() => {
      // Try to find selectedNode from React fiber
      const root = document.querySelector('#root')
      return root ? 'root exists' : 'no root'
    })
    console.log('React root:', selectedNode)
  })
})
