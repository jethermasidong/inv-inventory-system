import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './App.css'
import Home from './pages/Home';
import { MasterlistPage } from './pages/Masterlist';
import { RequestLogsPage } from './pages/LogRequest';
import { DepartmentsPage } from './pages/Departments';
import { PurchaseManagementPage } from './pages/PurchaseManagement';
import { AccountingPage } from './pages/Accounting';
import { DashboardPage } from './pages/Dashboard';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {

  return (
    <Router>
      <Routes>
        <Route path='/login' element={<Home />} />
        <Route path='/dashboard' element={ <ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path='/masterlist' element={ <ProtectedRoute><MasterlistPage /></ProtectedRoute>} />
        <Route path='/request-log' element={ <ProtectedRoute><RequestLogsPage /></ProtectedRoute>} />
        <Route path='/departments' element={ <ProtectedRoute><DepartmentsPage /></ProtectedRoute>} />
        <Route path='/purchase-management' element={ <ProtectedRoute><PurchaseManagementPage /></ProtectedRoute>} /> 
        <Route path='/accounting' element={ <ProtectedRoute><AccountingPage /></ProtectedRoute>} />
      </Routes>
    </Router>
  )

}

export default App
