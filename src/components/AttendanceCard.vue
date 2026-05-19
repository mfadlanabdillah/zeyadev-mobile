<script setup lang="ts">
    interface Attendance {
        id: number;
        attendance_date: string;
        check_in_time: string | null;
        check_out_time: string | null;
        status: string;
        is_late: boolean;
    }

    defineProps<{
        attendance: Attendance;
    }>();

    const formatDate = (dateString: string): string => {
        if (!dateString) return '--:--'

        try {
            const date = new Date(dateString)
            return date.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            })
        } catch {
            return dateString
        }
    }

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

    const getStatusLabel = (attendance: Attendance) => {
        if (attendance.status === 'late') return 'Terlambat'
        if (attendance.status === 'on_time') return 'Tepat Waktu'
        if (attendance.status === 'absent') return 'Tidak Hadir'
        return attendance.status
    }

    const getStatusClass = (attendance: Attendance) => {
        if (attendance.status === 'late') return 'badge-warning'
        if (attendance.status === 'on_time') return 'badge-success'
        if (attendance.status === 'absent') return 'badge-error'
        return 'badge-ghost'
    }

    const getStatusBgClass = (attendance: Attendance) => {
        if (attendance.status === 'late') return 'bg-warning/10 text-warning'
        if (attendance.status === 'on_time') return 'bg-success/10 text-success'
        if (attendance.status === 'absent') return 'bg-error/10 text-error'
        return 'bg-base-200 text-base-content/60'
    }

</script>

<template>
    <div class="flex items-center gap-4 p-4 rounded-2xl bg-base-100 border border-base-300/50 shadow-sm hover:shadow-md transition-shadow">
        <div class="w-14 h-14 rounded-2xl flex items-center justify-center" :class="getStatusBgClass(attendance)">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        </div>
        <div class="flex-1 min-w-0">
            <p class="font-semibold text-base-content text-sm">{{ formatDate(attendance.attendance_date) }}</p>
            <p class="text-xs text-base-content/60 mt-0.5">
                {{ formatTime(attendance.check_in_time) }} - {{ formatTime(attendance.check_out_time) }}
            </p>
        </div>
        <span class="badge badge-md font-medium" :class="getStatusClass(attendance)">
            {{ getStatusLabel(attendance) }}
        </span>
    </div>
</template>