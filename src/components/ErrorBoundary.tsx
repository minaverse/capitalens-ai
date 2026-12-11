import { Component, type ReactNode } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

/**
 * Batas error (error boundary) — penangkap terakhir bila ada halaman
 * yang gagal tampil. Tanpa ini, satu error render yang tidak tertangkap
 * akan mengosongkan seluruh aplikasi; dengan ini pengguna melihat
 * halaman kesalahan dengan tombol muat ulang, dan datanya (IndexedDB)
 * tetap aman karena tidak ikut terhapus.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: { componentStack: string }): void {
    console.error(
      'CAPITALENS AI — error render tidak tertangkap:',
      error,
      info.componentStack,
    )
  }

  private handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle>Terjadi kesalahan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Halaman ini tidak bisa ditampilkan. Datamu tersimpan di
                perangkatmu dan tidak hilang — coba muat ulang halamannya.
              </p>
              <Button onClick={this.handleReload}>Muat ulang halaman</Button>
            </CardContent>
          </Card>
        </div>
      )
    }
    return this.props.children
  }
}
