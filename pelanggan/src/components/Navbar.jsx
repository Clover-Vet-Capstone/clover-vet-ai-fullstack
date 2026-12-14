import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "../assets/images/logo-clover.png";
import { FiMenu } from "react-icons/fi";
import './Navbar.css'

const menus = [
    { to: '/', label: 'Beranda' },
    { to: '/layanan', label: 'Layanan' },
    { to: '/fasilitas', label: 'Fasilitas' },
    { to: '/dokter', label: 'Dokter & Ulasan' },
]

function Navbar() {
    const [open, setOpen] = useState(false)

    return (
        <header className="navbar">
            <div className="container navbar-inner">
                <Link to="/" className="navbar-logo" onClick={() => setOpen(false)}>
                    <img src={logo} alt="" className="navbar-logo-icon" />
                    Clover Vet Pamulang
                </Link>

                <button
                className="navbar-toggle"
                onClick={() => setOpen(!open)}
                aria-label="Buka Menu"
                >
                    <FiMenu />
                </button>

                <nav className={`navbar-menu ${open ? 'open' : ''}`}>
                    {menus.map((menu) => (
                        <NavLink
                        key={menu.to}
                        to={menu.to}
                        end={menu.to === '/'}
                        onClick={() => setOpen(false)}
                        >
                            {menu.label}
                        </NavLink> 
                    ))}
                    <Link to="/login" className="navbar-login-link" onClick={() => setOpen(false)}>
                        Masuk Staf
                    </Link>
                </nav>
            </div>
        </header>
    )
}

export default Navbar