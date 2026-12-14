import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check console errors', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)
    
    const html = await page.content()
    console.log('Page contains OBSIDIAN GRAPH:', html.includes('OBSIDIAN GRAPH'))
    console.log('Page contains LOADING GRAPH:', html.includes('LOADING GRAPH'))
    console.log('Page contains GRAPH OFFLINE:', html.includes('GRAPH OFFLINE'))
    console.log('Page contains "No nodes match":', html.includes('No nodes match'))
    
    await page.screenshot({ path: '/tmp/debug-console.png', fullPage: true })
  })
})
