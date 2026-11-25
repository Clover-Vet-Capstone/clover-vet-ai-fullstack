import { NavLink } from "react-router-dom";
import { menu } from "../constants/menu";
import './Sidebar.css'

function Sidebar() {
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
                    </NavLink>
                ))}
            </nav>
        </aside>
    )
}

export default Sidebar