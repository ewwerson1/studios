import api from './api.js'

export const transactionService = {
  async getAll(params = {}) {
    const { data } = await api.get('/transactions', { params })
    return data
  },

  async getById(id) {
    const { data } = await api.get(`/transactions/${encodeURIComponent(id)}`)
    return data
  },

  async create(transaction) {
    const { data } = await api.post('/transactions', transaction)
    return data
  },

  async update(id, transaction) {
    const { data } = await api.put(`/transactions/${encodeURIComponent(id)}`, transaction)
    return data
  },

  async delete(id) {
    const { data } = await api.delete(`/transactions/${encodeURIComponent(id)}`)
    return data
  },
}

export default transactionService
