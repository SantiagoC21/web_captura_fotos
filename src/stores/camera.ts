// src/stores/camera.ts
import { defineStore } from 'pinia'

export type EstadoFoto = 'pendiente' | 'enviada' | 'sin_rostro' | 'error'

export interface FotoCapturada {
  blob: Blob
  clientId: string
  estado: EstadoFoto
}

const MAX_FOTOS = 10

function nuevoClientId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // Respaldo para navegadores sin randomUUID: UUID v4 con getRandomValues
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6]! & 0x0f) | 0x40
  b[8] = (b[8]! & 0x3f) | 0x80
  const h = Array.from(b, (x: number) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

interface CameraUiState {
  fotos: FotoCapturada[]
  isLoading: boolean
  errorMessage: string | null
  uploadSuccess: boolean
  personaId: number
  personaCodigo: string
  personaNombre: string
  personaAula: string
}

export const useCameraStore = defineStore('camera', {
  state: (): CameraUiState => ({
    fotos: [],
    isLoading: false,
    errorMessage: null,
    uploadSuccess: false,
    personaId: -1,
    personaCodigo: '',
    personaNombre: '',
    personaAula: '',
  }),
  getters: {
    totalFotos: (state) => state.fotos.length,
    limiteAlcanzado: (state) => state.fotos.length >= MAX_FOTOS,
    totalEnviadas: (state) => state.fotos.filter((f) => f.estado === 'enviada').length,
  },
  actions: {
    setPersona(id: number, codigo: string, nombre: string, aula: string) {
      this.personaId = id
      this.personaCodigo = codigo
      this.personaNombre = nombre
      this.personaAula = aula
    },
    addFoto(blob: Blob) {
      if (this.fotos.length < MAX_FOTOS) {
        this.fotos.push({ blob, clientId: nuevoClientId(), estado: 'pendiente' })
      }
    },
    removeFoto(index: number) {
      this.fotos.splice(index, 1)
    },
    marcarFoto(clientId: string, estado: EstadoFoto) {
      const foto = this.fotos.find((f) => f.clientId === clientId)
      if (foto) foto.estado = estado
    },
    quitarFotosSinRostro(): number {
      const antes = this.fotos.length
      this.fotos = this.fotos.filter((f) => f.estado !== 'sin_rostro')
      return antes - this.fotos.length
    },
    resetFotos() {
      this.fotos = []
      this.uploadSuccess = false
      this.errorMessage = null
    },
    resetTodo() {
      this.resetFotos()
      this.personaId = -1
      this.personaCodigo = ''
      this.personaNombre = ''
      this.personaAula = ''
    },
  },
})