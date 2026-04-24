import { describe, expect, it } from 'vitest'
import {
  elemIconUrl,
  formatCharName,
  formatParamBadge,
  getActionIcon,
  svgUrl,
} from '../action-icons'

describe('svgUrl', () => {
  it('returns data URI with encoded SVG', () => {
    const result = svgUrl('<svg></svg>')
    expect(result).toMatch(/^data:image\/svg\+xml,/)
    expect(result).toContain(encodeURIComponent('<svg></svg>'))
  })
})

describe('elemIconUrl', () => {
  it('returns data URI for known element', () => {
    const result = elemIconUrl('pyro')
    expect(result).toMatch(/^data:image\/svg\+xml,/)
    expect(result).toContain(encodeURIComponent('#FF3C32'))
  })

  it('returns same cached value on second call', () => {
    const first = elemIconUrl('hydro')
    const second = elemIconUrl('hydro')
    expect(first).toBe(second)
  })

  it('returns empty string for unknown element', () => {
    expect(elemIconUrl('nonexistent')).toBe('')
  })
})

describe('getActionIcon', () => {
  it('returns icon for aim (no charKey needed)', () => {
    expect(getActionIcon('aim')).toMatch(/^data:image\/svg\+xml,/)
  })

  it('returns icon for dash', () => {
    expect(getActionIcon('dash')).toMatch(/^data:image\/svg\+xml,/)
  })

  it('returns icon for jump', () => {
    expect(getActionIcon('jump')).toMatch(/^data:image\/svg\+xml,/)
  })

  it('returns icon for wait', () => {
    expect(getActionIcon('wait')).toMatch(/^data:image\/svg\+xml,/)
  })

  it('returns geo icon for pick_up_crystallize', () => {
    expect(getActionIcon('pick_up_crystallize')).toMatch(/^data:image\/svg\+xml,/)
  })

  it('returns null for attack without charKey', () => {
    expect(getActionIcon('attack')).toBeNull()
  })

  it('returns talent icon for attack with charKey and talentIcons', () => {
    const icons = { Bennett: { normal: 'n.png', skill: 's.png', burst: 'b.png' } }
    expect(getActionIcon('attack', 'Bennett', icons)).toBe('n.png')
  })

  it('returns skill icon', () => {
    const icons = { Bennett: { normal: 'n.png', skill: 's.png', burst: 'b.png' } }
    expect(getActionIcon('skill', 'Bennett', icons)).toBe('s.png')
  })

  it('returns burst icon', () => {
    const icons = { Bennett: { normal: 'n.png', skill: 's.png', burst: 'b.png' } }
    expect(getActionIcon('burst', 'Bennett', icons)).toBe('b.png')
  })

  it('returns null for unknown charKey', () => {
    expect(getActionIcon('attack', 'Unknown', {})).toBeNull()
  })
})

describe('formatParamBadge', () => {
  it('returns null for empty params', () => {
    expect(formatParamBadge({})).toBeNull()
  })

  it('formats count > 1 as multiplication', () => {
    expect(formatParamBadge({ count: 3 })).toBe('\u00d73')
  })

  it('omits count=1', () => {
    expect(formatParamBadge({ count: 1 })).toBeNull()
  })

  it('formats boolean true as key name', () => {
    expect(formatParamBadge({ hold: true })).toBe('hold')
  })

  it('omits boolean false', () => {
    expect(formatParamBadge({ hold: false })).toBeNull()
  })

  it('formats number params as key=value', () => {
    expect(formatParamBadge({ travel: 5 })).toBe('travel=5')
  })

  it('formats crystallize element index', () => {
    expect(formatParamBadge({ element: 0 }, 'pick_up_crystallize')).toBe('pyro')
    expect(formatParamBadge({ element: 2 }, 'pick_up_crystallize')).toBe('cryo')
  })

  it('combines multiple params', () => {
    const result = formatParamBadge({ count: 2, hold: true })
    expect(result).toContain('\u00d72')
    expect(result).toContain('hold')
  })

  it('renders wait count as frames=N (never hidden)', () => {
    expect(formatParamBadge({ count: 60 }, 'wait')).toBe('frames=60')
    expect(formatParamBadge({ count: 1 }, 'wait')).toBe('frames=1')
  })
})

describe('formatCharName', () => {
  it('splits PascalCase into words', () => {
    expect(formatCharName('KaedeharaKazuha')).toBe('Kaedehara Kazuha')
  })

  it('keeps single-word names as-is', () => {
    expect(formatCharName('Bennett')).toBe('Bennett')
  })

  it('handles HuTao', () => {
    expect(formatCharName('HuTao')).toBe('Hu Tao')
  })

  it('handles consecutive uppercase like "RaidenShogun"', () => {
    expect(formatCharName('RaidenShogun')).toBe('Raiden Shogun')
  })
})
