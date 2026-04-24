import { z } from 'zod'

/** Strip HTML tags and dangerous characters from a string */
export function sanitizeString(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim()
}

// ─── Zod schemas ─────────────────────────────────────────────────────────────

export const PredictInputSchema = z.object({
  probability: z
    .number()
    .min(0, 'probability minimal 0')
    .max(1, 'probability maksimal 1'),
  threshold: z
    .number()
    .gt(0, 'threshold harus lebih dari 0')
    .lt(1, 'threshold harus kurang dari 1'),
  sensorId: z
    .string()
    .min(1)
    .max(64)
    .optional()
    .transform((v) => (v ? sanitizeString(v) : undefined)),
})

export const LoginSchema = z.object({
  email: z
    .string()
    .email('format email tidak valid')
    .max(255),
  password: z
    .string()
    .min(6, 'password minimal 6 karakter')
    .max(128),
})

export const ThresholdUpdateSchema = z.object({
  value: z
    .number()
    .gt(0, 'threshold harus lebih dari 0')
    .lt(1, 'threshold harus kurang dari 1'),
})

export const ReportJobSchema = z.object({
  reportType: z.enum(['daily', 'weekly', 'on-demand']),
  fromDate: z.string().datetime(),
  toDate: z.string().datetime(),
  recipientEmail: z.string().email().optional(),
  managerName: z.string().max(128).optional(),
})
