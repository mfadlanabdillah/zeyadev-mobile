<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = defineProps<{
  active: boolean
  type?: 'success' | 'celebration'
}>()

const emit = defineEmits<{
  (e: 'complete'): void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  size: number
  rotation: number
  rotationSpeed: number
  shape: 'square' | 'circle' | 'star'
  alpha: number
}

const colors = ['#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']

const createParticles = (count: number, width: number): Particle[] => {
  const particles: Particle[] = []
  const shapes: ('square' | 'circle' | 'star')[] = ['square', 'circle', 'star']
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * width,
      y: -20 - Math.random() * 100,
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 3 + 2,
      color: colors[Math.floor(Math.random() * colors.length)] ?? '#10b981',
      size: Math.random() * 8 + 4,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.2,
      shape: shapes[Math.floor(Math.random() * shapes.length)] ?? 'square',
      alpha: 1,
    })
  }
  return particles
}

const drawStar = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2
    const px = Math.cos(angle) * size
    const py = Math.sin(angle) * size
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.restore()
}

const animate = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, particles: Particle[]) => {
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const activeParticles = particles.filter(p => p.alpha > 0.01 && p.y < canvas.height + 50)

  activeParticles.forEach(p => {
    ctx.save()
    ctx.globalAlpha = p.alpha
    ctx.fillStyle = p.color

    p.x += p.vx
    p.y += p.vy
    p.vy += 0.05
    p.rotation += p.rotationSpeed

    ctx.translate(p.x, p.y)
    ctx.rotate(p.rotation)

    if (p.shape === 'circle') {
      ctx.beginPath()
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
      ctx.fill()
    } else if (p.shape === 'star') {
      drawStar(ctx, 0, 0, p.size)
      ctx.fill()
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
    }

    ctx.restore()

    if (p.y > canvas.height * 0.7) {
      p.alpha -= 0.02
    }
  })

  if (activeParticles.length > 0) {
    requestAnimationFrame(() => animate(canvas, ctx, activeParticles))
  } else {
    emit('complete')
  }
}

const startCelebration = () => {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const particleCount = props.type === 'celebration' ? 150 : 80
  const particles = createParticles(particleCount, canvas.width)

  animate(canvas, ctx, particles)
}

onMounted(() => {
  if (props.active) {
    startCelebration()
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="celebration">
      <div v-if="active" class="fixed inset-0 z-[9998] pointer-events-none">
        <canvas ref="canvasRef" class="w-full h-full"></canvas>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.celebration-enter-active {
  transition: opacity 0.3s ease;
}

.celebration-leave-active {
  transition: opacity 0.5s ease;
}

.celebration-enter-from,
.celebration-leave-to {
  opacity: 0;
}
</style>