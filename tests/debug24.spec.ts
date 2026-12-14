import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: switch to 2D and check', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    // Click the 2D/3D toggle button
    const toggleBtn = page.locator('button[title="Toggle 2D/3D"]')
    await toggleBtn.click()
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      return {
        sceneChildren: fgRef.scene?.children?.length || 0,
        nodes: fgRef.nodes?.length || 0,
        links: fgRef.links?.length || 0,
      }
    })
    console.log('Force-graph 2D scene:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-2d.png', fullPage: true })
  })
})
