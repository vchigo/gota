import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { Montserrat, Outfit } from 'next/font/google'
import './globals.css'
import { ToastProvider } from '@/components/ui/Toast'
import { getMetadataTitle, getPublicConfig, getThemeStyle } from '@/lib/config'

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-montserrat',
  display: 'swap',
})

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
})

export const metadata: Metadata = {
  title: getMetadataTitle(),
  description: getPublicConfig().companyTagline,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const themeStyle = getThemeStyle() as CSSProperties

  return (
    <html
      lang="pt-BR"
      className={`${montserrat.variable} ${outfit.variable}`}
      style={themeStyle}
    >
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}
