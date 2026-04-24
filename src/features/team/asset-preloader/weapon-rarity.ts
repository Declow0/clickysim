/**
 * Weapon rarity detection from GO's DOM (rarity color is encoded in the gradient
 * background of the weapon card, not in the icon URL or weapon data).
 */

/** Walks up from the weapon img to find the GO rarity gradient. Defaults to 5★. */
export function detectWeaponRarity(): number {
  const weaponImg = document.querySelector('img[src*="UI_EquipIcon_"]')
  if (!weaponImg) return 5

  // GO uses: 5-star: rgb(105,84,83)→rgb(230,172,84), 4-star: rgb(89,84,130)→rgb(184,134,202)
  let el: HTMLElement | null = weaponImg.parentElement as HTMLElement
  for (let i = 0; i < 8 && el; i++) {
    const bg = window.getComputedStyle(el).background
    // 5-star gold gradient
    if (
      bg.includes('105, 84, 83') ||
      bg.includes('230, 172, 84') ||
      bg.includes('#695453') ||
      bg.includes('#e6ac54')
    )
      return 5
    // 4-star purple gradient
    if (
      bg.includes('89, 84, 130') ||
      bg.includes('184, 134, 202') ||
      bg.includes('#595482') ||
      bg.includes('#b886ca')
    )
      return 4
    // 3-star blue gradient
    if (bg.includes('81, 93, 114') || bg.includes('#515d72')) return 3
    el = el.parentElement as HTMLElement
  }
  return 5
}
