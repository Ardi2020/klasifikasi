'use client'

import { useState, useEffect, useCallback } from 'react'
import { Navbar } from '@/components/navbar'
import { StatCard } from '@/components/stat-card'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { ThresholdSlider } from '@/components/threshold-slider'
import { ProbabilityInput } from '@/components/probability-input'
import { ClassificationResultCard } from '@/components/classification-result'
import { ROCCurveChart, PRCurveChart, TrendChart } from '@/components/charts'
import { PredictionHistoryTable } from '@/components/prediction-history'
import { generateROCCurve, generatePRCurve } from '@/lib/classify'
import { formatPercent } from '@/lib/utils'

interface PredictionResult {
  id: string
  probability: number
  threshold: number
  label: 'OK' | 'DEFECT'
  confidence: number
  createdAt: string
  sensorReading?: { sensorId: string } | null
}

interface Stats {
  total: number
  defects: number
  defectRate: number
  trend: { date: string; total: number; defects: number }[]
}

const rocData = generateROCCurve([])
const prData = generatePRCurve([])

export default function DashboardPage() {
  const [threshold, setThreshold] = useState(0.5)
  const [probability, setProbability] = useState(0.42)
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [predictions, setPredictions] = useState<PredictionResult[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [activeTab, setActiveTab] = useState<'roc' | 'pr'>('roc')

  const loadData = useCallback(async () => {
    try {
      const [predRes, statsRes] = await Promise.all([
        fetch('/api/predict?limit=15'),
        fetch('/api/stats'),
      ])
      if (predRes.ok) {
        const { predictions } = await predRes.json()
        setPredictions(predictions)
      }
      if (statsRes.ok) setStats(await statsRes.json())
    } catch { /* graceful degradation */ }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const handlePredict = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ probability, threshold }),
      })
      if (res.ok) {
        const data: PredictionResult = await res.json()
        setResult(data)
        setPredictions((prev) => [data, ...prev].slice(0, 15))
        const statsRes = await fetch('/api/stats')
        if (statsRes.ok) setStats(await statsRes.json())
      } else {
        throw new Error('API error')
      }
    } catch {
      const { classify } = await import('@/lib/classify')
      const r = classify(probability, threshold)
      const mockResult: PredictionResult = {
        id: Math.random().toString(36).slice(2),
        ...r,
        label: r.label as 'OK' | 'DEFECT',
        createdAt: new Date().toISOString(),
      }
      setResult(mockResult)
      setPredictions((prev) => [mockResult, ...prev].slice(0, 15))
    } finally {
      setLoading(false)
    }
  }, [probability, threshold])

  const defectRate = stats?.defectRate ?? (predictions.filter(p => p.label === 'DEFECT').length / Math.max(predictions.length, 1))
  const totalCount = stats?.total ?? predictions.length
  const defectCount = stats?.defects ?? predictions.filter(p => p.label === 'DEFECT').length

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-100">Dashboard Prediksi Kualitas</h1>
            <p className="text-sm text-gray-500">Klasifikasi defect real-time berbasis probabilitas sensor</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-900 rounded-lg px-3 py-1.5 border border-gray-800">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 pulse-dot" />
            Model: Q-Predict v1.0 · Threshold:&nbsp;<span className="text-indigo-300 font-semibold">{threshold.toFixed(2)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Prediksi"
            value={totalCount.toLocaleString('id-ID')}
            subtitle="Semua waktu"
            icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
            color="indigo"
          />
          <StatCard
            title="Total Defect"
            value={defectCount.toLocaleString('id-ID')}
            subtitle="Perlu inspeksi"
            icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
            color="red"
          />
          <StatCard
            title="Defect Rate"
            value={formatPercent(defectRate)}
            subtitle="Rasio defect"
            icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
            color={defectRate > 0.2 ? 'red' : defectRate > 0.1 ? 'amber' : 'emerald'}
          />
          <StatCard
            title="Threshold Aktif"
            value={threshold.toFixed(2)}
            subtitle="Batas keputusan"
            icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>}
            color="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Panel Prediksi</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <ProbabilityInput value={probability} onChange={setProbability} onPredict={handlePredict} loading={loading} />
                <hr className="border-gray-800" />
                <ThresholdSlider value={threshold} onChange={setThreshold} />
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <ClassificationResultCard
                  probability={result?.probability ?? probability}
                  threshold={result?.threshold ?? threshold}
                  label={result?.label ?? null}
                  confidence={result?.confidence ?? 0}
                />
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardContent>
                <div className="flex gap-2 mb-4">
                  {(['roc', 'pr'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${activeTab === tab ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'}`}
                    >
                      {tab === 'roc' ? 'ROC Curve' : 'Precision-Recall'}
                    </button>
                  ))}
                </div>
                {activeTab === 'roc'
                  ? <ROCCurveChart data={rocData} activeThreshold={threshold} />
                  : <PRCurveChart data={prData} activeThreshold={threshold} />}
              </CardContent>
            </Card>
            {stats?.trend && (
              <Card><CardContent><TrendChart data={stats.trend} /></CardContent></Card>
            )}
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Riwayat Prediksi</CardTitle>
              <span className="text-xs text-gray-500">{predictions.length} entri terbaru</span>
            </div>
          </CardHeader>
          <CardContent>
            <PredictionHistoryTable predictions={predictions} />
          </CardContent>
        </Card>

      </main>
    </div>
  )
}
