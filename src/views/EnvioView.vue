<!-- src/views/EnvioView.vue -->
<template>
  <div class="phone-frame envio-container">
    <template v-if="estado === 'enviando'">
      <div class="spinner"></div>
      <p class="mensaje">Enviando tus fotos… {{ cameraStore.totalEnviadas }} de {{ MAX_FOTOS }}</p>
      <div class="progreso">
        <div class="progreso-barra" :style="{ width: porcentaje + '%' }"></div>
      </div>
      <p class="aviso">No cierres ni cambies de pantalla hasta que termine.</p>
    </template>

    <template v-else-if="estado === 'exito'">
      <p class="mensaje exito">
        Muchas gracias {{ cameraStore.personaNombre }} por tu participación
      </p>
    </template>

    <template v-else-if="estado === 'sin_rostro'">
      <p class="mensaje">
        {{ fotosSinRostro === 1
          ? 'En 1 foto no se detectó tu rostro.'
          : `En ${fotosSinRostro} fotos no se detectó tu rostro.` }}
      </p>
      <p class="aviso">Mira de frente a la cámara, con buena luz. Solo tomaremos las que faltan.</p>
      <button class="btn-primario" @click="tomarFaltantes">Tomar las fotos que faltan</button>
    </template>

    <template v-else>
      <p class="mensaje error">No se pudieron enviar todas tus fotos.</p>
      <p class="aviso">Revisa tu conexión. Las fotos que ya se enviaron no se repetirán.</p>
      <button class="btn-primario" @click="enviar">Reintentar</button>
      <button class="btn-secundario" @click="volverAlInicio">Volver al inicio</button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCameraStore } from '../stores/camera'
import {
  enviarConReintentos,
  ejecutarConLimite,
  esLimiteAlcanzado,
} from '../utils/envioFotos'

const MAX_FOTOS = 10
const CONCURRENCIA = Math.max(1, Number(import.meta.env.VITE_ENVIO_CONCURRENCIA) || 10)

const router = useRouter()
const cameraStore = useCameraStore()

const estado = ref<'enviando' | 'exito' | 'sin_rostro' | 'error'>('enviando')

const fotosSinRostro = computed(
  () => cameraStore.fotos.filter((f) => f.estado === 'sin_rostro').length
)
const fotosConError = computed(
  () => cameraStore.fotos.filter((f) => f.estado === 'error').length
)
const porcentaje = computed(() =>
  Math.round((cameraStore.totalEnviadas / MAX_FOTOS) * 100)
)

let temporizadorSalida: ReturnType<typeof setTimeout> | undefined

function avisarAntesDeSalir(e: BeforeUnloadEvent) {
  e.preventDefault()
  e.returnValue = ''
}

async function enviar() {
  estado.value = 'enviando'
  window.addEventListener('beforeunload', avisarAntesDeSalir)

  // Solo las que faltan: las 'enviada' no se reenvían y las 'sin_rostro' se recapturan
  const porEnviar = cameraStore.fotos.filter(
    (f) => f.estado === 'pendiente' || f.estado === 'error'
  )
  let servidorCompleto = false

  await ejecutarConLimite(porEnviar, CONCURRENCIA, async (foto) => {
    if (servidorCompleto) return
    try {
      const r = await enviarConReintentos(cameraStore.personaId, foto.blob, foto.clientId)
      cameraStore.marcarFoto(foto.clientId, r.foto_id === -1 ? 'sin_rostro' : 'enviada')
    } catch (err) {
      if (esLimiteAlcanzado(err)) {
        servidorCompleto = true // el servidor ya tiene las 10 fotos
        return
      }
      console.error(err)
      cameraStore.marcarFoto(foto.clientId, 'error')
    }
  })

  window.removeEventListener('beforeunload', avisarAntesDeSalir)

  if (servidorCompleto || cameraStore.totalEnviadas >= MAX_FOTOS) {
    estado.value = 'exito'
    temporizadorSalida = setTimeout(() => {
      cameraStore.resetTodo()
      router.replace('/')
    }, 2500)
  } else if (fotosConError.value > 0) {
    estado.value = 'error'
  } else if (fotosSinRostro.value > 0) {
    estado.value = 'sin_rostro'
  } else {
    estado.value = 'error'
  }
}

function tomarFaltantes() {
  cameraStore.quitarFotosSinRostro()
  router.replace('/camara')
}

function volverAlInicio() {
  cameraStore.resetTodo()
  router.replace('/')
}

function handlePopState() {
  if (estado.value === 'enviando') {
    // Durante el envío, el botón "atrás" no saca al estudiante de la pantalla
    window.history.pushState(null, '', window.location.href)
    return
  }
  router.replace('/')
}

onMounted(async () => {
  window.history.pushState(null, '', window.location.href)
  window.addEventListener('popstate', handlePopState)

  if (cameraStore.personaId === -1 || cameraStore.totalFotos === 0) {
    router.replace('/')
    return
  }

  await enviar()
})

onUnmounted(() => {
  window.removeEventListener('popstate', handlePopState)
  window.removeEventListener('beforeunload', avisarAntesDeSalir)
  if (temporizadorSalida) clearTimeout(temporizadorSalida)
})
</script>

<style scoped>
.envio-container {
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  min-height: 100%;
  text-align: center;
}
.mensaje {
  font-size: 16px;
  color: var(--text-h);
}
.mensaje.exito {
  color: var(--success);
  font-weight: 500;
}
.mensaje.error {
  color: var(--danger);
  font-weight: 500;
}
.aviso {
  font-size: 13px;
  color: var(--text-h);
  opacity: 0.75;
}
.progreso {
  width: 100%;
  max-width: 260px;
  height: 8px;
  border-radius: 999px;
  background: var(--surface);
  overflow: hidden;
}
.progreso-barra {
  height: 100%;
  background: var(--text-h);
  transition: width 0.3s ease;
}
.btn-primario {
  padding: 12px 24px;
  border-radius: var(--radius-sm);
  background: var(--text-h);
  color: var(--bg);
  font-size: 14px;
  font-weight: 500;
}
.btn-secundario {
  padding: 10px 20px;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-h);
  border: 1px solid var(--surface);
  font-size: 14px;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid var(--surface);
  border-top-color: var(--text-h);
  border-radius: 50%;
  animation: girar 0.8s linear infinite;
}
@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}
</style>