<script setup lang="ts">
    import { ref, computed, onMounted, watch} from 'vue'
    import { useRouter } from 'vue-router'
    import BottomNavigation from '../components/BottomNavigation.vue'
    import AttendanceCard from '../components/AttendanceCard.vue'
    import SkeletonLoader from '../components/SkeletonLoader.vue'
    import { attendanceService, type Attendance } from '../services'
    import AttendanceCalendar from '../components/AttendanceCalendar.vue'
    import { useHaptics } from '../composables/useHaptics'
    import { usePullToRefresh } from '../composables/usePullToRefresh'

    const router = useRouter()
    const haptics = useHaptics()

    const attendanceHistory = ref<Attendance[]>([])
    const loading = ref(true)
    const currentDate = new Date()
    const selectedMonth = ref(currentDate.getMonth() + 1)
    const selectedYear = ref(currentDate.getFullYear())
    const viewMode = ref<'list' | 'calendar'>('list')   

    const months = [
        { value: 1, label: 'Januari' },
        { value: 2, label: 'Februari' },
        { value: 3, label: 'Maret' },
        { value: 4, label: 'April' },
        { value: 5, label: 'Mei' },
        { value: 6, label: 'Juni' },
        { value: 7, label: 'Juli' },
        { value: 8, label: 'Agustus' },
        { value: 9, label: 'September' },
        { value: 10, label: 'Oktober' },
        { value: 11, label: 'November' },
        { value: 12, label: 'Desember' },
    ]
    const years = computed(() => {
        const currentYear = new Date().getFullYear()
        return Array.from({ length: 3 }, (_, i) => currentYear - i)
    })

    const stats = computed(() => {
        const data = attendanceHistory.value
        const present = data.filter((a) => a.status === 'on_time').length
        const absent = data.filter(a => a.status === 'absent').length
        const late = data.filter(a => a.status === 'late').length
        return { present, late, absent, total: data.length }
    })

    const fetchAttendanceHistory = async () => {
        loading.value = true
        try {
            const res = await attendanceService.getHistory(1, selectedMonth.value, selectedYear.value)
            attendanceHistory.value = res.data
        } catch(error) {
            console.log('Error fetching attendance history:', error)
        } finally {
            loading.value = false
        }
    }

    const pullToRefreshReport = usePullToRefresh({
        onRefresh: fetchAttendanceHistory,
    })

    const goBack = () => {
        haptics.selection()
        router.push('/home')
    }

    onMounted(() => {
        fetchAttendanceHistory()
    })

    watch([selectedMonth, selectedYear], () => {
        fetchAttendanceHistory()
    })

</script>

