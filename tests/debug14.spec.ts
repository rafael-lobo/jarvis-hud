import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check force-graph rendering', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    const info = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }
      
      const parent = canvas.parentElement
      if (!parent) return { error: 'no parent' }

      // Check if canvas has dimensions
      const canvasRect = canvas.getBoundingClientRect()
      
      // Check Three.js scene
      const fgRef = (window as any).__fgRef
      let sceneInfo = {}
      if (fgRef) {
        sceneInfo = {
          width: fgRef.width,
          height: fgRef.height,
          graphData: fgRef.graphData,
          sceneChildren: fgRef.scene?.children?.length || 0,
          nodes: fgRef.nodes?.length || 0,
          links: fgRef.links?.length || 0,
        }
      }

      return {
        canvas: { width: canvasRect.width, height: canvasRect.height },
        parentRect: parent.getBoundingClientRect(),
        sceneInfo,
        canvasStyle: canvas.style.cssText,
      }
    })
    console.log('Force-graph render info:', JSON.stringify(info, null, 2))

    await page.screenshot({ path: '/tmp/debug-render.png', fullPage: true })
  })
})
