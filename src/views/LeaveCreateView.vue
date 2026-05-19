<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router';
import { leaveService, type LeaveType } from '../services';
import { useHaptics } from '../composables/useHaptics';

const router = useRouter()
const haptics = useHaptics()
const MAX_ATTACHEMENT_SIZE_BYTES = 2 * 1024 * 1024 

const submitting = ref(false)
const error = ref<string | null>(null)
const attachmentFile = ref<File | null>(null)

const form = ref<{
    type: LeaveType,
    startDate: string,
    endDate: string,
    reason: string
}>({
    type: 'cuti_tahunan',
    startDate: '',
    endDate: '',
    reason: ''
})

const leaveTypes: Array<{ value: LeaveType; label: string; helper: string; icon: string}> = [
    {value: 'cuti_tahunan', label: 'Cuti Tahunan', helper: 'Untuk pengajuan cuti tahunan yang terencana', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'},
    {value: 'cuti_sakit', label: 'Cuti Sakit', helper: 'Bila tidak dapat bekerja karena kondisi kesehatan', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'}
]

const selectedTypeMeta = computed(() => {
    return leaveTypes.find((item) => item.value === form.value.type) ?? leaveTypes[0]!
})

const handleAttachmentChange = (event: Event) => {
    const target = event.target as HTMLInputElement
    const file = target.files?.[0] ?? null

    if (file && file.size > MAX_ATTACHEMENT_SIZE_BYTES) {
        attachmentFile.value = null
        error.value = 'Ukuran file terlalu besar. Maksimal 2 MB.'
        haptics.notification('warning')
        target.value = ''
        return
    }

    error.value = null
    attachmentFile.value = file
    haptics.selection()

}

const selectType = (value: LeaveType) => {
    haptics.selection()
    form.value.type = value
}

const submitLeaveRequest = async () => {
    error.value = null

    if (!form.value.startDate || !form.value.endDate || !form.value.reason) {
        error.value = 'Semua field harus diisi'
        haptics.notification('warning')
        return
    }

    if (attachmentFile.value && attachmentFile.value.size > MAX_ATTACHEMENT_SIZE_BYTES) {
        error.value = 'Ukuran file terlalu besar. Maksimal 2 MB.'
        return
    }

    haptics.impact()
    submitting.value = true

    try {
        const response = await leaveService.createLeaveRequest({
            type: form.value.type,
            start_date: form.value.startDate,
            end_date: form.value.endDate,
            reason: form.value.reason.trim(),
            attachment: attachmentFile.value,
        })
        haptics.notification('success')
        router.push({
            path: '/leave',
            query: {success: response.message}
        })
    } catch (err) {
        console.log(err)
        error.value = 'Gagal mengajukan cuti. Silakan coba lagi.'
        haptics.notification('error')
    } finally {
        submitting.value = false
    }
}

const goBack = () => {
    haptics.selection()
    router.push('/leave')
}
</script>

<template>
    <div class="min-h-screen bg-gradient-to-b from-base-200 to-base-300 pb-8">

        <div class="bg-gradient-to-br from-primary to-primary/80 text-primary-content pt-12 px-4 pb-8 rounded-b-3xl shadow-lg">
            <div class="flex items-center gap-4">
                <button class="btn btn-ghost btn-circle btn-sm bg-white/10" @click="goBack" aria-label="Kembali">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <div>
                    <h1 class="text-xl font-bold">Ajukan Cuti</h1>
                    <p class="text-sm opacity-80 mt-1">Isi form pengajuan cuti</p>
                </div>
            </div>
        </div>

         <div class="p-4 -mt-4">
            <div v-if="error" class="alert alert-error shadow-lg mb-4" role="alert">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{{error}}</span>
            </div>

            <div class="card bg-base-100 shadow-xl border border-base-300/50 overflow-hidden">
                <div class="overflow-hidden h-1 bg-gradient-to-r from-primary to-accent"></div>
                <div class="card-body p-6 space-y-6">
                    <div>
                        <label class="label">
                            <span class="label-text font-semibold text-base-content">Tipe Cuti</span>
                        </label>
                        <div class="grid grid-cols-2 gap-3">
                            <button 
                                v-for="type in leaveTypes"
                                :key="type.value"
                                type="button"
                                class="btn h-auto min-h-0 py-4 flex-col gap-2 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                :class="form.type === type.value ? 'btn-primary shadow-lg' : 'btn-ghost border border-base-300'"
                                :aria-pressed="form.type === type.value"
                                @click="selectType(type.value)"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="type.icon" />
                                </svg>
                                <span class="text-sm font-medium">{{ type.label }}</span>
                            </button>
                        </div>
                        <label class="label">
                            <span class="label-text text-xs text-base-content/60">{{ selectedTypeMeta.helper }}</span>
                        </label>
                    </div>

                    <div class="divider my-2"></div>

                    <div class="grid grid-cols-2 gap-4">
                        <div class="form-control">
                            <label for="startDate" class="label">
                                <span class="label-text font-semibold text-base-content">Tanggal Mulai</span>
                            </label>
                            <input 
                                id="startDate"
                                type="date" 
                                class="input input-bordered w-full bg-base-200/50 focus:bg-base-200" 
                                v-model="form.startDate"
                                required
                                aria-required="true"
                            >
                        </div>
                         <div class="form-control">
                            <label for="endDate" class="label">
                                <span class="label-text font-semibold text-base-content">Tanggal Selesai</span>
                            </label>
                            <input 
                                id="endDate"
                                type="date" 
                                class="input input-bordered w-full bg-base-200/50 focus:bg-base-200" 
                                v-model="form.endDate"
                                required
                                aria-required="true"
                            >
                        </div>
                    </div>

                    <div class="form-control">
                        <label for="reason" class="label">
                            <span class="label-text font-semibold text-base-content">Alasan</span>
                        </label>
                        <textarea 
                            id="reason"
                            v-model="form.reason" 
                            rows="4"
                            class="textarea textarea-bordered bg-base-200/50 focus:bg-base-200"
                            placeholder="Tulis alasan pengajuan cuti..."
                            required
                            aria-required="true"
                        >
                        </textarea>
                    </div>

                    <div class="form-control">
                        <label for="attachment" class="label">
                            <span class="label-text font-semibold text-base-content">Lampiran (opsional)</span>
                        </label>
                        <div class="border-2 border-dashed border-base-300 rounded-2xl p-4 text-center hover:border-primary/50 transition-colors">
                            <input 
                                id="attachment"
                                type="file" 
                                accept=".jpg, .jpeg, .png, .pdf"
                                class="file-input file-input-sm w-full max-w-xs mx-auto"
                                @change="handleAttachmentChange"
                            />
                            <p class="text-xs text-base-content/50 mt-3">Format: JPG, JPEG, PNG, PDF. Maksimal 2 MB</p>
                            <div v-if="attachmentFile" class="mt-3">
                                <span class="badge badge-success gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                                    </svg>
                                    {{ attachmentFile.name }}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button 
                        class="btn btn-primary btn-lg w-full shadow-lg shadow-primary/30 mt-4"
                        :disabled="submitting"
                        @click="submitLeaveRequest"
                        :aria-busy="submitting"
                    >
                        <span v-if="submitting" class="loading loading-spinner" aria-hidden="true"></span>
                        <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                        </svg>
                        {{ submitting ? 'Mengirim...' : 'Ajukan Cuti' }}
                    </button>
                </div>
            </div>
         </div>
    </div>
</template>