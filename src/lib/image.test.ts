import { describe, expect, it } from 'vitest'
import {
  AVATAR_SPEC,
  centerCrop,
  clampCrop,
  dataUrlBytes,
  dataUrlMaxLength,
  isDataImage,
  LOGO_SPEC,
} from './image'

describe('imagens em data URL', () => {
  it('conta os bytes reais do base64', () => {
    expect(dataUrlBytes('data:image/webp;base64,' + btoa('abcd'))).toBe(4)
    expect(dataUrlBytes('data:image/webp;base64,' + btoa('abcde'))).toBe(5)
  })
  it('só aceita imagens em data URL', () => {
    expect(isDataImage('data:image/webp;base64,AAAA')).toBe(true)
    expect(isDataImage('https://lh3.googleusercontent.com/a/x')).toBe(false)
    expect(isDataImage(null)).toBe(false)
  })
  it('os limites cabem nas regras do Firestore', () => {
    // firestore.rules: icon ≤ 16500, avatar ≤ 22000, photoURL das trocas ≤ 24000.
    expect(dataUrlMaxLength(LOGO_SPEC.maxBytes)).toBeLessThanOrEqual(16500)
    expect(dataUrlMaxLength(AVATAR_SPEC.maxBytes)).toBeLessThanOrEqual(22000)
  })
  it('o recorte por omissão é o maior quadrado ao centro', () => {
    expect(centerCrop(400, 300)).toEqual({ x: 50, y: 0, side: 300 })
    expect(centerCrop(300, 500)).toEqual({ x: 0, y: 100, side: 300 })
  })
  it('o recorte não sai da imagem nem passa do zoom máximo', () => {
    expect(clampCrop({ x: -20, y: 250, side: 100 }, 400, 300)).toEqual({ x: 0, y: 200, side: 100 })
    expect(clampCrop({ x: 0, y: 0, side: 900 }, 400, 300)).toEqual({ x: 0, y: 0, side: 300 })
    expect(clampCrop({ x: 10, y: 10, side: 20 }, 400, 300, 75).side).toBe(75)
  })
})
