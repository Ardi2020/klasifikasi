import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { classify } from '@/lib/classify'
import { PredictInputSchema } from '@/lib/validation'
import { verifyToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // JWT auth check (optional – pass if no token)
    const authHeader = request.headers.get('authorization')
    let userId: string | undefined

    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7)
      const payload = verifyToken(token)
      if (!payload) {
        return NextResponse.json({ error: 'Token tidak valid' }, { status: 401 })
      }
      userId = payload.userId
    }

    const body = await request.json()
    const parse = PredictInputSchema.safeParse(body)

    if (!parse.success) {
      return NextResponse.json(
        { error: 'Input tidak valid', details: parse.error.flatten() },
        { status: 400 }
      )
    }

    const { probability, threshold, sensorId } = parse.data
    const result = classify(probability, threshold)

    // Persist to database
    const prediction = await prisma.predictionResult.create({
      data: {
        probability: result.probability,
        threshold: result.threshold,
        label: result.label,
        confidence: result.confidence,
        user: userId
          ? {
              connect: { id: userId },
            }
          : undefined,
        sensorReading: sensorId
          ? {
              create: {
                sensorId,
                recordedAt: new Date(),
              },
            }
          : undefined,
      },
    })

    return NextResponse.json({
      id: prediction.id,
      probability: result.probability,
      threshold: result.threshold,
      label: result.label,
      confidence: result.confidence,
      createdAt: prediction.createdAt,
    })
  } catch (error) {
    console.error('[POST /api/predict]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'))
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') ?? '20')))
    const skip = (page - 1) * limit

    const [predictions, total] = await Promise.all([
      prisma.predictionResult.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          probability: true,
          threshold: true,
          label: true,
          confidence: true,
          createdAt: true,
          sensorReading: { select: { sensorId: true } },
        },
      }),
      prisma.predictionResult.count(),
    ])

    return NextResponse.json({
      predictions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (error) {
    console.error('[GET /api/predict]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
