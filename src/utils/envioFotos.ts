// src/utils/envioFotos.ts
import axios from 'axios'
import { enviarFoto } from '../api/service'
import type { CapturaResponse } from '../api/models/CapturaResponse'

const ESPERAS_MS = [1000, 2000, 4000]

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Timeout / red caída, 5xx, 409 (carrera de client_id) o 429 → vale la pena reintentar. */
function esReintentable(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false
  if (!err.response) return true
  const s = err.response.status
  return s >= 500 || s === 409 || s === 429
}

function calcularEspera(err: unknown, intento: number): number {
  const base = ESPERAS_MS[intento] ?? 4000
  let ms = base * (0.8 + Math.random() * 0.4) // jitter ±20 %
  if (axios.isAxiosError(err)) {
    const retryAfter = Number(err.response?.headers?.['retry-after'])
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      ms = Math.max(ms, retryAfter * 1000)
    }
  }
  return ms
}

/** El servidor ya tiene las 10 fotos de esta persona. */
export function esLimiteAlcanzado(err: unknown): boolean {
  if (!axios.isAxiosError(err) || err.response?.status !== 400) return false
  const detalle = String((err.response.data as { detail?: unknown })?.detail ?? '')
  return detalle.toLowerCase().includes('límite')
}

/** Envía una foto; reintenta con el MISMO clientId para que el backend no la duplique. */
export async function enviarConReintentos(
  personaId: number,
  imagen: Blob,
  clientId: string
): Promise<CapturaResponse> {
  for (let intento = 0; ; intento++) {
    try {
      return await enviarFoto(personaId, imagen, clientId)
    } catch (err) {
      if (intento >= ESPERAS_MS.length || !esReintentable(err)) throw err
      await esperar(calcularEspera(err, intento))
    }
  }
}

/** Ejecuta `tarea` sobre cada item con como máximo `limite` tareas a la vez.
 *  `tarea` debe capturar sus propios errores. */
export async function ejecutarConLimite<T>(
  items: T[],
  limite: number,
  tarea: (item: T) => Promise<void>
): Promise<void> {
  let siguiente = 0
  const trabajador = async () => {
    while (siguiente < items.length) {
      const item = items[siguiente++]!
      await tarea(item)
    }
  }
  const n = Math.min(Math.max(1, limite), items.length)
  await Promise.all(Array.from({ length: n }, trabajador))
}