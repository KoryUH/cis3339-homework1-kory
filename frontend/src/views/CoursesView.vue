<script setup>
import { onMounted, ref } from 'vue';
import { useMainStore } from '../stores/mainStore';
import StatusMessage from '../components/StatusMessage.vue';

const store = useMainStore();
const courseId = ref('');
const name = ref('');
const message = ref('');
const messageType = ref('info');
const loading = ref(false);

function showMessage(text, type = 'info') {
  message.value = text;
  messageType.value = type;
}

async function loadCourses() {
  loading.value = true;
  try {
    await store.loadCourses();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    loading.value = false;
  }
}

async function addCourse() {
  if (!courseId.value || !name.value) {
    showMessage('Please complete all course fields.', 'error');
    return;
  }
  try {
    const response = await fetch('/api/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId: courseId.value, name: name.value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    courseId.value = '';
    name.value = '';
    showMessage('Course added successfully.', 'success');
    await loadCourses();
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

async function deleteCourse(id) {
  if (!confirm('Delete this course and all of its enrollments?')) return;
  try {
    const response = await fetch('/api/courses/' + id, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    showMessage('Course deleted successfully.', 'success');
    await loadCourses();
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

onMounted(loadCourses);
</script>

<template>
  <h1>Courses</h1>
  <StatusMessage :message="message" :type="messageType" />
  <section class="card">
    <h2>Add a Course</h2>
    <form @submit.prevent="addCourse" class="form-grid">
      <label>Course ID<input v-model="courseId" type="text" /></label>
      <label>Course Name<input v-model="name" type="text" /></label>
      <button type="submit" :disabled="loading">Add Course</button>
    </form>
  </section>
  <section class="card">
    <h2>All Courses</h2>
    <p v-if="loading" class="empty">Loading...</p>
    <p v-else-if="store.courses.length === 0" class="empty">No courses have been added.</p>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th>Course ID</th><th>Course Name</th><th>Action</th></tr></thead>
        <tbody>
          <tr v-for="course in store.courses" :key="course._id">
            <td>{{ course.courseId }}</td><td>{{ course.name }}</td>
            <td><button class="danger" type="button" @click="deleteCourse(course._id)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
