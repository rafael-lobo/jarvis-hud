import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check parent children', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(8000)

    const result = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }
      
      let parent = canvas.parentElement
      if (!parent) return { error: 'no parent' }
      
      const children = Array.from(parent.children).map((child, i) => ({
        index: i,
        tagName: child.tagName,
        className: child.className,
        id: child.id,
        style: child.style.cssText,
        rect: child.getBoundingClientRect(),
      }))
      
      return { children }
    })
    console.log('Parent children:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-children.png', fullPage: true })
  })
})
