const DEBUG = import.meta.env.DEV
const noop = () => {}
const prefix = '[clickysim]'

export const log = {
  // biome-ignore lint/suspicious/noConsole: logger implementation
  debug: DEBUG ? console.debug.bind(console, prefix) : noop,
  // biome-ignore lint/suspicious/noConsole: logger implementation
  info: DEBUG ? console.info.bind(console, prefix) : noop,
  // biome-ignore lint/suspicious/noConsole: logger implementation
  warn: DEBUG ? console.warn.bind(console, prefix) : noop,
  // biome-ignore lint/suspicious/noConsole: logger implementation
  error: DEBUG ? console.error.bind(console, prefix) : noop,
} as const
