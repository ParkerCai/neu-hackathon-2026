import { Link } from 'react-router-dom'
import { Video, Paintbrush, ScanLine } from 'lucide-react'

const features = [
  {
    title: 'Video to Listing',
    desc: 'Record a walkthrough, get a complete rental listing in seconds. Ready to post on Zillow, Craigslist, or Apartments.com.',
    icon: Video,
    to: '/video-to-listing',
    color: 'from-amber-500 to-orange-600',
  },
  {
    title: 'Virtual Staging',
    desc: 'Upload an empty room photo. Pick a style. AI fills it with furniture and decor so buyers can see the potential.',
    icon: Paintbrush,
    to: '/staging',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    title: 'Layout Scanner',
    desc: 'Snap a room photo and get estimated dimensions plus a floor plan sketch — no tape measure needed.',
    icon: ScanLine,
    to: '/scanner',
    color: 'from-violet-500 to-purple-600',
  },
]

export default function Landing() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold mb-4">
          <span className="text-amber-400">NestAI</span>
        </h1>
        <p className="text-2xl text-slate-300 mb-2">
          AI-powered housing tools for landlords & homeowners
        </p>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Walk through your property with your phone. Get a professional listing, staged photos, and floor plans — in seconds, not hours.
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-3 gap-8">
        {features.map((f) => (
          <Link
            key={f.to}
            to={f.to}
            className="group bg-slate-800 rounded-2xl p-8 border border-slate-700 hover:border-amber-500/50 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-500/10"
          >
            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-5`}>
              <f.icon size={28} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-slate-100 mb-3 group-hover:text-amber-400 transition">
              {f.title}
            </h2>
            <p className="text-slate-400 leading-relaxed">
              {f.desc}
            </p>
          </Link>
        ))}
      </div>

      {/* Bottom tagline */}
      <div className="text-center mt-16 text-slate-500">
        Built with GPT-4o Vision + DALL·E 3 — NEU Hackathon 2026
      </div>
    </div>
  )
}
