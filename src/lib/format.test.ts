import { describe, expect, it } from 'vitest'
import { formatBytes, formatDuration, shortId, titleCase } from './format'

describe('display formatters', () => {
  it('formats operational values compactly', () => {
    expect(formatBytes(1_536)).toBe('1.5 KB')
    expect(formatDuration(65_200)).toBe('1m 5s')
    expect(shortId('1234567890')).toBe('12345678')
    expect(titleCase('dynamic_parallel')).toBe('Dynamic Parallel')
  })
})
