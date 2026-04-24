import { DefectLabel, PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create users
  const operatorHash = await bcrypt.hash('password123', 12)
  const managerHash = await bcrypt.hash('manager123', 12)

  const operator = await prisma.user.upsert({
    where: { email: 'operator@q-predict.local' },
    update: {},
    create: {
      email: 'operator@q-predict.local',
      name: 'Operator Demo',
      password: operatorHash,
      role: 'OPERATOR',
    },
  })

  const manager = await prisma.user.upsert({
    where: { email: 'manager@q-predict.local' },
    update: {},
    create: {
      email: 'manager@q-predict.local',
      name: 'Manager Demo',
      password: managerHash,
      role: 'MANAGER',
    },
  })

  // Create default threshold config
  await prisma.thresholdConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      value: 0.5,
      createdBy: manager.id,
    },
  })

  // Create 50 sample predictions
  const predictions = Array.from({ length: 50 }, () => {
    const probability = Math.random()
    const threshold = 0.5
    const label: DefectLabel =
      probability >= threshold ? DefectLabel.DEFECT : DefectLabel.OK
    const confidence = Math.abs(probability - threshold) * 2
    return {
      probability,
      threshold,
      label,
      confidence: Math.min(confidence, 1),
      userId: operator.id,
    }
  })

  for (const p of predictions) {
    await prisma.predictionResult.create({ data: p })
  }

  console.log(`✓ Created 2 users and 50 sample predictions`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
