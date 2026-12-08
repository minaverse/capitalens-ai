import { motion } from 'framer-motion'
import { Construction } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card'

export interface PlaceholderPageProps {
  title: string
  description: string
  children?: ReactNode
}

/** Placeholder page — real content is built by later agents. */
export function PlaceholderPage({ title, description, children }: PlaceholderPageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">{description}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Construction className="h-5 w-5 text-warning" aria-hidden />
            Segera hadir
          </CardTitle>
          <CardDescription>
            Halaman ini sedang dibangun. Konten, perhitungan, dan visualisasinya akan diisi
            oleh agen berikutnya — semua tetap berjalan 100% di perangkatmu, tanpa server.
          </CardDescription>
        </CardHeader>
        {children ? <CardContent>{children}</CardContent> : null}
      </Card>
    </motion.div>
  )
}
