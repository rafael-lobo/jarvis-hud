import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()))
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message))
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('Debug: check canvas parent fiber', async ({ page }) => {
    await page.keyboard.press('g')
    await page.waitForTimeout(5000)

    const result = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { error: 'no canvas' }
      
      let parent = canvas.parentElement
      if (!parent) return { error: 'no parent' }
      
      // Find the fiber
      const fiberKeys = Object.keys(parent).filter(k => k.startsWith('__react') || k.startsWith('_react'))
      let fiber = null
      for (const key of fiberKeys) {
        if (parent[key] && parent[key].memoizedProps) {
          fiber = parent[key]
          break
        }
      }
      
      if (!fiber) return { error: 'no fiber', fiberKeys }
      
      return {
        memoizedProps: fiber.memoizedProps,
        alternateProps: fiber.alternate?.memoizedProps,
      }
    })
    console.log('Fiber props:', JSON.stringify(result, null, 2))

    await page.screenshot({ path: '/tmp/debug-fiber2.png', fullPage: true })
  })
})
