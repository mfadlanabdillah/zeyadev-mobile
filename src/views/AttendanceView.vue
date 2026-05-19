<script setup lang="ts">
    import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
    import { useRouter } from 'vue-router'
    import { Geolocation } from '@capacitor/geolocation'
    import { attendanceService, companyService, userService, type Attendance, type Company} from '../services'
    import LivenessDetection from '../components/LivenessDetection.vue'
    import MapPreview from '../components/MapPreview.vue'
    import { MockLocation } from '@dewakoding/capacitor-mock-location'
    import FakeGpsAlert from '../components/FakeGpsAlert.vue'
    import { compareFaceImages } from '../utils/faceRecognition'
    import SkeletonLoader from '../components/SkeletonLoader.vue'
    import CelebrationAnimation from '../components/CelebrationAnimation.vue'
    import { useHaptics } from '../composables/useHaptics'


    const router = useRouter()
    const haptics = useHaptics()

    const todayAttendance = ref<Attendance | null>(null)
    const loading = ref(false)
    const submitting = ref(false)
    const error = ref<string | null>(null)
    const success = ref<string | null>(null)
    const showCelebration = ref(false)

    const currentTime = ref(new Date())
    const photoBase64 = ref<string | null>(null)
    const location = ref<{ latitude: number; longitude: number } | null>(null)
    const company = ref<Company | null>(null)

    const branchValidation = computed(() => {
      const branch = company.value?.branch

      return {
        requireLiveness: branch?.require_liveness ?? true,
        requireGeolocation: branch?.require_geolocation ?? true,
        requireFaceRecognition: branch?.require_face_recognition ?? true,
      }
    })

    const requiresSelfie = computed(() => {
      return branchValidation.value.requireLiveness || branchValidation.value.requireFaceRecognition
    })


    const companyLocation = computed(() => {
      const branch = company.value?.branch
      const latitude = branch?.latitude ?? null
      const longitude = branch?.longitude ?? null
      const radius = branch?.radius ?? null

      if (latitude === null || longitude === null || radius === null) {
        return null
      }

      return {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radius: radius,
      }
    })


    const profilePhotoSource = ref<string | null>(null)
    const faceVerificationStatus = ref<'idle' | 'checking' | 'verified' | 'failed'>('idle')
    const faceVerificationError = ref<string | null>(null)
    const profilePhotoMissingMessage = 'Foto profil tidak ditemukan. Silakan unggah foto profil terlebih dahulu.'

    const showLivenessDetection = ref(false)
    const showFakeGpsAlert = ref(false)

    const timeInterval = setInterval(() => {
      currentTime.value = new Date()
    }, 1000)

    const formattedTime = computed(() => {
      const hours = currentTime.value.getHours().toString().padStart(2, '0')
      const minutes = currentTime.value.getMinutes().toString().padStart(2, '0')
      const seconds = currentTime.value.getSeconds().toString().padStart(2, '0')
      return `${hours}:${minutes}:${seconds}`
    })

    const formattedDate = computed(() => {
      return currentTime.value.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    })

    const hasCheckedIn = computed(() => !!todayAttendance.value?.check_in_time)

    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
      const R = 6371000
      const dLat = ((lat2 - lat1) * Math.PI) / 180
      const dLon = ((lon2 - lon1) * Math.PI) / 180
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
      return R * c
    }

    const isWithinRadius = computed(() => {
      if (!location.value || !company.value) return false

      const {latitude, longitude, radius} = companyLocation.value!

      const distance = calculateDistance(
        location.value.latitude,
        location.value.longitude,
        latitude,
        longitude
      )
      return distance <= radius
    })

    const canTakePhoto = computed(() => {
      if (!requiresSelfie.value) return false
      if (!branchValidation.value.requireGeolocation) return true
      return isWithinRadius.value && location.value !== null
    })

    const canSubmit = computed(() => {
      const locationRequirementMet = !branchValidation.value.requireGeolocation || location.value !== null
      const photoRequirementMet = !requiresSelfie.value || photoBase64.value !== null
      const faceRequirementMet = !branchValidation.value.requireFaceRecognition || faceVerificationStatus.value === 'verified'

      return (
        locationRequirementMet &&
        photoRequirementMet &&
        !submitting.value &&
        faceRequirementMet
      )

    })

    const fetchTodayAttendance = async () => {
      loading.value = true
      try {
        const res = await attendanceService.getToday()
        todayAttendance.value = res.data
      } catch (error) {
        console.log('Error fetching today attendance:', error)
      } finally {
        loading.value = false
      }
    }

    const fetchCompany = async () => {
      try {
        const res = await companyService.getCompany()
        company.value = res.data
      } catch (error) {
        console.log('Error fetching company data:', error)
      }
    }

    const fetchProfilePhoto = async () => {
      try {
        const res = await userService.getProfilePhoto()
        return profilePhotoSource.value = 
          res.data.profile_photo_base64 ||
          res.data.profile_photo_url ||
          null
      } catch(error) {
        console.log('Error fetching profile photo:', error)
      }
    }

    const resetFaceVerification = () => {
      faceVerificationStatus.value = 'idle'
      faceVerificationError.value = null
      error.value = null
      success.value = null
    }

    const verifyFaceMatch = async (selfieBase64: string) => {
      resetFaceVerification()
      faceVerificationStatus.value = 'checking'

      if (!profilePhotoSource.value) {
        faceVerificationStatus.value = 'failed'
        faceVerificationError.value = profilePhotoMissingMessage
        return
      }

      try {
        const result = await compareFaceImages(profilePhotoSource.value, selfieBase64)

        if (!result.match) {
          faceVerificationStatus.value = 'failed'
          faceVerificationError.value = 'Verifikasi wajah gagal. Wajah tidak sesuai dengan foto profil.'
          error.value = faceVerificationError.value
          haptics.notification('error')
          return
        }
        faceVerificationStatus.value = 'verified'
        if (error.value === profilePhotoMissingMessage) {
          error.value = null
        }
        success.value = 'Face verification successful'
        haptics.notification('success')
      } catch (errorMessage) {
        faceVerificationStatus.value = 'failed'
        faceVerificationError.value = 'Terjadi kesalahan saat verifikasi wajah. Silakan coba lagi.'
        error.value = faceVerificationError.value
        haptics.notification('error')
      }
    }

    const checkFakeGps = async (): Promise<boolean> => {
      try {
        const { isMock } = await MockLocation.checkMockLocation()

        if (isMock) {
          showFakeGpsAlert.value = true
          return true
        }
        return false
      } catch(error) {
        console.log('Error checking fake GPS:', error)
        return false
      }
    }

    const getCurrenctLocation = async () => {
      const isFakeGps = await checkFakeGps()
      if (isFakeGps) {
        location.value = null
        return
      }

      try {
       const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
       })
       location.value = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
       }
      } catch (error) {
        console.log('Error getting location:', error)
        location.value = null
      }
    }


    const openLivenessDetection = async () => {
      haptics.impact()
      error.value = null

      if (!requiresSelfie.value) {
        return;
      }
     
      if (branchValidation.value.requireGeolocation && !canTakePhoto.value) {
        error.value = 'Anda tidak dapat mengambil foto karena berada di luar radius presensi.'
        haptics.notification('warning')
        return
      }
      
      if (branchValidation.value.requireFaceRecognition && !profilePhotoSource.value) {
        faceVerificationStatus.value = 'failed'
        faceVerificationError.value = profilePhotoMissingMessage
        haptics.notification('warning')
        return
      }

      showLivenessDetection.value = true
    }

    const onLivenessSuccess = async (photo: string) => {
      photoBase64.value = photo
      showLivenessDetection.value = false
      haptics.notification('success')

      if (branchValidation.value.requireFaceRecognition) {
        await verifyFaceMatch(photo)
        return
      }
      resetFaceVerification()
    }

    const onLivenessCancel = () => {
      showLivenessDetection.value = false
      haptics.selection()
    }

    const handleCheckIn = async () => {
      if (!canSubmit.value) return

      haptics.impact()
      submitting.value = true
      error.value = null
      success.value = null

      try {
        const res = await attendanceService.checkIn({
          latitude: branchValidation.value.requireGeolocation ? location.value?.latitude : undefined,
          longitude: branchValidation.value.requireGeolocation ? location.value?.longitude : undefined,
          photo: requiresSelfie.value ? (photoBase64.value ?? undefined) : undefined,
        })
        success.value = res.message || 'Check-in berhasil!'
        todayAttendance.value = res.data
        photoBase64.value = null
        showCelebration.value = true
        haptics.notification('success')

        setTimeout(() => {
          router.push('/home')
        }, 2500)
      } catch (err) {
        console.log('Error during check-in:', err)
        error.value = 'Gagal melakukan check-in. Silakan coba lagi.'
        haptics.notification('error')
      } finally {
        submitting.value = false
      }
    }

    const handleCheckOut = async () => {
      if (!canSubmit.value) return

      haptics.impact()
      submitting.value = true
      error.value = null
      success.value = null

      try {
        const res = await attendanceService.checkOut({
          latitude: branchValidation.value.requireGeolocation ? location.value?.latitude : undefined,
          longitude: branchValidation.value.requireGeolocation ? location.value?.longitude : undefined,
          photo: requiresSelfie.value ? (photoBase64.value ?? undefined) : undefined,
        })
        success.value = res.message || 'Check-out berhasil!'
        todayAttendance.value = res.data
        photoBase64.value = null
        showCelebration.value = true
        haptics.notification('success')

        setTimeout(() => {
          router.push('/home')
        }, 2500)
      } catch (err) {
        console.log('Error during check-out:', err)
        error.value = 'Gagal melakukan check-out. Silakan coba lagi.'
        haptics.notification('error')
      } finally {
        submitting.value = false
      }
    }

    const goBack = () => {
        haptics.selection()
        router.push('/home')
    }

    const handleFakeGpsAlertClose = async() => {
      showFakeGpsAlert.value = false

      const isFakeGps = await checkFakeGps()
      if (!isFakeGps) {
        await getCurrenctLocation()
      }
    } 

    onMounted(async() => {
      fetchTodayAttendance()
      fetchCompany()
      fetchProfilePhoto()
      getCurrenctLocation()

    })

    onUnmounted(() => {
      clearInterval(timeInterval)
    })

    watch(location, () => {
      if (location.value && company.value) {
        const {latitude, longitude, radius} = companyLocation.value!
        const distance = calculateDistance(
          location.value.latitude,
          location.value.longitude,
          latitude,
          longitude
        )

        if (distance > radius) {
          error.value = 'Anda berada di luar radius presensi.'
        } else {
          error.value = null
        }
      }
    })
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-base-200 to-base-300">
    <div class="bg-gradient-to-br from-primary to-primary/80 text-primary-content pt-12 px-4 pb-8 rounded-b-3xl shadow-lg">
      <div class="flex items-center gap-4 mb-6">
        <button class="btn btn-ghost btn-circle btn-sm bg-white/10" @click="goBack" aria-label="Kembali">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 class="text-xl font-bold">{{ hasCheckedIn ? 'Check Out' : 'Check In' }}</h1>
      </div>

      <div class="text-center" role="timer" aria-label="Waktu saat ini">
        <p class="text-6xl font-bold tabular-nums" aria-live="polite">{{ formattedTime }}</p>
        <p class="text-sm opacity-80 mt-2">{{ formattedDate }}</p>
      </div>
    </div>

    <div class="p-4 -mt-4">
      <div v-if="loading" class="card bg-base-100 shadow-xl border border-base-300/50">
        <div class="card-body p-5">
          <SkeletonLoader type="card" :count="2" />
        </div>
      </div>

      <div v-else class="space-y-4">
        <div v-if="branchValidation.requireGeolocation" class="card bg-base-100 shadow-xl border border-base-300/50">
          <div class="card-body p-5">
            <div class="flex items-center gap-4" role="status" :aria-live="location ? 'polite' : 'assertive'">
              <div class="w-12 h-12 rounded-2xl flex items-center justify-center" :class="location ? 'bg-success/10' : 'bg-warning/10'" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" :class="location ? 'text-success' : 'text-warning'" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div class="flex-1">
                <p class="font-semibold">Lokasi</p>
                <p v-if="location" class="text-sm text-base-content/60">Lokasi berhasil terdeteksi</p>
                <p v-else class="text-sm text-base-content/60 animate-pulse">Mendapatkan lokasi...</p>
              </div>
              <div v-if="location" class="badge badge-success gap-1" role="status">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                Aktif
              </div>
              <div v-else class="badge badge-warning" role="status">Memuat...</div>
            </div>
            <div v-if="location" class="mt-4 rounded-2xl overflow-hidden">
              <MapPreview
                :company-latitude="companyLocation ? companyLocation.latitude : null"
                :company-longitude="companyLocation ? companyLocation.longitude : null"
                :company-radius="companyLocation ? companyLocation.radius : 200"
                :latitude="location.latitude"
                :longitude="location.longitude"
                :height="'180px'"
              />
            </div>
          </div>
        </div>

        <div v-if="requiresSelfie" class="card bg-base-100 shadow-xl border border-base-300/50">
          <div class="card-body p-5">
            <div class="flex items-center justify-between mb-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <span class="font-semibold">Foto Selfie</span>
              </div>
              <div v-if="photoBase64" class="badge badge-success gap-1" role="status">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                Terjadi
              </div>
              <div v-if="faceVerificationStatus === 'verified'" class="badge badge-success gap-1" role="status">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Wajah Terverifikasi
              </div>
            </div>

            <div v-if="photoBase64" class="relative aspect-4/3 rounded-2xl overflow-hidden bg-base-200">
              <img
                :src="`data:image/jpeg;base64,${photoBase64}`"
                alt="Selfie yang diambil"
                class="w-full h-full object-cover"
              />
              <button class="btn btn-circle btn-sm btn-error absolute top-3 right-3 shadow-lg" @click="photoBase64 = null" aria-label="Hapus foto">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <button 
              v-else 
              class="btn btn-outline btn-primary w-full h-32 border-2 border-dashed" 
              @click="openLivenessDetection"
              :class="{'btn-disabled': !canTakePhoto}"
              :disabled="!canTakePhoto"
              aria-label="Ambil foto selfie"
            >
              <div class="flex flex-col items-center gap-3">
                <div class="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div class="text-center">
                  <span class="font-medium">Ambil Foto</span>
                  <p class="text-xs text-base-content/60 mt-1">Wajib berada di dalam radius</p>
                </div>
              </div>
            </button>
            <div v-if="location && company && !isWithinRadius" class="alert alert-warning mt-4 shadow-sm" role="alert">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Anda berada di luar radius presensi.</span>
            </div>
          </div>
        </div>

        <div v-if="error" class="alert alert-error shadow-lg" role="alert">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{{ error }}</span>
        </div>

        <div v-if="success" class="alert alert-success shadow-lg" role="status" aria-live="polite">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{{ success }}</span>
        </div>

        <button
          v-if="!hasCheckedIn"
          class="btn btn-primary btn-lg w-full shadow-lg shadow-primary/30 mt-4"
          :disabled="!canSubmit || submitting"
          @click="handleCheckIn"
          :aria-label="submitting ? 'Memproses check-in...' : 'Check In Sekarang'"
        >
          <span v-if="submitting" class="loading loading-spinner" aria-hidden="true"></span>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
          </svg>
          {{ submitting ? 'Memproses...' : 'Check In Sekarang' }}
        </button>

        <button
          v-else
          class="btn btn-warning btn-lg w-full shadow-lg shadow-warning/30 mt-4"
          :disabled="!canSubmit || submitting"
          @click="handleCheckOut"
          :aria-label="submitting ? 'Memproses check-out...' : 'Check Out Sekarang'"
        >
          <span v-if="submitting" class="loading loading-spinner" aria-hidden="true"></span>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {{ submitting ? 'Memproses...' : 'Check Out Sekarang' }}
        </button>
      </div>
    </div>
    <LivenessDetection
      v-if="showLivenessDetection"
      :require-liveness="branchValidation.requireLiveness"
      @success="onLivenessSuccess"
      @cancel="onLivenessCancel"
    />
    <FakeGpsAlert
      v-if="showFakeGpsAlert"
      :show="showFakeGpsAlert"
      @close="handleFakeGpsAlertClose"
    />
    <CelebrationAnimation :active="showCelebration" type="celebration" @complete="showCelebration = false" />
  </div>
</template>