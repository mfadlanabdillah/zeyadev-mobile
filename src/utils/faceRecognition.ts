import * as faceapi from 'face-api.js'

const TINY_MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights'
const DEFAULT_THRESHOLD = 0.5
const TARGET_SIZE = 416

let modelsLoaded = false
let modelsLoadingPromise: Promise<void> | null = null
let profileDescriptorCache: Float32Array | null = null
let profileSourceCache: string | null = null

export const faceModelState = {
  isLoading: false,
  loadProgress: 0,
  error: null as string | null,
}

function normalizeImageSource(source: string): string {
  if (source.startsWith('data:') || source.startsWith('http') || source.startsWith('blob:')) {
    return source
  }
  if (source.startsWith('base64,')) {
    return `data:image/jpeg;${source}`
  }
  return `data:image/jpeg;base64,${source}`
}

async function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk verifikasi wajah.'))
    img.src = normalizeImageSource(source)
  })
}

async function resizeImage(img: HTMLImageElement, maxSize: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  
  let { width, height } = img
  const scale = Math.min(maxSize / width, maxSize / height, 1)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

export async function ensureFaceModelsLoaded(): Promise<void> {
  if (modelsLoaded) return
  if (!modelsLoadingPromise) {
    faceModelState.isLoading = true
    modelsLoadingPromise = (async () => {
      try {
        faceModelState.loadProgress = 10
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(TINY_MODEL_URL),
          Promise.resolve().then(() => { faceModelState.loadProgress = 40 })
        ])
        
        await Promise.all([
          faceapi.nets.faceLandmark68Net.loadFromUri(TINY_MODEL_URL),
          Promise.resolve().then(() => { faceModelState.loadProgress = 70 })
        ])
        
        await Promise.all([
          faceapi.nets.faceRecognitionNet.loadFromUri(TINY_MODEL_URL),
          Promise.resolve().then(() => { faceModelState.loadProgress = 95 })
        ])
        
        modelsLoaded = true
        faceModelState.loadProgress = 100
        faceModelState.isLoading = false
      } catch (error) {
        faceModelState.error = error instanceof Error ? error.message : 'Gagal memuat model wajah'
        faceModelState.isLoading = false
        throw error
      }
    })()
  }
  await modelsLoadingPromise
}

async function getDescriptor(source: string): Promise<Float32Array | null> {
  const img = await loadImage(source)
  const canvas = await resizeImage(img, TARGET_SIZE)
  
  const options = new faceapi.TinyFaceDetectorOptions({
    inputSize: 416,
    scoreThreshold: 0.5,
  })
  
  const detection = await faceapi
    .detectSingleFace(canvas, options)
    .withFaceLandmarks(false)
    .withFaceDescriptor()
  
  if (!detection) return null
  return detection.descriptor
}

export async function preloadProfileDescriptor(profileSource: string): Promise<void> {
  if (profileSource === profileSourceCache && profileDescriptorCache) {
    return
  }
  
  await ensureFaceModelsLoaded()
  
  profileDescriptorCache = await getDescriptor(profileSource)
  profileSourceCache = profileSource
}

export async function compareFaceImages(
  capturedBase64: string,
  profileSource: string,
  threshold: number = DEFAULT_THRESHOLD,
  useCache: boolean = true
): Promise<{ match: boolean; distance?: number; cached?: boolean }> {
  await ensureFaceModelsLoaded()

  let profileDesc: Float32Array | null

  if (useCache && profileSource === profileSourceCache && profileDescriptorCache) {
    profileDesc = profileDescriptorCache
  } else {
    profileDesc = await getDescriptor(profileSource)
    profileDescriptorCache = profileDesc
    profileSourceCache = profileSource
  }

  if (!profileDesc) {
    return { match: false }
  }

  const capturedDesc = await getDescriptor(capturedBase64)
  
  if (!capturedDesc) {
    return { match: false }
  }

  const distance = faceapi.euclideanDistance(capturedDesc, profileDesc)
  return { 
    match: distance <= threshold, 
    distance,
    cached: useCache && profileSource === profileSourceCache,
  }
}

export function clearProfileCache(): void {
  profileDescriptorCache = null
  profileSourceCache = null
}

export async function warmUpModels(): Promise<void> {
  if (modelsLoaded) return
  
  try {
    await ensureFaceModelsLoaded()
    console.log('Face models warmed up and ready')
  } catch (error) {
    console.warn('Model warmup skipped:', error)
  }
}