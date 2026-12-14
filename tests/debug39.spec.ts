import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Force force-graph to reinitialize by changing key', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    // Check if force-graph has any graphData method or property
    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Try calling getGraphBbox
      let bbox = null
      try {
        if (typeof fgRef.getGraphBbox === 'function') {
          bbox = fgRef.getGraphBbox()
        }
      } catch (e) {
        bbox = { error: String(e) }
      }
      
      // Try to check if there's a graphData function or property
      const graphDataKeys = Object.keys(fgRef).filter(k => k.includes('graph') || k.includes('data'))
      
      return {
        getGraphBbox: bbox,
        graphDataKeys,
        allKeys: Object.keys(fgRef),
        sceneChildren: fgRef.scene?.children?.length || 0,
      }
    })
    console.log('Force-graph details:', JSON.stringify(result, null, 2))
  })
})
