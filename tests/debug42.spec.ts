import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check kapsule instance directly', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // The ref is the react-kapsule wrapper, the actual instance is in __kapsuleInstance
      // But react-kapsule exposes methods directly on the ref
      // Let's check if the methods work
      const getGraphBbox = fgRef.getGraphBbox()
      
      // Try calling graphData method
      let graphDataResult = null
      if (typeof fgRef.graphData === 'function') {
        try {
          graphDataResult = fgRef.graphData()
        } catch (e) {
          graphDataResult = { error: String(e) }
        }
      }
      
      return {
        getGraphBbox,
        graphData: graphDataResult ? { nodes: graphDataResult.nodes?.length, links: graphDataResult.links?.length } : null,
        scene: fgRef.scene?.children?.length || 0,
      }
    })
    console.log('Direct method calls:', JSON.stringify(result, null, 2))
  })
})
