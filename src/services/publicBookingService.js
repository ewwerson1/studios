import api from './api.js'

const publicBookingService = {
  async getBootstrap() {
    const { data } = await api.get('/public/booking/bootstrap')
    return data
  },
  async getCalendar(params) {
    const { data } = await api.get('/public/booking/calendar', { params })
    return data
  },
  async getSlots(params) {
    const { data } = await api.get('/public/booking/slots', { params })
    return data
  },
  async create(payload) {
    const { data } = await api.post('/public/booking', payload)
    return data
  },
}

export default publicBookingService
