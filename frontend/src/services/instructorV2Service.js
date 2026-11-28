import api from './api'

export async function getQuizzes(courseId) {
  const { data } = await api.get('/quizzes', { params: { courseId } })
  return data
}

export async function createQuiz(courseId, quiz) {
  const { data } = await api.post(`/courses/${courseId}/quizzes`, quiz)
  return data
}

export async function updateQuiz(id, quiz) {
  const { data } = await api.put(`/quizzes/${id}`, quiz)
  return data
}

export async function deleteQuiz(id) {
  const { data } = await api.delete(`/quizzes/${id}`)
  return data
}

export async function getQuizAttempts(id) {
  const { data } = await api.get(`/quizzes/${id}/attempts`)
  return data
}

export async function getAssignments(courseId) {
  const { data } = await api.get('/assignments', { params: { courseId } })
  return data
}

export async function createAssignment(courseId, assignment) {
  const { data } = await api.post(`/courses/${courseId}/assignments`, assignment)
  return data
}

export async function updateAssignment(id, assignment) {
  const { data } = await api.put(`/assignments/${id}`, assignment)
  return data
}

export async function deleteAssignment(id) {
  const { data } = await api.delete(`/assignments/${id}`)
  return data
}

export async function getSubmissions(id) {
  const { data } = await api.get(`/assignments/${id}/submissions`)
  return data
}

export async function gradeSubmission(id, grade) {
  const { data } = await api.put(`/submissions/${id}/grade`, grade)
  return data
}

export async function getLibraryFolders() {
  const { data } = await api.get('/library/folders')
  return data
}

export async function createLibraryFolder(fields) {
  const { data } = await api.post('/library/folders', fields)
  return data
}

export async function updateLibraryFolder(id, fields) {
  const { data } = await api.put(`/library/folders/${id}`, fields)
  return data
}

export async function deleteLibraryFolder(id) {
  const { data } = await api.delete(`/library/folders/${id}`)
  return data
}

export async function uploadLibraryFile(fields, onUploadProgress) {
  const { data } = await api.post('/library/files', fields, { onUploadProgress })
  return data
}

export async function updateLibraryFile(id, fields) {
  const { data } = await api.patch(`/library/files/${id}`, fields)
  return data
}

export async function deleteLibraryFile(id) {
  const { data } = await api.delete(`/library/files/${id}`)
  return data
}

export async function getLibraryAccess(id) {
  const { data } = await api.get(`/library/files/${id}/access`)
  return data
}
