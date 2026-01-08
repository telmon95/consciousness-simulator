import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Consciousness Simulator',
  description: 'A living universe of thoughts - watch them form, merge, and evolve',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}

