import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: take screenshot and check page content', async ({ page }) => {
    await page.screenshot({ path: '/tmp/debug-initial.png', fullPage: true })
    const html = await page.content()
    console.log('Page contains OBSIDIAN GRAPH:', html.includes('OBSIDIAN GRAPH'))
    console.log('Page contains GRAPH:', html.includes('GRAPH'))
    console.log('Page contains canvas:', html.includes('canvas'))
  })
})
