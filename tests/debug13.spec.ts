import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check container size and force-graph', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)  // wait longer for rendering

    // Check container size and force-graph
    const info = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      return {
        width: fgRef.width,
        height: fgRef.height,
        graphData: fgRef.graphData ? { 
          nodes: fgRef.graphData.nodes?.length || 0,
          links: fgRef.graphData.links?.length || 0 
        } : null,
        sceneChildren: fgRef.scene?.children?.length || 0,
        renderer: !!fgRef.renderer,
        camera: !!fgRef.camera
      }
    })
    console.log('Force-graph info:', info)

    await page.screenshot({ path: '/tmp/debug-container.png', fullPage: true })
  })
})
