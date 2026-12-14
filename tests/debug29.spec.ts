import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: test with minimal force-graph data', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    // Try to manually inject test data
    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Try calling the internal method to set data
      const testData = {
        nodes: [
          { id: 'test-1', name: 'Test Node 1', val: 10 },
          { id: 'test-2', name: 'Test Node 2', val: 10 },
        ],
        links: [
          { source: 'test-1', target: 'test-2' }
        ]
      }
      
      // Try to set graphData on the component
      if (fgRef.props) {
        console.log('Setting props.graphData...')
        fgRef.props.graphData = testData
      }
      
      // Try refresh
      if (typeof fgRef.refresh === 'function') {
        fgRef.refresh()
      }
      
      // Check after a delay
      return new Promise(resolve => {
        setTimeout(() => {
          resolve({
            sceneChildren: fgRef.scene?.children?.length || 0,
            nodes: fgRef.nodes?.length || 0,
            links: fgRef.links?.length || 0,
          })
        }, 2000)
      })
    })
    console.log('After manual data inject:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-manual-data.png', fullPage: true })
  })
})
