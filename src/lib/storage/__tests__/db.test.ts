import 'fake-indexeddb/auto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import {
  db,
  deleteAllData,
  deleteSimulation,
  exportAllData,
  exportSimulationsCsv,
  getPreference,
  getSimulation,
  importAllData,
  listCustomAssumptions,
  listDatasets,
  listGoals,
  listPortfolios,
  listRiskAssessments,
  listSimulations,
  MAX_BACKUP_BYTES,
  saveCustomAssumption,
  saveDataset,
  saveGoal,
  savePortfolio,
  savePreference,
  saveRiskAssessment,
  saveSimulation,
} from '../db'

beforeEach(async () => {
  await deleteAllData()
})

afterAll(async () => {
  await db.close()
})

describe('simulations', () => {
  it('save → get → list → delete', async () => {
    const id = await saveSimulation({
      name: 'Simulasi pertama',
      assetId: 'ihsg',
      params: { principal: 10_000_000, years: 5 },
      result: { futureValue: 16_105_100 },
    })
    expect(typeof id).toBe('string')

    const got = await getSimulation(id)
    expect(got?.name).toBe('Simulasi pertama')
    expect(got?.params).toEqual({ principal: 10_000_000, years: 5 })

    const list = await listSimulations()
    expect(list.length).toBe(1)
    expect(list[0].id).toBe(id)

    await deleteSimulation(id)
    expect(await getSimulation(id)).toBeUndefined()
    expect(await listSimulations()).toEqual([])
  })

  it('save yang sama menimpa (upsert) berdasarkan id', async () => {
    const id = await saveSimulation({
      id: 'sim-tetap',
      name: 'Awal',
      assetId: 'emas',
      params: {},
      result: {},
    })
    await saveSimulation({
      id: 'sim-tetap',
      name: 'Diubah',
      assetId: 'emas',
      params: {},
      result: {},
    })
    expect(id).toBe('sim-tetap')
    expect((await listSimulations()).length).toBe(1)
    expect((await getSimulation('sim-tetap'))?.name).toBe('Diubah')
  })
})

describe('preferences', () => {
  it('save/get menyimpan nilai apa pun, undefined bila belum ada', async () => {
    expect(await getPreference('belum-ada')).toBeUndefined()
    await savePreference('theme', 'dark')
    await savePreference('inflation', 3)
    expect(await getPreference<string>('theme')).toBe('dark')
    expect(await getPreference<number>('inflation')).toBe(3)
    await savePreference('theme', 'light')
    expect(await getPreference<string>('theme')).toBe('light')
  })
})

describe('entitas lain', () => {
  it('risk assessment, goal, custom assumption, portfolio, dataset', async () => {
    const riskId = await saveRiskAssessment({
      score: 3,
      profile: 'Moderat',
      answers: { q1: 'b' },
    })
    expect((await listRiskAssessments()).length).toBe(1)
    expect((await listRiskAssessments())[0].id).toBe(riskId)

    await saveGoal({
      name: 'Dana pendidikan',
      targetAmount: 100_000_000,
      currentAmount: 10_000_000,
      targetDate: '2031-12-31',
    })
    const goals = await listGoals()
    expect(goals.length).toBe(1)
    expect(goals[0].targetAmount).toBe(100_000_000)

    await saveCustomAssumption({
      name: 'Aset saya',
      category: 'Lainnya',
      pessimistic: 1,
      base: 5,
      optimistic: 9,
      volatility: 4,
    })
    expect((await listCustomAssumptions()).length).toBe(1)

    await savePortfolio({
      name: 'Portofolio 60/40',
      allocations: { ihsg: 60, 'sbn-ori': 40 },
    })
    const portfolios = await listPortfolios()
    expect(portfolios[0].allocations).toEqual({ ihsg: 60, 'sbn-ori': 40 })

    await saveDataset({
      name: 'Demo IHSG',
      source: 'Demo',
      rows: [{ date: '2025-01-31', close: 7200 }],
    })
    expect((await listDatasets())[0].rows).toEqual([
      { date: '2025-01-31', close: 7200 },
    ])
  })
})

