<!-- src/views/MainView.vue -->
<template>
  <div class="phone-frame">
    <span class="step-indicator">1 de 4</span>

    <div class="heading-block">
      <h1>Registro</h1>
      <p class="subtitle">Ingresa tus datos para crear tu dataset facial</p>
    </div>

    <div v-if="!aula" class="aula-error">
      <p>Este link no tiene un aula asignada.</p>
      <p>Pide el link o QR correcto a tu docente.</p>
    </div>
    <div v-if="yaCompleto" class="aula-error">
      <p>Ya completaste tu registro de fotos anteriormente.</p>
      <p>¿Deseas volver a tomarte las fotos? Esto borrará las anteriores.</p>
      <button class="btn-continuar" :disabled="reintentando" @click="confirmarRetake">
        {{ reintentando ? 'Reiniciando…' : 'Sí, volver a tomarme las fotos' }}
      </button>
      <button class="btn-continuar" style="margin-top: 8px; background: transparent; border: 1px solid var(--border); color: var(--text-h);" @click="cancelarRetake">
        Cancelar
      </button>
    </div>
    <form v-else class="form-block" @submit.prevent="continuar" novalidate>
      <div class="aula-badge">Aula: <strong>{{ aula }}</strong></div>

      <div class="field">
        <label for="codigo">Código UNI</label>
        <Input
          id="codigo"
          v-model="codigo"
          type="text"
          placeholder="20241234A"
          class="field-input mono"
          :class="{ 'field-invalid': tocado.codigo && errorCodigo }"
          maxlength="9"
          @blur="tocado.codigo = true"
        />
        <span v-if="tocado.codigo && errorCodigo" class="field-error">{{ errorCodigo }}</span>
      </div>

      <div class="field">
        <label for="apellidos">Apellidos</label>
        <Input
          id="apellidos"
          v-model="apellidos"
          type="text"
          placeholder="García López"
          class="field-input"
          :class="{ 'field-invalid': tocado.apellidos && errorApellidos }"
          @blur="tocado.apellidos = true"
        />
        <span v-if="tocado.apellidos && errorApellidos" class="field-error">{{ errorApellidos }}</span>
      </div>

      <div class="field">
        <label for="nombres">Nombres</label>
        <Input
          id="nombres"
          v-model="nombres"
          type="text"
          placeholder="Santiago"
          class="field-input"
          :class="{ 'field-invalid': tocado.nombres && errorNombres }"
          @blur="tocado.nombres = true"
        />
        <span v-if="tocado.nombres && errorNombres" class="field-error">{{ errorNombres }}</span>
      </div>

      <button type="submit" :disabled="!formValido || cargando" class="btn-continuar">
        {{ cargando ? 'Verificando…' : 'Continuar' }}
      </button>

      <p v-if="error" class="error-msg">{{ error }}</p>
    </form>

    <div class="contacto-block">
      <p class="contacto-titulo">Consultas a:</p>

      <a href="mailto:pedro.castillo.s@uni.pe" class="contacto-item">
        <svg class="contacto-icono" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 6.5C3 5.67157 3.67157 5 4.5 5H19.5C20.3284 5 21 5.67157 21 6.5V17.5C21 18.3284 20.3284 19 19.5 19H4.5C3.67157 19 3 18.3284 3 17.5V6.5Z" stroke="currentColor" stroke-width="1.5"/>
          <path d="M4 6.5L12 13L20 6.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>pedro.castillo.s@uni.pe</span>
      </a>

      <a href="https://github.com/SantiagoC21" target="_blank" rel="noopener noreferrer" class="contacto-item">
        <svg class="contacto-icono" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.071 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.833.091-.647.35-1.088.636-1.338-2.221-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.269 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.295 2.747-1.026 2.747-1.026.546 1.378.202 2.397.1 2.65.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.31.678.921.678 1.856 0 1.339-.012 2.419-.012 2.749 0 .268.18.58.688.482A10.02 10.02 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
        </svg>
        <span>github.com/SantiagoC21</span>
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Input } from '@/components/ui/input'
import { verificarPersona, crearPersona, resetearFotos } from '../api/service'
import { useCameraStore } from '../stores/camera'
import { validarCodigo, validarNombreSegmento } from '../utils/validators'

const yaCompleto = ref(false)
const personaExistenteId = ref<number | null>(null)
const reintentando = ref(false)


const route = useRoute()
const router = useRouter()
const cameraStore = useCameraStore()

