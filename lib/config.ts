type Env = Record<string, string | undefined>

type ThemeConfig = {
  primary: string
  primaryDark: string
  primaryLight: string
  accent: string
}

type AuthorConfig = {
  name: string
  url: string
}

export type PublicAppConfig = {
  appName: string
  companyName: string
  companyTagline: string
  logos: {
    horizontalUrl: string | null
    iconUrl: string
  }
  theme: ThemeConfig
  author: AuthorConfig | null
  protecaoDias: number
}

function valueOrDefault(value: string | undefined, fallback: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : fallback
}

function optionalValue(value: string | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function parsePositiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? '', 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function buildAuthor(name: string | undefined, url: string | undefined): AuthorConfig | null {
  const nameWasProvided = name !== undefined
  const urlWasProvided = url !== undefined
  const authorName = optionalValue(name)
  const authorUrl = optionalValue(url)

  if ((nameWasProvided && !authorName) || (urlWasProvided && !authorUrl)) return null

  return {
    name: authorName ?? 'Victor Chigo',
    url: authorUrl ?? 'https://www.linkedin.com/in/victor-chigo',
  }
}

export function getPublicConfig(env: Env = process.env): PublicAppConfig {
  return {
    appName: valueOrDefault(env.NEXT_PUBLIC_APP_NAME, 'gota'),
    companyName: valueOrDefault(env.NEXT_PUBLIC_COMPANY_NAME, 'Sua Empresa'),
    companyTagline: valueOrDefault(
      env.NEXT_PUBLIC_COMPANY_TAGLINE,
      'Sistema de controle de reposicao de refis'
    ),
    logos: {
      horizontalUrl: optionalValue(env.NEXT_PUBLIC_LOGO_HORIZONTAL_URL),
      iconUrl: valueOrDefault(env.NEXT_PUBLIC_LOGO_ICON_URL, '/branding/icon.svg'),
    },
    theme: {
      primary: valueOrDefault(env.NEXT_PUBLIC_THEME_PRIMARY, '#0369A1'),
      primaryDark: valueOrDefault(env.NEXT_PUBLIC_THEME_PRIMARY_DARK, '#0C4A6E'),
      primaryLight: valueOrDefault(env.NEXT_PUBLIC_THEME_PRIMARY_LIGHT, '#BAE6FD'),
      accent: valueOrDefault(env.NEXT_PUBLIC_THEME_ACCENT, '#D4AF37'),
    },
    author: buildAuthor(env.NEXT_PUBLIC_AUTHOR_NAME, env.NEXT_PUBLIC_AUTHOR_URL),
    protecaoDias: parsePositiveInteger(env.NEXT_PUBLIC_PROTECAO_DIAS, 60),
  }
}

export function getMetadataTitle(config = getPublicConfig()) {
  return config.appName
}

export function getThemeStyle(config = getPublicConfig()): Record<string, string> {
  return {
    '--color-primary': config.theme.primary,
    '--color-primary-dark': config.theme.primaryDark,
    '--color-primary-light': config.theme.primaryLight,
    '--color-accent': config.theme.accent,
  }
}

export function isRemoteAssetUrl(value: string) {
  return value.startsWith('https://') || value.startsWith('http://')
}
