import { startQualityReportWorker } from '../lib/queue'

console.log('[Worker] Starting Q-Predict quality report worker...')

const worker = startQualityReportWorker()

worker.on('completed', (job) => {
  console.log(`[Worker] Job ${job.id} completed`)
})

worker.on('failed', (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed:`, err.message)
})

process.on('SIGTERM', async () => {
  console.log('[Worker] Shutting down gracefully...')
  await worker.close()
  process.exit(0)
})

process.on('SIGINT', async () => {
  console.log('[Worker] Shutting down gracefully...')
  await worker.close()
  process.exit(0)
})
