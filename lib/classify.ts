/**
 * Q-Predict Classification Engine
 * Given a raw probability and a threshold, determines the defect label
 * and computes a normalised confidence score.
 */

export type DefectLabel = 'OK' | 'DEFECT'

export interface ClassificationResult {
  probability: number
  threshold: number
  label: DefectLabel
  /** Normalised distance from threshold (0–1) */
  confidence: number
}

/**
 * Classify a defect probability against a threshold.
 *
 * @param probability - Model output probability in [0, 1]
 * @param threshold   - User-defined decision boundary in (0, 1)
 */
export function classify(
  probability: number,
  threshold: number
): ClassificationResult {
  if (probability < 0 || probability > 1) {
    throw new RangeError(`probability must be in [0, 1], got ${probability}`)
  }
  if (threshold <= 0 || threshold >= 1) {
    throw new RangeError(`threshold must be in (0, 1), got ${threshold}`)
  }

  const label: DefectLabel = probability >= threshold ? 'DEFECT' : 'OK'

  // Normalised distance: how far the probability is from the threshold
  // normalised over the max possible distance (either threshold or 1-threshold)
  const distance = Math.abs(probability - threshold)
  const maxDistance = label === 'DEFECT' ? 1 - threshold : threshold
  const confidence = maxDistance > 0 ? Math.min(distance / maxDistance, 1) : 0

  return {
    probability,
    threshold,
    label,
    confidence: Math.round(confidence * 1000) / 1000,
  }
}

// ─── ROC / PR curve generation ────────────────────────────────────────────────

export interface CurvePoint {
  x: number
  y: number
  threshold: number
}

/**
 * Generate synthetic ROC curve data points from a list of predictions.
 * Falls back to a simulated sigmoid curve when no real data is available.
 */
export function generateROCCurve(
  predictions: { probability: number; trueLabel: boolean }[]
): CurvePoint[] {
  if (predictions.length < 10) {
    return generateSyntheticROC()
  }

  const steps = 50
  return Array.from({ length: steps + 1 }, (_, i) => {
    const thresh = i / steps
    let tp = 0, fp = 0, tn = 0, fn = 0
    for (const p of predictions) {
      const predicted = p.probability >= thresh
      if (predicted && p.trueLabel) tp++
      else if (predicted && !p.trueLabel) fp++
      else if (!predicted && !p.trueLabel) tn++
      else fn++
    }
    const tpr = tp + fn > 0 ? tp / (tp + fn) : 0
    const fpr = fp + tn > 0 ? fp / (fp + tn) : 0
    return { x: fpr, y: tpr, threshold: thresh }
  }).reverse()
}

export function generatePRCurve(
  predictions: { probability: number; trueLabel: boolean }[]
): CurvePoint[] {
  if (predictions.length < 10) {
    return generateSyntheticPR()
  }

  const steps = 50
  return Array.from({ length: steps + 1 }, (_, i) => {
    const thresh = i / steps
    let tp = 0, fp = 0, fn = 0
    for (const p of predictions) {
      const predicted = p.probability >= thresh
      if (predicted && p.trueLabel) tp++
      else if (predicted && !p.trueLabel) fp++
      else if (!predicted && p.trueLabel) fn++
    }
    const precision = tp + fp > 0 ? tp / (tp + fp) : 1
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0
    return { x: recall, y: precision, threshold: thresh }
  }).reverse()
}

function generateSyntheticROC(): CurvePoint[] {
  const points: CurvePoint[] = [{ x: 0, y: 0, threshold: 1 }]
  for (let i = 1; i <= 49; i++) {
    const t = i / 50
    const fpr = t
    // Simulated good classifier (AUC ≈ 0.87)
    const tpr = Math.min(1, fpr + 0.7 * Math.pow(1 - fpr, 0.4))
    points.push({ x: Math.round(fpr * 1000) / 1000, y: Math.round(tpr * 1000) / 1000, threshold: 1 - t })
  }
  points.push({ x: 1, y: 1, threshold: 0 })
  return points
}

function generateSyntheticPR(): CurvePoint[] {
  const points: CurvePoint[] = []
  for (let i = 50; i >= 0; i--) {
    const recall = i / 50
    // Simulated precision-recall tradeoff
    const precision = 0.6 + 0.4 * Math.pow(1 - recall, 0.3)
    points.push({
      x: Math.round(recall * 1000) / 1000,
      y: Math.round(precision * 1000) / 1000,
      threshold: 1 - recall,
    })
  }
  return points
}

/** Compute AUC using trapezoidal rule */
export function computeAUC(curve: CurvePoint[]): number {
  let auc = 0
  for (let i = 1; i < curve.length; i++) {
    const dx = Math.abs(curve[i].x - curve[i - 1].x)
    const avgY = (curve[i].y + curve[i - 1].y) / 2
    auc += dx * avgY
  }
  return Math.round(auc * 1000) / 1000
}
