import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check React component state via window', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(3000)
    
    // Add a way to inspect the GraphPanel component
    const result = await page.evaluate(() => {
      // Try to find the force-graph ref via React DevTools global
      const root = document.querySelector('#root')
      if (!root) return { error: 'no root' }
      
      // Check if we can find the force-graph component
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }
      
      // Check the canvas parent for force-graph
      const parent = canvas.parentElement
      if (!parent) return { error: 'no parent' }
      
      // Check for force-graph methods on canvas or parent
      return {
        canvasParent: parent.tagName,
        canvasClass: parent.className,
        hasZoomToFit: typeof (canvas as any).zoomToFit === 'function',
        fgRef: (window as any).__fgRef
      }
    })
    console.log('Component state:', result)
    
    // Also try to expose the ref on window
    await page.evaluate(() => {
      // Add a global reference
      const canvas = document.querySelector('canvas')
      if (canvas && canvas.__forceGraphInstance) {
        (window as any).__fgInstance = canvas.__forceGraphInstance
      }
    })
    
    await page.screenshot({ path: '/tmp/debug-component.png', fullPage: true })
  })
})
