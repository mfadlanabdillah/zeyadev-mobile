<script setup lang="ts">
    import { useRouter, useRoute } from 'vue-router'
    import { useHaptics } from '../composables/useHaptics'

    const router = useRouter()
    const route = useRoute()
    const haptics = useHaptics()

    const navItems = [
         {
            name: 'home',
            path: '/home',
            label: 'Beranda',
            icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'
        },
        {
            name: 'leave',
            path: '/leave',
            label: 'Cuti',
            icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
        },
        {
            name: 'report',
            path: '/report',
            label: 'Laporan',
            icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
        },
        {
            name: 'profile',
            path: '/profile',
            label: 'Profil',
            icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
        }
    ]

    const isActive = (path: string) => route.path === path

    const navigateTo = (path: string) => {
        if (!isActive(path)) {
            haptics.selection()
        }
        router.push(path)
    }

</script>

<template>
    <nav class="fixed bottom-0 left-0 right-0 bg-base-100/95 backdrop-blur-lg border-t border-base-300/50 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-50" role="navigation" aria-label="Navigasi utama">
        <div class="flex justify-around items-center h-16 max-w-lg mx-auto px-2 relative">
            <button 
                v-for="item in navItems"
                :key="item.name"
                class="relative flex flex-col items-center justify-center flex-1 py-2 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                :class="isActive(item.path) ? 'text-primary' : 'text-base-content/50'"
                :aria-label="item.label"
                :aria-current="isActive(item.path) ? 'page' : undefined"
                @click="navigateTo(item.path)"
            >
                <div class="relative">
                    <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        class="h-6 w-6 transition-transform duration-200" 
                        :class="isActive(item.path) ? 'scale-110' : ''"
                        :fill="isActive(item.path) ? 'currentColor' : 'none'" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor" 
                        stroke-width="2"
                        aria-hidden="true"
                    >
                    <path stroke-linecap="round" stroke-linejoin="round" :d="item.icon" />
                    </svg>
                    <div v-if="isActive(item.path)" class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full" aria-hidden="true"></div>
                </div>
                <span class="text-[11px] mt-1 font-medium transition-colors" :class="isActive(item.path) ? 'font-semibold' : ''">{{ item.label }}</span>
            </button>
        </div>
        <div class="safe-area-spacer bg-transparent" aria-hidden="true"></div>
    </nav>
</template>

<style scoped>
    .safe-area-spacer {
        height: env(safe-area-inset-bottom, 16px);
    }
</style>