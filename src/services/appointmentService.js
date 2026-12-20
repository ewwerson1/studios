import api from './api.js'

export const appointmentService = {
  async getAll(params = {}) {
    const { data } = await api.get('/appointments', { params })
    return data
  },

  async getById(id) {
    const { data } = await api.get(`/appointments/${encodeURIComponent(id)}`)
    return data
  },

  async create(appointment) {
    const { data } = await api.post('/appointments', appointment)
    return data
  },

  async update(id, appointment) {
    const { data } = await api.put(`/appointments/${encodeURIComponent(id)}`, appointment)
    return data
  },

  async delete(id) {
    const { data } = await api.delete(`/appointments/${encodeURIComponent(id)}`)
    return data
  },
}

export default appointmentService
