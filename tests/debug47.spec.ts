import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check raycasting details', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      const renderer = fgRef.renderer?.()
      const scene = fgRef.scene?.()
      const camera = fgRef.camera?.()
      const canvas = renderer?.domElement
      if (!canvas || !scene || !camera) return { error: 'missing three objects' }

      // Find the graph group
      const graphGroup = scene.children.find((child: any) => child.type === 'Group' && child.children.length > 100)
      
      return {
        sceneChildren: scene.children.map((c: any) => ({ type: c.type, name: c.name, children: c.children?.length || 0 })),
        graphGroupFound: !!graphGroup,
        graphGroupChildren: graphGroup?.children?.length || 0,
        graphGroupChildrenTypes: graphGroup?.children?.slice(0, 10).map((c: any) => ({ type: c.type, name: c.name, hasData: !!c.__data, graphObjType: c.__graphObjType })) || [],
      }
    })
    console.log('Raycasting details:', JSON.stringify(result, null, 2))
  })
})
