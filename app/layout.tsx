import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Q-Predict | Industrial Defect Prediction Dashboard',
  description: 'Real-time defect probability classification for industrial quality control',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body className={`${inter.className} bg-gray-950 text-gray-100 antialiased min-h-screen`}>
        {children}
      </body>
    </html>
  )
}
