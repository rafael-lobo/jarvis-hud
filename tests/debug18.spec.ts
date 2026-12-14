import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check container size', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    // Check what props are being passed to ForceGraph
    const result = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }
      
      // Get the parent div that contains the force-graph
      let parent = canvas.parentElement
      while (parent && !parent.classList.contains('absolute') && parent !== document.body) {
        parent = parent.parentElement
      }
      
      if (!parent) return { error: 'no parent container' }
      
      return { 
        containerRect: { 
          width: parent.getBoundingClientRect().width, 
          height: parent.getBoundingClientRect().height 
        },
        containerStyle: parent.style.cssText,
        canvasRect: {
          width: canvas.getBoundingClientRect().width,
          height: canvas.getBoundingClientRect().height,
        },
      }
    })
    console.log('Container debug:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-container2.png', fullPage: true })
  })
})
