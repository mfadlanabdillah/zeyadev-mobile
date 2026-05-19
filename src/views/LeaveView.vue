<script setup lang="ts">
import { onMounted, ref} from 'vue'
import { useRoute, useRouter } from 'vue-router';
import BottomNavigation from '../components/BottomNavigation.vue';
import SkeletonLoader from '../components/SkeletonLoader.vue';
import { leaveService, type LeaveRequestItem, type LeaveStatus, type LeaveType } from '../services';
import { useHaptics } from '../composables/useHaptics';
import { usePullToRefresh } from '../composables/usePullToRefresh';

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
})

const STATUS_META: Record<LeaveStatus, {label: string, className: string, bgClass: string}> = {
    pending: { label: 'Menunggu', className: 'badge-warning', bgClass: 'bg-warning/10 text-warning' },
    approved: { label: 'Disetujui', className: 'badge-success', bgClass: 'bg-success/10 text-success' },
    rejected: { label: 'Ditolak', className: 'badge-error', bgClass: 'bg-error/10 text-error' },
}

const TYPE_ACCENT_CLASS: Record<LeaveType, string> = {
    cuti_tahunan: 'bg-primary/10 text-primary',
    cuti_sakit: 'bg-error/10 text-error',
}

const route = useRoute();
const router = useRouter()
const haptics = useHaptics()

const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)
const leaveRequests = ref<LeaveRequestItem[]>([])
const previewAttachment = ref<{url: string; isPdf: boolean} | null>(null)

const fetchLeaveRequest = async () => {
    loading.value = true
    error.value = null

    try {
        const response = await leaveService.getLeaveRequests()
        leaveRequests.value = response.data
    } catch (err) {
        console.log('Fetch leave request error', err)
        error.value = 'Gagal memuat data cuti. Silakan coba lagi.'
    } finally {
        loading.value = false
    }
}

const pullToRefresh = usePullToRefresh({
    onRefresh: fetchLeaveRequest,
})

const deleteLeaveRequest = async (id: number) => {
    haptics.notification('warning')
    if (!confirm('Apakah Anda yakin ingin menghapus pengajuan cuti ini?')) {
        return
    }

    try {
        await leaveService.deleteLeaveRequest(id)
        await fetchLeaveRequest()
        success.value = 'Pengajuan cuti berhasil dihapus.'
        haptics.notification('success')
    } catch(err) {
        error.value = 'Gagal menghapus pengajuan cuti. Silakan coba lagi.'
        haptics.notification('error')
    }
}

const openCreatePage = () => {
    haptics.impact()
    router.push('/leave/create')
}

const clearSuccess = () => {
    success.value = null
    if (route.query.success) {
        router.replace({path: 'leave'})
    }
}

const formatDate = (value: string | null) => {
    if (!value) return '-'

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value

    return DATE_FORMATTER.format(date)
}

const formatRange = (item: LeaveRequestItem) => {
  if (item.start_date === item.end_date) return formatDate(item.start_date)
  return `${formatDate(item.start_date)} - ${formatDate(item.end_date)}`
}

const statusMeta = (status: LeaveStatus) => STATUS_META[status]
const typeAccentClass = (type: LeaveType) => TYPE_ACCENT_CLASS[type]

const isPdfAttachment = (url: string) => {
  const normalizedUrl = url.split('?')[0]?.toLowerCase() ?? ''
  return normalizedUrl.endsWith('.pdf')
}

const openAttachmentPreview = (url: string) => {
    haptics.selection()
    previewAttachment.value = {
        url,
        isPdf: isPdfAttachment(url),
    }
}

const closeAttachmentPreview = () => {
    previewAttachment.value = null
}



