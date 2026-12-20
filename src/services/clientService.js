import api from './api.js'

export const clientService = {
  async getAll(params = {}) {
    const { data } = await api.get('/clients', { params })
    return data
  },

  async getById(id) {
    const { data } = await api.get(`/clients/${encodeURIComponent(id)}`)
    return data
  },

  async create(client) {
    const { data } = await api.post('/clients', client)
    return data
  },

  async update(id, client) {
    const { data } = await api.put(`/clients/${encodeURIComponent(id)}`, client)
    return data
  },

  async delete(id) {
    const { data } = await api.delete(`/clients/${encodeURIComponent(id)}`)
    return data
  },
}

export default clientService
