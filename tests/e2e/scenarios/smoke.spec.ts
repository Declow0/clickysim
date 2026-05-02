import { expect, test } from '../fixtures'

test('extension content-script mounts and test hook becomes ready', async ({ extensionPage }) => {
  await extensionPage.goto('/#/teams/team_1700000000000', { waitUntil: 'domcontentloaded' })
  await expect(extensionPage.locator('html[data-clickysim-ready="true"]')).toBeVisible({
    timeout: 15_000,
  })
})
