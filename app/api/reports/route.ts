import { NextRequest, NextResponse } from 'next/server'
import { enqueueQualityReport } from '@/lib/queue'
import { ReportJobSchema } from '@/lib/validation'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { randomUUID } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    // Require auth for report scheduling
    const token = request.cookies.get('auth_token')?.value
    if (!token) {
      return NextResponse.json({ error: 'Autentikasi diperlukan' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Token tidak valid' }, { status: 401 })
    }

    const body = await request.json()
    const parse = ReportJobSchema.safeParse(body)

    if (!parse.success) {
      return NextResponse.json(
        { error: 'Input tidak valid', details: parse.error.flatten() },
        { status: 400 }
      )
    }

    const jobId = randomUUID()

    // Persist job record to DB
    const dbJob = await prisma.qualityReportJob.create({
      data: {
        id: jobId,
        status: 'PENDING',
        payload: parse.data,
        userId: payload.userId,
      },
    })

    // Enqueue background job
    await enqueueQualityReport({ jobId, ...parse.data })

    return NextResponse.json({ jobId: dbJob.id, status: 'PENDING' }, { status: 202 })
  } catch (error) {
    console.error('[POST /api/reports]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value
    if (!token) {
      return NextResponse.json({ error: 'Autentikasi diperlukan' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Token tidak valid' }, { status: 401 })
    }

    const jobs = await prisma.qualityReportJob.findMany({
      where: { userId: payload.userId },
      orderBy: { scheduledAt: 'desc' },
      take: 20,
      select: {
        id: true,
        status: true,
        payload: true,
        scheduledAt: true,
        completedAt: true,
        failReason: true,
      },
    })

    return NextResponse.json({ jobs })
  } catch (error) {
    console.error('[GET /api/reports]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
