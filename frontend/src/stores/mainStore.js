import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useMainStore = defineStore('main', () => {
  const students = ref([]);
  const courses = ref([]);

  async function readError(response) {
    const data = await response.json();
    return data.error || 'The request failed.';
  }

  async function loadStudents() {
    const response = await fetch('/api/students');
    if (!response.ok) throw new Error(await readError(response));
    students.value = await response.json();
  }

  async function loadCourses() {
    const response = await fetch('/api/courses');
    if (!response.ok) throw new Error(await readError(response));
    courses.value = await response.json();
  }

  return { students, courses, loadStudents, loadCourses };
});
