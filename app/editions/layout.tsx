import type { Metadata } from 'next'

// Past home pages stay open to visitors, but search engines should only find the current one.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
}

export default function EditionsLayout({ children }: { children: React.ReactNode }) {
  return children
}
