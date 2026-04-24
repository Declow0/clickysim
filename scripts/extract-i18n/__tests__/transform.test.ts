import { extractCharName } from '../transform'

describe('extractCharName', () => {
  it('returns top-level name when string', () => {
    expect(extractCharName({ name: 'Nahida' })).toBe('Nahida')
  })
  it('returns undefined when missing', () => {
    expect(extractCharName({})).toBeUndefined()
  })
})
