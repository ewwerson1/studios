import api from './api.js'

const procedureService = {
  async getAll(params = {}) {
    const { data } = await api.get('/procedures', { params })
    return data
  },
  async getById(id) {
    const { data } = await api.get(`/procedures/${encodeURIComponent(id)}`)
    return data
  },
  async create(procedure) {
    const { data } = await api.post('/procedures', procedure)
    return data
  },
  async update(id, procedure) {
    const { data } = await api.put(`/procedures/${encodeURIComponent(id)}`, procedure)
    return data
  },
  async delete(id) {
    const { data } = await api.delete(`/procedures/${encodeURIComponent(id)}`)
    return data
  },
}

export default procedureService
