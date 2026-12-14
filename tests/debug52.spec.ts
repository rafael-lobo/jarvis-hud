import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check node positions', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      const graphData = fgRef.graphData?.()
      if (!graphData) return { error: 'no graphData' }
      
      // Get first few nodes with their positions
      const nodes = graphData.nodes.slice(0, 10).map((n: any) => ({
        id: n.id,
        name: n.name,
        x: n.x,
        y: n.y,
        z: n.z
      }))
      
      // Also check bounding box
      const bbox = fgRef.getGraphBbox?.()
      
      return {
        nodes,
        bbox
      }
    })
    console.log('Node positions:', JSON.stringify(result, null, 2))
  })
})
