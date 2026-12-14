import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check render logs', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)
    await page.screenshot({ path: '/tmp/debug-render2.png', fullPage: true })
  })
})
