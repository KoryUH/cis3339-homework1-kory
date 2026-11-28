<script setup>
defineProps({
  message: String,
  type: { type: String, default: 'info' }
});
</script>

<template>
  <p v-if="message" class="status" :class="type" role="status">{{ message }}</p>
</template>
