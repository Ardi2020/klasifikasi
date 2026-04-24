import { Queue, Worker, QueueEvents, Job } from 'bullmq'

const REDIS_CONNECTION = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
}

export const QUEUE_NAMES = {
  QUALITY_REPORT: 'quality-report',
} as const

// ─── Queue instances ─────────────────────────────────────────────────────────

let qualityReportQueue: Queue | null = null

export function getQualityReportQueue(): Queue {
  if (!qualityReportQueue) {
    qualityReportQueue = new Queue(QUEUE_NAMES.QUALITY_REPORT, {
      connection: REDIS_CONNECTION,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 50 },
      },
    })
  }
  return qualityReportQueue
}

// ─── Job payload types ────────────────────────────────────────────────────────

export interface QualityReportJobPayload {
  jobId: string
  reportType: 'daily' | 'weekly' | 'on-demand'
  fromDate: string
  toDate: string
  recipientEmail?: string
  managerName?: string
}

// ─── Enqueue helpers ─────────────────────────────────────────────────────────

export async function enqueueQualityReport(
  payload: QualityReportJobPayload
): Promise<string> {
  const queue = getQualityReportQueue()
  const job = await queue.add('generate-quality-report', payload, {
    jobId: `report-${payload.jobId}`,
  })
  return job.id!
}

// ─── Worker (run separately via npm run worker) ───────────────────────────────

export function startQualityReportWorker() {
  const worker = new Worker(
    QUEUE_NAMES.QUALITY_REPORT,
    async (job: Job<QualityReportJobPayload>) => {
      const { jobId, reportType, fromDate, toDate, recipientEmail, managerName } =
        job.data

      console.log(`[Worker] Processing quality report job: ${jobId}`)
      await job.updateProgress(10)

      // Simulate report generation (replace with real logic / email send)
      await new Promise((resolve) => setTimeout(resolve, 1500))
      await job.updateProgress(60)

      // Simulate sending the report
      const report = {
        generatedAt: new Date().toISOString(),
        reportType,
        period: { from: fromDate, to: toDate },
        recipient: recipientEmail ?? 'manager@factory.local',
        summary: `Quality report for ${managerName ?? 'Manager'} – ${reportType}`,
      }

      await job.updateProgress(100)
      console.log(`[Worker] Report completed for job ${jobId}:`, report)
      return report
    },
    { connection: REDIS_CONNECTION, concurrency: 2 }
  )

  worker.on('completed', (job) => {
    console.log(`[Worker] Job ${job.id} completed`)
  })

  worker.on('failed', (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed:`, err.message)
  })

  return worker
}

// ─── QueueEvents (for API status polling) ────────────────────────────────────

let queueEvents: QueueEvents | null = null

export function getQueueEvents(): QueueEvents {
  if (!queueEvents) {
    queueEvents = new QueueEvents(QUEUE_NAMES.QUALITY_REPORT, {
      connection: REDIS_CONNECTION,
    })
  }
  return queueEvents
}
