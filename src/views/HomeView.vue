<script setup lang="ts">
    import {computed, ref, onMounted, onBeforeMount} from 'vue'
    import {useRouter} from 'vue-router'
    import AttendanceCard from '../components/AttendanceCard.vue'
    import BottomNavigation from '../components/BottomNavigation.vue'
    import SkeletonLoader from '../components/SkeletonLoader.vue'
    import CelebrationAnimation from '../components/CelebrationAnimation.vue'
    import { useAuthStore } from '../stores/auth'
    import { attendanceService, type Attendance } from '../services'
    import { useHaptics } from '../composables/useHaptics'
    import { usePullToRefresh } from '../composables/usePullToRefresh'

    const router = useRouter()
    const authStore = useAuthStore()
    const haptics = useHaptics()

    const todayAttendance = ref<Attendance | null>(null)
    const attendanceHistory = ref<Attendance[]>([])
    const loading = ref(true)
    const currentTime = ref(new Date())
    const showCelebration = ref(false)
    let isMounted = false
    let timeInterval: number | null = null

    const formatDate = computed(() => {
        return currentTime.value.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    })

    const formatDayName = computed(() => {
        return currentTime.value.toLocaleDateString('id-ID', {
            weekday: 'long',
        })
    })

    const formatTime = (timeString: string | null): string => {
        if (!timeString) return '--:--'
        
        try {
            const date = new Date(timeString)
            const hours = date.getHours().toString().padStart(2, '0')
            const minutes = date.getMinutes().toString().padStart(2, '0')
            return `${hours}:${minutes}`
        } catch {
            const timeMatch = timeString.match(/(\d{2}):(\d{2}):\d{2}/)
            if (timeMatch) {
                return `${timeMatch[1]}:${timeMatch[2]}`
            }
            return '--:--'
        }
    }

    const checkInTime = computed(() => {
        if (todayAttendance.value?.check_in_time) {
            return formatTime(todayAttendance.value.check_in_time)
        }
        return '--:--'
    })

    const checkOutTime = computed(() => {
        if (todayAttendance.value?.check_out_time) {
            return formatTime(todayAttendance.value.check_out_time)
        }
        return '--:--'
    })

    const hasCheckedIn = computed(() => {
        return !!todayAttendance.value?.check_in_time
    })

    const recentAttendance = computed(() => {
        if (!Array.isArray(attendanceHistory.value)) {
            return []
        }
        return attendanceHistory.value.slice(0, 5)
    })

    const fetchData = async () => {
        if (!isMounted) return
        try {
            const [todayRes, historyRes] = await Promise.all([
                attendanceService.getToday(),
                attendanceService.getHistory()
            ])
            if (!isMounted) return
            todayAttendance.value = todayRes.data
            attendanceHistory.value = historyRes.data
        } catch (error) {
            console.log('Error fetching attendance data:', error)
            if (isMounted) {
                todayAttendance.value = null
                attendanceHistory.value = []
            }
        } finally {
            if (isMounted) {
                loading.value = false
            }
            
        }
    }

    const goToAttendance = () => {
        haptics.impact()
        router.push('/attendance')
    }
    
    const pullToRefresh = usePullToRefresh({
        onRefresh: fetchData,
    })
    
    onMounted(() => {
        isMounted = true

        timeInterval = window.setInterval(() => {
            if (isMounted) {
                currentTime.value = new Date()
            }
            
        }, 1000)
        setTimeout(() => {
            if (isMounted) {
                fetchData()
            }
            
        }, 100)
    })

    onBeforeMount(() => {
        isMounted = false
        if (timeInterval !== null) {
            clearInterval(timeInterval)
            timeInterval = null
        }
    })
</script>

