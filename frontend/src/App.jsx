import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import VideoToListing from './pages/VideoToListing'
import VirtualStaging from './pages/VirtualStaging'
import LayoutScanner from './pages/LayoutScanner'
import Navbar from './components/Navbar'

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-900">
        <Navbar />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/video-to-listing" element={<VideoToListing />} />
          <Route path="/staging" element={<VirtualStaging />} />
          <Route path="/scanner" element={<LayoutScanner />} />
        </Routes>
      </div>
    </Router>
  )
}
