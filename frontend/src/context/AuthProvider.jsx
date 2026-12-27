import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { clearChatHistory } from '../redux/actions/chatActions'
import AuthContext from './authContextValue'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
  || (import.meta.env.DEV ? 'http://localhost:3000' : '')
const apiUrl = configuredApiUrl.replace(/\/+$/, '')
const apiRoot = apiUrl.endsWith('/api') ? apiUrl : `${apiUrl}/api`
const AUTH_URL = `${apiRoot}/auth`
let sessionRequest

function getCurrentUser() {
  if (!sessionRequest) {
    sessionRequest = axios.get(`${AUTH_URL}/me`, { withCredentials: true })
    sessionRequest.then(
      () => { sessionRequest = null },
      () => { sessionRequest = null },
    )
  }
  return sessionRequest
}

export function AuthProvider({ children }) {
  const dispatch = useDispatch()
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCurrent = true

    async function restoreSession() {
      try {
        const response = await getCurrentUser()
        if (!response.data?.user?._id) {
          throw new Error('The authentication response did not include a user.')
        }
        if (isCurrent) setUser(response.data.user)
      } catch {
        if (!isCurrent) return

        setUser(null)
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    restoreSession()
    return () => {
      isCurrent = false
    }
  }, [])

  async function login(credentials) {
    const response = await axios.post(`${AUTH_URL}/login`, credentials, {
      withCredentials: true,
    })
    if (!response.data?.user?._id) {
      throw new Error('The login response did not include a user.')
    }
    setUser(response.data.user)
    return response.data.user
  }

  async function register(details) {
    const response = await axios.post(`${AUTH_URL}/register`, details, {
      withCredentials: true,
    })
    if (!response.data?.user?._id) {
      throw new Error('The registration response did not include a user.')
    }
    setUser(response.data.user)
    return response.data.user
  }

  async function loginWithGoogle(credential) {
    const response = await axios.post(`${AUTH_URL}/google`, { credential }, {
      withCredentials: true,
    })
    if (!response.data?.user?._id) {
      throw new Error('The Google login response did not include a user.')
    }
    setUser(response.data.user)
    return response.data.user
  }

  async function logout() {
    await axios.post(`${AUTH_URL}/logout`, {}, { withCredentials: true })
    dispatch(clearChatHistory())
    setUser(null)
  }

  const expireSession = useCallback(() => {
    setUser(null)
  }, [])

  const value = {
    user,
    isLoading,
    login,
    register,
    loginWithGoogle,
    logout,
    expireSession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
