import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check kapsule internal state', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Try to access the internal kapsule state through the ref
      // The ref from react-kapsule exposes methods, but the kapsule instance is internal
      // Let's check the renderObjs scene vs the graphScene
      return {
        // Check renderObjs
        renderObjsScene: fgRef.renderObjs?.scene?.()?.children?.length || 0,
        renderObjsSceneDetails: fgRef.renderObjs?.scene?.()?.children?.map((c: any) => ({
          type: c.type,
          name: c.name,
          children: c.children?.length || 0,
        })) || [],
        // Check if there's a graphScene on the kapsule
        kapsuleProps: Object.keys(fgRef).filter(k => !['emitParticle','d3Force','d3ReheatSimulation','stopAnimation','pauseAnimation','resumeAnimation','cameraPosition','zoomToFit','getGraphBbox','screen2GraphCoords','graph2ScreenCoords','postProcessingComposer','lights','scene','camera','renderer','controls','refresh'].includes(k)),
      }
    })
    console.log('RenderObjs scene:', JSON.stringify(result, null, 2))
  })
})