describe('backup & restore', () => {
  it('export → deleteAll → import memulihkan data', async () => {
    await saveSimulation({
      name: 'Sim A',
      assetId: 'ihsg',
      params: { principal: 1 },
      result: {},
    })
    await savePreference('theme', 'dark')
    await saveGoal({
      name: 'G',
      targetAmount: 1,
      currentAmount: 0,
      targetDate: null,
    })

    const backup = await exportAllData()
    const parsed = JSON.parse(backup)
    expect(parsed.app).toBe('CAPITALENS AI')
    expect(parsed.data.simulations.length).toBe(1)
    expect(parsed.data.preferences.length).toBe(1)
    expect(parsed.data.goals.length).toBe(1)

    await deleteAllData()
    expect(await listSimulations()).toEqual([])
    expect(await getPreference('theme')).toBeUndefined()

    const { imported, errors } = await importAllData(backup)
    expect(errors).toEqual([])
    expect(imported).toBe(3)
    expect((await listSimulations()).length).toBe(1)
    expect(await getPreference<string>('theme')).toBe('dark')
    expect((await listGoals()).length).toBe(1)
  })

  it('import JSON rusak / struktur salah ditolak tanpa menulis', async () => {
    const badJson = await importAllData('{bukan json')
    expect(badJson.imported).toBe(0)
    expect(badJson.errors.join(' ')).toMatch(/bukan JSON/)

    const noData = await importAllData(JSON.stringify({ version: 1 }))
    expect(noData.imported).toBe(0)
    expect(noData.errors.join(' ')).toMatch(/"data"/)

    const badTable = await importAllData(
      JSON.stringify({ version: 1, data: { simulations: 'bukan-array' } }),
    )
    expect(badTable.imported).toBe(0)
    expect(badTable.errors.length).toBe(1)
    expect(await listSimulations()).toEqual([])
  })

  it('import melewati baris tanpa id yang valid dan melaporkan error', async () => {
    const { imported, errors } = await importAllData(
      JSON.stringify({
        version: 1,
        data: {
          simulations: [
            { id: 'ok', name: 'S', assetId: 'ihsg', params: {}, result: {}, createdAt: '2026-12-08T00:00:00.000Z', updatedAt: '2026-12-08T00:00:00.000Z' },
            { name: 'tanpa id', assetId: 'ihsg' },
          ],
        },
      }),
    )
    expect(imported).toBe(1)
    expect(errors.length).toBe(1)
    expect((await listSimulations()).length).toBe(1)
  })

  it('import file cadangan terlalu besar ditolak tanpa menulis', async () => {
    const huge = 'x'.repeat(MAX_BACKUP_BYTES + 1)
    const res = await importAllData(huge)
    expect(res.imported).toBe(0)
    expect(res.errors.join(' ')).toMatch(/terlalu besar/)
    expect(await listSimulations()).toEqual([])
  })

  it('deleteAllData mengosongkan semua tabel', async () => {
    await saveSimulation({ name: 'S', assetId: 'ihsg', params: {}, result: {} })
    await saveGoal({ name: 'G', targetAmount: 1, currentAmount: 0, targetDate: null })
    await deleteAllData()
    expect(await listSimulations()).toEqual([])
    expect(await listGoals()).toEqual([])
  })
})

describe('exportSimulationsCsv', () => {
  it('menghasilkan CSV dengan header dan escaping', async () => {
    await saveSimulation({
      name: 'Sim "A", pertama',
      assetId: 'ihsg',
      params: { principal: 1000 },
      result: { fv: 2000 },
    })
    const csv = await exportSimulationsCsv()
    const lines = csv.split('\n')
    expect(lines[0]).toBe('id,name,assetId,createdAt,params,result')
    expect(lines.length).toBe(2)
    expect(lines[1]).toContain('"Sim ""A"", pertama"')
    expect(lines[1]).toContain('ihsg')
  })

  it('tanpa simulasi hanya header', async () => {
    const csv = await exportSimulationsCsv()
    expect(csv).toBe('id,name,assetId,createdAt,params,result')
  })
})
