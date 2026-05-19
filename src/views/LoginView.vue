<script setup lang="ts">
    import {ref, computed} from 'vue'
    import {useRouter} from 'vue-router'
    import { useAuthStore } from '../stores/auth'
    import { useHaptics } from '../composables/useHaptics'

    const router = useRouter()
    const authStore = useAuthStore()
    const haptics = useHaptics()

    const email = ref('')
    const password = ref('')
    const showPassword = ref(false);
    const localError = ref<string | null>(null)
    const loading = ref(false)
    const showFullError = ref(false)

    const displayError = computed(() => {
        const err = localError.value || authStore.error
        if (!err) return null
        if (showFullError.value) return err
        return err.split('\n')[0]
    })

    const handleLogin = async () => {
        localError.value = null

        if (!email.value || !password.value) {
            localError.value = 'Email dan password harus diisi.'
            haptics.notification('warning')
            return
        }
        haptics.impact()
        loading.value = true
        const result = await authStore.login(email.value, password.value)

        if (result.success) {
            loading.value = false
            haptics.notification('success')
            router.push('/home')
        } else {
            loading.value = false   
            localError.value = result.message|| 'Gagal melakukan login. Silakan coba lagi.'
            haptics.notification('error')
        }
    }
    
    const togglePassword = () => {
        haptics.selection()
        showPassword.value = !showPassword.value
    }
    
    const toggleError = () => {
        haptics.selection()
        showFullError.value = !showFullError.value
    }
</script>

<template>
    <div class="min-h-screen bg-gradient-to-br from-primary/5 via-base-200 to-primary/10 flex items-center justify-center p-4">
        <div class="w-full max-w-md">
            <div class="text-center mb-10">
                <div class="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-primary/10 mb-4" role="img" aria-label="Logo FadlanPresensi">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <h1 class="text-3xl font-bold text-base-content">FadlanPresensi</h1>
                <p class="text-base-content/60 mt-2">Masuk untuk mengakses absensi</p>
            </div>

            <div class="card bg-base-100 shadow-xl shadow-primary/5 border border-base-300/50">
                <div class="card-body p-8">
                    <form @submit.prevent="handleLogin">
                        <div class="space-y-5">
                            <div class="form-control">
                                <label for="email" class="label">
                                    <span class="label-text font-medium">Email</span>
                                </label>
                                <div class="relative">
                                    <input
                                        id="email"
                                        v-model="email"
                                        type="email"
                                        placeholder="nama@email.com"
                                        class="input input-lg input-bordered w-full pl-12 bg-base-200/50 focus:bg-base-200 transition-colors"
                                        required
                                        autocomplete="email"
                                        aria-required="true"
                                    />
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </div>
                            </div>

                            <div class="form-control">
                                <label for="password" class="label">
                                    <span class="label-text font-medium">Password</span>
                                </label>
                                <div class="relative">
                                    <input
                                        id="password"
                                        v-model="password"
                                        :type="showPassword ? 'text' : 'password'"
                                        placeholder="Masukan password"
                                        class="input input-lg input-bordered w-full pl-12 pr-12 bg-base-200/50 focus:bg-base-200 transition-colors"
                                        required
                                        autocomplete="current-password"
                                        aria-required="true"
                                    />
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                    <button type="button" class="absolute right-4 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-primary transition-colors" @click="togglePassword" :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'">
                                        <svg v-if="!showPassword" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                        <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div v-if="displayError" class="alert alert-error mt-6 shadow-sm" role="alert">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div class="flex-1">
                                <pre v-if="showFullError" class="text-xs whitespace-pre-wrap break-all font-mono">{{ displayError }}</pre>
                                <span v-else>{{ displayError }}</span>
                            </div>
                            <button v-if="displayError.includes('\n')" type="button" class="btn btn-xs btn-ghost" @click="toggleError" :aria-expanded="showFullError">
                                {{ showFullError ? 'Sembunyikan' : 'Selengkapnya' }}
                            </button>
                        </div>
                      
                        <button type="submit" class="btn btn-primary btn-lg w-full mt-8 shadow-lg shadow-primary/30" :disabled="authStore.loading || loading" :aria-busy="authStore.loading || loading">
                            <span v-if="authStore.loading || loading" class="loading loading-spinner loading-sm" aria-hidden="true"></span>
                            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                            </svg>
                            {{ loading ? 'Memproses...' : 'Masuk' }}
                        </button>
                    </form>
                </div>
            </div>
            
            <p class="text-center text-xs text-base-content/40 mt-8">FadlanPresensi v1.0.0</p>
        </div>
    </div>
</template>