onMounted(() => {
    const successMessage = route.query.success

    if (typeof successMessage === 'string') {
        success.value = successMessage
    }
    fetchLeaveRequest()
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

            <div class="bg-gradient-to-br from-primary to-primary/80 text-primary-content pt-12 px-4 pb-6 rounded-b-3xl shadow-lg">
                <div class="flex items-center justify-between gap-3">
                    <div>
                        <h1 class="text-xl font-bold">Pengajuan Cuti</h1>
                        <p class="mt-1 text-sm opacity-80">Cuti Tahunan dan Cuti Sakit</p>
                    </div>
                    <button class="btn btn-sm bg-white text-primary border-0" @click="openCreatePage" aria-label="Ajukan cuti baru">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                        </svg>
                        Ajukan
                    </button>
                </div>
            </div>
            
            <div class="p-4 space-y-4">
                <div v-if="error" class="alert alert-error shadow-lg" role="alert">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>{{ error }}</span>
                </div>

                <div v-if="success" class="alert alert-success shadow-lg" role="alert">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span class="flex-1">{{ success }}</span>
                    <button class="btn btn-xs btn-ghost" @click="clearSuccess" aria-label="Tutup notifikasi">Tutup</button>
                </div>

                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        </div>
                        <div>
                            <h2 class="font-semibold text-base-content">Riwayat</h2>
                            <p class="text-xs text-base-content/60" role="status" aria-live="polite">{{ leaveRequests.length }} pengajuan</p>
                        </div>
                    </div>
                    <button class="btn btn-sm btn-ghost text-primary" @click="fetchLeaveRequest" aria-label="Segarkan daftar">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    </button>
                </div>

                 <div v-if="loading" class="py-2">
                    <SkeletonLoader type="card" :count="3" />
                </div>

                <div v-else-if="leaveRequests.length === 0" class="card bg-base-100 shadow-xl border border-base-300/50">
                    <div class="card-body items-center py-12 text-center">
                        <div class="w-20 h-20 bg-base-200 rounded-full flex items-center justify-center mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-base-content/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        </div>
                        <p class="font-semibold text-base-content">Belum ada pengajuan cuti</p>
                        <p class="text-sm text-base-content/60 mt-1">Ajukan cuti baru dengan menekan tombol di atas</p>
                        <button class="btn btn-primary btn-sm mt-4" @click="openCreatePage" aria-label="Ajukan cuti">Ajukan Cuti</button>
                    </div>
                </div>

                       <div v-else class="space-y-4">
               <div
                    v-for="item in leaveRequests"
                    :key="item.id"
                    class="card bg-base-100 shadow-xl border border-base-300/50 overflow-hidden"
                    >
                    <div class="h-1 bg-gradient-to-r from-primary to-accent"></div>
                    <div class="card-body p-5">
                        <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                            <div class="mb-3">
                                <span class="inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold" :class="typeAccentClass(item.type)">
                                {{ item.type_label }}
                                </span>
                            </div>
                            <p class="text-lg font-bold text-base-content">{{ item.type_label }}</p>
                            <p class="mt-1 text-sm text-base-content/60">{{ formatRange(item) }}</p>
                            <div class="flex items-center gap-2 mt-2">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-base-content/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span class="text-sm font-medium text-base-content/70">{{ item.total_days }} hari</span>
                            </div>
                        </div>
                        <span
                            class="inline-flex shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                            :class="statusMeta(item.status).className"
                            role="status"
                            :aria-label="`Status: ${statusMeta(item.status).label}`"
                        >
                            {{ statusMeta(item.status).label }}
                        </span>
                        </div>

                        <div class="mt-4 rounded-2xl bg-base-200/70 px-4 py-3">
                        <p class="text-xs font-medium uppercase tracking-wide text-base-content/50 mb-1">Alasan</p>
                        <p class="text-sm text-base-content/80">{{ item.reason }}</p>
                        </div>

                        <div class="mt-4 flex flex-wrap gap-2 text-xs">
                        <span class="inline-flex items-center rounded-2xl border border-base-300 bg-base-100 px-3 py-2 font-medium text-base-content/70 shadow-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 mr-1.5 text-base-content/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            {{ formatDate(item.created_at) }}
                        </span>
                        <span
                            v-if="item.reviewed_by_name"
                            class="inline-flex items-center rounded-2xl border border-base-300 bg-base-100 px-3 py-2 font-medium text-base-content/70 shadow-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 mr-1.5 text-base-content/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            {{ item.reviewed_by_name }}
                        </span>
                        </div>

                        <div v-if="item.review_notes" class="mt-4 rounded-2xl border border-base-300 bg-base-200 px-4 py-3">
                        <p class="text-xs font-medium uppercase tracking-wide text-base-content/50 mb-1">Catatan Review</p>
                        <p class="text-sm text-base-content/80">{{ item.review_notes }}</p>
                        </div>
                        
                        <div class="flex gap-2 mt-4 pt-4 border-t border-base-200">
                            <button
                                v-if="item.attachment_url"
                                type="button"
                                class="btn btn-sm btn-ghost text-primary"
                                @click="openAttachmentPreview(item.attachment_url)"
                                :aria-label="`Lihat lampiran untuk ${item.type_label}`"
                                >
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Lampiran
                            </button>
                            <button 
                                v-if="item.status === 'pending'"
                                type="button"
                                class="btn btn-sm btn-error btn-outline ml-auto"
                                @click="deleteLeaveRequest(item.id)"
                                :aria-label="`Hapus pengajuan ${item.type_label}`"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Hapus
                            </button>
                        </div>
                    </div>
                </div>
                </div>
            </div>
        </div>

        <div
            v-if="previewAttachment"
            class="fixed inset-0 z-[70] bg-black/70 p-4 backdrop-blur-sm"
            @click.self="closeAttachmentPreview"
            role="dialog"
            aria-modal="true"
            aria-labelledby="attachment-title"
            >
            <div class="mx-auto flex h-full w-full max-w-4xl items-center justify-center">
                <div class="flex h-[85vh] w-full flex-col overflow-hidden rounded-3xl bg-base-100 shadow-2xl">
                <div class="flex items-center justify-between border-b border-base-300 px-5 py-4">
                    <div>
                    <h3 id="attachment-title" class="font-semibold text-lg text-base-content">Lampiran</h3>
                    <p class="text-xs text-base-content/60">
                        {{ previewAttachment?.isPdf ? 'Preview PDF' : 'Preview gambar' }}
                    </p>
                    </div>
                    <div class="flex items-center gap-2">
                    <a
                        :href="previewAttachment?.url"
                        target="_blank"
                        rel="noreferrer"
                        class="btn btn-sm btn-primary"
                        :aria-label="previewAttachment?.isPdf ? 'Buka PDF' : 'Buka gambar'"
                    >
                        Buka
                    </a>
                    <button type="button" class="btn btn-sm btn-ghost btn-circle" @click="closeAttachmentPreview" aria-label="Tutup">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    </div>
                </div>

                <div class="flex-1 overflow-auto bg-base-200 p-4">
                    <div
                    v-if="previewAttachment?.isPdf"
                    class="mx-auto h-full overflow-auto rounded-2xl bg-base-100 shadow-sm"
                    >
                    <iframe
                        :src="previewAttachment?.url"
                        class="h-full w-full border-0"
                        :title="previewAttachment?.isPdf ? 'PDF Preview' : 'Image Preview'"
                    ></iframe>
                    </div>

                    <div v-else class="flex min-h-full items-center justify-center overflow-auto rounded-2xl bg-base-100 p-4 shadow-sm">
                    <img
                        :src="previewAttachment?.url"
                        :alt="`Lampiran leave`"
                        class="max-h-full max-w-full object-contain"
                    />
                    </div>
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
</style>