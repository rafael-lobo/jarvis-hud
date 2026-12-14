import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check scene structure and click handler', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(10000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      const renderer = fgRef.renderer?.()
      const scene = fgRef.scene?.()
      const camera = fgRef.camera?.()
      const canvas = renderer?.domElement
      
      if (!scene) return { error: 'no scene' }
      
      // Find all groups with many children
      const groupsWithManyChildren = []
      scene.traverse((obj: any) => {
        if (obj.type === 'Group' && obj.children.length > 10) {
          groupsWithManyChildren.push({
            type: obj.type,
            childrenCount: obj.children.length,
            uuid: obj.uuid,
            // Check first few children for __data
            sampleChildren: obj.children.slice(0, 3).map((c: any) => ({
              type: c.type,
              hasData: !!c.__data,
              graphObjType: c.__graphObjType,
              name: c.name
            }))
          })
        }
      })
      
      return {
        sceneChildren: scene.children.length,
        groupsWithManyChildren,
        canvas: !!canvas
      }
    })
    console.log('Scene structure:', JSON.stringify(result, null, 2))
  })
})
