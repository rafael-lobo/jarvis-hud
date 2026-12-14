import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check graph data structure', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Get the internal graph data from force-graph
      return {
        graphData: fgRef.graphData ? (() => {
          const g = fgRef.graphData()
          return { 
            nodes: g?.nodes?.length, 
            links: g?.links?.length,
            sampleNode: g?.nodes?.[0],
            sampleLink: g?.links?.[0],
          }
        })() : null,
        d3Force: fgRef.d3Force ? {
          nodes: fgRef.d3Force.nodes?.()?.length,
          links: fgRef.d3Force.links?.()?.length,
          alpha: fgRef.d3Force.alpha?.(),
        } : null,
      }
    })
    console.log('Graph data structure:', JSON.stringify(result, null, 2))
  })
})
