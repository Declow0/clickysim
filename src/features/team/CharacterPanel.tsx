import type { GcsimValidation } from '@/domain/simulation/gcsim-support'
import type { TeamCharacterData } from '@/domain/team'
import { CharacterCard } from './character-panel/CharacterCard'

interface CharacterPanelProps {
  characters: TeamCharacterData[]
  avatarUrls: Record<string, string>
  talentIcons: Record<string, { normal: string; skill: string; burst: string }>
  weaponIcons: Record<string, string>
  weaponRarity: Record<string, number>
  artifactSetIcons: Record<string, Record<string, string>>
  gcsimValidation: Map<string, GcsimValidation>
  weaponParams: Record<string, Record<string, number>>
  onWeaponParamsChange: (charKey: string, params: Record<string, number>) => void
}

export function CharacterPanel({
  characters,
  avatarUrls,
  talentIcons,
  weaponIcons,
  weaponRarity,
  artifactSetIcons,
  gcsimValidation,
  weaponParams,
  onWeaponParamsChange,
}: CharacterPanelProps) {
  return (
    <div class="char-panel">
      <div class="char-cards">
        {characters.map((char) => (
          <CharacterCard
            key={char.key}
            char={char}
            avatarUrl={avatarUrls[char.key] ?? ''}
            talentIcon={talentIcons[char.key]}
            weaponIcon={weaponIcons[char.key] ?? ''}
            wpnRarity={weaponRarity[char.key] ?? 5}
            setIcons={artifactSetIcons[char.key] ?? {}}
            gcsimStatus={gcsimValidation.get(char.key)}
            weaponParams={weaponParams[char.key] ?? {}}
            onWeaponParamsChange={(params) => onWeaponParamsChange(char.key, params)}
          />
        ))}
      </div>
    </div>
  )
}
