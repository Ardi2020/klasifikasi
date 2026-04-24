'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart,
} from 'recharts'
import { CurvePoint, computeAUC } from '@/lib/classify'
import { cn } from '@/lib/utils'

interface ChartProps {
  data: CurvePoint[]
  activeThreshold?: number
  title: string
  xLabel: string
  yLabel: string
  color?: string
  type?: 'roc' | 'pr'
}

function CustomTooltip({ active, payload, type }: { active?: boolean; payload?: { payload: CurvePoint }[]; type?: string }) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 text-xs shadow-xl">
      <p className="font-semibold text-gray-200 mb-1">Threshold: {point.threshold.toFixed(2)}</p>
      {type === 'roc' ? (
        <>
          <p className="text-blue-400">FPR: {point.x.toFixed(3)}</p>
          <p className="text-indigo-400">TPR: {point.y.toFixed(3)}</p>
        </>
      ) : (
        <>
          <p className="text-blue-400">Recall: {point.x.toFixed(3)}</p>
          <p className="text-purple-400">Precision: {point.y.toFixed(3)}</p>
        </>
      )}
    </div>
  )
}

export function ROCCurveChart({ data, activeThreshold, color = '#6366f1' }: { data: CurvePoint[]; activeThreshold?: number; color?: string }) {
  const auc = computeAUC(data)
  const activePoint = activeThreshold != null
    ? data.reduce((prev, curr) =>
        Math.abs(curr.threshold - activeThreshold) < Math.abs(prev.threshold - activeThreshold) ? curr : prev
      )
    : null

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <p className="text-sm font-semibold text-gray-300">ROC Curve</p>
        <span className="text-xs bg-indigo-900/50 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-700">
          AUC = {auc}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 20, left: 5 }}>
          <defs>
            <linearGradient id="rocGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey="x"
            type="number"
            domain={[0, 1]}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            tick={{ fontSize: 10, fill: '#6b7280' }}
            label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -12, style: { fontSize: 10, fill: '#6b7280' } }}
          />
          <YAxis
            domain={[0, 1]}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            tick={{ fontSize: 10, fill: '#6b7280' }}
            label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', offset: 12, style: { fontSize: 10, fill: '#6b7280' } }}
          />
          <Tooltip content={<CustomTooltip type="roc" />} />
          {/* Random classifier diagonal */}
          <Line
            data={[{ x: 0, y: 0 }, { x: 1, y: 1 }]}
            type="linear"
            dataKey="y"
            stroke="#374151"
            strokeWidth={1}
            strokeDasharray="4 4"
            dot={false}
          />
          <Area
            type="monotone"
            dataKey="y"
            stroke={color}
            strokeWidth={2}
            fill="url(#rocGrad)"
            dot={false}
            activeDot={{ r: 4, fill: color }}
          />
          {activePoint && (
            <ReferenceLine
              x={activePoint.x}
              stroke="#f59e0b"
              strokeWidth={1.5}
              strokeDasharray="3 3"
              label={{ value: '⬤', position: 'top', style: { fill: '#f59e0b', fontSize: 12 } }}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function PRCurveChart({ data, activeThreshold }: { data: CurvePoint[]; activeThreshold?: number }) {
  const auc = computeAUC(data)

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <p className="text-sm font-semibold text-gray-300">Precision-Recall Curve</p>
        <span className="text-xs bg-purple-900/50 text-purple-300 px-2 py-0.5 rounded-full border border-purple-700">
          AP = {auc}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 20, left: 5 }}>
          <defs>
            <linearGradient id="prGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey="x"
            type="number"
            domain={[0, 1]}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            tick={{ fontSize: 10, fill: '#6b7280' }}
            label={{ value: 'Recall', position: 'insideBottom', offset: -12, style: { fontSize: 10, fill: '#6b7280' } }}
          />
          <YAxis
            domain={[0, 1]}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            tick={{ fontSize: 10, fill: '#6b7280' }}
            label={{ value: 'Precision', angle: -90, position: 'insideLeft', offset: 12, style: { fontSize: 10, fill: '#6b7280' } }}
          />
          <Tooltip content={<CustomTooltip type="pr" />} />
          <Area
            type="monotone"
            dataKey="y"
            stroke="#a855f7"
            strokeWidth={2}
            fill="url(#prGrad)"
            dot={false}
            activeDot={{ r: 4, fill: '#a855f7' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function TrendChart({ data }: { data: { date: string; total: number; defects: number }[] }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-gray-300">Tren Defect 7 Hari</p>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
          <defs>
            <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="defectGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#6b7280' }} tickFormatter={(v) => v.slice(5)} />
          <YAxis tick={{ fontSize: 9, fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: '#9ca3af' }}
          />
          <Area type="monotone" dataKey="total" name="Total" stroke="#6366f1" fill="url(#totalGrad)" strokeWidth={2} dot={false} />
          <Area type="monotone" dataKey="defects" name="Defect" stroke="#ef4444" fill="url(#defectGrad)" strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
