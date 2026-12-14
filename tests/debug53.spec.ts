import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check available methods and node positions', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check available methods
      const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(fgRef))
        .filter(m => typeof fgRef[m] === 'function')
      
      // Try to get node positions from the scene
      const scene = fgRef.scene?.()
      let nodePositions = []
      if (scene) {
        scene.traverse((obj: any) => {
          if (obj.__data && obj.__graphObjType === 'node' && obj.position) {
            nodePositions.push({
              name: obj.__data.name,
              x: obj.position.x,
              y: obj.position.y,
              z: obj.position.z
            })
          }
        })
      }
      
      // Also check bounding box
      const bbox = fgRef.getGraphBbox?.()
      
      return {
        methods: methods.slice(0, 30),
        nodeCount: nodePositions.length,
        nodePositions: nodePositions.slice(0, 10),
        bbox
      }
    })
    console.log('Available methods and nodes:', JSON.stringify(result, null, 2))
  })
})
