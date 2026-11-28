import api from './api'

export async function getBrowse() {
  const { data } = await api.get('/browse')
  return data
}

export async function getContent(id) {
  const { data } = await api.get(`/courses/${id}/content`)
  return data
}

export async function getPreview(id) {
  const { data } = await api.get(`/lessons/${id}/preview`)
  return data
}

export async function setCourseStatus(id, status) {
  const { data } = await api.patch(`/courses/${id}/status`, { status })
  return data
}

export async function createSection(id, fields) {
  const { data } = await api.post(`/courses/${id}/sections`, fields)
  return data
}

export async function updateSection(id, fields) {
  const { data } = await api.put(`/sections/${id}`, fields)
  return data
}

export async function deleteSection(id) {
  const { data } = await api.delete(`/sections/${id}`)
  return data
}

export async function reorderSections(id, ids) {
  const { data } = await api.patch(`/courses/${id}/sections/reorder`, { ids })
  return data
}

export async function reorderLessons(id, ids) {
  const { data } = await api.patch(`/sections/${id}/lessons/reorder`, { ids })
  return data
}

export async function updateLesson(id, fields) {
  const { data } = await api.patch(`/lessons/${id}`, fields)
  return data
}

export async function getWishlist() {
  const { data } = await api.get('/wishlist')
  return data
}

export async function addWish(courseId) {
  const { data } = await api.post('/wishlist', { courseId })
  return data
}

export async function removeWish(courseId) {
  const { data } = await api.delete(`/wishlist/${courseId}`)
  return data
}

export async function getCart() {
  const { data } = await api.get('/cart')
  return data
}

export async function addCart(courseId) {
  const { data } = await api.post('/cart', { courseId })
  return data
}

export async function removeCart(courseId) {
  const { data } = await api.delete(`/cart/${courseId}`)
  return data
}

export async function checkout(courseIds) {
  const { data } = await api.post('/checkout', courseIds ? { courseIds } : {})
  return data
}

export async function getOrders() {
  const { data } = await api.get('/orders')
  return data
}

export async function getLibraryFiles(folderId) {
  const { data } = await api.get('/library/files', { params: { folderId } })
  return data
}
