import api from './api'

export async function getStudentOverview(period) {
  const { data } = await api.get('/student/overview', { params: { period } })
  return data
}

export async function getStudentTracking() {
  const { data } = await api.get('/student/tracking')
  return data
}

export async function getCertificates() {
  const { data } = await api.get('/my-certificates')
  return data
}

export async function getCertificate(courseId) {
  const { data } = await api.get(`/my-certificates/${courseId}`)
  return data
}

export async function getMyQuizzes() {
  const { data } = await api.get('/my-quizzes')
  return data
}

export async function submitQuiz(id, answers) {
  const { data } = await api.post(`/quizzes/${id}/attempts`, { answers })
  return data
}

export async function getMyAssignments() {
  const { data } = await api.get('/my-assignments')
  return data
}

export async function submitAssignment(id, fields, onUploadProgress) {
  const { data } = await api.post(`/assignments/${id}/submit`, fields, { onUploadProgress })
  return data
}

export async function getSubmissionAccess(id) {
  const { data } = await api.get(`/submissions/${id}/access`)
  return data
}
