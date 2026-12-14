import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: Check canvas and DOM structure', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      // Check all canvases on page
      const canvases = document.querySelectorAll('canvas')
      const canvasInfo = Array.from(canvases).map((c, i) => ({
        index: i,
        width: c.width,
        height: c.height,
        style: { width: c.style.width, height: c.style.height, display: c.style.display },
        parent: c.parentElement?.tagName,
        parentClass: c.parentElement?.className,
      }))
      
      // Check force-graph container
      const fgContainer = document.querySelector('[class*="absolute"][class*="inset-0"][class*="z-10"]')
      
      return {
        canvasCount: canvases.length,
        canvases: canvasInfo,
        fgContainer: fgContainer ? {
          className: fgContainer.className,
          children: fgContainer.children.length,
          childTags: Array.from(fgContainer.children).map(c => c.tagName),
        } : null,
      }
    })
    console.log('Canvas/DOM details:', JSON.stringify(result, null, 2))
  })
})
