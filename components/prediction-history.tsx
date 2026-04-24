'use client'

import { formatDate, formatPercent } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

interface PredictionRow {
  id: string
  probability: number
  threshold: number
  label: string
  confidence: number
  createdAt: string
  sensorReading?: { sensorId: string } | null
}

interface PredictionHistoryTableProps {
  predictions: PredictionRow[]
}

export function PredictionHistoryTable({ predictions }: PredictionHistoryTableProps) {
  if (predictions.length === 0) {
    return (
      <div className="text-center py-10 text-gray-600">
        <p className="text-sm">Belum ada riwayat prediksi</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800">
            <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Waktu</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium text-xs">Prob.</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium text-xs">Threshold</th>
            <th className="text-center py-2 px-3 text-gray-500 font-medium text-xs">Label</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium text-xs">Confidence</th>
            <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs hidden sm:table-cell">Sensor</th>
          </tr>
        </thead>
        <tbody>
          {predictions.map((p) => (
            <tr
              key={p.id}
              className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors duration-100"
            >
              <td className="py-2.5 px-3 text-gray-400 text-xs whitespace-nowrap">
                {formatDate(p.createdAt)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-gray-300">
                {p.probability.toFixed(4)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-indigo-300">
                {p.threshold.toFixed(2)}
              </td>
              <td className="py-2.5 px-3 text-center">
                <Badge
                  label={p.label}
                  variant={p.label === 'DEFECT' ? 'defect' : 'ok'}
                />
              </td>
              <td className="py-2.5 px-3 text-right">
                <div className="flex items-center justify-end gap-2">
                  <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden hidden sm:block">
                    <div
                      className={`h-full rounded-full ${p.label === 'DEFECT' ? 'bg-red-500' : 'bg-emerald-500'}`}
                      style={{ width: `${p.confidence * 100}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-gray-400">
                    {formatPercent(p.confidence)}
                  </span>
                </div>
              </td>
              <td className="py-2.5 px-3 text-gray-500 text-xs hidden sm:table-cell">
                {p.sensorReading?.sensorId ?? '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
