import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check node data structure', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check the internal graph data
      return {
        graphData: fgRef._graphData,
        nodes: fgRef._nodes,
        links: fgRef._links,
      }
    })
    console.log('Internal graph data:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-nodedata.png', fullPage: true })
  })
})
