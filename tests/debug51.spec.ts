import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check camera and raycasting details', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      const renderer = fgRef.renderer?.()
      const scene = fgRef.scene?.()
      const camera = fgRef.camera?.()
      const canvas = renderer?.domElement
      
      if (!scene || !camera) return { error: 'no scene or camera' }
      
      return {
        camera: {
          position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
          fov: camera.fov,
          aspect: camera.aspect,
          near: camera.near,
          far: camera.far,
          projectionMatrix: camera.projectionMatrix.elements
        },
        canvas: {
          width: canvas?.width,
          height: canvas?.height,
          clientWidth: canvas?.clientWidth,
          clientHeight: canvas?.clientHeight
        },
        renderer: {
          domElement: !!renderer?.domElement
        }
      }
    })
    console.log('Camera details:', JSON.stringify(result, null, 2))
  })
})
