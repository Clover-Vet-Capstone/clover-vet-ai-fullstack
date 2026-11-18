import { useNavigate } from "react-router-dom";

function Login() {
    const navigate = useNavigate()

    return (
        <div style={{ maxWidth: 360, margin: '120px auto', textAlign: 'center' }}>
            <h1>Masuk Admin</h1>
            <p style={{ margin: '12px 0 24px' }}>Login Firebase Menyusul</p>
            <button className="btn-primary" onClick={() => navigate('/dashboard')}>
                Masuk
            </button>
        </div>
    )
}

export default Login