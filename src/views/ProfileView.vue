<script setup lang="ts">
    import { useRouter } from 'vue-router'
    import BottomNavigation from '../components/BottomNavigation.vue'
    import SkeletonLoader from '../components/SkeletonLoader.vue'
    import { useAuthStore } from '../stores/auth'
    import { authService } from '../services'
    import { onMounted, ref } from 'vue'
    import { useHaptics } from '../composables/useHaptics'

    const router = useRouter()
    const authStore = useAuthStore()
    const haptics = useHaptics()
    const loading = ref(false)

    const fetchUserData = async () => {
        loading.value = true
        try {
            const response = await authService.getMe()
            authStore.updateUser(response.data)
        } catch(error) {
            console.log('Error fetching user data:', error)
            if (error instanceof Error && error.message.includes('401')) {
                await authStore.logout()
                router.push('/login')
            }
        } finally {
            loading.value = false
        }
    }

    const handleLogout = async() => {
        haptics.notification('warning')
        await authStore.logout()
        router.push('/login')
    }

    const goBack = () => {
        haptics.selection()
        router.push('/home')
    }

    onMounted(() => {
        fetchUserData()
    })

    const formatTime = (timeString: string | null | undefined): string => {
        if (!timeString) return '--:--'

        const hmMatch = timeString.match(/^(\d{1,2}):(\d{2})$/)
        if (hmMatch) {
            const hours = hmMatch[1]?.padStart(2, '0')
            return `${hours}:${hmMatch[2]}`
        }

        const hmsMatch = timeString.match(/^(\d{1,2}):(\d{2}):\d{2}/)
        if (hmsMatch) {
            const hours = hmsMatch[1]?.padStart(2, '0')
            return `${hours}:${hmsMatch[2]}`
        }

        const date = new Date(timeString)
        if (!Number.isNaN(date.getTime())) {
            const hours = date.getHours().toString().padStart(2, '0')
            const minutes = date.getMinutes().toString().padStart(2, '0')
            return `${hours}:${minutes}`
        }

        return '--:--'
    }

    const workStart = () => formatTime(authStore.user?.branch?.work_start_time)
    const workEnd = () => formatTime(authStore.user?.branch?.work_end_time)
</script>

<template>
    <div class="min-h-screen bg-gradient-to-b from-base-200 to-base-300 pb-safe-bottom">
        <div class="bg-gradient-to-br from-primary via-primary to-primary/80 text-primary-content pt-12 px-4 pb-24 rounded-b-3xl">
            <div class="flex items-center gap-4 mb-6">
                <button class="btn btn-ghost btn-circle btn-sm bg-white/10" @click="goBack" aria-label="Kembali">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <h1 class="text-xl font-bold">Profil Saya</h1>
            </div>
            <div class="flex flex-col items-center" v-if="!loading">
                <div class="avatar placeholder mb-4" role="img" :aria-label="`Avatar ${authStore.user?.name}`">
                    <div class="bg-white/20 text-white rounded-full w-24 items-center justify-center flex ring-4 ring-white/30">
                        <span class="text-4xl font-bold">{{ authStore.user?.name.charAt(0) }}</span>
                    </div>
                </div>
                <h2 class="text-xl font-bold">{{ authStore.user?.name }}</h2>
                <p class="text-sm opacity-80 mt-1">{{ authStore.user?.email }}</p>
                <div class="badge badge-warning gap-2 mt-3" role="status" aria-label="Role: {{ authStore.user?.role }}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {{ authStore.user?.role || 'User' }}
                </div>
            </div>
            <div v-else class="flex flex-col items-center">
                <div class="w-24 h-24 rounded-full bg-white/20 animate-pulse mb-4"></div>
                <div class="h-6 w-40 bg-white/20 rounded animate-pulse mb-2"></div>
                <div class="h-4 w-32 bg-white/20 rounded animate-pulse"></div>
            </div>
         </div>

        <div class="p-4 -mt-16">
            <div v-if="loading" class="card bg-base-100 shadow-xl border border-base-300/50">
                <div class="card-body p-5">
                    <SkeletonLoader type="avatar" :count="4" />
                </div>
            </div>
            <div v-else class="card bg-base-100 shadow-xl border border-base-300/50 overflow-hidden">
                <div class="overflow-hidden h-1 bg-gradient-to-r from-primary to-accent"></div>
                <div class="card-body p-0">
                    <div class="divide-y divide-base-200">
                        <div class="flex items-center gap-4 p-5 hover:bg-base-200/50 transition-colors">
                            <div class="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div class="flex-1">
                                <p class="text-xs text-base-content/50 font-medium">Email</p>
                                <p class="font-semibold text-base-content">{{ authStore.user?.email }}</p>
                            </div>
                        </div>

                        <div class="flex items-center gap-4 p-5 hover:bg-base-200/50 transition-colors">
                            <div class="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" />
                                </svg>
                            </div>
                            <div class="flex-1">
                                <p class="text-xs text-base-content/50 font-medium">Cabang</p>
                                <p class="font-semibold text-base-content">{{ authStore.user?.branch?.name || '-' }}</p>
                            </div>
                        </div>

                        <div class="flex items-center gap-4 p-5 hover:bg-base-200/50 transition-colors">
                            <div class="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div class="flex-1">
                                <p class="text-xs text-base-content/50 font-medium">Jadwal Kerja</p>
                                <p class="font-semibold text-base-content">{{ workStart() }} - {{ workEnd() }}</p>
                            </div>
                        </div>

                        <div class="flex items-center gap-4 p-5 hover:bg-base-200/50 transition-colors">
                            <div class="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                                </svg>
                            </div>
                            <div class="flex-1">
                                <p class="text-xs text-base-content/50 font-medium">ID Karyawan</p>
                                <p class="font-semibold text-base-content">{{ authStore.user?.employee_id }}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <button class="btn btn-error btn-outline w-full mt-6 shadow-lg" @click="handleLogout" aria-label="Keluar dari akun">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Keluar
            </button>

            <p class="text-center text-xs text-base-content/40 mt-8">FadlanPresensi v1.0.0</p>
        </div>

        <BottomNavigation />
    </div>
</template>