import { useState, useEffect, useMemo } from 'react'
import { supabase } from './supabaseClient'
import { TIERS, getTierLevel } from './constants'
import AdminPanel from './AdminPanel'
import CategoryViews from './CategoryViews'
import Lightbox from './Lightbox'
import SeasonalOverlay, { getCurrentSeason } from './SeasonalOverlay'
import DailyDivination from './DailyDivination'
import ProfileSettingsModal from './ProfileSettingsModal'
import {
  BookOpen, Sparkles, LogOut, LogIn, Crown,
  Camera, Globe, Gamepad2, Palette, Brush, Video, User,
  Menu, X, Search, Tag, Snowflake, Pencil
} from 'lucide-react'

const ICON_MAP = {
  Camera, Globe, Gamepad2, BookOpen, Palette, Brush, Video, User,
}

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [tarotProfile, setTarotProfile] = useState(null)
  const [entered, setEntered] = useState(false)
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState(null)
  const [posts, setPosts] = useState([])
  const [showAdmin, setShowAdmin] = useState(false)
  const [showProfileSettings, setShowProfileSettings] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [lightboxState, setLightboxState] = useState({ images: [], index: 0 })

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState(null)

  const [effectsEnabled, setEffectsEnabled] = useState(() => {
    const saved = localStorage.getItem('fool-effects-enabled')
    return saved === null ? true : saved === 'true'
  })
  const currentSeason = useMemo(() => getCurrentSeason(), [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        setEntered(true)
        fetchProfile(session.user.id)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        setEntered(true)
        fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
    })

    fetchCategories()
    fetchTarotProfile()
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (activeCategory) {
      setSearchQuery('')
      setSelectedTag(null)
      fetchPosts(activeCategory.id)
    }
  }, [activeCategory, profile])

  async function fetchProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (data) setProfile(data)
  }

  async function fetchTarotProfile() {
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'tarot_profile')
      .single()
    if (data?.value) setTarotProfile(data.value)
  }

  async function fetchCategories() {
    const { data } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
    if (data && data.length > 0) {
      setCategories(data)
      setActiveCategory((prev) => prev || data[0])
    }
  }

  async function fetchPosts(categoryId) {
    const { data } = await supabase
      .from('posts')
      .select('*')
      .eq('category_id', categoryId)
      .order('created_at', { ascending: false })
    if (data) setPosts(data)
  }

  async function handleGoogleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setEntered(false)
  }

  function handleEditPost(post) {
    setEditingPost(post)
    setShowAdmin(true)
  }

  async function handleDeletePost(postId) {
    if (!confirm('ลบโพสต์นี้ใช่หรือไม่?')) return
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (!error && activeCategory) fetchPosts(activeCategory.id)
  }

  function handleToggleEffects() {
    setEffectsEnabled((prev) => {
      const next = !prev
      localStorage.setItem('fool-effects-enabled', String(next))
      return next
    })
  }

  const currentTier = profile?.tier || 'common'
  const currentTierInfo = TIERS[currentTier]
  const isMythic = currentTier === 'mythic'
  const isWideLayout = ['masonry', 'showcase', 'novel', 'video'].includes(activeCategory?.layout_type)

  const availableTags = useMemo(() => {
    const tagSet = new Set()
    posts.forEach((post) => {
      if (getTierLevel(currentTier) >= getTierLevel(post.min_tier) && Array.isArray(post.tags)) {
        post.tags.forEach((t) => tagSet.add(t))
      }
    })
    return Array.from(tagSet).sort()
  }, [posts, currentTier])

  const isFiltering = Boolean(searchQuery.trim() || selectedTag)

  const filteredPosts = useMemo(() => {
    if (!isFiltering) return posts
    const q = searchQuery.trim().toLowerCase()
    return posts.filter((post) => {
      const canView = getTierLevel(currentTier) >= getTierLevel(post.min_tier)
      if (!canView) return false
      const matchesTag = !selectedTag || (Array.isArray(post.tags) && post.tags.includes(selectedTag))
      const matchesQuery =
        !q ||
        (post.title && post.title.toLowerCase().includes(q)) ||
        (post.content && post.content.toLowerCase().includes(q)) ||
        (Array.isArray(post.tags) && post.tags.some((t) => t.toLowerCase().includes(q)))
      return matchesTag && matchesQuery
    })
  }, [posts, searchQuery, selectedTag, currentTier, isFiltering])

  if (!entered) {
    return (
      <div className="min-h-screen bg-[#08070c] text-stone-200 flex items-center justify-center p-4 relative overflow-hidden">
        <SeasonalOverlay enabled={effectsEnabled} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(180,140,70,0.08)_0%,rgba(8,7,12,1)_70%)] pointer-events-none" />

        <div className="relative z-10 w-full max-w-md bg-[#12101a] border-2 border-amber-500/30 rounded-2xl p-8 sm:p-10 shadow-[0_0_60px_rgba(0,0,0,0.9)] text-center space-y-6">
          <div className="border border-amber-500/20 rounded-xl p-6 space-y-5">
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-950/50 border border-amber-500/50 flex items-center justify-center text-amber-300">
              <Sparkles className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.3em] text-amber-400/80 font-serif-occ">
                Tarot &amp; Mystery Chronicle
              </p>
              <h1 className="font-serif-occ text-3xl font-bold text-stone-100 tracking-wide">
                บันทึกเหนือสายหมอก
              </h1>
              <p className="text-sm text-stone-400 leading-relaxed">
                ไดอารี่ส่วนตัวและคลังรวมผลงาน — ความลับบางหน้าจะเปิดเผยเฉพาะผู้ที่มีระดับพลังเพียงพอเท่านั้น
              </p>
            </div>

            <div className="pt-2 space-y-3">
              <button
                onClick={handleGoogleLogin}
                className="w-full py-3 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-amber-950/50"
              >
                <LogIn className="w-4 h-4" />
                เข้าสู่ระบบด้วย Google
              </button>

              <button
                onClick={() => setEntered(true)}
                className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-stone-800/60 border border-stone-700 text-stone-300 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                เปิดอ่านในฐานะผู้มาเยือน (Common)
              </button>
            </div>
          </div>

          <p className="text-[11px] text-stone-600 tracking-widest font-serif-occ">
            PRESGARD DI HELLI
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0b0a0f] text-stone-200 flex flex-col md:flex-row">
      <SeasonalOverlay enabled={effectsEnabled} />

      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-[#12101a] border-b border-stone-800 sticky top-0 z-30">
        <span className="font-serif-occ font-bold text-amber-300">บันทึกเหนือสายหมอก</span>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-stone-300">
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} md:flex flex-col w-full md:w-72 bg-[#110f18] border-r border-stone-800/80 p-5 shrink-0 justify-between md:sticky md:top-0 md:h-screen overflow-y-auto z-20`}>
        <div className="space-y-5">
          <div className="hidden md:block pb-4 border-b border-stone-800/80">
            <p className="text-[10px] uppercase tracking-[0.25em] text-amber-500/80 font-serif-occ">
              The Fool&apos;s Archive
            </p>
            <h1 className="font-serif-occ text-xl font-bold text-stone-100 mt-0.5">
              บันทึกเหนือสายหมอก
            </h1>
          </div>

          {/* การ์ดโปรไฟล์: คลิกเพื่อแก้ไขชื่อ รูปภาพ และตำแหน่งไพ่ทาโรต์ */}
          <div
            onClick={() => session && profile && setShowProfileSettings(true)}
            title={session ? 'คลิกเพื่อแก้ไขชื่อ รูปโปรไฟล์ และตำแหน่งไพ่' : undefined}
            className={`p-3.5 rounded-xl bg-[#181522] border ${currentTierInfo.glow} space-y-2 relative group ${
              session && profile ? 'cursor-pointer hover:bg-[#1e1a2b] transition' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full border border-stone-700 object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-stone-400">
                    <User className="w-5 h-5" />
                  </div>
                )}
                {session && profile && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-600 text-stone-950 flex items-center justify-center border border-[#181522] opacity-80 group-hover:opacity-100 transition">
                    <Pencil className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-stone-100 truncate">
                  {profile?.full_name || 'ผู้มาเยือนไร้เงา'}
                </p>
                <span className={`inline-block text-[11px] px-2 py-0.5 rounded-full border mt-0.5 ${currentTierInfo.badge}`}>
                  {currentTierInfo.label} • {currentTierInfo.thai}
                </span>
              </div>
            </div>

            {profile?.tarot_card ? (
              <div className="text-xs text-amber-300/90 pt-1 border-t border-stone-800 font-serif-occ flex items-center justify-between">
                <span>✦ {profile.tarot_card}</span>
                <span className="text-[10px] text-stone-500 group-hover:text-amber-300 font-sans">แก้ไข</span>
              </div>
            ) : session && profile ? (
              <div className="text-[11px] text-stone-500 group-hover:text-amber-300/90 pt-1 border-t border-stone-800/80 transition">
                {profile.tier === 'legendary'
                  ? '✦ คลิกเพื่อเลือกตำแหน่งไพ่ทาโรต์ / แก้ไขโปรไฟล์'
                  : 'คลิกเพื่อแก้ไขชื่อและรูปโปรไฟล์'}
              </div>
            ) : null}
          </div>

          {isMythic && (
            <button
              onClick={() => { setEditingPost(null); setShowAdmin(true) }}
              className="w-full py-2.5 px-3 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 text-amber-300 text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              จัดการหลังบ้าน (The Fool)
            </button>
          )}

          <DailyDivination />

          <nav className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 px-2 pb-1">
              สารบัญบันทึก
            </p>
            {categories.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || BookOpen
              const isActive = activeCategory?.id === cat.id
              return (
                <button
                  key={cat.id}
                  onClick={() => { setActiveCategory(cat); setMobileMenuOpen(false) }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition cursor-pointer ${
                    isActive
                      ? 'bg-amber-950/40 text-amber-300 border border-amber-500/30'
                      : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{cat.name}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="pt-4 mt-5 border-t border-stone-800/80 space-y-2">
          <button
            type="button"
            onClick={handleToggleEffects}
            className="w-full py-1.5 px-3 rounded-lg bg-[#16131f] hover:bg-stone-800/70 border border-stone-800 text-[11px] text-stone-400 hover:text-stone-200 flex items-center justify-between transition cursor-pointer"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Snowflake className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
              <span className="truncate">{currentSeason.label}</span>
            </span>
            <span className={effectsEnabled ? 'text-emerald-400 font-medium' : 'text-stone-500'}>
              {effectsEnabled ? 'เปิด' : 'ปิด'}
            </span>
          </button>

          {session ? (
            <button
              onClick={handleLogout}
              className="w-full py-2 px-3 rounded-lg text-stone-400 hover:text-red-300 hover:bg-red-950/30 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> ออกจากระบบ
            </button>
          ) : (
            <button
              onClick={handleGoogleLogin}
              className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" /> เข้าสู่ระบบด้วย Google
            </button>
          )}
        </div>
      </aside>

      <main className={`flex-1 p-5 sm:p-8 ${isWideLayout ? 'max-w-5xl' : 'max-w-3xl'} mx-auto w-full space-y-6 relative z-10`}>
        <div className="border-b border-stone-800 pb-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-occ text-2xl font-bold text-stone-100">
                {activeCategory?.name || 'กำลังโหลด...'}
              </h2>
              {activeCategory?.layout_type !== 'profile_card' && (
                <p className="text-xs text-stone-500 mt-1">
                  {isFiltering
                    ? `พบ ${filteredPosts.length} จากทั้งหมด ${posts.length} รายการ`
                    : `ทั้งหมด ${posts.length} รายการ`}
                </p>
              )}
            </div>

            {posts.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อเรื่อง เนื้อหา แท็ก..."
                  className="w-full bg-[#14121b] border border-stone-800 focus:border-amber-500/50 focus:outline-none rounded-lg pl-9 pr-8 py-2 text-xs text-stone-200 placeholder:text-stone-500"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {availableTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-stone-500 mr-1" />
              <button
                onClick={() => setSelectedTag(null)}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition cursor-pointer ${
                  !selectedTag
                    ? 'bg-amber-600/25 border-amber-500/60 text-amber-200'
                    : 'bg-[#14121b] border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                ทั้งหมด
              </button>
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`text-[11px] px-2.5 py-1 rounded-full border transition cursor-pointer ${
                    selectedTag === tag
                      ? 'bg-amber-600/25 border-amber-500/60 text-amber-200'
                      : 'bg-[#14121b] border-stone-800 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <CategoryViews
          layoutType={activeCategory?.layout_type || 'feed'}
          posts={filteredPosts}
          tarotProfile={tarotProfile}
          session={session}
          currentTier={currentTier}
          isMythic={isMythic}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          onEditPost={handleEditPost}
          onDeletePost={handleDeletePost}
          onOpenLightbox={(images, index) => setLightboxState({ images, index })}
          isFiltering={isFiltering}
        />
      </main>

      {showAdmin && (
        <AdminPanel
          categories={categories}
          editingPost={editingPost}
          tarotProfile={tarotProfile}
          onClose={() => { setShowAdmin(false); setEditingPost(null) }}
          onDataUpdated={() => {
            fetchCategories()
            fetchTarotProfile()
            if (activeCategory) fetchPosts(activeCategory.id)
          }}
        />
      )}

      {showProfileSettings && profile && (
        <ProfileSettingsModal
          profile={profile}
          onClose={() => setShowProfileSettings(false)}
          onProfileUpdated={() => {
            fetchProfile(session.user.id)
            if (activeCategory) fetchPosts(activeCategory.id)
          }}
        />
      )}

      <Lightbox
        images={lightboxState.images}
        currentIndex={lightboxState.index}
        onClose={() => setLightboxState({ images: [], index: 0 })}
        onNavigate={(newIndex) => setLightboxState((prev) => ({ ...prev, index: newIndex }))}
      />
    </div>
  )
}