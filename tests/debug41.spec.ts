import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check the actual scene in kapsule', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check the internal kapsule state
      return {
        // The ref exposes scene(), but there might be another scene in the kapsule
        sceneFromRef: fgRef.scene?.children?.length || 0,
        rendererFromRef: fgRef.renderer?.info,
        // Check if there's a graphScene in the kapsule instance
        kapsuleInstance: fgRef.__kapsuleInstance ? {
          graphScene: fgRef.__kapsuleInstance.__kapsuleInstance?.graphScene?.children?.length,
          nodeDataMapper: fgRef.__kapsuleInstance.__kapsuleInstance?.nodeDataMapper?.entries?.()?.length,
          layout: fgRef.__kapsuleInstance.__kapsuleInstance?.layout,
          engineRunning: fgRef.__kapsuleInstance.__kapsuleInstance?.engineRunning,
        } : null,
        // Check if forceGraph exists
        forceGraph: fgRef.__kapsuleInstance?.graphData ? fgRef.__kapsuleInstance.graphData() : null,
      }
    })
    console.log('Kapsule internals:', JSON.stringify(result, null, 2))
  })
})
