import { useEffect } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

export default function Lightbox({ images, currentIndex, onClose, onNavigate }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && images.length > 1) {
        onNavigate((currentIndex + 1) % images.length)
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onNavigate((currentIndex - 1 + images.length) % images.length)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentIndex, images.length, onClose, onNavigate])

  if (!images || images.length === 0) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* ปุ่มปิด */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-full bg-stone-900/80 border border-stone-700 text-stone-300 hover:text-amber-300 transition cursor-pointer z-10"
        title="ปิด (Esc)"
      >
        <X className="w-5 h-5" />
      </button>

      {/* ปุ่มก่อนหน้า */}
      {images.length > 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onNavigate((currentIndex - 1 + images.length) % images.length)
          }}
          className="absolute left-3 sm:left-6 p-2.5 rounded-full bg-stone-900/80 border border-stone-700 text-stone-300 hover:text-amber-300 transition cursor-pointer z-10"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {/* รูปภาพเต็มสัดส่วน */}
      <div
        className="max-w-5xl max-h-[88vh] flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={images[currentIndex]}
          alt=""
          className="max-w-full max-h-[82vh] object-contain rounded-lg border border-stone-800 shadow-2xl"
        />
        {images.length > 1 && (
          <span className="text-xs text-stone-400 bg-stone-900/80 px-3 py-1 rounded-full border border-stone-800">
            {currentIndex + 1} / {images.length}
          </span>
        )}
      </div>

      {/* ปุ่มถัดไป */}
      {images.length > 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onNavigate((currentIndex + 1) % images.length)
          }}
          className="absolute right-3 sm:right-6 p-2.5 rounded-full bg-stone-900/80 border border-stone-700 text-stone-300 hover:text-amber-300 transition cursor-pointer z-10"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  )
}