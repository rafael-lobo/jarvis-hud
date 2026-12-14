import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Expand right panel and check 2D mode', async ({ page }) => {
    // Press G to expand right panel
    await page.keyboard.press('g')
    await page.waitForTimeout(2000)
    
    // Click the 3D button to toggle to 2D
    await page.click('button:has-text("3D")')
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      return {
        sceneChildren: fgRef.scene?.children?.length || 0,
        rendererInfo: fgRef.renderer?.info,
        camera: fgRef.camera ? { position: fgRef.camera.position } : null,
        getGraphBbox: fgRef.getGraphBbox ? fgRef.getGraphBbox() : null,
        fgRefKeys: Object.keys(fgRef),
      }
    })
    console.log('2D Mode details:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-2d-mode.png', fullPage: true })
  })
})
