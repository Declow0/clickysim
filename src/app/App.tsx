import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { EnemyConfig, SimOptions } from '@/domain/rotation'
import { DEFAULT_ENEMY_CONFIG, DEFAULT_SIM_OPTIONS, findFirstStep } from '@/domain/rotation'
import { charKeyToGcsim, generateFullConfig } from '@/domain/simulation/config-generator'
import type { GcsimValidation } from '@/domain/simulation/gcsim-support'
import { validateTeamGcsimSupport } from '@/domain/simulation/gcsim-support'
import type { CharWarning, DpsMetric, DpsScope, DpsStatMode } from '@/domain/simulation/types'
import { PresetModal } from '@/features/rotation/PresetModal'
import { RotationEditor } from '@/features/rotation/RotationEditor'
import { usePresets } from '@/features/rotation/usePresets'
import { useRotationBuilder } from '@/features/rotation/useRotationBuilder'
import { EnemyBar } from '@/features/simulation/EnemyBar'
import { ExportModal } from '@/features/simulation/ExportModal'
import { SimulationSettings } from '@/features/simulation/SimulationSettings'
import { useSimulation } from '@/features/simulation/useSimulation'
import { CharacterPanel } from '@/features/team/CharacterPanel'
import type { GOReader } from '@/features/team/go-reader'
import { useTeamLoader } from '@/features/team/useTeamLoader'
import { useTranslation } from '@/infrastructure/i18n/useTranslation'
import { formatCharName } from '@/shared/ui/action-icons'
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary'
import { CardHeader } from './CardHeader'
import { SimulateButtons } from './SimulateButtons'
import { SimulationResults } from './SimulationResults'
import { SimWarnings } from './SimWarnings'

interface AppProps {
  reader: GOReader
}

