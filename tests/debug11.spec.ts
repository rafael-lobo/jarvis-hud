import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check ref and onNodeClick', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)

    // Check the ref more deeply
    const refInfo = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check what's on the ref
      return {
        refKeys: Object.keys(fgRef),
        hasZoomToFit: typeof fgRef.zoomToFit === 'function',
        hasGraphData: !!fgRef.graphData,
        graphDataKeys: fgRef.graphData ? Object.keys(fgRef.graphData) : null,
        numNodes: fgRef.graphData?.nodes?.length || 0,
        nodes: fgRef.graphData?.nodes?.slice(0, 3).map((n: any) => ({ id: n.id, name: n.name, x: n.x, y: n.y }))
      }
    })
    console.log('Ref info:', refInfo)

    await page.screenshot({ path: '/tmp/debug-ref.png', fullPage: true })
  })
})
