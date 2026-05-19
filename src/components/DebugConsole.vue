<script setup lang="ts">
import { ref } from 'vue'
import { useDebugStore } from '../stores/debug'

const debugStore = useDebugStore()
const tapCount = ref(0)
const lastTapTime = ref(0)
const isVisible = ref(false)

const handleTap = () => {
    const now = Date.now()
    if (now - lastTapTime.value < 500) {
        tapCount.value++
    } else {
        tapCount.value = 1
    }
    lastTapTime.value = now

    if (tapCount.value >= 5) {
        debugStore.toggle()
        isVisible.value = debugStore.isEnabled
        tapCount.value = 0
    }
}

const formatTime = (date: Date) => {
    const h = date.getHours().toString().padStart(2, '0')
    const m = date.getMinutes().toString().padStart(2, '0')
    const s = date.getSeconds().toString().padStart(2, '0')
    const ms = date.getMilliseconds().toString().padStart(3, '0')
    return `${h}:${m}:${s}.${ms}`
}

const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
        GET: 'text-blue-500',
        POST: 'text-green-500',
        PUT: 'text-yellow-500',
        DELETE: 'text-red-500',
        PATCH: 'text-purple-500',
    }
    return colors[method] || 'text-gray-500'
}

const getStatusColor = (status?: number) => {
    if (!status) return 'text-red-500'
    if (status >= 200 && status < 300) return 'text-green-500'
    if (status >= 400 && status < 500) return 'text-yellow-500'
    return 'text-red-500'
}
</script>

<template>
    <div 
        class="fixed bottom-20 right-4 z-[9999]"
        @click="handleTap"
    >
        <div
            v-if="debugStore.isEnabled"
            class="bg-base-300 rounded-2xl shadow-2xl w-80 max-h-[60vh] overflow-hidden flex flex-col"
        >
            <div class="bg-base-300 px-4 py-2 flex items-center justify-between border-b border-base-content/10">
                <span class="text-sm font-bold">🔧 Debug Console</span>
                <div class="flex gap-2">
                    <button 
                        @click.stop="debugStore.clearLogs()"
                        class="btn btn-xs btn-ghost"
                    >
                        Clear
                    </button>
                    <button 
                        @click.stop="debugStore.toggle(); isVisible = false"
                        class="btn btn-xs btn-ghost"
                    >
                        ✕
                    </button>
                </div>
            </div>

            <div class="flex-1 overflow-y-auto p-2 space-y-2 text-xs">
                <div v-if="debugStore.logs.length === 0" class="text-center py-4 text-base-content/50">
                    No logs yet. Make a request to see debug info.
                </div>

                <div 
                    v-for="log in debugStore.logs" 
                    :key="log.id"
                    class="bg-base-100 rounded-lg p-2 space-y-1"
                >
                    <div class="flex items-center gap-2">
                        <span 
                            class="font-bold"
                            :class="getMethodColor(log.method)"
                        >
                            {{ log.method }}
                        </span>
                        <span class="flex-1 truncate text-base-content/70">
                            {{ log.url }}
                        </span>
                    </div>

                    <div class="flex items-center gap-2 text-base-content/60">
                        <span>{{ formatTime(log.timestamp) }}</span>
                        <span>•</span>
                        <span :class="getStatusColor(log.status)">
                            {{ log.status || 'ERR' }} {{ log.statusText || '' }}
                        </span>
                        <span>•</span>
                        <span>{{ log.duration }}ms</span>
                    </div>

                    <div v-if="log.requestBody" class="text-yellow-500/70 mt-1">
                        <div class="font-semibold">Request:</div>
                        <pre class="whitespace-pre-wrap">{{ JSON.stringify(log.requestBody, null, 2) }}</pre>
                    </div>

                    <div v-if="log.response" class="text-green-500/70 mt-1">
                        <div class="font-semibold">Response:</div>
                        <pre class="whitespace-pre-wrap">{{ JSON.stringify(log.response, null, 2) }}</pre>
                    </div>

                    <div v-if="log.error" class="text-red-500/70 mt-1">
                        <div class="font-semibold">Error:</div>
                        <pre class="whitespace-pre-wrap">{{ log.error }}</pre>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>