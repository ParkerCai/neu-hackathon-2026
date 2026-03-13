import { useState } from 'react'
import { Upload, Loader2, Paintbrush } from 'lucide-react'

const styles = [
  { id: 'modern', label: 'Modern', emoji: '🏢' },
  { id: 'minimalist', label: 'Minimalist', emoji: '⬜' },
  { id: 'cozy', label: 'Cozy', emoji: '🛋️' },
  { id: 'scandinavian', label: 'Scandinavian', emoji: '🌿' },
  { id: 'mid-century', label: 'Mid-Century', emoji: '🪑' },
]

export default function VirtualStaging() {
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [selectedStyle, setSelectedStyle] = useState('modern')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [sliderPos, setSliderPos] = useState(50)

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImage(file)
      setImagePreview(URL.createObjectURL(file))
      setResult(null)
      setError(null)
    }
  }

  const handleSubmit = async () => {
    if (!image) return
    setLoading(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('image', image)
      fd.append('style', selectedStyle)
      const res = await fetch('/api/virtual-staging', { method: 'POST', body: fd })
      if (!res.ok) throw new Error(`Server error: ${res.status}`)
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-emerald-400 mb-2">Virtual Staging</h1>
      <p className="text-slate-400 mb-8">Upload an empty room photo, pick a style, and AI fills it with furniture.</p>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Left: Upload + Style */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm text-slate-300 mb-2 font-medium">Room Photo</label>
            <label className="flex flex-col items-center justify-center w-full h-56 border-2 border-dashed border-slate-600 rounded-xl hover:border-emerald-500 transition cursor-pointer bg-slate-800/50 overflow-hidden">
              {imagePreview ? (
                <img src={imagePreview} alt="Room" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Upload size={36} className="mb-2" />
                  <span>Drop image or click to upload</span>
                  <span className="text-xs mt-1">JPG, PNG — empty room photo</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>

          {/* Style Picker */}
          <div>
            <label className="block text-sm text-slate-300 mb-2 font-medium">Staging Style</label>
            <div className="grid grid-cols-5 gap-2">
              {styles.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStyle(s.id)}
                  className={`flex flex-col items-center p-3 rounded-xl border transition text-sm ${
                    selectedStyle === s.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                      : 'border-slate-600 bg-slate-800/50 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  <span className="text-xl mb-1">{s.emoji}</span>
                  <span className="text-xs">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!image || loading}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Staging room... (15-30 sec)
              </>
            ) : (
              'Stage This Room'
            )}
          </button>
        </div>

        {/* Right: Before/After */}
        <div>
          {error && (
            <div className="bg-red-900/50 border border-red-700 rounded-xl p-4 text-red-300 mb-4">{error}</div>
          )}

          {result && (
            <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden">
              <div className="p-4">
                <h2 className="text-lg font-semibold text-emerald-400 mb-3">Before / After</h2>
                {/* Slider comparison */}
                <div className="relative w-full aspect-[4/3] overflow-hidden rounded-xl select-none">
                  {/* After (staged) — full background */}
                  <img src={result.staged} alt="Staged" className="absolute inset-0 w-full h-full object-cover" />
                  {/* Before (original) — clipped */}
                  <div className="absolute inset-0 overflow-hidden" style={{ width: `${sliderPos}%` }}>
                    <img src={result.original} alt="Original" className="w-full h-full object-cover" style={{ width: `${100 / (sliderPos / 100)}%`, maxWidth: 'none' }} />
                  </div>
                  {/* Slider line */}
                  <div className="absolute top-0 bottom-0" style={{ left: `${sliderPos}%` }}>
                    <div className="w-0.5 h-full bg-white/80"></div>
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-slate-900 text-xs font-bold">↔</span>
                    </div>
                  </div>
                  {/* Labels */}
                  <div className="absolute top-3 left-3 bg-black/60 text-white text-xs px-2 py-1 rounded">Before</div>
                  <div className="absolute top-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded">After</div>
                  {/* Invisible range input */}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                  />
                </div>
              </div>
            </div>
          )}

          {!result && !error && (
            <div className="flex items-center justify-center h-full text-slate-500">
              <div className="text-center">
                <Paintbrush size={48} className="mx-auto mb-3 opacity-30" />
                <p>Upload an empty room photo and pick a style to see it staged.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
