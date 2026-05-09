import { useState } from 'preact/hooks'
import type {
  DpsBreakdownEntry,
  DpsMetric,
  DpsScope,
  DpsSegment,
  DpsStatMode,
} from '@/domain/simulation/types'
import omniRaw from '@/shared/icons/omni.svg?raw'
import { elemIconUrl, formatCharName, svgUrl } from '@/shared/ui/action-icons'
import { getElementColor, getLunarGradient, getReactionColor } from '@/shared/ui/theme'

const OMNI_ICON = svgUrl(omniRaw)

/**
 * "Standalone reaction" sources are gcsim source keys that ARE the reaction itself
 * (e.g. "Hyperbloom", "Bloom", "Shattered", "Lunarcharged") rather than an ability
 * that triggered one ("Skill (overload)") or a character ability with lunar damage
 * (Skirk's "Frost Sky Crash" mapped via DIRECT_LUNAR_SOURCES). These have no character
 * ability to attribute to, so the legend shows only element icons + reaction-coloured name.
 *
 * Discrimination is by source name vs reaction: Skirk's "Frost Sky Crash" → reaction is
 * 'lunarbloom' (set via DIRECT_LUNAR_SOURCES override) but the name doesn't match → keep
 * the talent icon. A bare "Lunarcharged" source name → name matches reaction → no icon.
 */
function isStandaloneReaction(seg: DpsSegment): boolean {
  if (!seg.reaction) return false
  return seg.sourceName.toLowerCase().replace(/[-\s]/g, '') === seg.reaction
}

import { computeBreakdownMultiplier } from './breakdown-multiplier'
import { getDamageElement, getReactionElements } from './dps-breakdown/element-tables'
import {
  capitalizeFirst,
  computeElementGroups,
  formatDps,
  getEntryDps,
  getSegDps,
  inferAbilityType,
} from './dps-breakdown/grouping'

interface DpsBreakdownProps {
  entries: DpsBreakdownEntry[]
  avatarUrls?: Record<string, string>
  talentIcons?: Record<string, { normal: string; skill: string; burst: string }>
  scope: DpsScope
  metric: DpsMetric
  simTime: number
  rotTime: number
  cycles: number
  statMode?: DpsStatMode
}

function AbilityIcon({
  seg,
  charKey,
  talentIcons,
}: {
  seg: DpsSegment
  charKey: string
  talentIcons?: DpsBreakdownProps['talentIcons']
}) {
  // Standalone reactions (Hyperbloom, Burgeon, Shattered, etc.) — no source ability
  if (isStandaloneReaction(seg)) return null

  const icons = talentIcons?.[charKey]
  if (!icons) return null
  const type = inferAbilityType(seg.sourceName)
  const src = type === 'normal' ? icons.normal : type === 'burst' ? icons.burst : icons.skill
  if (!src) return null
  return (
    <img
      src={src}
      alt={type ?? ''}
      width={14}
      height={14}
      style={{ verticalAlign: '-2px', borderRadius: '2px', opacity: 0.85, flexShrink: 0 }}
    />
  )
}

function ElementIcons({ elements }: { elements: string[] }) {
  return (
    <>
      {elements.map((el, i) => {
        if (el === 'omni') {
          return <img key={i} src={OMNI_ICON} alt="omni" class="elem-icon" />
        }
        const src = elemIconUrl(el)
        if (!src) return null
        return <img key={i} src={src} alt={el} class="elem-icon" />
      })}
    </>
  )
}

function getSegBackground(seg: DpsSegment): string {
  if (seg.reaction === 'shattered') return getElementColor('physical')
  if (seg.reaction) {
    if (seg.reaction === 'swirl') return getElementColor(getDamageElement(seg))
    if (seg.isLunar) return getLunarGradient(seg.reaction)
    return getReactionColor(seg.reaction)
  }
  return getElementColor(seg.damageElement) // omni → white, physical → grey, else element
}

type HoverState = {
  charKey: string
  segIndex?: number // single source (from legend or bottom bar)
  damageElement?: string // element group (from top bar)
} | null

