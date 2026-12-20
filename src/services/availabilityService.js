import api from './api.js'

const availabilityService = {
  async get() {
    const { data } = await api.get('/availability')
    return data
  },
  async update(settings) {
    const { data } = await api.put('/availability', settings)
    return data
  },
}

export default availabilityService
