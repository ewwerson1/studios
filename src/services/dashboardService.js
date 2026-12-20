import api from './api.js'

export const dashboardService = {
  async getSummary(params = {}) {
    const { data } = await api.get('/dashboard', { params })
    return data
  },
}

export default dashboardService
