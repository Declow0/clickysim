interface CharJson {
  name?: string
}

export function extractCharName(json: CharJson): string | undefined {
  return typeof json.name === 'string' ? json.name : undefined
}
