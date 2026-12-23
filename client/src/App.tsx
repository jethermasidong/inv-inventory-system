import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './App.css'
import Home from './pages/Home';
import { MasterlistPage } from './pages/Masterlist';
import { RequestLogsPage } from './pages/LogRequest';
import { DepartmentsPage } from './pages/Departments';
import { PurchaseManagementPage } from './pages/PurchaseManagement';
import { AccountingPage } from './pages/Accounting';
import { DashboardPage } from './pages/Dashboard';

function App() {

  return (
    <Router>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/dashboard' element={<DashboardPage />} />
        <Route path='/masterlist' element={<MasterlistPage />} />
        <Route path='/request-log' element={<RequestLogsPage />} />
        <Route path='/departments' element={<DepartmentsPage />} />
        <Route path='/purchase-management' element={<PurchaseManagementPage />} /> 
        <Route path='/accounting' element={<AccountingPage />} />
      </Routes>
    </Router>
  )

}

export default App
