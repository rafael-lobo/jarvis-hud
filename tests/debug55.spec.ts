import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check node mesh details', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      const scene = fgRef.scene?.()
      if (!scene) return { error: 'no scene' }
      
      // Check node mesh details
      const nodeMeshes = []
      scene.traverse((obj: any) => {
        if (obj.__data && obj.__graphObjType === 'node' && obj.geometry) {
          nodeMeshes.push({
            name: obj.__data.name,
            geometry: obj.geometry.type,
            radius: obj.geometry.parameters?.radius,
            scale: { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z },
            position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
            visible: obj.visible
          })
        }
      })
      
      return {
        nodeMeshes: nodeMeshes.slice(0, 5)
      }
    })
    console.log('Node mesh details:', JSON.stringify(result, null, 2))
  })
})
