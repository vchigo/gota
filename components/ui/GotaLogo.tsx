'use client'

import { motion } from 'framer-motion'

const DROPLET_PATH =
  'M12 2.6c-.55 0-1.06.27-1.4.71C8.1 6.66 4 12.3 4 15.94 4 20.4 7.58 24 12 24s8-3.6 8-8.06c0-3.63-4.1-9.28-6.6-12.63-.34-.44-.85-.71-1.4-.71Z'

type GotaLogoProps = {
  className?: string
  fallDistance?: number
  animated?: boolean
}

const DROPLET_BOX_STYLE = {
  display: 'inline-block',
  width: '0.7em',
  height: '0.86em',
  color: 'var(--color-primary)',
  verticalAlign: '-0.06em',
} as const

export function GotaLogo({
  className,
  fallDistance = 240,
  animated = true,
}: GotaLogoProps) {
  return (
    <span className={className} role="img" aria-label="gota">
      <span aria-hidden>g</span>
      {animated ? (
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          style={DROPLET_BOX_STYLE}
          aria-hidden
          animate={{
            y: [0, 0, fallDistance, fallDistance, 0, 0],
            opacity: [1, 1, 1, 0, 0, 1],
          }}
          transition={{
            duration: 5.5,
            times: [0, 0.6, 0.85, 0.88, 0.95, 1],
            repeat: Infinity,
            ease: 'easeIn',
          }}
        >
          <path d={DROPLET_PATH} fill="currentColor" />
        </motion.svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          style={DROPLET_BOX_STYLE}
          aria-hidden
        >
          <path d={DROPLET_PATH} fill="currentColor" />
        </svg>
      )}
      <span aria-hidden>ta</span>
    </span>
  )
}
