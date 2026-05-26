import { describe, expect, it } from 'vitest'
import {
  getPublicConfig,
  getMetadataTitle,
  getThemeStyle,
  isRemoteAssetUrl,
} from './config'

describe('getPublicConfig', () => {
  it('uses gota defaults when optional environment values are missing', () => {
    const config = getPublicConfig({})

    expect(config.appName).toBe('gota')
    expect(config.companyName).toBe('Sua Empresa')
    expect(config.companyTagline).toBe('Sistema de controle de reposicao de refis')
    expect(config.logos.iconUrl).toBe('/branding/icon.svg')
    expect(config.logos.horizontalUrl).toBeNull()
    expect(config.protecaoDias).toBe(60)
    expect(config.author).toEqual({
      name: 'Victor Chigo',
      url: 'https://www.linkedin.com/in/victor-chigo',
    })
  })

  it('normalizes whitespace and ignores incomplete author credit', () => {
    const config = getPublicConfig({
      NEXT_PUBLIC_APP_NAME: '  App Cliente  ',
      NEXT_PUBLIC_COMPANY_NAME: '  Empresa Cliente  ',
      NEXT_PUBLIC_COMPANY_TAGLINE: '  Tagline customizada  ',
      NEXT_PUBLIC_AUTHOR_NAME: '',
      NEXT_PUBLIC_AUTHOR_URL: 'https://example.com',
    })

    expect(config.appName).toBe('App Cliente')
    expect(config.companyName).toBe('Empresa Cliente')
    expect(config.companyTagline).toBe('Tagline customizada')
    expect(config.author).toBeNull()
  })

  it('falls back to 60 days when protection window is invalid', () => {
    expect(
      getPublicConfig({ NEXT_PUBLIC_PROTECAO_DIAS: '0' }).protecaoDias
    ).toBe(60)
    expect(
      getPublicConfig({ NEXT_PUBLIC_PROTECAO_DIAS: 'abc' }).protecaoDias
    ).toBe(60)
  })
})

describe('getMetadataTitle', () => {
  it('returns only the app name without company suffix', () => {
    expect(
      getMetadataTitle(
        getPublicConfig({
          NEXT_PUBLIC_APP_NAME: 'gota',
          NEXT_PUBLIC_COMPANY_NAME: 'Cliente Demo',
        })
      )
    ).toBe('gota')
  })
})

describe('getThemeStyle', () => {
  it('maps theme values to CSS custom properties', () => {
    const style = getThemeStyle(
      getPublicConfig({
        NEXT_PUBLIC_THEME_PRIMARY: '#111111',
        NEXT_PUBLIC_THEME_ACCENT: '#222222',
      })
    )

    expect(style['--color-primary']).toBe('#111111')
    expect(style['--color-accent']).toBe('#222222')
  })
})

describe('isRemoteAssetUrl', () => {
  it('accepts only http and https remote asset URLs', () => {
    expect(isRemoteAssetUrl('https://example.com/logo.svg')).toBe(true)
    expect(isRemoteAssetUrl('http://example.com/logo.svg')).toBe(true)
    expect(isRemoteAssetUrl('/branding/logo.svg')).toBe(false)
    expect(isRemoteAssetUrl('data:image/svg+xml;base64,abc')).toBe(false)
  })
})
