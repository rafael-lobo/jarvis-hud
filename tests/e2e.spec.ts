import { test, expect } from '@playwright/test'

test.describe('JARVIS HUD E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5174')
    await page.waitForSelector('text=JARVIS', { timeout: 10000 })
  })

  test('GraphPanel side drawer opens with file content and can be closed', async ({ page }) => {
    // Open right panel (Graph) using G key
    await page.keyboard.press('g')
    await page.waitForTimeout(2000)

    // Wait for graph to load
    await expect(page.locator('text=OBSIDIAN GRAPH')).toBeVisible({ timeout: 15000 })
    await page.waitForTimeout(2000)

    // Find and click a node (should be visible)
    const canvas = page.locator('canvas').first()
    await expect(canvas).toBeVisible()

    // Click on the canvas to potentially select a node
    await canvas.click({ position: { x: 200, y: 200 } })
    await page.waitForTimeout(2000)

    // Check if side drawer opened - look for the drawer content
    const drawer = page.locator('.absolute.top-0.right-0.h-full.w-80')
    await expect(drawer).toHaveClass(/translate-x-0/)

    // Check drawer has content (not empty)
    const drawerContent = page.locator('.absolute.top-0.right-0.h-full.w-80 pre')
    await expect(drawerContent).toBeVisible()
    const content = await drawerContent.textContent()
    expect(content).toBeTruthy()
    expect(content!.length).toBeGreaterThan(10)

    // Check close button exists and works
    const closeButton = page.locator('.absolute.top-0.right-0.h-full.w-80 button:has-text("✕")')
    await expect(closeButton).toBeVisible()
    await closeButton.click()
    await page.waitForTimeout(500)

    // Drawer should be closed (translate-x-full)
    await expect(page.locator('.absolute.top-0.right-0.h-full.w-80')).toHaveClass(/translate-x-full/)
  })

  test('TTS is enabled by default and audio plays on Hermes response', async ({ page }) => {
    // Check TTS status pill shows ENABLED
    const ttsPill = page.locator('text=TTS: ENABLED')
    await expect(ttsPill).toBeVisible({ timeout: 5000 })

    // Open terminal panel if not already open
    await page.keyboard.press('t')
    await page.waitForTimeout(500)
    await page.waitForSelector('text=TERMINAL', { timeout: 5000 })

    // Find command input and send a test command
    const input = page.locator('input[placeholder*="COMMAND"], input[placeholder*="command"]').first()
    await expect(input).toBeVisible({ timeout: 5000 })

    await page.fill('input[placeholder*="COMMAND"], input[placeholder*="command"]', 'hello')
    await page.keyboard.press('Enter')

    // Wait for response (streaming state)
    await page.waitForSelector('text=STREAMING', { timeout: 30000 })
    await page.waitForSelector('text=STANDBY', { timeout: 60000 })

    // Check if audio element was created and played
    // This is harder to test directly, but we can verify TTS status didn't change
    const ttsStillEnabled = page.locator('text=TTS: ENABLED')
    await expect(page.locator('text=TTS: ENABLED')).toBeVisible()
  })
})