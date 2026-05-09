/**
 * Barrel module — `rotation/` is split into focused submodules:
 *   - types.ts          — type/interface declarations + DEFAULT constants
 *   - keys.ts           — GO ↔ gcsim key conversion
 *   - params.ts         — UI/gcsim param defs + getActionParamDefs/getWeaponParamDefs
 *   - serialize.ts      — formatConditionExpr + serializeRotation
 *   - preset-convert.ts — presetItemsToRotation / rotationToPresetItems
 *
 * Public API is unchanged: existing `import { ... } from '@/domain/rotation'`
 * imports continue to work via these re-exports.
 */
export * from './rotation/keys'
export * from './rotation/params'
export * from './rotation/preset-convert'
export * from './rotation/serialize'
export * from './rotation/types'
