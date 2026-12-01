import { useState } from 'react'
import { Link } from 'react-router-dom'
import { handleLogin, getAdminUrl } from '../services/authService'
import './Login.css'

function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function submit(event) {
        event.preventDefault()
        setError('')
        setLoading(true)
        try {
            const session = await handleLogin(email, password)
            window.location.assign(getAdminUrl(session))
        } catch (loginError) {
            setError(loginError.message)
            setLoading(false)
        }
    }

    return (
        <main className="staff-login">
            <section className="staff-login-card">
                <Link to="/" className="staff-login-brand">Clover Vet Pamulang</Link>
                <h1>Masuk Staf</h1>
                <p className="staff-login-intro">Gunakan akun staf untuk membuka dashboard klinik.</p>
                <form onSubmit={submit}>
                    <label htmlFor="staff-email">Email</label>
                    <input
                        id="staff-email"
                        type="email"
                        autoComplete="username"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                    <label htmlFor="staff-password">Password</label>
                    <input
                        id="staff-password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                    />
                    {error && <p className="staff-login-error" role="alert">{error}</p>}
                    <button className="staff-login-submit" type="submit" disabled={loading}>
                        {loading ? 'Memeriksa...' : 'Login'}
                    </button>
                </form>
                <aside className="staff-login-demo">
                    <strong>Akun demo</strong>
                    <span>superadmin@clovervet.id</span>
                    <span>dokter@clovervet.id</span>
                    <span>admin@clovervet.id</span>
                    <small>Password untuk semua akun: <b>Clover123!</b></small>
                </aside>
                <Link to="/" className="staff-login-back">Kembali ke halaman utama</Link>
            </section>
        </main>
    )
}

export default Login
