const SESSION_KEY = 'clover_vet_mock_session'

const DEMO_ACCOUNTS = [
    { id: 'K1', nama: 'drh. Indra Permana', email: 'superadmin@clovervet.id', password: 'Clover123!', role: 'super_admin', peran: 'dokter' },
    { id: 'K2', nama: 'drh. Syaiful Islam Tzar M. Yahya', email: 'dokter@clovervet.id', password: 'Clover123!', role: 'dokter', peran: 'dokter' },
    { id: 'K5', nama: 'Salsa Admin', email: 'admin@clovervet.id', password: 'Clover123!', role: 'admin', peran: 'admin' },
]

export async function handleLogin(email, password) {
    const account = DEMO_ACCOUNTS.find((item) =>
        item.email === email.trim().toLowerCase() && item.password === password
    )

    if (!account) {
        throw new Error('Email atau password tidak valid.')
    }

    const session = {
        id: account.id,
        nama: account.nama,
        email: account.email,
        role: account.role,
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    return session
}

export function clearCustomerSession() {
    localStorage.removeItem(SESSION_KEY)
}

export function getAdminUrl(session) {
    const adminUrl = import.meta.env.VITE_ADMIN_URL || `${window.location.protocol}//${window.location.hostname}:5174`
    const destination = new URL('/', adminUrl)
    destination.searchParams.set('mockUser', session.id)
    return destination.toString()
}
