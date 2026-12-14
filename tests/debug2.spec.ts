import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check panel state and key press', async ({ page }) => {
    // Check initial right panel state
    const rightCollapsedBtn = page.locator('button:has-text("▶")')
    const isRightCollapsed = await rightCollapsedBtn.isVisible()
    console.log('Right panel collapsed initially:', isRightCollapsed)
    
    // Check localStorage
    const panelState = await page.evaluate(() => localStorage.getItem('jarvis-hud-panel-state'))
    console.log('Panel state from localStorage:', panelState)
    
    // Press G key
    await page.keyboard.press('g')
    await page.waitForTimeout(2000)
    
    // Check again
    const panelState2 = await page.evaluate(() => localStorage.getItem('jarvis-hud-panel-state'))
    console.log('Panel state after G:', panelState2)
    
    const html = await page.content()
    console.log('Page contains OBSIDIAN GRAPH:', html.includes('OBSIDIAN GRAPH'))
    console.log('Page contains GRAPH:', html.includes('GRAPH'))
    
    await page.screenshot({ path: '/tmp/debug-after-g.png', fullPage: true })
  })
})
