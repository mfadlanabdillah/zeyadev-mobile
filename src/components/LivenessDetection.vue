<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { FaceMesh } from '@mediapipe/face_mesh'
import { Camera } from '@mediapipe/camera_utils'
import { useHaptics } from '../composables/useHaptics'

const props = defineProps<{
  requireLiveness?: boolean
}>()

const emit = defineEmits<{
  (e: 'success', photoBase64: string): void
  (e: 'cancel'): void
}>()

const haptics = useHaptics()
const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

type Step = 'instruction' | 'manual' | 'face_detect' | 'look_left' | 'look_right' | 'nod' | 'blink' | 'success' | 'failed'
const step = ref<Step>('instruction')

const instruction = ref('Siapkan wajah Anda di dalam frame')
const countdown = ref(30)

let faceMesh: FaceMesh | null = null
let camera: Camera | null = null
let countdownTick: number | null = null

const HEAD_HISTORY = 12
const blinkHistory = ref<number[]>([])
const leftHistory = ref<number[]>([])
const rightHistory = ref<number[]>([])
const nodHistory = ref<number[]>([])
const nodCount = ref(0)

const blinkBaseline = ref<number[]>([])
const blinkBaselineValue = ref<number>(0.28)

const challengeProgress = ref(0)
const challengeStartTime = ref(0)

type Landmark = { x: number; y: number; z?: number }
type Results = { multiFaceLandmarks?: Landmark[][] }

const LEFT_EYE_TOP = 159
const LEFT_EYE_BOTTOM = 145
const LEFT_EYE_LEFT = 133
const LEFT_EYE_RIGHT = 33

const RIGHT_EYE_TOP = 386
const RIGHT_EYE_BOTTOM = 374
const RIGHT_EYE_LEFT = 263
const RIGHT_EYE_RIGHT = 362

function computeEAR(lm: Landmark[], top: number, bottom: number, left: number, right: number): number {
  const topPt = lm[top]
  const bottomPt = lm[bottom]
  const leftPt = lm[left]
  const rightPt = lm[right]
  
  if (!topPt || !bottomPt || !leftPt || !rightPt) return 1
  
  const vertical = Math.abs(bottomPt.y - topPt.y)
  const horizontal = Math.abs(rightPt.x - leftPt.x)
  
  if (horizontal < 0.001) return 1
  return vertical / horizontal
}

function computeHeadAngle(lm: Landmark[]): number {
  const nose = lm[1]
  const leftCheek = lm[234]
  const rightCheek = lm[454]
  
  if (!nose || !leftCheek || !rightCheek) return 0
  
  const faceWidth = rightCheek.x - leftCheek.x
  if (Math.abs(faceWidth) < 0.001) return 0
  
  return ((nose.x - leftCheek.x) / faceWidth - 0.5) * 2
}

function computeNodAngle(lm: Landmark[]): number {
  const nose = lm[1]
  const leftEye = lm[33]
  const rightEye = lm[263]
  
  if (!nose || !leftEye || !rightEye) return 0
  
  const leftEyeY = leftEye.y
  const rightEyeY = rightEye.y
  const noseY = nose.y
  
  const eyeCenterY = (leftEyeY + rightEyeY) / 2
  const noseToEyeRatio = (noseY - eyeCenterY)
  
  return noseToEyeRatio
}

function average(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

function stopCountdown() {
  if (countdownTick) {
    clearInterval(countdownTick)
    countdownTick = null
  }
}

function startCountdown(seconds: number) {
  countdown.value = seconds
  if (countdownTick) clearInterval(countdownTick)
  countdownTick = window.setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      if (step.value === 'nod' || step.value === 'success') {
        onSuccess()
      } else {
        onFailed('Waktu habis. Silakan coba lagi.')
      }
    }
  }, 1000)
}

function enterStep(next: Step, text: string, seconds: number = 30) {
  step.value = next
  instruction.value = text
  challengeStartTime.value = Date.now()
  challengeProgress.value = 0
  blinkHistory.value = []
  blinkBaseline.value = []
  blinkBaselineValue.value = 0.28
  leftHistory.value = []
  rightHistory.value = []
  nodHistory.value = []
  nodCount.value = 0
  startCountdown(seconds)
}

function resetAll(keepCamera = true) {
  stopCountdown()
  step.value = 'instruction'
  instruction.value = 'Siapkan wajah Anda di dalam frame'
  countdown.value = 30
  challengeProgress.value = 0
  blinkHistory.value = []
  leftHistory.value = []
  rightHistory.value = []
  
  if (!keepCamera) stopCamera()
}

async function initFaceMesh() {
  faceMesh = new FaceMesh({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
  })
  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  faceMesh.onResults(onResults as any)
}

