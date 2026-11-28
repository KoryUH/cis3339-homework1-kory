<script setup>
import { RouterLink, RouterView } from 'vue-router';
</script>

<template>
  <header class="topbar">
    <div class="brand">Student Management</div>
    <nav aria-label="Main navigation">
      <RouterLink to="/students">Students</RouterLink>
      <RouterLink to="/courses">Courses</RouterLink>
      <RouterLink to="/enrollments">Enrollments</RouterLink>
    </nav>
  </header>
  <main class="container">
    <RouterView />
  </main>
</template>
