import { useEffect, useState } from 'react'
import { NavLink } from "react-router-dom";
import { menu } from "../constants/menu";
import { getPercakapanList } from "../services/chatbotService";
import './Sidebar.css'

const JEDA_REFRESH_MS = 3000

function Sidebar() {
    const [jumlahPerluDibalas, setJumlahPerluDibalas] = useState(0)

    useEffect(() => {
        let aktif = true
        let sedangMuat = false

        async function muatJumlahPerluDibalas() {
            if (sedangMuat) return
            sedangMuat = true

            try {
                const percakapan = await getPercakapanList()
                if (aktif) {
                    setJumlahPerluDibalas(percakapan.filter((item) =>
                        item.handover && item.pesan_terakhir?.pengirim === 'pelanggan'
                    ).length)
                }
            } catch (error) {
                console.error('Gagal memuat jumlah chat yang perlu dibalas.', error)
            } finally {
                sedangMuat = false
            }
        }

        muatJumlahPerluDibalas()
        const timer = window.setInterval(() => {
            if (!document.hidden) muatJumlahPerluDibalas()
        }, JEDA_REFRESH_MS)

        return () => {
            aktif = false
            window.clearInterval(timer)
        }
    }, [])

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                Clover Vet
                <span>Admin Dashboard</span>
            </div>

            <nav className="sidebar-menu">
                {menu.map(({ to, label, icon: Icon }) => (  
                    <NavLink key={to} to={to} className="sidebar-link">
                        <Icon />
                        <span>{label}</span>
                        {to === '/chatbot' && jumlahPerluDibalas > 0 && (
                            <span
                                className="sidebar-badge"
                                aria-label={`${jumlahPerluDibalas} percakapan perlu dibalas`}
                                title={`${jumlahPerluDibalas} percakapan perlu dibalas`}
                            >
                                {jumlahPerluDibalas}
                            </span>
                        )}
                    </NavLink>
                ))}
            </nav>
        </aside>
    )
}

export default Sidebar