async function startCamera() {
  if (!videoRef.value) return
  camera = new Camera(videoRef.value, {
    onFrame: async () => {
      if (!faceMesh || !videoRef.value) return
      await faceMesh.send({ image: videoRef.value })
    },
    width: 640,
    height: 480,
  })
  await camera.start()
}

function stopCamera() {
  try { camera?.stop() } catch {}
  camera = null
}

function startVerification() {
  haptics.impact()
  enterStep('face_detect', 'Posisikan wajah Anda di dalam frame', 20)
}

function retry() {
  haptics.impact()
  resetAll(true)
}

function doCancel() {
  haptics.selection()
  resetAll(false)
  emit('cancel')
}

function capturePhoto(): string {
  if (!videoRef.value || !canvasRef.value) return ''
  const video = videoRef.value
  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const w = video.videoWidth || 640
  const h = video.videoHeight || 480
  const frameRatio = 0.8
  const cropH = Math.min(h, w / frameRatio)
  const cropW = cropH * frameRatio
  const srcX = (w - cropW) / 2
  const srcY = (h - cropH) / 2

  canvas.width = Math.round(cropW)
  canvas.height = Math.round(cropH)

  ctx.save()
  ctx.translate(canvas.width, 0)
  ctx.scale(-1, 1)

  const centerX = canvas.width / 2
  const centerY = canvas.height / 2
  const radiusX = canvas.width / 2
  const radiusY = canvas.height / 2
  ctx.beginPath()
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2)
  ctx.clip()

  ctx.drawImage(video, srcX, srcY, cropW, cropH, 0, 0, canvas.width, canvas.height)
  ctx.restore()

  return canvas.toDataURL('image/png').split(',')[1] || ''
}

function onSuccess() {
  haptics.notification('success')
  stopCountdown()
  step.value = 'success'
  instruction.value = 'Verifikasi berhasil!'
  const photoBase64 = capturePhoto()
  setTimeout(() => {
    stopCamera()
    emit('success', photoBase64)
  }, 800)
}

function onFailed(msg: string) {
  haptics.notification('error')
  stopCountdown()
  step.value = 'failed'
  instruction.value = msg
}

function capturePhotoAndEmit() {
  haptics.impact()
  const photoBase64 = capturePhoto()
  stopCamera()
  emit('success', photoBase64)
}

