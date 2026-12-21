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

  async requestRecoveryEmailCode(email) {
    const { data } = await api.post('/profile/recovery-email/request-code', { email })
    return data
  },

  async verifyRecoveryEmailCode(code) {
    const { data } = await api.post('/profile/recovery-email/verify-code', { code })
    return data
  },

  async cancelRecoveryEmailCode() {
    const { data } = await api.delete('/profile/recovery-email/pending')
    return data
  },
}

export default profileService
