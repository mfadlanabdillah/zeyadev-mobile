<script setup lang="ts">
defineProps<{
  type?: 'card' | 'text' | 'avatar' | 'button' | 'list'
  count?: number
}>()
</script>

<template>
  <div class="space-y-4 animate-pulse">
    <template v-if="type === 'card' || !type">
      <div v-for="n in (count || 3)" :key="n" class="card bg-base-100 shadow border border-base-300/50">
        <div class="card-body p-5">
          <div class="flex items-center gap-4">
            <div class="w-14 h-14 rounded-2xl bg-base-200"></div>
            <div class="flex-1 space-y-2">
              <div class="h-4 bg-base-200 rounded w-3/4"></div>
              <div class="h-3 bg-base-200 rounded w-1/2"></div>
            </div>
            <div class="badge bg-base-200 h-6 w-16 rounded"></div>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="type === 'text'">
      <div v-for="n in (count || 5)" :key="n" class="space-y-2">
        <div class="h-4 bg-base-200 rounded w-full"></div>
        <div class="h-4 bg-base-200 rounded w-4/5"></div>
        <div class="h-4 bg-base-200 rounded w-3/5"></div>
      </div>
    </template>

    <template v-else-if="type === 'avatar'">
      <div class="flex items-center gap-4 p-4">
        <div class="w-16 h-16 rounded-full bg-base-200"></div>
        <div class="flex-1 space-y-2">
          <div class="h-4 bg-base-200 rounded w-1/3"></div>
          <div class="h-3 bg-base-200 rounded w-1/2"></div>
        </div>
      </div>
    </template>

    <template v-else-if="type === 'button'">
      <div class="h-12 bg-base-200 rounded-xl w-full"></div>
      <div class="h-12 bg-base-200 rounded-xl w-full"></div>
    </template>

    <template v-else-if="type === 'list'">
      <div v-for="n in (count || 5)" :key="n" class="flex items-center gap-3 py-3 border-b border-base-200">
        <div class="w-10 h-10 rounded-xl bg-base-200"></div>
        <div class="flex-1 space-y-1.5">
          <div class="h-3 bg-base-200 rounded w-2/3"></div>
          <div class="h-2 bg-base-200 rounded w-1/3"></div>
        </div>
      </div>
    </template>
  </div>
</template>