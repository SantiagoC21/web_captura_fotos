// generar-qrs.js (archivo suelto, no forma parte de tu app Vue)
import QRCode from 'qrcode'
import fs from 'fs'

const BASE_URL = 'https://web-staging-bd26df00.up.railway.app'
const AULAS = ['Prueba-2'] // ← ajusta a tu lista real

const outDir = './qrs'
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir)

for (const aula of AULAS) {
  const url = `${BASE_URL}/?aula=${aula}`
  const filePath = `${outDir}/qr_${aula}.png`
  await QRCode.toFile(filePath, url, { width: 500, margin: 2 })
  console.log(`✅ Generado: ${filePath} → ${url}`)
} 