const aula = computed(() => (route.query.aula as string) || '')

const codigo = ref('')
const apellidos = ref('')
const nombres = ref('')
const cargando = ref(false)
const error = ref<string | null>(null)

const tocado = reactive({ codigo: false, apellidos: false, nombres: false })

const errorCodigo = computed(() => validarCodigo(codigo.value))
const errorApellidos = computed(() => validarNombreSegmento(apellidos.value, 'Apellidos'))
const errorNombres = computed(() => validarNombreSegmento(nombres.value, 'Nombres'))

const formValido = computed(
  () => !!aula.value && !errorCodigo.value && !errorApellidos.value && !errorNombres.value
)

async function continuar() {
  tocado.codigo = true
  tocado.apellidos = true
  tocado.nombres = true

  if (!formValido.value) return

  error.value = null
  cargando.value = true

  const codigoNormalizado = codigo.value.trim().toUpperCase()

  try {
    const verificacion = await verificarPersona(codigoNormalizado)

    if (verificacion.existe && verificacion.persona_id) {
      if (verificacion.total_fotos >= 10) {
        // Ya completó su registro antes: mostramos la opción de retake en vez de continuar.
        personaExistenteId.value = verificacion.persona_id
        yaCompleto.value = true
        cargando.value = false
        return
      }
      cameraStore.setPersona(verificacion.persona_id, codigoNormalizado, `${apellidos.value} ${nombres.value}`, aula.value)
    } else {
      const nuevaPersona = await crearPersona(codigoNormalizado, apellidos.value.trim(), nombres.value.trim(), aula.value)
      cameraStore.setPersona(nuevaPersona.id, nuevaPersona.codigo, nuevaPersona.nombre, nuevaPersona.aula)
    }

    router.push('/permisos')
  } catch (err) {
    error.value = 'No se pudo conectar con el servidor. Intenta de nuevo.'
    console.error(err)
  } finally {
    cargando.value = false
  }
}

async function confirmarRetake() {
  if (personaExistenteId.value === null) return

  reintentando.value = true
  error.value = null

  try {
    await resetearFotos(personaExistenteId.value)
    cameraStore.setPersona(
      personaExistenteId.value,
      codigo.value.trim().toUpperCase(),
      `${apellidos.value} ${nombres.value}`,
      aula.value
    )
    router.push('/permisos')
  } catch (err) {
    error.value = 'No se pudo reiniciar el registro. Intenta de nuevo.'
    console.error(err)
  } finally {
    reintentando.value = false
  }
}

function cancelarRetake() {
  yaCompleto.value = false
  personaExistenteId.value = null
}

</script>

<style scoped>
.phone-frame {
  padding: 28px 24px;
}
.step-indicator {
  font-family: var(--mono);
  font-size: 13px;
  color: var(--text);
}
.heading-block {
  margin: 24px 0 32px;
}
.heading-block h1 {
  font-size: 32px;
  letter-spacing: -0.6px;
  margin: 0 0 8px;
}
.subtitle {
  font-size: 15px;
  color: var(--text);
  line-height: 145%;
  max-width: 34ch;
}
.aula-error {
  padding: 16px;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--danger);
  font-size: 14px;
  line-height: 145%;
}
.aula-badge {
  font-family: var(--mono);
  font-size: 13px;
  color: var(--text-h);
  padding: 8px 12px;
  background: var(--surface);
  border-radius: var(--radius-sm);
  width: fit-content;
}
.form-block {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}
.field label {
  font-size: 13px;
  color: var(--text-h);
  font-weight: 500;
}
.field-input {
  width: 100%;
  border-radius: 6px;
}
.field-input.mono {
  font-family: var(--mono);
}
.field-invalid {
  border-color: var(--danger) !important;
}
.field-error {
  font-size: 12px;
  color: var(--danger);
}
.btn-continuar {
  width: 100%;
  padding: 13px;
  border-radius: 6px;
  border: none;
  background: var(--text-h);
  color: var(--bg);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  margin-top: 8px;
}
.btn-continuar:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.error-msg {
  color: var(--danger);
  font-size: 13px;
}
.contacto-block {
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.contacto-titulo {
  font-size: 12px;
  color: var(--text);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.contacto-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text);
  text-decoration: none;
  width: fit-content;
  transition: color var(--transition);
}
.contacto-item:hover {
  color: var(--text-h);
}
.contacto-icono {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
</style>