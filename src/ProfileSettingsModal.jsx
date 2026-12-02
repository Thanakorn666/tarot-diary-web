import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { TIERS, MAJOR_ARCANA } from './constants'
import { X, Camera, User, Sparkles, Lock, Check } from 'lucide-react'

export default function ProfileSettingsModal({ profile, onClose, onProfileUpdated }) {
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(profile?.avatar_url || '')
  const [tarotCard, setTarotCard] = useState(profile?.tarot_card || '')
  const [takenByOthers, setTakenByOthers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const tierInfo = TIERS[profile?.tier] || TIERS.common
  const canChooseTarot = profile?.tier === 'legendary' || profile?.tier === 'mythic'

  useEffect(() => {
    if (canChooseTarot) fetchTakenCards()
  }, [canChooseTarot])

  async function fetchTakenCards() {
    const { data } = await supabase.rpc('get_taken_tarot_cards')
    if (data) {
      const others = data
        .filter((row) => row.owner_id !== profile.id)
        .map((row) => row.tarot_card)
      setTakenByOthers(others)
    }
  }

  function handleSelectAvatar(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 3 * 1024 * 1024) {
      setError('กรุณาเลือกรูปภาพขนาดไม่เกิน 3 MB')
      return
    }
    setError('')
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!fullName.trim()) {
      setError('กรุณากรอกชื่อที่แสดง')
      return
    }

    setLoading(true)
    setError('')

    try {
      let finalAvatarUrl = profile.avatar_url || null

      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop() || 'jpg'
        const filePath = `avatars/${profile.id}/${Date.now()}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from('media')
          .upload(filePath, avatarFile, { upsert: true })

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage.from('media').getPublicUrl(filePath)
        finalAvatarUrl = urlData.publicUrl
      }

      const updates = {
        full_name: fullName.trim(),
        avatar_url: finalAvatarUrl,
      }

      if (canChooseTarot) {
        updates.tarot_card = tarotCard || null
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile.id)

      if (updateError) throw updateError

      onProfileUpdated()
      onClose()
    } catch (err) {
      setError(err.message || 'บันทึกข้อมูลไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#14121b] border border-amber-500/40 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800 bg-[#1a1724]">
          <div className="flex items-center gap-2 text-amber-300">
            <User className="w-5 h-5" />
            <h2 className="font-serif-occ text-lg font-bold tracking-wide">
              แก้ไขข้อมูลประจำตัว
            </h2>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/50 text-red-200 text-xs">
              {error}
            </div>
          )}

          {/* อัปโหลดรูปโปรไฟล์ */}
          <div className="flex flex-col items-center gap-3">
            <label className="relative group cursor-pointer">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-full object-cover border-2 border-amber-500/50 shadow-lg"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-stone-800 border-2 border-stone-700 flex items-center justify-center text-stone-400">
                  <User className="w-10 h-10" />
                </div>
              )}
              <div className="absolute inset-0 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <Camera className="w-6 h-6 text-amber-300" />
              </div>
              <span className="absolute bottom-0 right-0 p-1.5 rounded-full bg-amber-600 text-stone-950 border-2 border-[#14121b]">
                <Camera className="w-3.5 h-3.5" />
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleSelectAvatar}
              />
            </label>
            <div className="text-center space-y-1">
              <span className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border ${tierInfo.badge}`}>
                {tierInfo.label} • {tierInfo.thai}
              </span>
              <p className="text-[11px] text-stone-500">คลิกที่รูปเพื่อเปลี่ยนภาพโปรไฟล์ (ไม่เกิน 3 MB)</p>
            </div>
          </div>

          {/* ชื่อที่แสดง */}
          <div>
            <label className="block text-xs text-stone-400 mb-1.5">ชื่อที่แสดงในบันทึก</label>
            <input
              type="text"
              required
              maxLength={50}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="กรอกชื่อที่ต้องการแสดง..."
              className="w-full bg-[#0e0c14] border border-stone-700 focus:border-amber-500/60 focus:outline-none rounded-lg px-3.5 py-2.5 text-sm text-stone-100"
            />
          </div>

          {/* ตำแหน่งไพ่ทาโรต์ */}
          <div className="pt-2 border-t border-stone-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                ตำแหน่งไพ่ทาโรต์ประจำตัว
              </label>
              {canChooseTarot && tarotCard && (
                <button
                  type="button"
                  onClick={() => setTarotCard('')}
                  className="text-[11px] text-stone-400 hover:text-red-300 cursor-pointer"
                >
                  สละตำแหน่งไพ่
                </button>
              )}
            </div>

            {canChooseTarot ? (
              <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {MAJOR_ARCANA.map((card) => {
                  const isTaken = takenByOthers.includes(card)
                  const isSelected = tarotCard === card
                  return (
                    <button
                      key={card}
                      type="button"
                      disabled={isTaken}
                      onClick={() => setTarotCard(card)}
                      className={`px-3 py-2 rounded-lg text-left text-xs border transition flex items-center justify-between gap-1 ${
                        isSelected
                          ? 'bg-amber-600/25 border-amber-400 text-amber-200 font-medium cursor-pointer'
                          : isTaken
                            ? 'bg-[#0c0a11] border-stone-800/60 text-stone-600 cursor-not-allowed'
                            : 'bg-[#0e0c14] border-stone-800 text-stone-300 hover:border-amber-500/50 hover:text-amber-200 cursor-pointer'
                      }`}
                    >
                      <span className="truncate font-serif-occ">{card}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      {isTaken && <span className="text-[10px] text-stone-600 shrink-0">ไม่ว่าง</span>}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-[#0e0c14] border border-stone-800 flex items-center gap-2.5 text-xs text-stone-400">
                <Lock className="w-4 h-4 text-amber-500/70 shrink-0" />
                <span>สิทธิ์เลือกตำแหน่งไพ่ทาโรต์จะปลดล็อกเมื่อได้รับระดับ <strong className="text-amber-300">Legendary</strong> ขึ้นไป</span>
              </div>
            )}
          </div>

          {/* ปุ่มบันทึก */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-stone-700 hover:bg-stone-800 text-stone-300 text-sm cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50"
            >
              {loading ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}