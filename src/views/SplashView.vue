<script setup lang="ts">
    import { onMounted, ref } from 'vue'
    import { useRouter } from 'vue-router'
    import { useAuthStore } from '../stores/auth'

    const router = useRouter()
    const isVisible = ref(true)
    const authStore = useAuthStore()
    const ONBOARDING_KEY = 'has_seen_onboarding'
    
    onMounted(async() => {
        if (authStore.token) {
            await authStore.initAuth()
        }
        
        setTimeout(() => {
            isVisible.value = false
            setTimeout(() => {
                const hasSeenOnboarding = localStorage.getItem(ONBOARDING_KEY)
                
                if (hasSeenOnboarding) {
                    if (authStore.isAuthenticated) {
                        router.push('/home')
                    } else {
                        router.push('/login')
                    }
                } else {
                    router.push('/onboarding')
                }
            }, 300);
        }, 2000);
    });
</script>

<template>
    <div 
        class="min-h-screen bg-gradient-to-br from-primary via-primary to-primary/80 flex flex-col items-center justify-center"
        :class="{ 'opacity-0': !isVisible }"
    >
        <div class="bg-white/10 backdrop-blur-sm rounded-3xl p-8 text-center shadow-2xl">
            <div class="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </div>
            <h1 class="text-3xl font-bold text-white">FadlanPresensi</h1>
            <p class="text-white/80 mt-2">Sistem Presensi Digital</p>
            <div class="mt-6">
                <span class="loading loading-dots loading-lg text-white"></span>
            </div>
        </div>
    </div>
</template>