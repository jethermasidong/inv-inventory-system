import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './App.css'
import Home from './pages/Home';
import { MasterlistPage } from './pages/Masterlist';
import { RequestLogsPage } from './pages/LogRequest';
import { DepartmentsPage } from './pages/Departments';

function App() {

  return (
    <Router>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/masterlist' element={<MasterlistPage />} />
        <Route path='/request-log' element={<RequestLogsPage />} />
        <Route path='/departments' element={<DepartmentsPage />} />
      </Routes>
    </Router>
  )

}

export default App
