import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check force-graph internal state', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check the internal d3 simulation
      return {
        sceneChildren: fgRef.scene?.children?.length || 0,
        nodes: fgRef.nodes?.length || 0,
        links: fgRef.links?.length || 0,
        _graphData: fgRef._graphData,
        _nodes: fgRef._nodes,
        _links: fgRef._links,
        // Check if there's a d3 simulation
        _d3Simulation: fgRef._d3Simulation,
        // Check renderer
        renderer: !!fgRef.renderer,
        // Check if graphData is in props
        propsGraphData: fgRef.props?.graphData,
      }
    })
    console.log('Force-graph internal state:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-internal.png', fullPage: true })
  })
})
