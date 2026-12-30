// Opening a mission can decode a different set of WebP sheets the first
// time. Wait for that transition before inspecting the clock or old DOM.
export async function waitForScene(page) {
  await page.locator('#sceneLoad').waitFor({ state: 'hidden', timeout: 30000 })
}
