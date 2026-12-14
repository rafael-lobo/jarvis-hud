import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: get filtered data directly', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Get the props passed to the component
      return {
        propsGraphData: fgRef.props?.graphData,
      }
    })
    console.log('Props graphData:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-props-data.png', fullPage: true })
  })
})
