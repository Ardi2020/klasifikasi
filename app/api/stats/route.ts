import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_req: NextRequest) {
  try {
    const [total, defects, lastPredictions] = await Promise.all([
      prisma.predictionResult.count(),
      prisma.predictionResult.count({ where: { label: 'DEFECT' } }),
      prisma.predictionResult.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          probability: true,
          label: true,
          createdAt: true,
        },
      }),
    ])

    const defectRate = total > 0 ? defects / total : 0

    // Build trend: last 10 days
    const now = new Date()
    const trend = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(d.getDate() - (6 - i))
      const dateStr = d.toISOString().slice(0, 10)
      const dayPreds = lastPredictions.filter(
        (p) => p.createdAt.toISOString().slice(0, 10) === dateStr
      )
      return {
        date: dateStr,
        total: dayPreds.length,
        defects: dayPreds.filter((p) => p.label === 'DEFECT').length,
      }
    })

    return NextResponse.json({ total, defects, defectRate, trend })
  } catch (error) {
    console.error('[GET /api/stats]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
