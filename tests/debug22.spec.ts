import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check force-graph scene after container size set', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      return {
        sceneChildren: fgRef.scene?.children?.length || 0,
        nodes: fgRef.nodes?.length || 0,
        links: fgRef.links?.length || 0,
      }
    })
    console.log('Force-graph scene after delay:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-scene2.png', fullPage: true })
  })
})
