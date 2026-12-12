import { Link } from 'react-router-dom'
import { PageHeader, PageMotion } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card'

/** Halaman untuk alamat yang tidak dikenal (404). */
export function NotFoundPage() {
  return (
    <PageMotion>
      <PageHeader
        title="Halaman tidak ditemukan"
        description="Alamat yang kamu buka tidak ada di CAPITALENS AI."
      />
      <Card>
        <CardHeader>
          <CardTitle>Mungkin alamatnya salah ketik</CardTitle>
          <CardDescription>
            Periksa lagi alamatnya, atau kembali ke halaman utama untuk
            melanjutkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to="/">Kembali ke halaman utama</Link>
          </Button>
        </CardContent>
      </Card>
    </PageMotion>
  )
}
