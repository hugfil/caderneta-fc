import { describe, expect, it } from 'vitest'
import { alternatives } from './useSpeech'

describe('leituras do ditado', () => {
  it('tira vazias e repetidas, pela ordem do browser', () => {
    const res = [
      { transcript: ' 112 ' },
      { transcript: '112' },
      { transcript: '' },
      { transcript: '1 12' },
    ]
    expect(alternatives(res)).toEqual(['112', '1 12'])
  })
})
