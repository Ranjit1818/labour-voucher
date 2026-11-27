import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import VouchersPage from './pages/VouchersPage'
import NewVoucherPage from './pages/NewVoucherPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<VouchersPage />} />
        <Route path="new" element={<NewVoucherPage />} />
      </Route>
    </Routes>
  )
}
