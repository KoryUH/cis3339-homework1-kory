<script setup>
import { onMounted, ref } from 'vue';
import { useMainStore } from '../stores/mainStore';
import StatusMessage from '../components/StatusMessage.vue';

const store = useMainStore();
const name = ref('');
const searchName = ref('');
const studentId = ref('');
const phone = ref('');
const zip = ref('');
const searchResults = ref([]);
const message = ref('');
const messageType = ref('info');
const loading = ref(false);

function showMessage(text, type = 'info') {
  message.value = text;
  messageType.value = type;
}

async function loadStudents() {
  loading.value = true;
  try {
    await store.loadStudents();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    loading.value = false;
  }
}

async function addStudent() {
  if (!name.value || !studentId.value || !phone.value || !zip.value) {
    showMessage('Please complete all student fields.', 'error');
    return;
  }
  loading.value = true;
  try {
    const response = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.value, studentId: studentId.value, phone: phone.value, zip: zip.value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    name.value = '';
    studentId.value = '';
    phone.value = '';
    zip.value = '';
    showMessage('Student added successfully.', 'success');
    await loadStudents();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    loading.value = false;
  }
}

async function searchStudents() {
  if (!searchName.value.trim()) {
    showMessage('Enter a name to search.', 'error');
    return;
  }
  loading.value = true;
  try {
    const response = await fetch('/api/students/search?name=' + encodeURIComponent(searchName.value));
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    searchResults.value = data;
    showMessage(data.length ? `${data.length} student(s) found.` : 'No students found.', data.length ? 'success' : 'info');
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    loading.value = false;
  }
}

async function deleteStudent(id) {
  if (!confirm('Delete this student?')) return;
  try {
    const response = await fetch('/api/students/' + id, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    showMessage('Student deleted successfully.', 'success');
    await loadStudents();
    if (searchName.value) await searchStudents();
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

onMounted(loadStudents);
</script>

<template>
  <h1>Students</h1>
  <StatusMessage :message="message" :type="messageType" />

  <section class="card">
    <h2>Add a Student</h2>
    <form @submit.prevent="addStudent" class="form-grid">
      <label>Name<input v-model="name" type="text" /></label>
      <label>Student ID<input v-model="studentId" type="text" /></label>
      <label>Phone<input v-model="phone" type="text" /></label>
      <label>ZIP Code<input v-model="zip" type="text" /></label>
      <button type="submit" :disabled="loading">Add Student</button>
    </form>
  </section>

  <section class="card">
    <h2>Search Students</h2>
    <form @submit.prevent="searchStudents" class="search-form">
      <label for="searchName">Name</label>
      <input id="searchName" v-model="searchName" type="text" />
      <button type="submit" :disabled="loading">Search</button>
    </form>
    <div v-if="loading" class="empty">Loading...</div>
    <div v-else-if="searchResults.length" class="table-wrap">
      <table>
        <thead><tr><th>Name</th><th>Student ID</th><th>Phone</th><th>ZIP</th><th>Action</th></tr></thead>
        <tbody>
          <tr v-for="student in searchResults" :key="student._id">
            <td>{{ student.name }}</td><td>{{ student.studentId }}</td><td>{{ student.phone }}</td><td>{{ student.zip }}</td>
            <td><button class="danger" type="button" @click="deleteStudent(student._id)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="card">
    <h2>All Students</h2>
    <p v-if="loading" class="empty">Loading...</p>
    <p v-else-if="store.students.length === 0" class="empty">No students have been added.</p>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th>Name</th><th>Student ID</th><th>Phone</th><th>ZIP</th><th>Action</th></tr></thead>
        <tbody>
          <tr v-for="student in store.students" :key="student._id">
            <td>{{ student.name }}</td><td>{{ student.studentId }}</td><td>{{ student.phone }}</td><td>{{ student.zip }}</td>
            <td><button class="danger" type="button" @click="deleteStudent(student._id)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
