import {
    FiHome, FiUsers, FiCalendar, FiFileText, 
    FiCreditCard, FiMessageCircle, FiBarChart2, FiDollarSign,
} from 'react-icons/fi'

export const menu = [
    { to: '/dashboard', label: 'Dashboard', icon: FiHome },
    { to: '/pasien', label: 'Pasien', icon: FiUsers },
    { to: '/booking', label: 'Booking', icon: FiCalendar },
    { to: '/rekam-medis', label: 'Rekam Medis', icon: FiFileText },
    { to: '/tagihan', label: 'Tagihan', icon: FiCreditCard },
    { to: '/chatbot', label: 'Chatbot', icon: FiMessageCircle },
    { to: '/statistik', label: 'Statistik', icon: FiBarChart2 },
    { to: '/laporan-gaji', label: 'Laporan Gaji', icon: FiDollarSign },
]