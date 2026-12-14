import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check three-render-objects onClick handler', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Get the scene and try to access renderObjs
      const scene = fgRef.scene?.()
      const renderer = fgRef.renderer?.()
      const camera = fgRef.camera?.()
      
      // Try to find the renderObjs kapsule instance
      // It should be attached to the scene or renderer
      let renderObjs = null
      if (scene && scene.userData?.renderObjs) {
        renderObjs = scene.userData.renderObjs
      }
      
      // Check if there's an onClick handler on the container
      const canvas = renderer?.domElement
      const container = canvas?.parentElement
      
      return {
        scene: !!scene,
        renderer: !!renderer,
        camera: !!camera,
        canvas: !!canvas,
        container: !!container,
        containerClass: container?.className,
        renderObjs: !!renderObjs,
        onClickHandler: renderObjs?.onClick ? 'exists' : 'not found',
      }
    })
    console.log('RenderObjs check:', JSON.stringify(result, null, 2))
  })
})
