import { expect, test } from '@playwright/test'

test('home page loads and shows the CAPITALENS AI shell', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Selamat datang/i })).toBeVisible()
  await expect(page.getByRole('navigation', { name: /Navigasi utama/i })).toBeVisible()
})

test('simulator loads with inputs and a chart container', async ({ page }) => {
  await page.goto('/simulator')
  await expect(page.getByRole('heading', { name: /^Simulator$/i })).toBeVisible()
  await expect(page.getByLabel('Modal awal (Rp)')).toBeVisible()
  await expect(page.getByLabel('Setoran bulanan (Rp)')).toBeVisible()
  await expect(page.getByTestId('projection-chart')).toBeVisible()
  await expect(page.getByRole('button', { name: /Jalankan simulasi/i })).toBeVisible()
})

test('navigation works: dashboard -> perbandingan -> wawasan', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Perbandingan/i }).first().click()
  await expect(page.getByRole('heading', { name: /^Perbandingan$/i })).toBeVisible()
  await expect(page.getByTestId('projection-chart')).toBeVisible()
  await page.getByRole('link', { name: /^Wawasan$/i }).first().click()
  await expect(page.getByRole('heading', { name: /^Wawasan$/i })).toBeVisible()
  // Kartu catatan otomatis ikut ter-render.
  await expect(page.getByText(/SBN Ritel.*selama 10 tahun/i)).toBeVisible()
})

test('risk questionnaire renders all questions', async ({ page }) => {
  await page.goto('/risiko')
  await expect(page.getByRole('heading', { name: /Profil Risiko/i })).toBeVisible()
  await expect(page.getByText(/Berapa lama uang ini bisa tidak kamu pakai/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /Lihat hasil profil risiko/i })).toBeVisible()
})
