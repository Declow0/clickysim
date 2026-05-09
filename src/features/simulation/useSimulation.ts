import { useCallback, useState } from 'preact/hooks'
import type { EnemyConfig, RotationEntry, SimOptions } from '@/domain/rotation'
import { findFirstStep } from '@/domain/rotation'
import { charKeyToGcsim, generateFullConfig } from '@/domain/simulation/config-generator'
import { adaptGcsimResult } from '@/domain/simulation/result-adapter'
import {
  computeRotationLength,
  computeRotationStats,
  computeTotalStats,
  toSummaryStat,
} from '@/domain/simulation/stats'
import type {
  CharWarning,
  DpsBreakdownEntry,
  GcsimRawResult,
  SimulationState,
} from '@/domain/simulation/types'
import type { TeamData } from '@/domain/team'
import type { ExtensionMessage } from '@/infrastructure/messaging/types'
import { log } from '@/shared/log'

const WARN_LABELS: Record<string, string> = {
  insufficient_energy: 'Insufficient energy — waiting for energy to use burst',
  insufficient_stamina: 'Insufficient stamina — waiting for stamina to recover',
  swap_cd: 'Swap on cooldown — switching too fast',
  skill_cd: "Skill on cooldown — uses skill before it's ready",
  dash_cd: 'Dash on cooldown — dashes too frequently',
  burst_cd: "Burst on cooldown — uses burst before it's ready",
}

const GLOBAL_WARN_LABELS: Record<string, string> = {
  target_overlap: 'Target overlap — multiple targets are overlapping',
}

export function useSimulation(
  teamData: TeamData | null,
  rotation: RotationEntry[],
  enemyConfig: EnemyConfig,
  simOptions: SimOptions,
  assetsLoaded: boolean,
  handleRefresh: () => Promise<void>,
  weaponParams?: Record<string, Record<string, number>>,
) {
  const [simState, setSimState] = useState<SimulationState | null>(null)
  const [breakdown, setBreakdown] = useState<DpsBreakdownEntry[]>([])
  const [isSimulating, setIsSimulating] = useState(false)
  const [simWarnings, setSimWarnings] = useState<CharWarning[]>([])

  const handleSimulate = useCallback(async () => {
    if (isSimulating || !teamData || teamData.characters.length < 1) return
    if (rotation.length === 0) return

    setSimState({
      level: 'ideal',
      status: 'running',
      progress: 0,
      result: null,
      error: null,
      cachedAt: null,
    })
    setBreakdown([])
    setSimWarnings([])
    setIsSimulating(true)

    try {
      if (!assetsLoaded) {
        await handleRefresh()
      }

      const activeChar = charKeyToGcsim(findFirstStep(rotation)?.characterKey ?? '')
      const config = generateFullConfig(
        teamData.characters,
        rotation,
        enemyConfig,
        activeChar,
        simOptions,
        weaponParams,
      )

      log.debug('Running gcsim WASM...')

      const wasmResult = await new Promise<GcsimRawResult>((resolve, reject) => {
        const timeout = setTimeout(() => {
          chrome.runtime.onMessage.removeListener(listener)
          reject(new Error('WASM simulation timeout (120s)'))
        }, 120000)

        function listener(msg: ExtensionMessage) {
          if (msg.target !== 'content') return
          if (msg.type === 'SIM_RESULT' && msg.level === 'ideal') {
            clearTimeout(timeout)
            chrome.runtime.onMessage.removeListener(listener)
            resolve(msg.result)
          } else if (msg.type === 'SIM_ERROR' && msg.level === 'ideal') {
            clearTimeout(timeout)
            chrome.runtime.onMessage.removeListener(listener)
            reject(new Error(msg.error))
          } else if (msg.type === 'SIM_PROGRESS' && msg.level === 'ideal') {
            setSimState((prev) => (prev ? { ...prev, progress: msg.progress } : prev))
          }
        }

        chrome.runtime.onMessage.addListener(listener)
        chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'RUN_SIMULATION',
          configs: [{ level: 'ideal' as const, config }],
        } satisfies ExtensionMessage)
      })

      const entries = adaptGcsimResult(wasmResult, teamData.characters)
      const gcsimStats = wasmResult?.stats ?? wasmResult
      const totalDps = gcsimStats?.dps?.mean ?? 0

      const rawDps = gcsimStats?.dps
      const rawDur = gcsimStats?.duration

      setSimState({
        level: 'ideal',
        status: 'done',
        progress: 1,
        result: {
          dps: toSummaryStat(rawDps, { min: 0, max: 0, mean: totalDps, sd: 0 }),
          duration: toSummaryStat(rawDur, { min: 90, max: 90, mean: 90, sd: 0 }),
          iterations: gcsimStats?.iterations ?? 1000,
          characterDps: (gcsimStats?.character_dps ?? []).map((c) => ({
            min: c?.min ?? 0,
            max: c?.max ?? 0,
            mean: c?.mean ?? 0,
            sd: c?.sd ?? 0,
          })),
          sourceDps: [],
          sourceReactions: [],
          fieldTime: [],
          configFile: config,
          seed: 'gcsim',
        },
        error: null,
        cachedAt: Date.now(),
      })
      setBreakdown(entries)

      // Extract per-character warnings from failed_actions
      const charWarns: CharWarning[] = []
      const failedActions = gcsimStats?.failed_actions
      if (Array.isArray(failedActions)) {
        for (const [idx, fa] of failedActions.entries()) {
          if (!fa || typeof fa !== 'object') continue
          const charKey = teamData.characters[idx]?.key
          if (!charKey) continue
          for (const [key, label] of Object.entries(WARN_LABELS)) {
            const stat = (fa as Record<string, { mean: number }>)[key]
            if (stat && typeof stat === 'object' && (stat.mean ?? 0) >= 1.0) {
              charWarns.push({ charKey, type: key, label })
            }
          }
        }
      }
      // Global warnings (target_overlap etc.)
      const w = gcsimStats?.warnings
      if (w && typeof w === 'object') {
        for (const [key, label] of Object.entries(GLOBAL_WARN_LABELS)) {
          if (w[key]) charWarns.push({ charKey: '', type: key, label })
        }
      }
      setSimWarnings(charWarns)
    } catch (err) {
      log.error('Simulation failed:', err)
      setSimState({
        level: 'ideal',
        status: 'error',
        progress: 0,
        result: null,
        error: String(err),
        cachedAt: null,
      })
    } finally {
      setIsSimulating(false)
    }
  }, [isSimulating, teamData, rotation, enemyConfig, simOptions, assetsLoaded, handleRefresh])

  // Derived values
  const result = simState?.result ?? null
  const dps = result?.dps ?? null
  const duration = result?.duration ?? null
  const cycles = simOptions.cycles ?? 4

  const rotLength = duration?.mean
    ? computeRotationLength(duration.mean, cycles, simOptions.swapDelay)
    : null

  const totalStats = dps && duration ? computeTotalStats(dps, duration) : null

  const rotStats =
    totalStats && rotLength
      ? computeRotationStats(totalStats, rotLength, cycles, simOptions.swapDelay)
      : null

  return {
    simState,
    breakdown,
    simWarnings,
    isSimulating,
    handleSimulate,
    totalStats,
    rotStats,
  }
}
