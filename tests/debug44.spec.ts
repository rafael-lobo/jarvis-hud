import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check three-render-objects internal state', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // The 3d-force-graph scene() method returns renderObjs.scene()
      const scene = fgRef.scene?.()
      const renderer = fgRef.renderer?.()
      const camera = fgRef.camera?.()
      const controls = fgRef.controls?.()
      
      // Try to access the kapsule instance's renderObjs
      // The fgRef is the react-kapsule wrapper around 3d-force-graph
      // The 3d-force-graph kapsule instance should be at fgRef.__kapsuleInstance
      let kapsuleInstance = null
      let renderObjs = null
      let graphScene = null
      
      // Check if we can access the internal kapsule
      if (fgRef.__kapsuleInstance) {
        kapsuleInstance = fgRef.__kapsuleInstance
        renderObjs = kapsuleInstance.renderObjs
        graphScene = kapsuleInstance.graphScene
      }
      
      return {
        sceneFromSceneMethod: scene?.children?.length || 0,
        sceneChildren: scene?.children?.map((c: any) => ({ type: c.type, name: c.name, children: c.children?.length || 0 })) || [],
        rendererInfo: renderer?.info,
        cameraPosition: camera?.position,
        controlsEnabled: controls?.enabled,
        kapsuleInstanceExists: !!kapsuleInstance,
        renderObjsExists: !!renderObjs,
        graphSceneExists: !!graphScene,
        graphSceneChildren: graphScene?.children?.length || 0,
        graphSceneChildrenDetails: graphScene?.children?.map((c: any) => ({ type: c.type, name: c.name, children: c.children?.length || 0 })) || [],
      }
    })
    console.log('Three-render-objects internals:', JSON.stringify(result, null, 2))
  })
})
