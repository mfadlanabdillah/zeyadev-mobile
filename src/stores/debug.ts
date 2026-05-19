import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface HttpLog {
    id: string
    timestamp: Date
    method: string
    url: string
    status?: number
    statusText?: string
    requestBody?: any
    response?: any
    error?: string
    duration: number
}

const MAX_LOGS = 50

export const useDebugStore = defineStore('debug', () => {
    const logs = ref<HttpLog[]>([])
    const isEnabled = ref(false)

    const addLog = (log: Omit<HttpLog, 'id' | 'timestamp'>) => {
        if (!isEnabled.value) return
        const newLog: HttpLog = {
            ...log,
            id: crypto.randomUUID(),
            timestamp: new Date(),
        }
        logs.value.unshift(newLog)
        if (logs.value.length > MAX_LOGS) {
            logs.value = logs.value.slice(0, MAX_LOGS)
        }
        console.log('[HTTP DEBUG]', newLog)
    }

    const toggle = () => {
        isEnabled.value = !isEnabled.value
        if (!isEnabled.value) {
            clearLogs()
        }
    }

    const clearLogs = () => {
        logs.value = []
    }

    return {
        logs,
        isEnabled,
        addLog,
        toggle,
        clearLogs,
    }
})