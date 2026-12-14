import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: call d3ReheatSimulation', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Try calling d3ReheatSimulation
      console.log('Calling d3ReheatSimulation...')
      if (typeof fgRef.d3ReheatSimulation === 'function') {
        fgRef.d3ReheatSimulation()
      }
      
      // Check again after a delay
      return new Promise(resolve => {
        setTimeout(() => {
          resolve({
            sceneChildren: fgRef.scene?.children?.length || 0,
            nodes: fgRef.nodes?.length || 0,
            links: fgRef.links?.length || 0,
            graphData: fgRef.graphData ? { 
              nodes: fgRef.graphData.nodes?.length || 0,
              links: fgRef.graphData.links?.length || 0 
            } : null,
          })
        }, 2000)
      })
    })
    console.log('After d3ReheatSimulation:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-reheat.png', fullPage: true })
  })
})