export function App({ reader }: AppProps) {
  const { t } = useTranslation()
  const team = useTeamLoader(reader)
  const rot = useRotationBuilder()
  const selectedChar =
    rot.selectedCharIndex !== null && team.teamData
      ? team.teamData.characters[rot.selectedCharIndex]
      : null
  const presets = usePresets(selectedChar?.key)

  const [weaponParams, setWeaponParams] = useState<Record<string, Record<string, number>>>({})

  const handleWeaponParamsChange = (charKey: string, params: Record<string, number>) => {
    setWeaponParams((prev) => ({ ...prev, [charKey]: params }))
  }

  const handleCloseExport = useCallback(() => setShowExport(false), [])
  const handleClosePreset = useCallback(() => {
    presets.setShowPresetModal(false)
    presets.setEditingPresetIndex(null)
  }, [])

  const [enemyConfig, setEnemyConfig] = useState<EnemyConfig>(DEFAULT_ENEMY_CONFIG)
  const [simOptions, setSimOptions] = useState<SimOptions>(DEFAULT_SIM_OPTIONS)
  const [showExport, setShowExport] = useState(false)
  const [dpsStatMode, setDpsStatMode] = useState<DpsStatMode>('mean')
  const [dpsScope, setDpsScope] = useState<DpsScope>('rot')
  const [dpsMetric, setDpsMetric] = useState<DpsMetric>('dmg')

  const sim = useSimulation(
    team.teamData,
    rot.rotation,
    enemyConfig,
    simOptions,
    team.assetsLoaded,
    team.handleRefresh,
    weaponParams,
  )

  const gcsimValidation = useMemo(() => {
    if (!team.teamData) return new Map<string, GcsimValidation>()
    return validateTeamGcsimSupport(team.teamData.characters)
  }, [team.teamData])

  const hasGcsimIssues = [...gcsimValidation.values()].some(
    (v) => !v.characterSupported || !v.weaponSupported || v.unsupportedSets.length > 0,
  )

  const unsupportedSetWarnings = useMemo(() => {
    if (!team.teamData) return []
    const warnings: CharWarning[] = []
    for (const char of team.teamData.characters) {
      const validation = gcsimValidation.get(char.key)
      if (!validation) continue
      for (const setKey of validation.unsupportedSets) {
        const rawName = t(`artifactSets.${setKey}`)
        const translatedSetName =
          rawName && rawName !== `artifactSets.${setKey}` ? rawName : formatCharName(setKey)
        warnings.push({
          charKey: char.key,
          type: 'unsupported_set',
          label: t('ui.simWarnings_unsupportedSet', { set: translatedSetName }),
        })
      }
    }
    return warnings
  }, [team.teamData, gcsimValidation, t])

  // Re-read enemy config from GO whenever team data changes (initial load + refresh)
  useEffect(() => {
    if (!team.teamData) return
    const goEnemy = reader.readEnemyConfig(team.teamData.teamId)
    if (goEnemy) {
      setEnemyConfig((prev) => ({
        ...prev,
        level: goEnemy.level,
        resistance: goEnemy.resistance,
        immunityOverrides: goEnemy.immunities,
      }))
    }
  }, [team.teamData, reader])

  // Reset rotation when the team's character set changes (member removed or
  // replaced). Build-only swaps keep the same keys and leave rotation intact.
  // First detection is skipped — initial load should NOT wipe a rotation the
  // user may have restored from another source.
  const prevCharKeysRef = useRef<string | null>(null)
  useEffect(() => {
    if (!team.teamData) return
    const sig = team.teamData.characters
      .map((c) => c.key)
      .sort()
      .join('|')
    if (prevCharKeysRef.current !== null && prevCharKeysRef.current !== sig) {
      rot.reset()
    }
    prevCharKeysRef.current = sig
  }, [team.teamData, rot.reset])

  // Scroll to bottom after assets finish loading
  useEffect(() => {
    if (team.assetsLoaded) {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
    }
  }, [team.assetsLoaded])

  // Scroll to bottom when simulation completes (isSimulating: true → false)
  const wasSimulating = useRef(false)
  useEffect(() => {
    if (wasSimulating.current && !sim.isSimulating) {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
    }
    wasSimulating.current = sim.isSimulating
  }, [sim.isSimulating])

  // No team detected
  if (!team.teamData || team.teamData.characters.length < 1) {
    return (
      <div class="go-ext-root">
        <div class="ext-card" style={{ padding: '20px', color: 'var(--text-secondary)' }}>
          {t('ui.noTeamDetected')}
        </div>
      </div>
    )
  }

  // Assets not loaded — show Load Data screen
  if (!team.assetsLoaded) {
    return (
      <div class="go-ext-root">
        <div class="ext-card">
          <CardHeader
            rightButton={
              <button
                type="button"
                class="btn-primary is-large"
                onClick={team.handleRefresh}
                disabled={team.isLoadingAssets}
              >
                {team.isLoadingAssets ? <span class="spinner" /> : null}
                {team.isLoadingAssets ? t('ui.loading') : t('ui.loadData')}
              </button>
            }
          />
        </div>
      </div>
    )
  }

  // Full UI
  return (
    <div class="go-ext-root">
      <div class="ext-card">
        <CardHeader
          rightButton={
            <button
              type="button"
              class="btn-primary is-large"
              onClick={team.handleRefresh}
              disabled={team.isLoadingAssets}
            >
              {team.isLoadingAssets ? (
                <span class="spinner" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  width="14"
                  height="14"
                >
                  <path d="M23 4v6h-6" />
                  <path d="M1 20v-6h6" />
                  <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
                </svg>
              )}
              {team.isLoadingAssets ? t('ui.loading') : t('ui.refresh')}
            </button>
          }
        />

        {hasGcsimIssues && (
          <div class="sim-warnings">
            <div class="sim-warning-item">
              {'\u26a0'} Some characters or weapons are not supported by gcsim. Simulation is
              blocked.
            </div>
          </div>
        )}

        <ErrorBoundary title="Character panel">
          <CharacterPanel
            characters={team.teamData.characters}
            avatarUrls={team.avatarUrls}
            talentIcons={team.talentIcons}
            weaponIcons={team.weaponIcons}
            weaponRarity={team.weaponRarity}
            artifactSetIcons={team.artifactSetIcons}
            gcsimValidation={gcsimValidation}
            weaponParams={weaponParams}
            onWeaponParamsChange={handleWeaponParamsChange}
          />
        </ErrorBoundary>

        <ErrorBoundary title="Simulation settings">
          <EnemyBar config={enemyConfig} onChange={setEnemyConfig} />
          <SimulationSettings options={simOptions} onChange={setSimOptions} />
        </ErrorBoundary>

        <ErrorBoundary title="Rotation editor">
          <RotationEditor
            characters={team.teamData.characters}
            rotation={rot.rotation}
            insertionCtx={rot.insertionCtx}
            selectedCharIndex={rot.selectedCharIndex}
            onSelectChar={rot.setSelectedCharIndex}
            onAddStep={rot.addStep}
            onAddCondition={rot.addCondition}
            onEndBlock={rot.endBlock}
            onUpdateCondition={rot.updateCondition}
            onRemoveStep={rot.removeStep}
            onRemoveSteps={rot.removeSteps}
            onMoveEntries={rot.moveEntries}
            onUpdateParams={rot.updateParams}
            avatarUrls={team.avatarUrls}
            talentIcons={team.talentIcons}
            presets={presets.presets}
            onInsertPreset={(preset) => selectedChar && rot.insertPreset(selectedChar.key, preset)}
            onDeletePreset={presets.handleDeletePreset}
            onEditPreset={presets.handleEditPreset}
            onNewPreset={presets.handleNewPreset}
            cycles={simOptions.cycles}
            headerRight={
              <SimulateButtons
                onExport={() => setShowExport(true)}
                onSimulate={sim.handleSimulate}
                isSimulating={sim.isSimulating}
                canSimulate={!sim.isSimulating && rot.rotation.length > 0 && !hasGcsimIssues}
              />
            }
          />
        </ErrorBoundary>

        {sim.simState?.status === 'error' && sim.simState.error && (
          <div class="sim-error" role="alert" aria-live="assertive">
            {sim.simState.error}
          </div>
        )}

        {(sim.simWarnings.length > 0 || unsupportedSetWarnings.length > 0) && (
          <SimWarnings
            warnings={[...unsupportedSetWarnings, ...sim.simWarnings]}
            characters={team.teamData.characters}
            avatarUrls={team.avatarUrls}
          />
        )}

        {sim.isSimulating && (
          <div class="sim-progress" role="status" aria-live="polite" aria-atomic="true">
            <span class="spinner" />
            <div class="pbar-track">
              <div class="pbar-fill" style={{ width: `${(sim.simState?.progress ?? 0) * 100}%` }} />
            </div>
            <span>{Math.round((sim.simState?.progress ?? 0) * 100)}%</span>
          </div>
        )}

        {sim.breakdown.length > 0 && (
          <ErrorBoundary title="Simulation results">
            <SimulationResults
              breakdown={sim.breakdown}
              totalStats={sim.totalStats}
              rotStats={sim.rotStats}
              dpsStatMode={dpsStatMode}
              onStatModeChange={setDpsStatMode}
              dpsScope={dpsScope}
              onScopeChange={setDpsScope}
              dpsMetric={dpsMetric}
              onMetricChange={setDpsMetric}
              cycles={simOptions.cycles}
              avatarUrls={team.avatarUrls}
              talentIcons={team.talentIcons}
            />
          </ErrorBoundary>
        )}
      </div>

      {showExport && (
        <ExportModal
          config={generateFullConfig(
            team.teamData.characters,
            rot.rotation,
            enemyConfig,
            charKeyToGcsim(findFirstStep(rot.rotation)?.characterKey ?? ''),
            simOptions,
            weaponParams,
          )}
          onClose={handleCloseExport}
        />
      )}

      {presets.showPresetModal && selectedChar && (
        <PresetModal
          characterKey={selectedChar.key}
          talentIcons={team.talentIcons[selectedChar.key]}
          editPreset={
            presets.editingPresetIndex !== null
              ? presets.presets[presets.editingPresetIndex]
              : undefined
          }
          onSave={presets.handleSavePreset}
          onClose={handleClosePreset}
        />
      )}
    </div>
  )
}
