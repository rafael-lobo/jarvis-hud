import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check canvas and force-graph mount', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }
      
      // Check canvas context
      const gl = canvas.getContext('webgl') || canvas.getContext('webgl2')
      
      // Check the force-graph component
      let parent = canvas.parentElement
      if (!parent) return { error: 'no parent' }
      
      // Check if parent has force-graph related properties
      const keys = Object.keys(parent)
      const forceKeys = keys.filter(k => k.toLowerCase().includes('force') || k.toLowerCase().includes('graph') || k.toLowerCase().includes('three'))
      
      return {
        canvas: {
          width: canvas.width,
          height: canvas.height,
          clientWidth: canvas.clientWidth,
          clientHeight: canvas.clientHeight,
          hasGL: !!gl,
        },
        parentRect: parent.getBoundingClientRect(),
        forceKeys,
        parentChildren: parent.children.length,
      }
    })
    console.log('Canvas and parent:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-canvas.png', fullPage: true })
  })
})
