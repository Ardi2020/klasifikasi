import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ThresholdUpdateSchema } from '@/lib/validation'

export async function GET() {
  try {
    const config = await prisma.thresholdConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    })
    return NextResponse.json({ threshold: config?.value ?? 0.5 })
  } catch (error) {
    console.error('[GET /api/threshold]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const parse = ThresholdUpdateSchema.safeParse(body)

    if (!parse.success) {
      return NextResponse.json(
        { error: 'Nilai threshold tidak valid', details: parse.error.flatten() },
        { status: 400 }
      )
    }

    const config = await prisma.thresholdConfig.create({
      data: { value: parse.data.value },
    })

    return NextResponse.json({ threshold: config.value, updatedAt: config.updatedAt })
  } catch (error) {
    console.error('[PUT /api/threshold]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