<template>
    <div class="min-h-screen bg-gradient-to-b from-base-200 to-base-300 pb-safe-bottom">
        <div 
            ref="pullToRefresh.containerRef"
            class="relative"
            @touchstart="pullToRefresh.handleTouchStart"
            @touchmove="pullToRefresh.handleTouchMove"
            @touchend="pullToRefresh.handleTouchEnd"
        >
            <div 
                v-if="pullToRefresh.isPulling.value || pullToRefresh.isRefreshing.value"
                class="absolute top-0 left-0 right-0 z-10 flex justify-center items-center py-4"
                :style="{ transform: `translateY(${pullToRefresh.pullDistance.value}px)` }"
            >
                <div class="flex flex-col items-center">
                    <span class="loading loading-spinner text-primary"></span>
                    <span class="text-xs text-base-content/60 mt-2">Memuat...</span>
                </div>
            </div>
        
            <div class="bg-gradient-to-br from-primary via-primary to-primary/90 text-primary-content pt-12 pb-20 px-4 rounded-b-3xl shadow-xl">
                <div class="flex items-center justify-between mb-6">
                    <div>
                        <p class="text-sm opacity-80">Selamat Datang</p>
                        <h2 class="text-xl font-bold">{{ authStore.user?.name || 'User' }}</h2>
                        <p class="text-xs opacity-70 mt-1">{{ authStore.user?.role || 'Role' }}</p>
                    </div>
                    <div class="avatar placeholder" role="img" :aria-label="`Avatar ${authStore.user?.name}`">
                        <div class="bg-white/20 text-white rounded-full w-12 items-center justify-center flex">
                            <span class="text-lg font-bold">{{ authStore.user?.name.charAt(0) }}</span>
                        </div>
                    </div>
                </div>
                
                <div class="text-center mb-6" role="timer" aria-label="Waktu saat ini">
                    <p class="text-5xl font-bold tabular-nums" aria-live="polite">{{ currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) }}</p>
                    <p class="text-sm opacity-80 mt-1">{{ formatDayName }}, {{ formatDate }}</p>
                </div>

                <div class="bg-white/10 backdrop-blur-sm rounded-3xl p-5 border border-white/20">
                    <div class="flex items-center justify-between mb-4" role="status" :aria-live="hasCheckedIn ? 'polite' : 'off'">
                        <span class="text-sm font-medium opacity-90">Today's Attendance</span>
                        <span v-if="hasCheckedIn" class="badge badge-success badge-sm gap-1" role="status" aria-label="Status: Hadir">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                            </svg>
                            Hadir
                        </span>
                        <span v-else class="badge badge-warning badge-sm" role="status" aria-label="Status: Belum Absen">Belum Absen</span>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <div class="bg-white/10 rounded-2xl p-4 text-center" role="group" aria-label="Waktu Check In">
                            <div class="flex items-center justify-center mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                </svg>
                            </div>
                            <p class="text-xs opacity-70 mb-1">Check In</p>
                            <p class="text-2xl font-bold tabular-nums" aria-label="Waktu Check In: {{ checkInTime }}">{{ checkInTime }}</p>
                        </div>
                        <div class="bg-white/10 rounded-2xl p-4 text-center" role="group" aria-label="Waktu Check Out">
                            <div class="flex items-center justify-center mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                            </div>
                            <p class="text-xs opacity-70 mb-1">Check Out</p>
                            <p class="text-2xl font-bold tabular-nums" aria-label="Waktu Check Out: {{ checkOutTime }}">{{ checkOutTime }}</p>
                        </div>
                    </div>

                    <button 
                        class="btn w-full mt-5 shadow-lg"
                        :class="hasCheckedIn ? 'btn-warning' : 'btn-accent text-white'"
                        @click="goToAttendance"
                        :aria-label="hasCheckedIn ? 'Check Out Sekarang' : 'Check In Sekarang'"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {{ hasCheckedIn ? 'Check Out Sekarang' : 'Check In Sekarang' }}
                    </button>
                </div>
            </div>

            <div class="p-4 -mt-8">
                <div class="card bg-base-100 shadow-xl border border-base-300/50">
                    <div class="card-body p-5">
                        <div class="flex items-center justify-between mb-4">
                            <h3 class="font-semibold text-base-content flex items-center gap-2" role="heading" aria-level="3">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Riwayat Absensi
                            </h3>
                            <button class="btn btn-xs btn-ghost text-primary" @click="router.push('/report')" aria-label="Lihat semua riwayat">Lihat Semua</button>
                        </div>
                        
                        <div v-if="loading" class="py-2">
                            <SkeletonLoader type="card" :count="3" />
                        </div>
                        <div v-else-if="recentAttendance.length === 0" class="text-center py-8">
                            <div class="w-20 h-20 bg-base-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-base-content/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                                </svg>
                            </div>
                            <p class="text-sm text-base-content/60 font-medium">Belum ada data absensi</p>
                            <p class="text-xs text-base-content/40 mt-1">Lakukan check-in untuk memulai</p>
                        </div>
                        <div v-else class="space-y-3">
                            <AttendanceCard
                                v-for="attendance in recentAttendance"
                                :key="attendance.id"
                                :attendance="attendance"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <CelebrationAnimation :active="showCelebration" type="success" @complete="showCelebration = false" />
        <BottomNavigation />
    </div>
</template>

<style scoped>
    .pb-safe-bottom {
        padding-bottom: calc(4rem + env(safe-area-inset-bottom, 16px));
    }
</style>