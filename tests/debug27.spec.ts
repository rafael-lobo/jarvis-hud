import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check graphData on force-graph component', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Try to access the graphData that was passed as prop
      return {
        graphData: fgRef.graphData,
        props: fgRef.props,
        state: fgRef.state,
        // Check if there's a method to get graph data
        getGraphData: typeof fgRef.getGraphData === 'function' ? fgRef.getGraphData() : 'not a function',
      }
    })
    console.log('Force-graph graphData:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-graphdata2.png', fullPage: true })
  })
})
