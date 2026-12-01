import { useEffect } from 'react'
import { getCustomerUrl } from '../services/mockAuth'

function Login() {
    useEffect(() => {
        window.location.replace(new URL('/login', getCustomerUrl()).toString())
    }, [])

    return (
        <p style={{ margin: '120px auto', textAlign: 'center' }}>Mengarahkan ke halaman login...</p>
    )
}

export default Login