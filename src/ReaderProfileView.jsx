import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { TIERS } from './constants'
import DailyDivination from './DailyDivination'
import { User, Pencil, Crown, LogOut, LogIn, Snowflake, Sparkles, Users } from 'lucide-react'

export default function ReaderProfileView({
  session,
  profile,
  onLogin,
  onLogout,
  onOpenProfileSettings,
  onOpenAdmin,
  effectsEnabled,
  onToggleEffects,
  currentSeason,
}) {
  const [members, setMembers] = useState([])

  useEffect(() => {
    supabase.rpc('get_public_members').then(({ data }) => {
      if (data) setMembers(data)
    })
  }, [profile])

  const currentTier = profile?.tier || 'common'
  const tierInfo = TIERS[currentTier]
  const isMythic = currentTier === 'mythic'

  const tarotHolders = members.filter((m) => m.tarot_card || m.tier === 'mythic')
  const otherMembers = members.filter((m) => !m.tarot_card && m.tier !== 'mythic')

  return (
    <div className="space-y-6">
      {/* การ์ดโปรไฟล์นักอ่าน */}
      <div className={`p-6 rounded-2xl bg-[#14121b] border ${tierInfo.glow} space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full border-2 border-amber-500/50 object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-stone-800 border border-stone-700 flex items-center justify-center text-stone-400">
                <User className="w-8 h-8" />
              </div>
            )}

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-stone-100">
                {profile?.full_name || 'ผู้มาเยือนไร้เงา'}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs px-2.5 py-0.5 rounded-full border ${tierInfo.badge}`}>
                  {tierInfo.label} • {tierInfo.thai}
                </span>
                {profile?.tarot_card && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-950/50 border border-amber-500/40 text-amber-300 font-serif-occ">
                    ✦ {profile.tarot_card}
                  </span>
                )}
              </div>
            </div>
          </div>

          {session && profile ? (
            <button
              onClick={onOpenProfileSettings}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 text-amber-200 text-xs font-medium transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" /> แก้ไขชื่อ / รูป / ตำแหน่งไพ่
            </button>
          ) : (
            <button
              onClick={onLogin}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold transition cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> เข้าสู่ระบบด้วย Google
            </button>
          )}
        </div>

        {/* เครื่องมือประจำตัว */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-stone-800/80">
          <DailyDivination />

          <button
            type="button"
            onClick={onToggleEffects}
            className="w-full py-2 px-3 rounded-lg bg-[#181522] hover:bg-stone-800/70 border border-stone-800 text-xs text-stone-300 flex items-center justify-between transition cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Snowflake className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{currentSeason.label}</span>
            </span>
            <span className={effectsEnabled ? 'text-emerald-400 font-medium' : 'text-stone-500'}>
              {effectsEnabled ? 'เปิด' : 'ปิด'}
            </span>
          </button>

          {isMythic && (
            <button
              onClick={onOpenAdmin}
              className="sm:col-span-2 w-full py-2.5 px-3 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 text-amber-300 text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Crown className="w-4 h-4" /> เปิดห้องควบคุมหลังบ้าน (The Fool)
            </button>
          )}

          {session && (
            <button
              onClick={onLogout}
              className="sm:col-span-2 w-full py-2 px-3 rounded-lg border border-stone-800 text-stone-400 hover:text-red-300 hover:bg-red-950/30 text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
            </button>
          )}
        </div>
      </div>

      {/* ทำเนียบสมาคมไพ่ทาโรต์ */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#14121b] border border-stone-800 space-y-5">
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2 text-amber-300">
            <Sparkles className="w-4 h-4" />
            <h3 className="font-serif-occ text-base font-bold tracking-wide">
              ทำเนียบสมาคมไพ่ทาโรต์
            </h3>
          </div>
          <span className="text-xs text-stone-500">สมาชิกทั้งหมด {members.length} ท่าน</span>
        </div>

        {tarotHolders.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider text-amber-400/80">
              ผู้ถือครองไพ่เมเจอร์อาร์คานา
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {tarotHolders.map((m) => {
                const mTier = TIERS[m.tier] || TIERS.common
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-[#181523] border border-amber-500/30 flex items-center gap-3"
                  >
                    {m.avatar_url ? (
                      <img
                        src={m.avatar_url}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full border border-amber-500/40 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-stone-400 shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-100 truncate">
                        {m.full_name || 'ผู้มาเยือน'}
                      </p>
                      <p className="text-xs text-amber-300 font-serif-occ truncate">
                        ✦ {m.tarot_card || (m.tier === 'mythic' ? '0. The Fool' : mTier.label)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {otherMembers.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-stone-800/80">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> ผู้อ่านร่วมบันทึก
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {otherMembers.map((m) => {
                const mTier = TIERS[m.tier] || TIERS.common
                return (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-lg bg-[#0f0d16] border border-stone-800 flex items-center gap-2.5"
                  >
                    {m.avatar_url ? (
                      <img
                        src={m.avatar_url}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full border border-stone-700 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-stone-400 shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-stone-200 truncate">
                        {m.full_name || 'ผู้มาเยือน'}
                      </p>
                      <span className={`inline-block text-[10px] px-1.5 py-0.2 rounded-full border ${mTier.badge}`}>
                        {mTier.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}