function onResults(results: Results) {
  if (!['face_detect', 'blink', 'look_left', 'look_right', 'nod'].includes(step.value)) return

  const faces = results.multiFaceLandmarks
  if (!faces || faces.length === 0) {
    challengeProgress.value = 0
    return
  }

  const lm = faces[0]
  if (!lm || lm.length < 455) return

  const now = Date.now()

  if (step.value === 'face_detect') {
    const headAngle = computeHeadAngle(lm)
    const leftEAR = computeEAR(lm, LEFT_EYE_TOP, LEFT_EYE_BOTTOM, LEFT_EYE_LEFT, LEFT_EYE_RIGHT)
    const rightEAR = computeEAR(lm, RIGHT_EYE_TOP, RIGHT_EYE_BOTTOM, RIGHT_EYE_LEFT, RIGHT_EYE_RIGHT)
    const avgEAR = (leftEAR + rightEAR) / 2
    
    const isCentered = Math.abs(headAngle) < 0.35
    const eyesOpen = avgEAR > 0.20 && avgEAR < 0.45
    
    if (isCentered && eyesOpen) {
      challengeProgress.value = Math.min(100, ((now - challengeStartTime.value) / 1500) * 100)
    } else {
      challengeProgress.value = Math.max(0, challengeProgress.value - 3)
    }
    
    if (now - challengeStartTime.value > 1500 && isCentered) {
      enterStep('look_left', 'Sekarang lihat ke KIRI', 25)
    }
    return
  }

  if (step.value === 'look_left') {
    const headAngle = computeHeadAngle(lm)
    
    leftHistory.value.push(headAngle)
    if (leftHistory.value.length > HEAD_HISTORY) leftHistory.value.shift()
    
    const avgAngle = average(leftHistory.value)
    
    if (avgAngle > 0.45) {
      haptics.selection()
      enterStep('look_right', 'Sekarang lihat ke KANAN', 25)
      return
    } else if (avgAngle > 0.25) {
      challengeProgress.value = Math.min(95, ((avgAngle - 0.25) / 0.2) * 95)
    } else {
      challengeProgress.value = Math.max(0, ((avgAngle + 0.5) / 0.75) * 30)
    }
    
    instruction.value = avgAngle > 0.2 ? 'Bagus! Terus...' : 'Putar kepala ke kiri...'
    return
  }

  if (step.value === 'look_right') {
    const headAngle = computeHeadAngle(lm)
    
    rightHistory.value.push(headAngle)
    if (rightHistory.value.length > HEAD_HISTORY) rightHistory.value.shift()
    
    const avgAngle = average(rightHistory.value)
    
    if (avgAngle < -0.45) {
      haptics.selection()
      enterStep('nod', 'Sekarang angguk kepala', 20)
      return
    } else if (avgAngle < -0.25) {
      challengeProgress.value = Math.min(95, ((-0.25 - avgAngle) / 0.2) * 95)
    } else {
      challengeProgress.value = Math.max(0, ((-0.5 - avgAngle) / 0.75) * 30)
    }
    
    instruction.value = avgAngle < -0.2 ? 'Bagus! Terus...' : 'Putar kepala ke kanan...'
    return
  }

  if (step.value === 'nod') {
    const noseY = computeNodAngle(lm)
    
    if (nodHistory.value.length < 5) {
      nodHistory.value.push(noseY)
      return
    }
    
    const baselineNod = nodHistory.value.slice(0, 5).reduce((a, b) => a + b, 0) / 5
    const delta = Math.abs(noseY - baselineNod)
    
    if (delta > 0.02) {
      nodCount.value++
      nodHistory.value = [noseY]
      haptics.selection()
      
      if (nodCount.value >= 2) {
        enterStep('blink', 'Sekarang kedipkan mata', 25)
        return
      }
      instruction.value = 'Bagus! Angguk sekali lagi...'
    }
    
    challengeProgress.value = Math.min(95, (delta / 0.03) * 95)
    instruction.value = 'Angguk kepala (atas-bawah)...'
    return
  }

  if (step.value === 'blink') {
    const leftEAR = computeEAR(lm, LEFT_EYE_TOP, LEFT_EYE_BOTTOM, LEFT_EYE_LEFT, LEFT_EYE_RIGHT)
    const rightEAR = computeEAR(lm, RIGHT_EYE_TOP, RIGHT_EYE_BOTTOM, RIGHT_EYE_LEFT, RIGHT_EYE_RIGHT)
    const avgEAR = (leftEAR + rightEAR) / 2
    
    if (blinkBaseline.value.length < 20) {
      blinkBaseline.value.push(avgEAR)
      return
    }
    
    if (blinkBaselineValue.value === 0.28 && blinkBaseline.value.length >= 10) {
      const sorted = [...blinkBaseline.value].sort((a, b) => a - b)
      const idx = Math.floor(sorted.length / 3)
      blinkBaselineValue.value = sorted[idx] ?? 0.25
    }
    
    const baseline = blinkBaselineValue.value
    const blinkThreshold = baseline * 0.65
    
    const isClosed = avgEAR < blinkThreshold
    
    blinkHistory.value.push(isClosed ? 1 : 0)
    if (blinkHistory.value.length > 8) blinkHistory.value.shift()
    
    const sumClosed = blinkHistory.value.reduce((a, b) => a + b, 0)
    
    if (sumClosed >= 4) {
      instruction.value = 'Verifikasi wajah...'
      challengeProgress.value = 50
      setTimeout(() => {
        challengeProgress.value = 100
        setTimeout(() => onSuccess(), 500)
      }, 1500)
      return
    }
    
    const progressRatio = Math.min(1, (baseline - avgEAR) / (baseline - blinkThreshold))
    challengeProgress.value = Math.max(0, Math.min(95, progressRatio * 95))
    
    instruction.value = avgEAR < baseline * 0.7 ? 'Tutuplah mata...' : 'Kedipkan mata...'
    return
  }
}

const headDirection = computed(() => {
  if (step.value === 'look_left') return 'left'
  if (step.value === 'look_right') return 'right'
  return null
})

const instructionColor = computed(() => {
  if (challengeProgress.value > 80) return 'text-green-400'
  if (challengeProgress.value > 40) return 'text-yellow-400'
  return 'text-white'
})

const stepLabel = computed(() => {
  const labels: Record<Step, string> = {
    instruction: 'Verifikasi Wajah',
    manual: 'Ambil Foto',
    face_detect: 'Mendeteksi Wajah',
    look_left: 'Lihat Kiri',
    look_right: 'Lihat Kanan',
    nod: 'Angguk Kepala',
    blink: 'Kedipkan Mata',
    success: 'Berhasil',
    failed: 'Gagal',
  }
  return labels[step.value]
})

const countdownColor = computed(() => {
  if (countdown.value <= 5) return 'bg-error/80'
  if (countdown.value <= 10) return 'bg-warning/80'
  return 'bg-white/60'
})

onMounted(async () => {
  resetAll(true)
  await startCamera()

  if (!props.requireLiveness) {
    step.value = 'manual'
    instruction.value = 'Posisikan wajah di dalam frame lalu ambil foto.'
    return
  }

  await initFaceMesh()
})

onUnmounted(() => {
  stopCountdown()
  stopCamera()
  faceMesh = null
})
</script>

