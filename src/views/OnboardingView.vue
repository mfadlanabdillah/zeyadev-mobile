<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const ONBOARDING_KEY = 'has_seen_onboarding'
const currentIndex = ref(0)
const isVisible = ref(true)

const slides = [
  {
    title: 'Selamat Datang',
    description: 'Aplikasi presensi digital untuk kemudahan absensi karyawan',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    color: 'from-primary to-primary/80',
  },
  {
    title: 'Absen Mudah',
    description: 'Check in dan check out hanya dengan beberapa sentuhan',
    icon: 'M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z',
    color: 'from-accent to-accent/80',
  },
  {
    title: 'Verifikasi Cepat',
    description: 'Liveness detection dan face recognition untuk keamanan',
    icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    color: 'from-success to-success/80',
  },
]

const currentSlide = computed(() => {
  return slides[currentIndex.value] ?? {
    title: 'Selamat Datang',
    description: 'Aplikasi presensi digital untuk kemudahan absensi karyawan',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    color: 'from-primary to-primary/80',
  }
})
const isLastSlide = computed(() => currentIndex.value === slides.length - 1)

const next = () => {
  if (isLastSlide.value) {
    completeOnboarding()
  } else {
    currentIndex.value++
  }
}

const prev = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--
  }
}

const skip = () => {
  completeOnboarding()
}

const completeOnboarding = () => {
  localStorage.setItem(ONBOARDING_KEY, 'true')
  isVisible.value = false
  setTimeout(() => {
    if (authStore.isAuthenticated) {
      router.push('/home')
    } else {
      router.push('/login')
    }
  }, 300)
}

const goTo = (index: number) => {
  currentIndex.value = index
}

onMounted(() => {
  const hasSeen = localStorage.getItem(ONBOARDING_KEY)
  if (hasSeen === 'true') {
    if (authStore.isAuthenticated) {
      router.push('/home')
    } else {
      router.push('/login')
    }
  }
})
</script>

<template>
  <Transition name="fade">
    <div v-if="isVisible" class="fixed inset-0 bg-gradient-to-br from-base-200 to-base-300 z-[100] flex flex-col">
      <div class="flex-1 flex flex-col items-center justify-center p-8">
        <Transition name="slide-fade" mode="out-in">
          <div :key="currentIndex" class="text-center">
            <div class="relative mb-10">
              <div class="w-40 h-40 mx-auto rounded-3xl overflow-hidden" :class="`bg-gradient-to-br ${currentSlide.color}`">
                <div class="w-full h-full flex items-center justify-center p-8">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-full h-full text-white/90" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" :d="currentSlide.icon" />
                  </svg>
                </div>
              </div>
            </div>
            <h2 class="text-3xl font-bold text-base-content mb-4">{{ currentSlide.title }}</h2>
            <p class="text-base-content/70 text-lg max-w-xs mx-auto leading-relaxed">{{ currentSlide.description }}</p>
          </div>
        </Transition>
      </div>

      <div class="p-8 space-y-6">
        <div class="flex justify-center gap-2">
          <button
            v-for="(_, index) in slides"
            :key="index"
            class="h-2 rounded-full transition-all duration-300"
            :class="index === currentIndex ? 'w-8 bg-primary' : 'w-2 bg-base-300'"
            :aria-label="`Go to slide ${index + 1}`"
            @click="goTo(index)"
          ></button>
        </div>

        <div class="flex items-center justify-between">
          <button
            v-if="currentIndex > 0"
            class="btn btn-ghost text-base-content/70"
            @click="prev"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            Kembali
          </button>
          <div v-else></div>

          <button
            v-if="!isLastSlide"
            class="btn btn-ghost text-primary"
            @click="skip"
          >
            Lewati
          </button>

          <button
            class="btn btn-primary"
            @click="next"
          >
            {{ isLastSlide ? 'Mulai' : 'Lanjut' }}
            <svg v-if="!isLastSlide" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-fade-enter-active {
  transition: all 0.4s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s ease-in;
}

.slide-fade-enter-from {
  opacity: 0;
  transform: translateX(30px);
}

.slide-fade-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}
</style>