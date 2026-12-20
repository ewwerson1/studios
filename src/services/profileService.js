import api from './api.js'

export const profileService = {
  async getProfile() {
    const { data } = await api.get('/profile')
    return data
  },

  async updateProfile(profile) {
    const { data } = await api.put('/profile', profile)
    return data
  },

  async changePassword(passwordData) {
    const { data } = await api.patch('/profile/password', passwordData)
    return data
  },
}

export default profileService