<template>
  <div class="fixed inset-0 bg-black z-[9999] flex flex-col" role="dialog" aria-modal="true" aria-labelledby="liveness-title">
    <div class="bg-black/80 text-white p-4 flex items-center justify-between">
      <button class="btn btn-ghost btn-circle text-white" @click="doCancel" aria-label="Tutup">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <h2 id="liveness-title" class="text-lg font-semibold">{{ stepLabel }}</h2>
      <div class="w-12"></div>
    </div>

    <div class="flex-1 relative overflow-hidden bg-black">
      <video 
        ref="videoRef" 
        class="absolute inset-0 w-full h-full object-cover scale-x-[-1]" 
        autoplay 
        playsinline 
        muted
        aria-hidden="true"
      ></video>
      <canvas ref="canvasRef" class="hidden"></canvas>

      <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          class="w-72 h-96 border-4 rounded-full transition-all duration-300"
          :class="{
            'border-white/30': step === 'instruction' || step === 'manual',
            'border-yellow-400': step === 'face_detect' || step === 'nod',
            'border-green-400': ['look_left', 'look_right', 'blink'].includes(step),
            'border-green-500 animate-pulse': step === 'success',
            'border-red-500': step === 'failed'
          }"
        ></div>
      </div>

      <div v-if="headDirection" class="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
        <div 
          class="transition-all duration-300"
          :class="{ '-translate-x-24': headDirection === 'left', 'translate-x-24': headDirection === 'right' }"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-20 w-20 text-yellow-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path v-if="headDirection === 'left'" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M15 19l-7-7 7-7" />
            <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>

      <div v-if="['look_left', 'look_right', 'nod', 'blink', 'face_detect'].includes(step)" 
           class="absolute bottom-4 left-8 right-8">
        <div class="bg-white/20 rounded-full h-3 overflow-hidden">
          <div 
            class="h-full transition-all duration-200 rounded-full"
            :class="{
              'bg-green-500': challengeProgress > 80,
              'bg-yellow-400': challengeProgress > 40,
              'bg-blue-400': challengeProgress <= 40
            }"
            :style="{ width: `${challengeProgress}%` }"
          ></div>
        </div>
      </div>

      <div v-if="step !== 'instruction' && step !== 'success' && step !== 'failed'"
           class="absolute top-4 right-4 px-4 py-2 rounded-full"
           :class="countdownColor"
           role="timer"
           :aria-label="`Waktu tersisa: ${countdown} detik`"
      >
        <span class="text-2xl font-bold tabular-nums">{{ countdown }}s</span>
      </div>

      <div v-if="step === 'success'" class="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <div class="bg-green-500/20 rounded-full p-8 animate-ping">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-24 w-24 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
      </div>
    </div>

    <div class="bg-black/90 text-white p-6">
      <p 
        class="text-center text-2xl mb-4 font-semibold transition-colors"
        :class="instructionColor"
        role="status"
        :aria-live="step === 'success' || step === 'failed' ? 'assertive' : 'polite'"
      >
        {{ instruction }}
      </p>

      <div class="flex justify-center">
        <button v-if="step === 'instruction'" class="btn btn-primary btn-lg shadow-lg" @click="startVerification" aria-label="Mulai verifikasi wajah">
          Mulai Verifikasi
        </button>
        
        <button v-else-if="step === 'manual'" class="btn btn-primary btn-lg shadow-lg" @click="capturePhotoAndEmit" aria-label="Ambil foto">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Ambil Foto
        </button>

        <div v-else-if="['face_detect', 'look_left', 'look_right', 'nod', 'blink'].includes(step)"
             class="flex items-center gap-3">
          <span class="loading loading-dots loading-lg text-yellow-400"></span>
          <span class="text-white/70">
            {{
              step === 'face_detect' ? 'Mendeteksi wajah...' :
              step === 'look_left' ? 'Putar kepala ke kiri...' :
              step === 'look_right' ? 'Putar kepala ke kanan...' :
              step === 'nod' ? 'Mendeteksi anggukan...' :
              'Mendeteksi kedipan...'
            }}
          </span>
        </div>

        <div v-else-if="step === 'success'" class="flex items-center gap-3 text-green-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="text-lg font-semibold">Berhasil!</span>
        </div>

        <div v-if="step === 'failed'" class="flex gap-3">
          <button class="btn btn-warning btn-lg" @click="retry" aria-label="Coba lagi">Coba Lagi</button>
          <button class="btn btn-ghost btn-lg text-white" @click="doCancel" aria-label="Tutup">Tutup</button>
        </div>
      </div>

      <p class="text-center text-white/50 text-sm mt-4">
        Pastikan pencahayaan cukup dan wajah terlihat jelas
      </p>
    </div>
  </div>
</template>