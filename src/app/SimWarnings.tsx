import type { CharWarning } from '@/domain/simulation/types'
import type { TeamCharacterData } from '@/domain/team'
import { formatCharName } from '@/shared/ui/action-icons'
import { getElementColor } from '@/shared/ui/theme'

interface SimWarningsProps {
  warnings: CharWarning[]
  characters: TeamCharacterData[]
  avatarUrls: Record<string, string>
}

export function SimWarnings({ warnings, characters, avatarUrls }: SimWarningsProps) {
  return (
    <div class="sim-warnings">
      {warnings.map((w, i) => {
        const char = w.charKey ? characters.find((c) => c.key === w.charKey) : null
        return (
          <div key={i} class="sim-warning-item">
            <span class="warn-icon">{'\u26a0'}</span>
            {char && (
              <span class={`warn-avatar rarity${char.rarity}`}>
                {avatarUrls[w.charKey] ? (
                  <img src={avatarUrls[w.charKey]} alt="" />
                ) : (
                  <span style={{ color: getElementColor(char.element) }}>
                    {w.charKey.slice(0, 2)}
                  </span>
                )}
              </span>
            )}
            {char && (
              <span class="warn-char-name" style={{ color: getElementColor(char.element) }}>
                {formatCharName(w.charKey)}
              </span>
            )}
            <span class="warn-text">{w.label}</span>
          </div>
        )
      })}
    </div>
  )
}
