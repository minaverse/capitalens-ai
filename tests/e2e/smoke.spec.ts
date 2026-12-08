import { expect, test } from '@playwright/test'

test('home page loads and shows the CAPITALENS AI shell', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Selamat datang di CAPITALENS AI/i })).toBeVisible()
  await expect(page.getByRole('navigation', { name: /Navigasi utama/i })).toBeVisible()
})

test('simulator loads with inputs and a chart container', async ({ page }) => {
  await page.goto('/simulator')
  await expect(page.getByRole('heading', { name: /Simulator Investasi/i })).toBeVisible()
  await expect(page.getByLabel('Modal awal (Rp)')).toBeVisible()
  await expect(page.getByLabel('Setoran bulanan (Rp)')).toBeVisible()
  await expect(page.getByTestId('projection-chart')).toBeVisible()
  await expect(page.getByRole('button', { name: /Jalankan Monte Carlo/i })).toBeVisible()
})

test('navigation works: dashboard -> perbandingan -> wawasan', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Perbandingan Produk/i }).first().click()
  await expect(page.getByRole('heading', { name: /Perbandingan Produk/i })).toBeVisible()
  await expect(page.getByTestId('projection-chart')).toBeVisible()
  await page.getByRole('link', { name: /Wawasan Cerdas/i }).first().click()
  await expect(page.getByRole('heading', { name: /Wawasan Cerdas/i })).toBeVisible()
  await expect(
    page.getByText(/Analisis berbasis aturan \(rule-based\), bukan AI generatif/i).first(),
  ).toBeVisible()
  // Kartu wawasan rule-based (generateInsights) ikut ter-render.
  await expect(page.getByText(/Proyeksi SBN Ritel.*selama 10 tahun/i)).toBeVisible()
})

test('risk questionnaire renders all questions', async ({ page }) => {
  await page.goto('/risiko')
  await expect(page.getByRole('heading', { name: /Profil Risiko/i })).toBeVisible()
  await expect(page.getByText(/Berapa lama uang ini bisa tidak kamu pakai/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /Lihat hasil profil risiko/i })).toBeVisible()
})
