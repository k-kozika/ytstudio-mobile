import { expect, test } from '@playwright/test'
import { fit, studio } from './fixture'

test.use({ isMobile: true })

test('closing New removal request keeps Content detection at device width', async ({ page }) => {
  // Studio writes to the existing viewport tag on both open and close.
  await studio(page, `
    <main id="main">
      <h1>Content detection</h1>
      <button onclick="document.querySelector('dialog').showModal()
        document.querySelector('meta[name=viewport]').content = 'width=device-width,initial-scale=1'">
        New removal request
      </button>
      <dialog>
        <button onclick="this.closest('dialog').close()
          document.querySelector('meta[name=viewport]').content = 'width=980'">
          Close
        </button>
      </dialog>
    </main>
  `, ['channel_copyright'], 'en')

  const layoutWidth = () => page.evaluate(() => document.documentElement.clientWidth)
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 })
    await expect.poll(layoutWidth).toBe(width)
    await page.getByRole('button', { name: 'New removal request' }).tap()
    await page.getByRole('button', { name: 'Close' }).tap()
    await expect(page.locator('dialog')).toBeHidden()
    await expect.poll(layoutWidth).toBe(width)
    await expect(page.locator('meta[name=viewport]')).toHaveAttribute(
      'content', 'width=device-width, initial-scale=1, viewport-fit=cover'
    )
    await fit(page, 'html,body,#main')
  }
})
