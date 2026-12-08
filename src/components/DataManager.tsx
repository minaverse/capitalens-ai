import { useRef, useState } from 'react'
import { Download, FileDown, FileUp, Trash2 } from 'lucide-react'
import {
  deleteAllData,
  exportAllData,
  exportSimulationsCsv,
  importAllData,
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
      setStatus('Backup JSON berhasil diunduh.')
    } catch (e) {
      setStatus(`Gagal mengekspor: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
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
      setStatus('CSV simulasi berhasil diunduh.')
    } catch (e) {
      setStatus(`Gagal mengekspor: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleImportFile(file: File) {
    setBusy(true)
    try {
      const text = await file.text()
      const res = await importAllData(text)
      setStatus(
        `Impor selesai: ${res.imported} baris dimasukkan.` +
          (res.errors.length > 0 ? ` Peringatan: ${res.errors.join(' ')}` : ''),
      )
    } catch (e) {
      setStatus(`Gagal mengimpor: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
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
      setStatus('Semua data lokal berhasil dihapus.')
      setConfirmDelete(false)
    } catch (e) {
      setStatus(`Gagal menghapus: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ekspor, impor &amp; hapus data</CardTitle>
        <CardDescription>
          Data tersimpan lokal di perangkatmu (IndexedDB). Backup JSON berisi seluruh
          tabel; impor akan menggabungkan (menimpa baris dengan id yang sama).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportJson} disabled={busy} variant="outline" size="sm">
            <Download className="h-4 w-4" aria-hidden /> Unduh backup (JSON)
          </Button>
          <Button onClick={handleExportCsv} disabled={busy} variant="outline" size="sm">
            <FileDown className="h-4 w-4" aria-hidden /> Unduh simulasi (CSV)
          </Button>
          <Button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            variant="outline"
            size="sm"
          >
            <FileUp className="h-4 w-4" aria-hidden /> Impor backup (JSON)
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Pilih file backup JSON"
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
            {confirmDelete ? 'Klik lagi untuk menghapus SEMUA data' : 'Hapus semua data'}
          </Button>
          {confirmDelete ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              Batal
            </Button>
          ) : null}
        </div>
        {compact ? null : (
          <p className="text-xs text-muted-foreground">
            Perhatian: menghapus data tidak bisa dibatalkan. Unduh backup dulu bila datamu
            penting — data yang hanya ada di browser ini akan hilang bila cache browser
            dibersihkan.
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