<template>
    <div class="min-h-screen bg-gradient-to-b from-base-200 to-base-300 pb-safe-bottom">
        <div 
            ref="pullToRefreshReport.containerRef"
            class="relative"
            @touchstart="pullToRefreshReport.handleTouchStart"
            @touchmove="pullToRefreshReport.handleTouchMove"
            @touchend="pullToRefreshReport.handleTouchEnd"
        >
            <div 
                v-if="pullToRefreshReport.isPulling.value || pullToRefreshReport.isRefreshing.value"
                class="absolute top-0 left-0 right-0 z-10 flex justify-center items-center py-4"
                :style="{ transform: `translateY(${pullToRefreshReport.pullDistance.value}px)` }"
            >
                <div class="flex flex-col items-center">
                    <span class="loading loading-spinner text-primary"></span>
                    <span class="text-xs text-base-content/60 mt-2">Memuat...</span>
                </div>
            </div>

            <div class="bg-gradient-to-br from-primary to-primary/80 text-primary-content pt-12 px-4 pb-6 rounded-b-3xl shadow-lg">
                <div class="flex items-center gap-4 mb-4">
                    <button class="btn btn-ghost btn-circle btn-sm bg-white/10" @click="goBack" aria-label="Kembali">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h1 class="text-xl font-bold">Laporan Absensi</h1>
                </div>

                <div class="flex gap-2">
                    <select v-model="selectedMonth" class="select select-sm flex-1 bg-white/10 text-white border-0" aria-label="Pilih bulan">
                        <option v-for="month in months" :key="month.value" :value="month.value" class="text-base-content">
                            {{ month.label }}
                        </option>
                    </select>
                    <select v-model="selectedYear" class="select select-sm w-24 bg-white/10 text-white border-0" aria-label="Pilih tahun">
                        <option v-for="year in years" :key="year" :value="year" class="text-base-content">
                            {{ year }}
                        </option>
                    </select>
                </div>
            </div>

            <div class="p-4 -mt-2">
                <div class="grid grid-cols-3 gap-3">
                    <div class="card bg-gradient-to-br from-success/10 to-success/5 border border-success/20 shadow-sm" role="group" aria-label="Statistik hadir">
                        <div class="card-body p-4 items-center">
                            <span class="text-3xl font-bold text-success">{{ stats.present }}</span>
                            <span class="text-xs text-base-content/60 font-medium">Hadir</span>
                        </div>
                    </div>
                     <div class="card bg-gradient-to-br from-warning/10 to-warning/5 border border-warning/20 shadow-sm" role="group" aria-label="Statistik terlambat">
                        <div class="card-body p-4 items-center">
                            <span class="text-3xl font-bold text-warning">{{ stats.late }}</span>
                            <span class="text-xs text-base-content/60 font-medium">Terlambat</span>
                        </div>
                    </div>
                     <div class="card bg-gradient-to-br from-error/10 to-error/5 border border-error/20 shadow-sm" role="group" aria-label="Statistik tidak hadir">
                        <div class="card-body p-4 items-center">
                            <span class="text-3xl font-bold text-error">{{ stats.absent }}</span>
                            <span class="text-xs text-base-content/60 font-medium">Tidak Hadir</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="px-4 pb-4">
                <div class="card bg-base-100 shadow-xl border border-base-300/50">
                    <div class="card-body p-4">
                        <div class="flex items-center justify-between gap-3 mb-4">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 class="font-semibold text-base-content">Riwayat</h2>
                                    <div class="text-xs text-base-content/60" role="status" aria-live="polite">{{ attendanceHistory.length }} data</div>
                                </div>
                            </div>
                            <div class="join" role="group" aria-label="Pilih mode tampilan">
                                <button 
                                    class="btn btn-sm join-item"
                                    :class="viewMode === 'list' ? 'btn-primary' : 'btn-ghost'"
                                    @click="viewMode = 'list'"
                                    :aria-pressed="viewMode === 'list'"
                                    aria-label="Mode daftar"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                </button>
                                <button 
                                    class="btn btn-sm join-item"
                                    :class="viewMode === 'calendar' ? 'btn-primary' : 'btn-ghost'"
                                    @click="viewMode = 'calendar'"
                                    :aria-pressed="viewMode === 'calendar'"
                                    aria-label="Mode kalender"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                       
                        <div v-if="loading" class="py-2">
                            <SkeletonLoader type="card" :count="5" />
                        </div>

                        <div v-else-if="attendanceHistory.length === 0" class="text-center py-8">
                            <div class="w-20 h-20 bg-base-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-base-content/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                            </div>
                            <p class="text-sm text-base-content/60 font-medium">Tidak ada data absensi</p>
                            <p class="text-xs text-base-content/40 mt-1">Pilih bulan dan tahun lain</p>
                        </div>

                         <div v-else-if="viewMode == 'list'" class="space-y-3">
                            <AttendanceCard
                            v-for="attendance in attendanceHistory"
                            :key="attendance.id"
                            :attendance="attendance"
                            />
                        </div>
                        <div v-else class="overflow-hidden rounded-xl">
                            <AttendanceCalendar
                                :attendances="attendanceHistory"
                                :month="selectedMonth"
                                :year="selectedYear"
                            />
                        </div>
                        <div v-if="viewMode === 'calendar'" class="calendar-safe-space"></div>
                    </div>
                </div>
            </div>
        </div>


         <BottomNavigation />
    </div>
</template>

<style scoped>
    .pb-safe-bottom {
        padding-bottom: calc(4rem + env(safe-area-inset-bottom, 16px));
    }
    .calendar-safe-space {
        height: calc(1rem + env(safe-area-inset-bottom, 16px));
    }
</style>