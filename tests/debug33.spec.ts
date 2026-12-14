import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check what nodes are passed to force-graph', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check if we can access the graphData passed as prop
      // force-graph stores it internally
      return {
        // Check the internal d3 simulation nodes
        _d3Simulation: fgRef._d3Simulation,
        // Check if there's a way to get the graph data
        // Try calling methods that might expose it
        getGraphBbox: typeof fgRef.getGraphBbox === 'function' ? fgRef.getGraphBbox() : 'not function',
        // Check renderer info
        rendererInfo: fgRef.renderer?.info,
      }
    })
    console.log('Force-graph internal:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-internal2.png', fullPage: true })
  })
})