export function DpsBreakdown({
  entries,
  avatarUrls,
  talentIcons,
  scope,
  metric,
  simTime,
  rotTime,
  cycles,
  statMode = 'mean',
}: DpsBreakdownProps) {
  if (!entries || entries.length === 0) return null

  const mul = computeBreakdownMultiplier(scope, metric, simTime, rotTime, cycles)
  const mode = statMode
  const totalDps = entries.reduce((sum, e) => sum + getEntryDps(e, mode), 0)
  const [hover, setHover] = useState<HoverState>(null)

  return (
    <div class="breakdown">
      {entries.map((entry) => {
        const elemColor = getElementColor(entry.element)
        const entryDps = getEntryDps(entry, mode)
        const charPct = totalDps > 0 ? Math.round((entryDps / totalDps) * 100) : 0
        const elemGroups = computeElementGroups(entry.segments, mode)

        // Determine which element is "active" for hover highlighting
        const hoverActive = hover?.charKey === entry.characterKey
        const hoverDmgElem =
          hoverActive && hover.segIndex !== undefined
            ? getDamageElement(entry.segments[hover.segIndex]!)
            : hoverActive
              ? hover.damageElement
              : undefined

        return (
          <div class="breakdown-char" key={entry.characterKey}>
            <div class="breakdown-header">
              <div class={`breakdown-avatar rarity${entry.rarity}`}>
                {avatarUrls?.[entry.characterKey] ? (
                  <img src={avatarUrls[entry.characterKey]} alt="" />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: elemColor,
                    }}
                  >
                    {entry.characterKey.slice(0, 2)}
                  </div>
                )}
              </div>
              <span class="breakdown-name" style={{ color: elemColor }}>
                {formatCharName(entry.characterKey)}
              </span>

              <div class="bar-area">
                {/* Top bar: by damage element */}
                <div class="bar-track">
                  {elemGroups.map((group) => {
                    const groupPct = totalDps > 0 ? (group.totalDps / totalDps) * 100 : 0
                    if (groupPct < 0.1) return null
                    const isHighlighted = hoverActive && hoverDmgElem === group.element
                    const isDimmed =
                      hoverActive && hoverDmgElem !== undefined && hoverDmgElem !== group.element
                    return (
                      <div
                        key={group.element}
                        class={`bar-seg${isHighlighted ? ' highlighted' : ''}${isDimmed ? ' dimmed' : ''}`}
                        style={{
                          width: `${groupPct}%`,
                          background: getElementColor(group.element),
                        }}
                        onMouseEnter={() =>
                          setHover({ charKey: entry.characterKey, damageElement: group.element })
                        }
                        onMouseLeave={() => setHover(null)}
                      />
                    )
                  })}
                </div>

                {/* Bottom bar: sources nested inside group containers matching top bar widths */}
                <div class="bar-track">
                  {elemGroups.map((group) => {
                    const groupPct = totalDps > 0 ? (group.totalDps / totalDps) * 100 : 0
                    if (groupPct < 0.1) return null

                    return (
                      <div key={group.element} class="bar-group" style={{ width: `${groupPct}%` }}>
                        {group.segIndices.map((segIdx) => {
                          const seg = entry.segments[segIdx]!
                          const segVal = getSegDps(seg, mode)
                          const relPct = group.totalDps > 0 ? (segVal / group.totalDps) * 100 : 0
                          const bg = getSegBackground(seg)
                          const isHighlighted =
                            hoverActive &&
                            (hover.segIndex === segIdx ||
                              hover.damageElement === getDamageElement(seg))
                          const isDimmed =
                            hoverActive && !isHighlighted && hoverDmgElem !== undefined

                          return (
                            <div
                              key={segIdx}
                              class={`bar-seg${isHighlighted ? ' highlighted' : ''}${isDimmed ? ' dimmed' : ''}`}
                              style={{
                                width: `${relPct}%`,
                                background: bg,
                              }}
                              onMouseEnter={() =>
                                setHover({ charKey: entry.characterKey, segIndex: segIdx })
                              }
                              onMouseLeave={() => setHover(null)}
                            />
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
                {/* Element tooltip — rendered outside bar-track to avoid overflow:hidden clipping */}
                {hoverActive &&
                  hover.charKey === entry.characterKey &&
                  hover.damageElement &&
                  (() => {
                    const group = elemGroups.find((g) => g.element === hover.damageElement)
                    if (!group) return null
                    let leftPct = 0
                    for (const g of elemGroups) {
                      if (g.element === hover.damageElement) break
                      const gPct = totalDps > 0 ? (g.totalDps / totalDps) * 100 : 0
                      leftPct += gPct
                    }
                    const widthPct = totalDps > 0 ? (group.totalDps / totalDps) * 100 : 0
                    return (
                      <div
                        class="elem-tooltip"
                        style={{
                          left: `${leftPct + widthPct / 2}%`,
                          color: getElementColor(group.element),
                        }}
                      >
                        {capitalizeFirst(group.element)}: {formatDps(group.totalDps * mul)}
                      </div>
                    )
                  })()}
              </div>

              <span class="breakdown-total">{formatDps(entryDps * mul)}</span>
              <span class="breakdown-pct">{charPct}%</span>
            </div>

            {entry.segments.length > 0 && (
              <div class="breakdown-legend">
                {entry.segments.map((seg, i) => {
                  const segVal = getSegDps(seg, mode)
                  if (segVal < 0.5) return null
                  const isHighlighted =
                    hoverActive &&
                    (hover.segIndex === i || hover.damageElement === getDamageElement(seg))
                  const reactionElems = seg.reaction
                    ? getReactionElements(seg.reaction, seg.element)
                    : seg.damageElement === 'omni'
                      ? ['omni']
                      : [seg.damageElement]

                  return (
                    <span
                      class={`legend-item${isHighlighted ? ' highlighted' : ''}`}
                      key={i}
                      onMouseEnter={() => setHover({ charKey: entry.characterKey, segIndex: i })}
                      onMouseLeave={() => setHover(null)}
                    >
                      <AbilityIcon
                        seg={seg}
                        charKey={entry.characterKey}
                        talentIcons={talentIcons}
                      />
                      <ElementIcons elements={reactionElems} />
                      {seg.isLunar ? (
                        <span
                          class="lunar-reaction"
                          style={{ backgroundImage: getLunarGradient(seg.reaction!) }}
                        >
                          {capitalizeFirst(seg.sourceName)}
                        </span>
                      ) : seg.reaction === 'shattered' ? (
                        <span style={{ color: getElementColor('physical') }}>
                          {capitalizeFirst(seg.sourceName)}
                        </span>
                      ) : seg.reaction ? (
                        <span
                          class="reaction-name"
                          style={{
                            color:
                              seg.reaction === 'swirl'
                                ? getElementColor(getDamageElement(seg))
                                : getReactionColor(seg.reaction),
                          }}
                        >
                          {capitalizeFirst(seg.sourceName)}
                        </span>
                      ) : (
                        <span style={{ color: getElementColor(seg.damageElement) }}>
                          {seg.sourceName}
                        </span>
                      )}{' '}
                      <span class="legend-value">{formatDps(segVal * mul)}</span>
                    </span>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
