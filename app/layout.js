import './globals.css'

export const metadata = {
  title: 'DataSync Pro - PI Data Processing',
  description: 'Process PI data for targeting - country split, validation, and export',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
