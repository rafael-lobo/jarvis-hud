import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check filtered data and scene', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)

    // Check the scene for nodes
    const sceneInfo = await page.evaluate(() => {
      const fgRef = (window as any).__fgRef
      if (!fgRef) return { error: 'no ref' }
      
      // Check the scene for objects
      const scene = fgRef.scene
      if (!scene) return { error: 'no scene' }
      
      const children = scene.children || []
      const nodeObjects = children.filter((obj: any) => obj.type === 'Points' || obj.type === 'Mesh' || obj.name?.includes('node'))
      
      return {
        sceneChildren: children.length,
        nodeObjects: nodeObjects.length,
        nodeDetails: nodeObjects.slice(0, 3).map((obj: any) => ({ type: obj.type, name: obj.name, geometry: obj.geometry?.type }))
      }
    })
    console.log('Scene info:', sceneInfo)

    // Also check if filtered data has nodes
    const filteredInfo = await page.evaluate(() => {
      // Try to access the React component state
      const root = document.querySelector('#root')
      if (!root) return { error: 'no root' }
      
      // Find the fiber
      const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber'))
      if (!fiberKey) return { error: 'no fiber' }
      
      const fiber = root[fiberKey]
      // Traverse to find GraphPanel
      let current = fiber
      let depth = 0
      while (current && depth < 20) {
        if (current.type && current.type.name === 'GraphPanel') {
          return {
            found: true,
            memoizedState: current.memoizedState,
            filteredNodes: current.memoizedState?.filtered?.nodes?.length || 0
          }
        }
        current = current.child || current.sibling || current.return
        depth++
      }
      return { error: 'GraphPanel not found' }
    })
    console.log('Filtered info:', filteredInfo)

    await page.screenshot({ path: '/tmp/debug-scene.png', fullPage: true })
  })
})
