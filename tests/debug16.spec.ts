import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check force-graph props and data binding', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check all properties on the ref
      const props = Object.keys(fgRef)
      const methods = props.filter(k => typeof fgRef[k] === 'function')
      
      return {
        allProps: props,
        methods: methods,
        // Try to access internal state
        _graph: fgRef._graph,
        _renderer: fgRef._renderer,
        _scene: fgRef._scene,
        _camera: fgRef._camera,
        _controls: fgRef._controls,
        _width: fgRef._width,
        _height: fgRef._height,
        _graphData: fgRef._graphData,
      }
    })
    console.log('Force-graph ref details:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-props.png', fullPage: true })
  })
})
