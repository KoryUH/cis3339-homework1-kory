<script setup>
import { onMounted, ref } from 'vue';
import { useMainStore } from '../stores/mainStore';
import StatusMessage from '../components/StatusMessage.vue';

const store = useMainStore();
const selectedStudent = ref('');
const selectedCourse = ref('');
const rosterCourse = ref('');
const roster = ref([]);
const message = ref('');
const messageType = ref('info');
const loading = ref(false);

function showMessage(text, type = 'info') {
  message.value = text;
  messageType.value = type;
}

async function loadData() {
  loading.value = true;
  try {
    await Promise.all([store.loadStudents(), store.loadCourses()]);
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    loading.value = false;
  }
}

async function enrollStudent() {
  if (!selectedStudent.value || !selectedCourse.value) {
    showMessage('Select both a student and a course.', 'error');
    return;
  }
  try {
    const response = await fetch('/api/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudent.value, courseId: selectedCourse.value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    showMessage('Enrollment added successfully.', 'success');
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

async function loadRoster() {
  if (!rosterCourse.value) {
    showMessage('Select a course to view its roster.', 'error');
    return;
  }
  try {
    const response = await fetch('/api/enrollments?courseId=' + encodeURIComponent(rosterCourse.value));
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    roster.value = data;
    showMessage(data.length ? `${data.length} student(s) enrolled.` : 'No students are enrolled in this course.', data.length ? 'success' : 'info');
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

onMounted(loadData);
</script>

<template>
  <h1>Enrollments</h1>
  <StatusMessage :message="message" :type="messageType" />
  <section class="card">
    <h2>Enroll a Student</h2>
    <p v-if="loading" class="empty">Loading selections...</p>
    <form v-else @submit.prevent="enrollStudent" class="form-grid">
      <label>Student
        <select v-model="selectedStudent">
          <option value="">Select a student</option>
          <option v-for="student in store.students" :key="student._id" :value="student._id">{{ student.name }} ({{ student.studentId }})</option>
        </select>
      </label>
      <label>Course
        <select v-model="selectedCourse">
          <option value="">Select a course</option>
          <option v-for="course in store.courses" :key="course._id" :value="course._id">{{ course.courseId }} - {{ course.name }}</option>
        </select>
      </label>
      <button type="submit">Enroll Student</button>
    </form>
  </section>

  <section class="card">
    <h2>Course Roster</h2>
    <form @submit.prevent="loadRoster" class="form-grid">
      <label>Course
        <select v-model="rosterCourse">
          <option value="">Select a course</option>
          <option v-for="course in store.courses" :key="course._id" :value="course._id">{{ course.courseId }} - {{ course.name }}</option>
        </select>
      </label>
      <button type="submit">View Roster</button>
    </form>
    <div v-if="roster.length" class="table-wrap">
      <table>
        <thead><tr><th>Name</th><th>Student ID</th><th>Phone</th><th>ZIP</th></tr></thead>
        <tbody>
          <tr v-for="student in roster" :key="student._id">
            <td>{{ student.name }}</td><td>{{ student.studentId }}</td><td>{{ student.phone }}</td><td>{{ student.zip }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
