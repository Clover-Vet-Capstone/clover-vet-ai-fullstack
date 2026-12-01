const SESSION_KEY = 'clover_vet_mock_session'

const DEMO_USERS = {
    K1: { id: 'K1', nama: 'drh. Indra Permana', email: 'superadmin@clovervet.id', role: 'super_admin', peran: 'dokter' },
    K2: { id: 'K2', nama: 'drh. Syaiful Islam Tzar M. Yahya', email: 'dokter@clovervet.id', role: 'dokter', peran: 'dokter' },
    K5: { id: 'K5', nama: 'Salsa Admin', email: 'admin@clovervet.id', role: 'admin', peran: 'admin' },
}

export const ROLE_ACCESS = {
    super_admin: ['*'],
    dokter: ['/dashboard', '/pasien', '/booking', '/rekam-medis', '/tagihan', '/chatbot', '/slip-gaji', '/layanan', '/karyawan'],
    admin: ['/dashboard', '/pasien', '/booking', '/tagihan', '/chatbot', '/slip-gaji', '/layanan'],
}

export function canAccessPath(role, path) {
    const allowed = ROLE_ACCESS[role]
    return Boolean(allowed && (allowed.includes('*') || allowed.includes(path)))
}

function isValidSession(session) {
    const demoUser = session && DEMO_USERS[session.id]
    return Boolean(demoUser && demoUser.role === session.role)
}

export function loadAdminSession() {
    const url = new URL(window.location.href)
    if (url.searchParams.has('mockUser')) {
        const user = DEMO_USERS[url.searchParams.get('mockUser')]
        window.history.replaceState(null, '', `${url.pathname}${url.hash}`)
        if (user) {
            localStorage.setItem(SESSION_KEY, JSON.stringify(user))
            return user
        }
        localStorage.removeItem(SESSION_KEY)
        return null
    }

    const stored = localStorage.getItem(SESSION_KEY)
    if (!stored) return null

    try {
        const session = JSON.parse(stored)
        if (isValidSession(session)) return session
    } catch (error) {
        console.error('Sesi mock tersimpan tidak dapat dibaca.', error)
    }
    localStorage.removeItem(SESSION_KEY)
    return null
}

export function getAdminSession() {
    const stored = localStorage.getItem(SESSION_KEY)
    if (!stored) return null
    try {
        const session = JSON.parse(stored)
        return isValidSession(session) ? session : null
    } catch (error) {
        console.error('Sesi mock tersimpan tidak dapat dibaca.', error)
        return null
    }
}

export function clearAdminSession() {
    localStorage.removeItem(SESSION_KEY)
}

export function getCustomerUrl() {
    return import.meta.env.VITE_CUSTOMER_URL || `${window.location.protocol}//${window.location.hostname}:5173`
}

export function getCustomerLogoutUrl() {
    const destination = new URL('/', getCustomerUrl())
    destination.searchParams.set('logout', '1')
    return destination.toString()
}
