import { useState } from 'preact/hooks'
import { GO_SET_KEY_TO_ID } from '@/data/gcsim-sets'
import { getWeaponParamDefs } from '@/domain/rotation'
import type { GcsimValidation } from '@/domain/simulation/gcsim-support'
import type { TeamCharacterData } from '@/domain/team'
import { useTranslation } from '@/infrastructure/i18n/useTranslation'
import { formatCharName, STAT_DISPLAY, statIconUrl } from '@/shared/ui/action-icons'
import { Icon } from '@/shared/ui/Icon'
import { getElementColor } from '@/shared/ui/theme'
import { WeaponParamsPopover } from '../WeaponParamsPopover'
import { getSetRarityClass } from './set-rarity'
import {
  aggregateMainStatsDisplay,
  aggregateSubStatsDisplay,
  formatStatBadge,
  groupArtifactSets,
} from './stat-aggregation'

interface CharacterCardProps {
  char: TeamCharacterData
  avatarUrl: string
  talentIcon: { normal: string; skill: string; burst: string } | undefined
  weaponIcon: string
  wpnRarity: number
  setIcons: Record<string, string>
  gcsimStatus: GcsimValidation | undefined
  weaponParams: Record<string, number>
  onWeaponParamsChange: (params: Record<string, number>) => void
}

export function CharacterCard({
  char,
  avatarUrl,
  talentIcon,
  weaponIcon,
  wpnRarity,
  setIcons,
  gcsimStatus,
  weaponParams,
  onWeaponParamsChange,
}: CharacterCardProps) {
  const elemColor = getElementColor(char.element)
  const sets = groupArtifactSets(char.artifacts)
  const hasWeaponParams = getWeaponParamDefs(char.weapon.key).length > 0
  const [showWeaponPopover, setShowWeaponPopover] = useState(false)
  const mainStats = aggregateMainStatsDisplay(char.artifacts)
  const subStats = aggregateSubStatsDisplay(char.artifacts)
  const { t } = useTranslation()
  const translate = (key: string, fallback: string): string => {
    const value = t(key)
    return value && value !== key ? value : fallback
  }
  const displayCharName = translate(`charNames.${char.key}`, formatCharName(char.key))
  const displayWeaponName = translate(
    `weaponNames.${char.weapon.key}`,
    formatCharName(char.weapon.key),
  )

  return (
    <div class="char-card" style={{ position: 'relative' }}>
      {gcsimStatus && (!gcsimStatus.characterSupported || !gcsimStatus.weaponSupported) && (
        <div class="gcsim-badge">
          {!gcsimStatus.characterSupported ? 'Not in gcsim' : 'Weapon not in gcsim'}
        </div>
      )}
      <div class="char-card-header">
        <div class={`char-avatar rarity${char.rarity}`}>
          {avatarUrl ? (
            <img src={avatarUrl} alt={char.key} />
          ) : (
            <span class="char-avatar-fallback" style={{ color: elemColor }}>
              {char.key.slice(0, 2)}
            </span>
          )}
        </div>
        <div class="char-info">
          <div class="char-name" style={{ color: elemColor }}>
            {displayCharName}
          </div>
          <div class="char-meta">
            <span class="char-level">Lv.{char.level}</span>
            <span class="char-cons" style={{ color: elemColor }}>
              C{char.constellation}
            </span>
          </div>
        </div>
      </div>

      <div class="char-talents">
        {[
          { key: 'auto', icon: talentIcon?.normal, level: char.talent.auto },
          { key: 'skill', icon: talentIcon?.skill, level: char.talent.skill },
          { key: 'burst', icon: talentIcon?.burst, level: char.talent.burst },
        ].map((t) => (
          <div class="talent-badge" key={t.key}>
            {t.icon ? (
              <img src={t.icon} alt={t.key} class="talent-icon" />
            ) : (
              <span class="talent-icon-fallback">{t.key[0]!.toUpperCase()}</span>
            )}
            <span class="talent-level">{t.level}</span>
          </div>
        ))}
      </div>

      <div class="char-weapon">
        <div class={`weapon-icon-wrap rarity${wpnRarity}`}>
          {weaponIcon ? (
            <img src={weaponIcon} alt={char.weapon.key} class="weapon-icon" />
          ) : (
            <span class="weapon-icon-fallback">W</span>
          )}
        </div>
        <div class="weapon-info">
          <span class="weapon-name">{displayWeaponName}</span>
          <span class="weapon-meta">
            R{char.weapon.refinement} Lv.{char.weapon.level}
          </span>
        </div>
        {hasWeaponParams && (
          <button
            type="button"
            class="weapon-gear-btn"
            onClick={() => setShowWeaponPopover(!showWeaponPopover)}
            title="Weapon params"
            aria-label={`Weapon parameters for ${displayWeaponName}`}
            aria-expanded={showWeaponPopover}
          >
            <Icon name="gear" size={12} />
          </button>
        )}
        {showWeaponPopover && (
          <div class="weapon-popover-anchor">
            <WeaponParamsPopover
              weaponKey={char.weapon.key}
              currentParams={weaponParams}
              onApply={onWeaponParamsChange}
              onClose={() => setShowWeaponPopover(false)}
            />
          </div>
        )}
      </div>

      <div class="char-artifacts">
        {sets.length === 0 ? (
          <span class="no-set">No set</span>
        ) : (
          sets.map((s) => {
            const setId = GO_SET_KEY_TO_ID[s.setKey]
            const iconUrl = setId ? setIcons[setId] : undefined
            const isUnsupported = gcsimStatus?.unsupportedSets?.includes(s.setKey) ?? false
            return (
              <div
                class={`artifact-set${isUnsupported ? ' set-chip-unsupported' : ''}`}
                key={s.setKey}
              >
                <div class={`artifact-set-icon-wrap ${getSetRarityClass(s.setKey)}`}>
                  {iconUrl ? (
                    <img src={iconUrl} alt={s.setKey} class="artifact-set-icon" />
                  ) : (
                    <span class="artifact-set-icon-fallback">{s.count}</span>
                  )}
                </div>
                <span class="artifact-set-label">
                  {'\u00d7'}
                  {s.count} {translate(`artifactSets.${s.setKey}`, formatCharName(s.setKey))}
                </span>
              </div>
            )
          })
        )}
      </div>

      {mainStats.length > 0 && (
        <div class="char-stats-row">
          {mainStats.map((s) => {
            const disp = STAT_DISPLAY[s.key]
            const iconSrc = disp ? statIconUrl(disp.icon) : ''
            return (
              <span class="stat-badge" key={s.key}>
                {iconSrc && <img src={iconSrc} alt={s.key} class="stat-icon" />}
                <span class="stat-value">{formatStatBadge(s.key, s.value)}</span>
              </span>
            )
          })}
        </div>
      )}
      {subStats.length > 0 && (
        <div class="char-stats-row">
          {subStats.map((s) => {
            const disp = STAT_DISPLAY[s.key]
            const iconSrc = disp ? statIconUrl(disp.icon) : ''
            return (
              <span class="stat-badge" key={s.key}>
                {iconSrc && <img src={iconSrc} alt={s.key} class="stat-icon" />}
                <span class="stat-value">{formatStatBadge(s.key, s.value)}</span>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
