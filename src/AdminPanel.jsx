import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { TIERS, TIER_LIST, MAJOR_ARCANA } from './constants'
import { X, Upload, Plus, Trash2, Users, FolderPlus, FileText, Crown, Pencil, Sparkles } from 'lucide-react'

const LAYOUT_OPTIONS = [
  { value: 'feed', label: 'ฟีดไดอารี่ (Feed)' },
  { value: 'masonry', label: 'แกลเลอรีภาพ (Masonry)' },
  { value: 'showcase', label: 'โชว์ผลงานเว็บ/เกม (Showcase)' },
  { value: 'novel', label: 'ชั้นหนังสือนิยาย (Novel)' },
  { value: 'video', label: 'วิดีโอ & สื่อ (Video)' },
  { value: 'profile_card', label: 'ไพ่ทาโรต์ข้อมูลส่วนตัว (Profile)' },
]

export default function AdminPanel({ categories, editingPost, tarotProfile, onClose, onDataUpdated }) {
  const isEditing = Boolean(editingPost)
  const [tab, setTab] = useState('post')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  // ฟอร์มสร้าง / แก้ไขโพสต์
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '')
  const [externalUrl, setExternalUrl] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [minTier, setMinTier] = useState('common')
  const [lockMode, setLockMode] = useState('locked_card')
  const [existingMedia, setExistingMedia] = useState([])
  const [files, setFiles] = useState([])

  // รายชื่อสมาชิก
  const [profiles, setProfiles] = useState([])

  // ฟอร์มสร้างหมวดหมู่
  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [catLayout, setCatLayout] = useState('feed')

  // ฟอร์มแก้ไขไพ่ The Fool (ข้อมูลส่วนตัว)
  const [arcanaNumber, setArcanaNumber] = useState('0')
  const [arcanaTitle, setArcanaTitle] = useState('THE FOOL')
  const [profileName, setProfileName] = useState('')
  const [profileAlias, setProfileAlias] = useState('')
  const [profileBio, setProfileBio] = useState('')
  const [profileSkills, setProfileSkills] = useState('')
  const [profileQuote, setProfileQuote] = useState('')
  const [socialFacebook, setSocialFacebook] = useState('')
  const [socialLine, setSocialLine] = useState('')
  const [socialInstagram, setSocialInstagram] = useState('')
  const [socialEmail, setSocialEmail] = useState('')

  useEffect(() => {
    if (editingPost) {
      setTab('post')
      setTitle(editingPost.title || '')
      setContent(editingPost.content || '')
      setCategoryId(editingPost.category_id || categories[0]?.id || '')
      setExternalUrl(editingPost.external_url || '')
      setTagsInput(Array.isArray(editingPost.tags) ? editingPost.tags.join(', ') : '')
      setMinTier(editingPost.min_tier || 'common')
      setLockMode(editingPost.lock_mode || 'locked_card')
      setExistingMedia(Array.isArray(editingPost.media_urls) ? editingPost.media_urls : [])
      setFiles([])
      setMessage('')
    } else if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id)
    }
  }, [editingPost, categories])

  useEffect(() => {
    if (tarotProfile) {
      setArcanaNumber(tarotProfile.arcanaNumber || '0')
      setArcanaTitle(tarotProfile.arcanaTitle || 'THE FOOL')
      setProfileName(tarotProfile.name || '')
      setProfileAlias(tarotProfile.alias || '')
      setProfileBio(tarotProfile.bio || '')
      setProfileSkills(Array.isArray(tarotProfile.skills) ? tarotProfile.skills.join(', ') : '')
      setProfileQuote(tarotProfile.quote || '')
      setSocialFacebook(tarotProfile.socials?.facebook || '')
      setSocialLine(tarotProfile.socials?.line || '')
      setSocialInstagram(tarotProfile.socials?.instagram || '')
      setSocialEmail(tarotProfile.socials?.email || '')
    }
  }, [tarotProfile])

  useEffect(() => {
    if (tab === 'users') fetchProfiles()
  }, [tab])

  async function fetchProfiles() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setProfiles(data)
  }

  function handleRemoveExistingImage(indexToRemove) {
    setExistingMedia((prev) => prev.filter((_, idx) => idx !== indexToRemove))
  }

  async function handleSubmitPost(e) {
    e.preventDefault()
    if (!categoryId) return setMessage('กรุณาเลือกหมวดหมู่')
    setLoading(true)
    setMessage('')

    try {
      const uploadedUrls = []
      for (const file of files) {
        const ext = file.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from('media')
          .upload(fileName, file)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage.from('media').getPublicUrl(fileName)
        uploadedUrls.push(urlData.publicUrl)
      }

      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const payload = {
        category_id: categoryId,
        title: title.trim() || null,
        content: content.trim(),
        media_urls: [...existingMedia, ...uploadedUrls],
        external_url: externalUrl.trim() || null,
        tags: parsedTags,
        min_tier: minTier,
        lock_mode: lockMode,
      }

      if (isEditing) {
        const { error } = await supabase
          .from('posts')
          .update(payload)
          .eq('id', editingPost.id)

        if (error) throw error

        onDataUpdated()
        onClose()
      } else {
        const { error } = await supabase.from('posts').insert(payload)
        if (error) throw error

        setTitle('')
        setContent('')
        setExternalUrl('')
        setTagsInput('')
        setExistingMedia([])
        setFiles([])
        setMessage('บันทึกโพสต์เรียบร้อยแล้ว!')
        onDataUpdated()
      }
    } catch (err) {
      setMessage('เกิดข้อผิดพลาด: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateUser(id, updates) {
    const { error } = await supabase.from('profiles').update(updates).eq('id', id)
    if (!error) {
      fetchProfiles()
      setMessage('อัปเดตสิทธิ์สมาชิกเรียบร้อย')
    } else {
      setMessage('อัปเดตไม่สำเร็จ: ' + error.message)
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault()
    if (!catName.trim() || !catSlug.trim()) return
    setLoading(true)
    const { error } = await supabase.from('categories').insert({
      name: catName.trim(),
      slug: catSlug.trim().toLowerCase().replace(/\s+/g, '-'),
      layout_type: catLayout,
      sort_order: categories.length + 1,
    })
    setLoading(false)
    if (!error) {
      setCatName('')
      setCatSlug('')
      setMessage('เพิ่มหมวดหมู่สำเร็จ')
      onDataUpdated()
    } else {
      setMessage('เพิ่มไม่สำเร็จ: ' + error.message)
    }
  }

  async function handleDeleteCategory(id) {
    if (!confirm('ลบหมวดหมู่นี้และโพสต์ทั้งหมดข้างในใช่หรือไม่?')) return
    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (!error) onDataUpdated()
  }

  async function handleSaveTarotProfile(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const updatedValue = {
      arcanaNumber: arcanaNumber.trim() || '0',
      arcanaTitle: arcanaTitle.trim() || 'THE FOOL',
      name: profileName.trim(),
      alias: profileAlias.trim(),
      bio: profileBio.trim(),
      skills: profileSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      quote: profileQuote.trim(),
      socials: {
        facebook: socialFacebook.trim(),
        line: socialLine.trim(),
        instagram: socialInstagram.trim(),
        email: socialEmail.trim(),
      },
    }

    const { error } = await supabase.from('site_settings').upsert({
      key: 'tarot_profile',
      value: updatedValue,
      updated_at: new Date().toISOString(),
    })

    setLoading(false)
    if (!error) {
      setMessage('อัปเดตข้อมูลไพ่ The Fool เรียบร้อยแล้ว!')
      onDataUpdated()
    } else {
      setMessage('บันทึกไม่สำเร็จ: ' + error.message)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#14121b] border border-amber-500/40 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800 bg-[#1a1724]">
          <div className="flex items-center gap-2 text-amber-300">
            {isEditing ? <Pencil className="w-5 h-5" /> : <Crown className="w-5 h-5" />}
            <h2 className="font-serif-occ text-lg font-bold tracking-wide">
              {isEditing ? 'แก้ไขบันทึกเดิม' : 'วิหารเหนือสายหมอก — ห้องควบคุม The Fool'}
            </h2>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        {!isEditing && (
          <div className="flex border-b border-stone-800 text-xs sm:text-sm overflow-x-auto">
            <button
              onClick={() => { setTab('post'); setMessage('') }}
              className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${tab === 'post' ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20' : 'text-stone-400 hover:text-stone-200'}`}
            >
              <FileText className="w-4 h-4" /> สร้างโพสต์
            </button>
            <button
              onClick={() => { setTab('users'); setMessage('') }}
              className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${tab === 'users' ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20' : 'text-stone-400 hover:text-stone-200'}`}
            >
              <Users className="w-4 h-4" /> สมาชิก
            </button>
            <button
              onClick={() => { setTab('categories'); setMessage('') }}
              className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${tab === 'categories' ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20' : 'text-stone-400 hover:text-stone-200'}`}
            >
              <FolderPlus className="w-4 h-4" /> หมวดหมู่
            </button>
            <button
              onClick={() => { setTab('profile'); setMessage('') }}
              className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${tab === 'profile' ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20' : 'text-stone-400 hover:text-stone-200'}`}
            >
              <Sparkles className="w-4 h-4" /> ไพ่ The Fool
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {message && (
            <div className="p-3 rounded-lg bg-amber-950/50 border border-amber-600/50 text-amber-200 text-sm">
              {message}
            </div>
          )}

          {/* TAB 1: สร้าง / แก้ไขโพสต์ */}
          {tab === 'post' && (
            <form onSubmit={handleSubmitPost} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-400 mb-1">หมวดหมู่</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-stone-400 mb-1">ระดับขั้นต่ำที่มองเห็นได้</label>
                  <select
                    value={minTier}
                    onChange={(e) => setMinTier(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  >
                    {TIER_LIST.map((t) => (
                      <option key={t} value={t}>{TIERS[t].label} ({TIERS[t].thai})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1">หัวข้อ (ชื่อเรื่อง / ชื่อผลงาน / ชื่อบันทึก)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ชื่อบันทึกหรือชื่อผลงาน..."
                  className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1">เนื้อหา</label>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="เขียนบันทึก รายละเอียดผลงาน หรือเนื้อหานิยาย..."
                  className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1">แท็ก (คั่นด้วยลูกน้ำ เช่น React, Supabase, สยองขวัญ)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="React, Tailwind, ลึกลับ..."
                  className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-400 mb-1">ลิงก์ภายนอก / ลิงก์ YouTube</label>
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-400 mb-1">รูปแบบเมื่อแรงก์ไม่ถึง</label>
                  <select
                    value={lockMode}
                    onChange={(e) => setLockMode(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  >
                    <option value="locked_card">แสดงการ์ดล็อก (เห็นว่ามีโพสต์ลับ)</option>
                    <option value="hidden">ซ่อนหายไปเลย (ไม่เห็นแม้แต่การ์ด)</option>
                  </select>
                </div>
              </div>

              {existingMedia.length > 0 && (
                <div>
                  <label className="block text-xs text-stone-400 mb-1.5">รูปภาพเดิมในโพสต์ (กด X เพื่อลบรูปที่ไม่ต้องการออก)</label>
                  <div className="flex flex-wrap gap-2.5">
                    {existingMedia.map((url, idx) => (
                      <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-stone-700 bg-black/50">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingImage(idx)}
                          className="absolute top-1 right-1 p-0.5 rounded-full bg-red-600/90 hover:bg-red-500 text-white cursor-pointer"
                          title="ลบรูปนี้"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs text-stone-400 mb-1">
                  {isEditing ? 'อัปโหลดรูปภาพเพิ่มเติม (ถ้าต้องการเพิ่มจากรูปเดิม)' : 'อัปโหลดรูปภาพ / ปกนิยาย / ภาพผลงาน (เลือกได้หลายรูป)'}
                </label>
                <label className="flex items-center justify-center gap-2 border border-dashed border-stone-700 hover:border-amber-500/60 rounded-lg p-4 cursor-pointer bg-[#0e0c14] text-sm text-stone-400">
                  <Upload className="w-4 h-4" />
                  <span>{files.length > 0 ? `เลือกเพิ่มแล้ว ${files.length} ไฟล์` : 'คลิกเพื่อเลือกรูปภาพ'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFiles(Array.from(e.target.files))}
                  />
                </label>
              </div>

              <div className="flex gap-2">
                {isEditing && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-lg border border-stone-700 hover:bg-stone-800 text-stone-300 text-sm cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'กำลังบันทึก...' : isEditing ? 'บันทึกการแก้ไข' : 'เผยแพร่ลงบันทึก'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: สมาชิก & ไพ่ทาโรต์ */}
          {tab === 'users' && (
            <div className="space-y-3">
              {profiles.map((p) => (
                <div key={p.id} className="p-3 rounded-lg bg-[#0e0c14] border border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {p.avatar_url && (
                      <img
                        src={p.avatar_url}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full border border-stone-700 object-cover"
                      />
                    )}
                    <div>
                      <div className="text-sm font-medium text-stone-200">{p.full_name || 'ไม่ระบุชื่อ'}</div>
                      <div className="text-xs text-stone-500">{p.email}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={p.tier}
                      onChange={(e) => handleUpdateUser(p.id, { tier: e.target.value })}
                      className="bg-[#181522] border border-stone-700 rounded px-2 py-1 text-xs text-stone-200"
                    >
                      {TIER_LIST.map((t) => (
                        <option key={t} value={t}>{TIERS[t].label}</option>
                      ))}
                    </select>
                    {p.tier === 'legendary' && (
                      <select
                        value={p.tarot_card || ''}
                        onChange={(e) => handleUpdateUser(p.id, { tarot_card: e.target.value || null })}
                        className="bg-[#181522] border border-amber-700/60 rounded px-2 py-1 text-xs text-amber-300"
                      >
                        <option value="">-- มอบไพ่ทาโรต์ --</option>
                        {MAJOR_ARCANA.map((card) => (
                          <option key={card} value={card}>{card}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: จัดการหมวดหมู่ */}
          {tab === 'categories' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="ชื่อหมวดหมู่ (เช่น บันทึกลับ)"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
                <input
                  type="text"
                  placeholder="slug อังกฤษ (เช่น secret)"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  className="bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
                <select
                  value={catLayout}
                  onChange={(e) => setCatLayout(e.target.value)}
                  className="bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                >
                  {LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold rounded-lg px-3 py-2 text-sm flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> เพิ่มหมวดหมู่
                </button>
              </form>

              <div className="space-y-2">
                {categories.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-[#0e0c14] border border-stone-800 text-sm">
                    <div>
                      <span className="text-stone-200 font-medium">{c.name}</span>
                      <span className="text-xs text-stone-500 ml-2">/{c.slug}</span>
                      <span className="text-[10px] text-amber-400/80 ml-2 px-1.5 py-0.5 rounded bg-amber-950/40 border border-amber-700/30">
                        {c.layout_type}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(c.id)}
                      className="text-stone-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: แก้ไขข้อมูลไพ่ The Fool */}
          {tab === 'profile' && (
            <form onSubmit={handleSaveTarotProfile} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-stone-400 mb-1">เลขหน้าไพ่</label>
                  <input
                    type="text"
                    value={arcanaNumber}
                    onChange={(e) => setArcanaNumber(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-stone-400 mb-1">ชื่อไพ่ (ภาษาอังกฤษ)</label>
                  <input
                    type="text"
                    value={arcanaTitle}
                    onChange={(e) => setArcanaTitle(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-400 mb-1">ชื่อที่แสดงบนไพ่</label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-400 mb-1">ฉายา / บทบาท</label>
                  <input
                    type="text"
                    value={profileAlias}
                    onChange={(e) => setProfileAlias(e.target.value)}
                    className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1">ประวัติย่อด้านหลังไพ่</label>
                <textarea
                  rows={3}
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1">ความถนัด / ทักษะ (คั่นด้วยลูกน้ำ)</label>
                <input
                  type="text"
                  value={profileSkills}
                  onChange={(e) => setProfileSkills(e.target.value)}
                  placeholder="React, JavaScript, Supabase, Canva..."
                  className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1">คำคมประจำไพ่</label>
                <input
                  type="text"
                  value={profileQuote}
                  onChange={(e) => setProfileQuote(e.target.value)}
                  className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-200"
                />
              </div>

              <div className="pt-2 border-t border-stone-800 space-y-3">
                <p className="text-xs font-medium text-amber-300/90">ช่องทางติดต่อด้านหลังไพ่ (เว้นว่างได้ถ้าไม่ต้องการแสดง)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-stone-400 mb-1">Facebook URL</label>
                    <input
                      type="url"
                      value={socialFacebook}
                      onChange={(e) => setSocialFacebook(e.target.value)}
                      placeholder="https://facebook.com/..."
                      className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-400 mb-1">LINE URL</label>
                    <input
                      type="url"
                      value={socialLine}
                      onChange={(e) => setSocialLine(e.target.value)}
                      placeholder="https://line.me/ti/p/..."
                      className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-400 mb-1">Instagram URL</label>
                    <input
                      type="url"
                      value={socialInstagram}
                      onChange={(e) => setSocialInstagram(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-400 mb-1">Email</label>
                    <input
                      type="email"
                      value={socialEmail}
                      onChange={(e) => setSocialEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="w-full bg-[#0e0c14] border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-200"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition cursor-pointer disabled:opacity-50"
              >
                {loading ? 'กำลังบันทึก...' : 'บันทึกข้อมูลไพ่ The Fool'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}