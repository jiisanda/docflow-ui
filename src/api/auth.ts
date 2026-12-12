import api from './client'

export interface LoginPayload { username: string; password: string }
export interface RegisterPayload { username: string; email: string; password: string }

// Server rule (app/schemas/auth/bands.py); checked here too so the form can say so before submitting.
export const PASSWORD_MIN = 5
export const PASSWORD_MAX = 14

export const login = async (data: LoginPayload) => {
  const form = new URLSearchParams()
  form.append('username', data.username)
  form.append('password', data.password)
  const res = await api.post('/u/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return res.data as { access_token: string }
}

export const register = async (data: RegisterPayload) => {
  const res = await api.post('/u/signup', data)
  return res.data
}

export const changePassword = async (currentPassword: string, newPassword: string) => {
  await api.post('/u/password/change', { current_password: currentPassword, new_password: newPassword })
}

export const requestPasswordReset = async (email: string) => {
  await api.post('/u/password/forgot', { email })
}

export const resetPassword = async (token: string, newPassword: string) => {
  await api.post('/u/password/reset', { token, new_password: newPassword })
}
