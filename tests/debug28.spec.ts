import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: call graphData setter', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Try to set graphData directly
      if (typeof fgRef.graphData === 'object' && fgRef.graphData !== null) {
        // Try to trigger update
        console.log('Current graphData:', fgRef.graphData)
      }
      
      // Check all properties
      const props = Object.getOwnPropertyNames(fgRef)
      return {
        allProps: props,
        graphData: fgRef.graphData,
        _graphData: fgRef._graphData,
        _nodes: fgRef._nodes,
        _links: fgRef._links,
      }
    })
    console.log('Force-graph all props:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-allprops.png', fullPage: true })
  })
})
