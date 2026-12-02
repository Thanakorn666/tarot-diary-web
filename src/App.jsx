import { useState, useEffect, useMemo } from 'react'
import { supabase } from './supabaseClient'
import { TIERS, getTierLevel } from './constants'
import AdminPanel from './AdminPanel'
import CategoryViews from './CategoryViews'
import Lightbox from './Lightbox'
import SeasonalOverlay, { getCurrentSeason } from './SeasonalOverlay'
import DailyDivination from './DailyDivination'
import ProfileSettingsModal from './ProfileSettingsModal'
import ChatView from './ChatView'
import NotificationsView from './NotificationsView'
import ReaderProfileView from './ReaderProfileView'
import {
  BookOpen, Sparkles, LogOut, LogIn, Crown,
  Camera, Globe, Gamepad2, Palette, Brush, Video, User,
  X, Search, Tag, Snowflake, Pencil, Home, Compass, MessageCircle, Bell
} from 'lucide-react'

const ICON_MAP = {
  Camera, Globe, Gamepad2, BookOpen, Palette, Brush, Video, User,
}

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [tarotProfile, setTarotProfile] = useState(null)
  const [entered, setEntered] = useState(false)

  // แถบเมนูหลัก 5 ปุ่ม: 'home' | 'archive' | 'chat' | 'notifications' | 'profile'
  const [activeNav, setActiveNav] = useState('home')
  const [homeMode, setHomeMode] = useState('all') // 'all' | 'lifestyle'

  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState(null)
  const [posts, setPosts] = useState([])
  const [homePosts, setHomePosts] = useState([])
  const [notifications, setNotifications] = useState([])

  const [showAdmin, setShowAdmin] = useState(false)
  const [showProfileSettings, setShowProfileSettings] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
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
        setNotifications([])
      }
    })

    fetchCategories()
    fetchTarotProfile()
    fetchHomePosts()
    return () => subscription.unsubscribe()
  }, [])

  // โหลดและรับแจ้งเตือนแบบเรียลไทม์
  useEffect(() => {
    if (!session?.user?.id) return
    const uid = session.user.id
    fetchNotifications(uid)

    const channel = supabase
      .channel(`notif-${uid}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [session?.user?.id])

  useEffect(() => {
    if (activeCategory) {
      setSearchQuery('')
      setSelectedTag(null)
      fetchPosts(activeCategory.id)
    }
  }, [activeCategory, profile])

  useEffect(() => {
    fetchHomePosts()
  }, [profile])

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

  async function fetchHomePosts() {
    const { data } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(35)
    if (data) setHomePosts(data)
  }

  async function fetchNotifications(userId) {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(40)
    if (data) setNotifications(data)
  }

  async function handleMarkAllRead() {
    if (!session?.user?.id) return
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', session.user.id)
      .eq('is_read', false)
  }

  async function handleMarkOneRead(id) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  }

  async function handleDeleteNotification(id) {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    await supabase.from('notifications').delete().eq('id', id)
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
    if (!error) {
      fetchHomePosts()
      if (activeCategory) fetchPosts(activeCategory.id)
    }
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
  const unreadCount = notifications.filter((n) => !n.is_read).length

  const lifestyleCategory = categories.find((c) => c.slug === 'lifestyle') || categories[0]
  const displayedHomePosts = useMemo(() => {
    if (homeMode === 'lifestyle' && lifestyleCategory) {
      return homePosts.filter((p) => p.category_id === lifestyleCategory.id)
    }
    return homePosts
  }, [homePosts, homeMode, lifestyleCategory])

  const isWideLayout =
    activeNav === 'archive' &&
    ['masonry', 'showcase', 'novel', 'video'].includes(activeCategory?.layout_type)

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

  // ปุ่มนำทางหลักทั้ง 5 ปุ่ม
  const NAV_ITEMS = [
    { key: 'home', label: 'โฮม', icon: Home },
    { key: 'archive', label: 'สารบัญ', icon: Compass },
    { key: 'chat', label: 'แชท', icon: MessageCircle },
    { key: 'notifications', label: 'แจ้งเตือน', icon: Bell, badge: unreadCount },
    { key: 'profile', label: 'โปรไฟล์', icon: User },
  ]

  // หน้าปกหนังสือ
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

      {/* แถบบนสำหรับมือถือ */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-[#12101a]/95 backdrop-blur-md border-b border-stone-800 sticky top-0 z-30">
        <div>
          <p className="text-[9px] uppercase tracking-[0.25em] text-amber-500/80 font-serif-occ leading-none">
            The Fool&apos;s Archive
          </p>
          <span className="font-serif-occ font-bold text-amber-200 text-base">บันทึกเหนือสายหมอก</span>
        </div>
        {isMythic && (
          <button
            onClick={() => { setEditingPost(null); setShowAdmin(true) }}
            className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/50 text-amber-300 text-xs flex items-center gap-1 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5" /> หลังบ้าน
          </button>
        )}
      </header>

      {/* Sidebar สำหรับคอมพิวเตอร์ */}
      <aside className="hidden md:flex flex-col w-72 bg-[#110f18] border-r border-stone-800/80 p-5 shrink-0 justify-between sticky top-0 h-screen overflow-y-auto z-20">
        <div className="space-y-5">
          <div className="pb-4 border-b border-stone-800/80">
            <p className="text-[10px] uppercase tracking-[0.25em] text-amber-500/80 font-serif-occ">
              The Fool&apos;s Archive
            </p>
            <h1 className="font-serif-occ text-xl font-bold text-stone-100 mt-0.5">
              บันทึกเหนือสายหมอก
            </h1>
          </div>

          {/* การ์ดโปรไฟล์ */}
          <div
            onClick={() => (session && profile ? setShowProfileSettings(true) : setActiveNav('profile'))}
            className={`p-3.5 rounded-xl bg-[#181522] border ${currentTierInfo.glow} space-y-2 cursor-pointer hover:bg-[#1e1a2b] transition group`}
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
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-600 text-stone-950 flex items-center justify-center border border-[#181522]">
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
            {profile?.tarot_card && (
              <div className="text-xs text-amber-300/90 pt-1 border-t border-stone-800 font-serif-occ">
                ✦ {profile.tarot_card}
              </div>
            )}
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

          {/* เมนูหลัก 5 ปุ่ม */}
          <nav className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 px-2 pb-1">
              เมนูหลัก
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = activeNav === item.key
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveNav(item.key)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition cursor-pointer ${
                    isActive
                      ? 'bg-amber-950/40 text-amber-300 border border-amber-500/30 font-medium'
                      : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500 text-white min-w-[18px] text-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* สารบัญหมวดหมู่ (คลิกแล้วสลับเข้าหน้าสารบัญทันที) */}
          <nav className="space-y-1 pt-2 border-t border-stone-800/80">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 px-2 pb-1">
              สารบัญบันทึก
            </p>
            {categories.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || BookOpen
              const isActive = activeNav === 'archive' && activeCategory?.id === cat.id
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat)
                    setActiveNav('archive')
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition cursor-pointer ${
                    isActive
                      ? 'bg-amber-950/40 text-amber-300 border border-amber-500/30'
                      : 'text-stone-400 hover:bg-stone-800/50 hover:text-stone-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{cat.name}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="pt-4 mt-5 border-t border-stone-800/80 space-y-2">
          <DailyDivination />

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

      {/* พื้นที่แสดงเนื้อหาหลัก */}
      <main className={`flex-1 p-4 sm:p-8 pb-24 md:pb-8 ${isWideLayout ? 'max-w-5xl' : 'max-w-3xl'} mx-auto w-full space-y-6 relative z-10`}>
        {/* 1. หน้าโฮม (ฟีดรวม / ฟีดไลฟ์สไตล์) */}
        {activeNav === 'home' && (
          <>
            <div className="border-b border-stone-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-serif-occ text-2xl font-bold text-stone-100">
                  {homeMode === 'all' ? 'ฟีดบันทึกเหนือสายหมอก' : 'ไลฟ์สไตล์ล่าสุด'}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  อัปเดตล่าสุด {displayedHomePosts.length} รายการ
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-[#14121b] p-1 rounded-lg border border-stone-800 self-start">
                <button
                  onClick={() => setHomeMode('all')}
                  className={`px-3 py-1.5 rounded-md text-xs transition cursor-pointer ${
                    homeMode === 'all'
                      ? 'bg-amber-600/25 text-amber-200 font-medium'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  รวมทุกหมวด
                </button>
                <button
                  onClick={() => setHomeMode('lifestyle')}
                  className={`px-3 py-1.5 rounded-md text-xs transition cursor-pointer ${
                    homeMode === 'lifestyle'
                      ? 'bg-amber-600/25 text-amber-200 font-medium'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  เฉพาะไลฟ์สไตล์
                </button>
              </div>
            </div>

            <CategoryViews
              layoutType="feed"
              posts={displayedHomePosts}
              tarotProfile={tarotProfile}
              session={session}
              currentTier={currentTier}
              isMythic={isMythic}
              onEditPost={handleEditPost}
              onDeletePost={handleDeletePost}
              onOpenLightbox={(images, index) => setLightboxState({ images, index })}
            />
          </>
        )}

        {/* 2. หน้าสารบัญ & ค้นหา */}
        {activeNav === 'archive' && (
          <>
            {/* แถบเลือกหมวดหมู่แบบเลื่อนได้สำหรับมือถือและเลือกเร็ว */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {categories.map((cat) => {
                const Icon = ICON_MAP[cat.icon] || BookOpen
                const isActive = activeCategory?.id === cat.id
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border shrink-0 transition cursor-pointer ${
                      isActive
                        ? 'bg-amber-600/25 border-amber-500 text-amber-200 font-medium'
                        : 'bg-[#14121b] border-stone-800 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.name}</span>
                  </button>
                )
              })}
            </div>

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
          </>
        )}

        {/* 3. หน้าแชท (ห้องรวม + ห้องลับสมาคมไพ่ทาโรต์ + สารลับส่วนตัว) */}
        {activeNav === 'chat' && (
          <>
            <div className="border-b border-stone-800 pb-4">
              <h2 className="font-serif-occ text-2xl font-bold text-stone-100">
                ห้องสนทนา &amp; สมาคมไพ่ทาโรต์
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                สื่อสารแบบเรียลไทม์ผ่านสายหมอกสีเทา
              </p>
            </div>
            <ChatView session={session} profile={profile} onLogin={handleGoogleLogin} />
          </>
        )}

        {/* 4. หน้าแจ้งเตือน */}
        {activeNav === 'notifications' && (
          <>
            <div className="border-b border-stone-800 pb-4">
              <h2 className="font-serif-occ text-2xl font-bold text-stone-100">
                การแจ้งเตือน
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                ข้อความส่วนตัว ความคิดเห็น และการเลื่อนขั้นพลัง
              </p>
            </div>
            <NotificationsView
              session={session}
              notifications={notifications}
              onMarkAllRead={handleMarkAllRead}
              onMarkOneRead={handleMarkOneRead}
              onDeleteOne={handleDeleteNotification}
              onOpenChat={() => setActiveNav('chat')}
              onLogin={handleGoogleLogin}
            />
          </>
        )}

        {/* 5. หน้าโปรไฟล์นักอ่าน + ทำเนียบสมาคมไพ่ทาโรต์ */}
        {activeNav === 'profile' && (
          <>
            <div className="border-b border-stone-800 pb-4">
              <h2 className="font-serif-occ text-2xl font-bold text-stone-100">
                โปรไฟล์นักอ่าน &amp; ทำเนียบทาโรต์
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                จัดการข้อมูลส่วนตัว ตำแหน่งไพ่ทาโรต์ และตรวจสอบรายชื่อสมาชิก
              </p>
            </div>
            <ReaderProfileView
              session={session}
              profile={profile}
              onLogin={handleGoogleLogin}
              onLogout={handleLogout}
              onOpenProfileSettings={() => setShowProfileSettings(true)}
              onOpenAdmin={() => { setEditingPost(null); setShowAdmin(true) }}
              effectsEnabled={effectsEnabled}
              onToggleEffects={handleToggleEffects}
              currentSeason={currentSeason}
            />
          </>
        )}
      </main>

      {/* แถบเมนู 5 ปุ่มด้านล่างสำหรับมือถือ */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#110f18]/95 backdrop-blur-md border-t border-stone-800 grid grid-cols-5 px-1 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeNav === item.key
          return (
            <button
              key={item.key}
              onClick={() => setActiveNav(item.key)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg relative transition cursor-pointer ${
                isActive ? 'text-amber-300' : 'text-stone-500 hover:text-stone-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 text-[9px] font-bold px-1 rounded-full bg-red-500 text-white min-w-[15px] text-center leading-tight">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* หน้าต่างหลังบ้าน */}
      {showAdmin && (
        <AdminPanel
          categories={categories}
          editingPost={editingPost}
          tarotProfile={tarotProfile}
          onClose={() => { setShowAdmin(false); setEditingPost(null) }}
          onDataUpdated={() => {
            fetchCategories()
            fetchTarotProfile()
            fetchHomePosts()
            if (activeCategory) fetchPosts(activeCategory.id)
          }}
        />
      )}

      {/* หน้าต่างแก้ไขโปรไฟล์สมาชิก */}
      {showProfileSettings && profile && (
        <ProfileSettingsModal
          profile={profile}
          onClose={() => setShowProfileSettings(false)}
          onProfileUpdated={() => {
            fetchProfile(session.user.id)
            fetchHomePosts()
            if (activeCategory) fetchPosts(activeCategory.id)
          }}
        />
      )}

      {/* หน้าต่างขยายรูปเต็มจอ */}
      <Lightbox
        images={lightboxState.images}
        currentIndex={lightboxState.index}
        onClose={() => setLightboxState({ images: [], index: 0 })}
        onNavigate={(newIndex) => setLightboxState((prev) => ({ ...prev, index: newIndex }))}
      />
    </div>
  )
}