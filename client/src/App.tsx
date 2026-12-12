import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './App.css'
import Home from './pages/Home';
import { MasterlistPage } from './pages/Masterlist';

function App() {

  return (
    <Router>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/masterlist' element={<MasterlistPage />} />
      </Routes>
    </Router>
  )

}

export default App
