import { useState } from 'react'
import { clearAdminSession, loadAdminSession } from '../services/mockAuth'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
    const [user] = useState(loadAdminSession)

    function logout() {
        clearAdminSession()
    }

    return (
        <AuthContext.Provider value={{ user, logout }}>
            {children}
        </AuthContext.Provider>
    )
}
