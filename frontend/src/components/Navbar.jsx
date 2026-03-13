import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function Navbar() {
  return (
    <nav className="bg-slate-800/80 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-amber-400 hover:text-amber-300 transition">
          <Home size={24} />
          NestAI
        </Link>
        <div className="flex gap-6 text-sm">
          <Link to="/video-to-listing" className="text-slate-300 hover:text-amber-400 transition">Video to Listing</Link>
          <Link to="/staging" className="text-slate-300 hover:text-amber-400 transition">Virtual Staging</Link>
          <Link to="/scanner" className="text-slate-300 hover:text-amber-400 transition">Layout Scanner</Link>
        </div>
      </div>
    </nav>
  )
}
