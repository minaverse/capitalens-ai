import { useRef, useState } from 'react'
import { Download, FileDown, FileUp, Trash2 } from 'lucide-react'
import {
  deleteAllData,
  exportAllData,
  exportSimulationsCsv,
  importAllData,
  MAX_BACKUP_BYTES,
} from '../lib/storage/db'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { downloadText } from './finance-ui'

/**
 * Kelola data lokal — dipakai di halaman Simulasi Tersimpan dan Pengaturan.
 * Semua operasi lokal (IndexedDB); tidak ada yang dikirim ke server.
 */
export function DataManager({ compact = false }: { compact?: boolean }) {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleExportJson() {
    setBusy(true)
    try {
      const json = await exportAllData()
      downloadText(
        `capitalens-backup-${new Date().toISOString().slice(0, 10)}.json`,
        json,
        'application/json',
      )
      setStatus('Cadangan berhasil diunduh.')
    } catch (e) {
      setStatus('Gagal mengunduh. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  async function handleExportCsv() {
    setBusy(true)
    try {
      const csv = await exportSimulationsCsv()
      downloadText(
        `capitalens-simulasi-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        'text/csv',
      )
      setStatus('File simulasi berhasil diunduh.')
    } catch (e) {
      setStatus('Gagal mengunduh. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  async function handleImportFile(file: File) {
    // Tolak file raksasa sebelum dibaca ke memori.
    if (file.size > MAX_BACKUP_BYTES) {
      setStatus(
        `File cadangan terlalu besar (maksimal ${MAX_BACKUP_BYTES / (1024 * 1024)} MB).`,
      )
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    setBusy(true)
    try {
      const text = await file.text()
      const res = await importAllData(text)
      setStatus(
        `Selesai: ${res.imported} data dimasukkan.` +
          (res.errors.length > 0 ? ` ${res.errors.join(' ')}` : ''),
      )
    } catch (e) {
      setStatus('Gagal memulihkan cadangan. Periksa filenya, lalu coba lagi.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleDeleteAll() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setBusy(true)
    try {
      await deleteAllData()
      setStatus('Semua data berhasil dihapus.')
      setConfirmDelete(false)
    } catch (e) {
      setStatus('Gagal menghapus. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cadangan data</CardTitle>
        <CardDescription>
          Unduh cadangan, pulihkan dari cadangan, atau hapus semua data.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportJson} disabled={busy} variant="outline" size="sm">
            <Download className="h-4 w-4" aria-hidden /> Unduh cadangan
          </Button>
          <Button onClick={handleExportCsv} disabled={busy} variant="outline" size="sm">
            <FileDown className="h-4 w-4" aria-hidden /> Unduh simulasi
          </Button>
          <Button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            variant="outline"
            size="sm"
          >
            <FileUp className="h-4 w-4" aria-hidden /> Pulihkan cadangan
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Pilih file cadangan"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleImportFile(f)
            }}
          />
          <Button
            onClick={() => void handleDeleteAll()}
            disabled={busy}
            variant={confirmDelete ? 'destructive' : 'outline'}
            size="sm"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            {confirmDelete ? 'Yakin? Klik lagi untuk menghapus semua' : 'Hapus semua data'}
          </Button>
          {confirmDelete ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              Batal
            </Button>
          ) : null}
        </div>
        {compact ? null : (
          <p className="text-xs text-muted-foreground">
            Memulihkan cadangan menimpa data yang id-nya sama. Menghapus data
            tidak bisa dibatalkan — unduh cadangan dulu bila datamu penting.
          </p>
        )}
        {status ? (
          <p className="text-sm" role="status">
            {status}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
