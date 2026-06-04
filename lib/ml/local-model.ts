"use client"

import type { Movement } from "@/lib/predict-service"
import {
  calculateDailyConsumption,
  determineTrend,
  calculateFillRate,
} from "@/lib/predict-service"

const STORAGE_KEY = "localstorage://scr-model-v1"

export interface LocalTrainResult {
  accuracy: number
  trainingLoss: number
}

export interface LocalPredictInput {
  currentStock: number
  threshold: number
  capacity: number
  movements: Movement[]
}

type TfModule = typeof import("@tensorflow/tfjs")
type SequentialModel = import("@tensorflow/tfjs").LayersModel

let tfPromise: Promise<TfModule> | null = null

async function loadTf(): Promise<TfModule> {
  if (!tfPromise) {
    tfPromise = import("@tensorflow/tfjs")
  }
  return tfPromise
}

function trendScore(movements: Movement[]): number {
  const t = determineTrend(movements)
  if (t === "hausse") return 1
  if (t === "baisse") return 0
  return 0.5
}

function daysSinceLastRestock(movements: Movement[]): number {
  const ins = movements
    .filter((m) => m.type === "in")
    .map((m) => new Date(m.created_at).getTime())
  if (ins.length === 0) return 30
  const latest = Math.max(...ins)
  return Math.min(90, Math.floor((Date.now() - latest) / 86_400_000))
}

export function extractFeatures(input: LocalPredictInput): number[] {
  const consumption = calculateDailyConsumption(input.movements)
  const fill = calculateFillRate(input.currentStock, input.capacity)
  const dayNorm = new Date().getDay() / 6
  return [
    Math.min(1, input.currentStock / Math.max(input.threshold * 3, 1)),
    Math.min(1, consumption / 50),
    dayNorm,
    trendScore(input.movements),
    fill / 100,
    Math.min(1, daysSinceLastRestock(input.movements) / 90),
    Math.min(1, input.threshold / 100),
  ]
}

function generateTrainingData(
  movements: Movement[],
  base: LocalPredictInput
): { xs: number[][]; ys: number[] } {
  const xs: number[][] = []
  const ys: number[] = []
  const consumption = Math.max(0.1, calculateDailyConsumption(movements))

  for (let i = 0; i < 80; i++) {
    const stock = Math.max(0, base.currentStock * (0.3 + Math.random() * 1.2))
    const sample: LocalPredictInput = {
      currentStock: stock,
      threshold: base.threshold,
      capacity: base.capacity,
      movements: base.movements,
    }
    const features = extractFeatures(sample)
    const days = Math.min(999, Math.floor(stock / consumption))
    xs.push(features)
    ys.push(days / 100)
  }

  return { xs, ys }
}

export class LocalPredictionModel {
  private model: SequentialModel | null = null

  async buildModel(): Promise<SequentialModel> {
    const tf = await loadTf()
    const model = tf.sequential()
    model.add(
      tf.layers.dense({ units: 16, activation: "relu", inputShape: [7] })
    )
    model.add(tf.layers.dense({ units: 8, activation: "relu" }))
    model.add(tf.layers.dense({ units: 1 }))
    model.compile({
      optimizer: "adam",
      loss: "meanSquaredError",
    })
    this.model = model
    return model
  }

  async trainOnHistoricalData(
    movements: Movement[],
    base: LocalPredictInput
  ): Promise<LocalTrainResult> {
    const tf = await loadTf()
    const model = this.model ?? (await this.buildModel())
    const { xs, ys } = generateTrainingData(movements, base)

    const xTensor = tf.tensor2d(xs)
    const yTensor = tf.tensor2d(ys, [ys.length, 1])

    const history = await model.fit(xTensor, yTensor, {
      epochs: 50,
      batchSize: 16,
      verbose: 0,
    })

    xTensor.dispose()
    yTensor.dispose()

    try {
      await model.save(STORAGE_KEY)
    } catch {
      // localStorage indisponible (SSR)
    }

    const lossArr = history.history.loss as number[]
    const trainingLoss = lossArr[lossArr.length - 1] ?? 0
    const accuracy = Math.max(0, Math.min(100, 100 - trainingLoss * 100))

    this.model = model
    return { accuracy: Math.round(accuracy), trainingLoss }
  }

  async predict(features: number[]): Promise<number> {
    const tf = await loadTf()
    const model = this.model ?? (await this.loadOrCreate())
    const input = tf.tensor2d([features])
    const output = model.predict(input) as import("@tensorflow/tfjs").Tensor
    const value = (await output.data())[0] * 100
    input.dispose()
    output.dispose()
    return Math.max(0, Math.round(value))
  }

  async loadOrCreate(
    movements: Movement[] = [],
    base?: LocalPredictInput
  ): Promise<SequentialModel> {
    const tf = await loadTf()
    try {
      const loaded = await tf.loadLayersModel(STORAGE_KEY)
      this.model = loaded
      return loaded
    } catch {
      await this.buildModel()
      if (movements.length > 0 && base) {
        await this.trainOnHistoricalData(movements, base)
      }
      return this.model!
    }
  }

  get label(): string {
    return "Modèle Local TF.js"
  }
}

let singleton: LocalPredictionModel | null = null

export function getLocalModel(): LocalPredictionModel {
  if (!singleton) singleton = new LocalPredictionModel()
  return singleton
}

export async function predictLocalDays(
  input: LocalPredictInput
): Promise<{ days: number; inferenceMs: number }> {
  const start = performance.now()
  const model = getLocalModel()
  await model.loadOrCreate(input.movements, input)
  const features = extractFeatures(input)
  const days = await model.predict(features)
  return { days, inferenceMs: Math.round(performance.now() - start) }
}
