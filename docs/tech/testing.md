# Testing

Testable (pure + hooks via @testing-library/preact):
- `domain/simulation/{config-generator,result-adapter,stats}.ts`
- `features/simulation/{StatSegment,StatsPanel}.tsx`, `breakdown-multiplier.ts`
- `domain/rotation.ts`, `domain/team.ts`
- `shared/ui/{theme,action-icons}.ts`
- `features/team/{go-reader,asset-resolver}.ts`
- `features/rotation/{preset-storage,tree,useRotationBuilder}.ts`
- `infrastructure/offscreen/aggregator.ts`

Not testable (Chrome APIs): content script, service worker, offscreen/WASM, UI components.

Coverage: `npm run test:coverage`. Config in `vite.config.ts` targets `domain/`, `shared/`, selected `features/`+`infrastructure/` pure modules.
