import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Try calling refresh and reheat', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    // Try calling refresh and reheat
    await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return
      fgRef.refresh?.()
      fgRef.d3ReheatSimulation?.()
    })
    await page.waitForTimeout(3000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      return {
        sceneChildren: fgRef.scene?.children?.length || 0,
        sceneChildrenDetails: fgRef.scene?.children?.map((c: any) => ({
          type: c.type,
          name: c.name,
          uuid: c.uuid,
          children: c.children?.length || 0,
        })) || [],
      }
    })
    console.log('After refresh/reheat:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-after-refresh.png', fullPage: true })
  })
})
