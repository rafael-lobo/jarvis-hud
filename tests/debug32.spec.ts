import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: try to call forceGraph3D directly on ref', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check if there's a forceGraph property or similar
      return {
        forceGraph: fgRef.forceGraph,
        _forceGraph: fgRef._forceGraph,
        graph: fgRef.graph,
        _graph: fgRef._graph,
        // Check all properties including non-enumerable
        allProps: Object.getOwnPropertyNames(fgRef),
        // Check prototype
        protoProps: Object.getOwnPropertyNames(Object.getPrototypeOf(fgRef)),
      }
    })
    console.log('Force-graph deep props:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-deep.png', fullPage: true })
  })
})
