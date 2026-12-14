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
    await page.waitForTimeout(3000)
    
    // Check if force-graph has nodes rendered
    const graphData = await page.evaluate(() => {
      // Try to access the force-graph instance
      const canvas = document.querySelector('canvas')
      if (!canvas) return null
      
      // Check the force-graph's internal graph data
      const instance = (canvas as any).__forceGraphInstance
      if (instance) {
        return {
          numNodes: instance.graphData?.nodes?.length || 0,
          numLinks: instance.graphData?.links?.length || 0,
          nodes: instance.graphData?.nodes?.slice(0, 3).map((n: any) => ({ id: n.id, name: n.name, x: n.x, y: n.y }))
        }
      }
      return { noInstance: true }
    })
    console.log('Graph data:', graphData)
    
    await page.screenshot({ path: '/tmp/debug-graph-data.png', fullPage: true })
  })
})
