import { useState } from 'react'
import { Upload, Loader2, ScanLine } from 'lucide-react'

export default function LayoutScanner() {
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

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
      const res = await fetch('/api/layout-scanner', { method: 'POST', body: fd })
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
      <h1 className="text-3xl font-bold text-violet-400 mb-2">Layout Scanner</h1>
      <p className="text-slate-400 mb-8">Upload a room photo to get estimated dimensions and a floor plan sketch.</p>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Left: Upload */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm text-slate-300 mb-2 font-medium">Room Photo</label>
            <label className="flex flex-col items-center justify-center w-full h-56 border-2 border-dashed border-slate-600 rounded-xl hover:border-violet-500 transition cursor-pointer bg-slate-800/50 overflow-hidden">
              {imagePreview ? (
                <img src={imagePreview} alt="Room" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Upload size={36} className="mb-2" />
                  <span>Drop image or click to upload</span>
                  <span className="text-xs mt-1">JPG, PNG — room interior photo</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!image || loading}
            className="w-full py-3 bg-violet-500 hover:bg-violet-400 text-white font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Scanning room... (10-20 sec)
              </>
            ) : (
              'Scan Layout'
            )}
          </button>
        </div>

        {/* Right: Results */}
        <div>
          {error && (
            <div className="bg-red-900/50 border border-red-700 rounded-xl p-4 text-red-300 mb-4">{error}</div>
          )}

          {result && (
            <div className="space-y-4">
              {/* Dimensions */}
              <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6">
                <h2 className="text-lg font-semibold text-violet-400 mb-4">Room Dimensions</h2>
                <div className="grid grid-cols-3 gap-3">
                  {result.dimensions && Object.entries(result.dimensions).map(([key, val]) => (
                    <div key={key} className="bg-slate-700/50 rounded-xl p-3 text-center">
                      <div className="text-2xl font-bold text-slate-100">{val}</div>
                      <div className="text-xs text-slate-400 mt-1 capitalize">{key.replace(/_/g, ' ')}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Features */}
              {result.features && result.features.length > 0 && (
                <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6">
                  <h2 className="text-lg font-semibold text-violet-400 mb-3">Detected Features</h2>
                  <div className="flex flex-wrap gap-2">
                    {result.features.map((f, i) => (
                      <span key={i} className="bg-violet-500/10 text-violet-300 border border-violet-500/30 rounded-full px-3 py-1 text-sm">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Floor Plan SVG */}
              {result.floor_plan_svg && (
                <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6">
                  <h2 className="text-lg font-semibold text-violet-400 mb-3">Floor Plan</h2>
                  <div
                    className="bg-white rounded-xl p-4 flex items-center justify-center"
                    dangerouslySetInnerHTML={{ __html: result.floor_plan_svg }}
                  />
                </div>
              )}
            </div>
          )}

          {!result && !error && (
            <div className="flex items-center justify-center h-full text-slate-500">
              <div className="text-center">
                <ScanLine size={48} className="mx-auto mb-3 opacity-30" />
                <p>Upload a room photo to scan its layout and estimate dimensions.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
