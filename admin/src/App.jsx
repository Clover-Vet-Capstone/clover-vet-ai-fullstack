import { Routes, Route, Navigate } from "react-router-dom";
import AdminLayout from './components/AdminLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Pasien from './pages/Pasien.jsx'
import Booking from './pages/Booking.jsx'
import RekamMedis from './pages/RekamMedis.jsx'
import Tagihan from './pages/Tagihan.jsx'
import TagihanForm from "./pages/TagihanForm.jsx";
import Chatbot from './pages/Chatbot.jsx'
import StatistikBooking from './pages/StatistikBooking.jsx'
import LaporanGaji from './pages/LaporanGaji.jsx'
import NotFound from './pages/NotFound.jsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<AdminLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/pasien" element={<Pasien />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/rekam-medis" element={<RekamMedis />} />
        <Route path="/tagihan" element={<Tagihan />} />
        <Route path="/tagihan/baru" element={<TagihanForm />} />
        <Route path="/chatbot" element={<Chatbot />} />
        <Route path="/statistik" element={<StatistikBooking />} />
        <Route path="/laporan-gaji" element={<LaporanGaji />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App