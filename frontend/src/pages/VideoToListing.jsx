import { useState } from 'react'
import { Upload, Loader2, Copy, Check } from 'lucide-react'

export default function VideoToListing() {
  const [video, setVideo] = useState(null)
  const [videoPreview, setVideoPreview] = useState(null)
  const [form, setForm] = useState({
    address: '',
    price: '',
    pet_policy: 'No pets',
    lease_term: '12 months',
    utilities: 'Tenant pays all utilities',
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(null)

  const handleVideoChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setVideo(file)
      setVideoPreview(URL.createObjectURL(file))
      setResult(null)
      setError(null)
    }
  }

  const handleSubmit = async () => {
    if (!video) return
    setLoading(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('video', video)
      fd.append('address', form.address)
      fd.append('price', form.price)
      fd.append('pet_policy', form.pet_policy)
      fd.append('lease_term', form.lease_term)
      fd.append('utilities', form.utilities)

      const res = await fetch('/api/video-to-listing', { method: 'POST', body: fd })
      if (!res.ok) throw new Error(`Server error: ${res.status}`)
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const copyListing = () => {
    if (!result) return
    const text = `${result.headline}\n\n${result.description}\n\n${Object.entries(result.details || {}).map(([k, v]) => `${k}: ${v}`).join('\n')}`
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-amber-400 mb-2">Video to Listing</h1>
      <p className="text-slate-400 mb-8">Upload a walkthrough video and get a professional rental listing in seconds.</p>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Left: Upload + Form */}
        <div className="space-y-6">
          {/* Video Upload */}
          <div>
            <label className="block text-sm text-slate-300 mb-2 font-medium">Walkthrough Video</label>
            <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-600 rounded-xl hover:border-amber-500 transition cursor-pointer bg-slate-800/50">
              {videoPreview ? (
                <video src={videoPreview} className="h-full w-full object-cover rounded-xl" controls />
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Upload size={36} className="mb-2" />
                  <span>Drop video or click to upload</span>
                  <span className="text-xs mt-1">MP4, MOV, WebM — max 60 sec</span>
                </div>
              )}
              <input type="file" accept="video/*" onChange={handleVideoChange} className="hidden" />
            </label>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="123 Main St, San Jose, CA"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Monthly Rent</label>
                <input
                  type="text"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="$2,200"
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">Lease Term</label>
                <select
                  value={form.lease_term}
                  onChange={(e) => setForm({ ...form, lease_term: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option>Month-to-month</option>
                  <option>6 months</option>
                  <option>12 months</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Pet Policy</label>
              <select
                value={form.pet_policy}
                onChange={(e) => setForm({ ...form, pet_policy: e.target.value })}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-slate-100 focus:border-amber-500 focus:outline-none"
              >
                <option>No pets</option>
                <option>Cats only</option>
                <option>Dogs only (under 25 lbs)</option>
                <option>Dogs and cats allowed</option>
                <option>All pets welcome</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Utilities</label>
              <input
                type="text"
                value={form.utilities}
                onChange={(e) => setForm({ ...form, utilities: e.target.value })}
                placeholder="Water included, tenant pays electric/gas"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!video || loading}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Analyzing video... (this takes 15-30 sec)
              </>
            ) : (
              'Generate Listing'
            )}
          </button>
        </div>

        {/* Right: Output */}
        <div>
          {error && (
            <div className="bg-red-900/50 border border-red-700 rounded-xl p-4 text-red-300 mb-4">
              {error}
            </div>
          )}

          {result && (
            <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-amber-400">Generated Listing</h2>
                  <button onClick={copyListing} className="text-slate-400 hover:text-amber-400 transition flex items-center gap-1 text-sm">
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <h3 className="text-xl font-bold text-slate-100 mb-3">{result.headline}</h3>
                <p className="text-slate-300 leading-relaxed whitespace-pre-line mb-4">{result.description}</p>

                {result.details && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {Object.entries(result.details).map(([key, val]) => (
                      <div key={key} className="bg-slate-700/50 rounded-lg px-3 py-2">
                        <span className="text-xs text-slate-400 capitalize">{key.replace(/_/g, ' ')}</span>
                        <div className="text-slate-200 font-medium">{val}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Photos */}
              {result.photos && result.photos.length > 0 && (
                <div className="border-t border-slate-700 p-6">
                  <h3 className="text-sm font-medium text-slate-400 mb-3">Selected Photos ({result.photos.length})</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {result.photos.map((photo, i) => (
                      <img key={i} src={photo} alt={`Room ${i + 1}`} className="rounded-lg w-full h-24 object-cover" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!result && !error && (
            <div className="flex items-center justify-center h-full text-slate-500">
              <div className="text-center">
                <Video size={48} className="mx-auto mb-3 opacity-30" />
                <p>Upload a walkthrough video and fill in the details to generate your listing.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
