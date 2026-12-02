import { useState } from 'react'
import { TIERS, getTierLevel } from './constants'
import PostInteractions from './PostInteractions'
import {
  Lock, ExternalLink, Trash2, Pencil, BookOpen, Sparkles,
  RotateCw, Maximize2, X, Play, Mail
} from 'lucide-react'

const DEFAULT_PROFILE_CARD = {
  arcanaNumber: '0',
  arcanaTitle: 'THE FOOL',
  name: 'Thanakorn Sonsongkram',
  alias: 'ผู้ดูแลบันทึกเหนือสายหมอก',
  bio: 'นักพัฒนาเว็บอิสระ นักออกแบบกราฟิก และนักเขียนเรื่องราวลึกลับ ผู้หลงใหลในการสร้างเครื่องมือดิจิทัลและโลกแห่งจินตนาการ',
  skills: ['React & Vite', 'JavaScript', 'Supabase', 'Tailwind CSS', 'Graphic Design', 'Storytelling'],
  quote: '“จงจดจำไว้เสมอว่า ความลึกลับคือจุดเริ่มต้นของปัญญา”',
  socials: {},
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null
  const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  const match = url.match(regExp)
  return match ? `https://www.youtube.com/embed/${match[1]}` : null
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('th-TH', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function FacebookPhotoGrid({ images, onOpenLightbox }) {
  if (!Array.isArray(images) || images.length === 0) return null
  const count = images.length

  if (count === 1) {
    return (
      <div
        onClick={() => onOpenLightbox(images, 0)}
        className="rounded-xl border border-stone-800 bg-black/40 overflow-hidden cursor-zoom-in hover:border-amber-500/50 transition flex items-center justify-center"
      >
        <img
          src={images[0]}
          alt=""
          className="w-full h-auto max-h-[620px] object-contain"
        />
      </div>
    )
  }

  const renderTile = (url, index, overlayCount = 0) => (
    <div
      key={index}
      onClick={() => onOpenLightbox(images, index)}
      className="relative overflow-hidden bg-black/50 cursor-zoom-in group w-full h-full min-h-0"
    >
      <img
        src={url}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-[1.03] transition duration-300"
      />
      {overlayCount > 0 && (
        <div className="absolute inset-0 bg-black/60 group-hover:bg-black/50 transition flex items-center justify-center">
          <span className="text-3xl sm:text-4xl font-bold text-white drop-shadow-md">
            +{overlayCount}
          </span>
        </div>
      )}
    </div>
  )

  if (count === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 h-[300px] sm:h-[380px] rounded-xl overflow-hidden border border-stone-800">
        {renderTile(images[0], 0)}
        {renderTile(images[1], 1)}
      </div>
    )
  }

  if (count === 3) {
    return (
      <div className="grid grid-cols-2 gap-1 h-[360px] sm:h-[440px] rounded-xl overflow-hidden border border-stone-800">
        {renderTile(images[0], 0)}
        <div className="grid grid-rows-2 gap-1 h-full min-h-0">
          {renderTile(images[1], 1)}
          {renderTile(images[2], 2)}
        </div>
      </div>
    )
  }

  if (count === 4) {
    return (
      <div className="grid grid-cols-2 grid-rows-2 gap-1 h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-stone-800">
        {renderTile(images[0], 0)}
        {renderTile(images[1], 1)}
        {renderTile(images[2], 2)}
        {renderTile(images[3], 3)}
      </div>
    )
  }

  const extraCount = count - 5
  return (
    <div className="grid grid-cols-2 gap-1 h-[420px] sm:h-[520px] rounded-xl overflow-hidden border border-stone-800">
      <div className="grid grid-rows-2 gap-1 h-full min-h-0">
        {renderTile(images[0], 0)}
        {renderTile(images[1], 1)}
      </div>
      <div className="grid grid-rows-3 gap-1 h-full min-h-0">
        {renderTile(images[2], 2)}
        {renderTile(images[3], 3)}
        {renderTile(images[4], 4, extraCount)}
      </div>
    </div>
  )
}

function AdminActions({ isMythic, onEdit, onDelete, small = false }) {
  if (!isMythic) return null
  const iconSize = small ? 'w-3.5 h-3.5' : 'w-4 h-4'
  return (
    <div className="flex items-center gap-1 shrink-0">
      <button
        onClick={onEdit}
        className="text-stone-500 hover:text-amber-400 p-1 transition cursor-pointer"
        title="แก้ไขโพสต์"
      >
        <Pencil className={iconSize} />
      </button>
      <button
        onClick={onDelete}
        className="text-stone-500 hover:text-red-400 p-1 transition cursor-pointer"
        title="ลบโพสต์"
      >
        <Trash2 className={iconSize} />
      </button>
    </div>
  )
}

function LockedCard({ requiredTier, compact = false }) {
  return (
    <div
      className={`${compact ? 'p-5' : 'p-7'} rounded-xl bg-[#121019] border border-stone-800/90 flex flex-col items-center justify-center text-center gap-3 break-inside-avoid`}
    >
      <div className="w-11 h-11 rounded-full bg-stone-900 border border-stone-700 flex items-center justify-center text-amber-500/70">
        <Lock className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-stone-300">บันทึกนี้ถูกผนึกไว้เหนือสายหมอก</p>
        <p className="text-xs text-stone-500">
          ต้องมีระดับตั้งแต่{' '}
          <span className={`px-2 py-0.5 rounded-full border ${requiredTier.badge}`}>
            {requiredTier.label}
          </span>{' '}
          ขึ้นไป
        </p>
      </div>
    </div>
  )
}

function TagList({ tags, selectedTag, onSelectTag }) {
  if (!Array.isArray(tags) || tags.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag, i) => {
        const isActive = selectedTag === tag
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelectTag && onSelectTag(isActive ? null : tag)}
            className={`text-[11px] px-2 py-0.5 rounded-md border transition cursor-pointer ${
              isActive
                ? 'bg-amber-600/30 border-amber-500 text-amber-200'
                : 'bg-stone-800/80 border-stone-700/80 text-stone-300 hover:border-amber-500/50 hover:text-amber-200'
            }`}
          >
            #{tag}
          </button>
        )
      })}
    </div>
  )
}

function FlippingTarotProfile({ data }) {
  const [flipped, setFlipped] = useState(false)
  const card = { ...DEFAULT_PROFILE_CARD, ...(data || {}) }
  const socials = card.socials || {}

  const socialItems = [
    socials.facebook && { label: 'Facebook', href: socials.facebook },
    socials.line && { label: 'LINE', href: socials.line },
    socials.instagram && { label: 'Instagram', href: socials.instagram },
    socials.email && { label: 'Email', href: `mailto:${socials.email}`, isMail: true },
  ].filter(Boolean)

  return (
    <div className="flex flex-col items-center py-2">
      <div
        onClick={() => setFlipped(!flipped)}
        className="w-full max-w-sm h-[500px] perspective-1000 cursor-pointer select-none group"
      >
        <div
          className={`relative w-full h-full transition-transform duration-700 preserve-3d ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* ด้านหน้าไพ่ */}
          <div className="absolute inset-0 backface-hidden rounded-2xl bg-gradient-to-b from-[#171422] via-[#100e17] to-[#171422] border-2 border-amber-500/50 p-4 shadow-[0_0_45px_rgba(217,119,6,0.12)] flex flex-col justify-between">
            <div className="h-full border border-amber-500/30 rounded-xl p-5 flex flex-col items-center justify-between text-center relative overflow-hidden">
              <div className="space-y-1">
                <p className="font-serif-occ text-sm tracking-[0.35em] text-amber-400">
                  ✦ {card.arcanaNumber} ✦
                </p>
                <h3 className="font-serif-occ text-2xl font-bold tracking-[0.2em] text-stone-100">
                  {card.arcanaTitle}
                </h3>
              </div>

              <div className="w-32 h-32 rounded-full bg-amber-950/30 border-2 border-amber-500/40 flex items-center justify-center relative shadow-inner">
                <div className="absolute inset-2 rounded-full border border-dashed border-amber-400/30 animate-[spin_25s_linear_infinite]" />
                <Sparkles className="w-12 h-12 text-amber-300" />
              </div>

              <div className="space-y-1.5">
                <p className="font-serif-occ text-lg font-bold text-amber-200">{card.name}</p>
                <p className="text-xs text-stone-400">{card.alias}</p>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-amber-400/80 pt-2 border-t border-amber-500/20 w-full justify-center">
                <RotateCw className="w-3.5 h-3.5" /> คลิกที่ไพ่เพื่อพลิกดูข้อมูลเบื้องหลัง
              </div>
            </div>
          </div>

          {/* ด้านหลังไพ่ */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-[#14111d] border-2 border-amber-500/50 p-4 shadow-[0_0_45px_rgba(217,119,6,0.15)]">
            <div className="h-full border border-amber-500/25 rounded-xl p-5 flex flex-col justify-between text-left overflow-y-auto">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                  <span className="font-serif-occ text-xs tracking-[0.25em] text-amber-400">
                    ARCHIVE PROFILE
                  </span>
                  <RotateCw className="w-3.5 h-3.5 text-stone-500" />
                </div>

                <div>
                  <h4 className="font-semibold text-stone-100 text-base">{card.name}</h4>
                  <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">{card.bio}</p>
                </div>

                {Array.isArray(card.skills) && card.skills.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] uppercase tracking-wider text-amber-400/80 mb-2">
                      เส้นทางและความถนัด
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {card.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-amber-950/40 border border-amber-600/30 text-amber-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {socialItems.length > 0 && (
                  <div className="pt-2" onClick={(e) => e.stopPropagation()}>
                    <p className="text-[11px] uppercase tracking-wider text-amber-400/80 mb-2">
                      ช่องทางติดต่อ
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {socialItems.map((s) => (
                        <a
                          key={s.label}
                          href={s.href}
                          target={s.isMail ? undefined : '_blank'}
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-[#0d0b13] border border-stone-700 hover:border-amber-500/60 text-stone-300 hover:text-amber-200 transition"
                        >
                          {s.isMail ? <Mail className="w-3 h-3" /> : <ExternalLink className="w-3 h-3" />}
                          {s.label}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {card.quote && (
                <div className="pt-3 mt-3 border-t border-stone-800 text-center">
                  <p className="text-xs italic text-stone-400 font-serif-occ">{card.quote}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CategoryViews({
  layoutType,
  posts,
  tarotProfile,
  session,
  currentTier,
  isMythic,
  selectedTag,
  onSelectTag,
  onEditPost,
  onDeletePost,
  onOpenLightbox,
  isFiltering = false,
}) {
  const [readingNovel, setReadingNovel] = useState(null)

  const renderEmpty = () => (
    <div className="text-center py-16 border border-dashed border-stone-800 rounded-xl text-stone-500 text-sm">
      {isFiltering ? 'ไม่พบบันทึกที่ตรงกับคำค้นหาหรือแท็กที่เลือก' : 'ยังไม่มีบันทึกในหมวดหมู่นี้'}
    </div>
  )

  // 1. PROFILE CARD
  if (layoutType === 'profile_card') {
    return (
      <div className="space-y-8">
        {!isFiltering && <FlippingTarotProfile data={tarotProfile} />}

        {posts.length > 0 ? (
          <div className="space-y-4 pt-4 border-t border-stone-800/80">
            <h3 className="font-serif-occ text-sm uppercase tracking-[0.2em] text-amber-400/80">
              บันทึกเพิ่มเติม &amp; เกียรติบัตร
            </h3>
            <div className="space-y-4">
              {posts.map((post) => {
                const requiredTier = TIERS[post.min_tier] || TIERS.common
                if (getTierLevel(currentTier) < getTierLevel(post.min_tier)) {
                  return <LockedCard key={post.id} requiredTier={requiredTier} compact />
                }
                return (
                  <article key={post.id} className="p-5 rounded-xl bg-[#14121b] border border-stone-800 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {post.title && <h4 className="font-semibold text-stone-100">{post.title}</h4>}
                        <span className="text-xs text-stone-500">{formatDate(post.created_at)}</span>
                      </div>
                      <AdminActions
                        isMythic={isMythic}
                        onEdit={() => onEditPost(post)}
                        onDelete={() => onDeletePost(post.id)}
                      />
                    </div>
                    <p className="text-sm text-stone-300 whitespace-pre-wrap leading-relaxed">{post.content}</p>
                    <TagList tags={post.tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />
                    <FacebookPhotoGrid images={post.media_urls} onOpenLightbox={onOpenLightbox} />
                    <PostInteractions postId={post.id} session={session} isMythic={isMythic} />
                  </article>
                )
              })}
            </div>
          </div>
        ) : (
          isFiltering && renderEmpty()
        )}
      </div>
    )
  }

  if (posts.length === 0) return renderEmpty()

  // 2. MASONRY GALLERY
  if (layoutType === 'masonry') {
    return (
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
        {posts.map((post) => {
          const requiredTier = TIERS[post.min_tier] || TIERS.common
          if (getTierLevel(currentTier) < getTierLevel(post.min_tier)) {
            return <LockedCard key={post.id} requiredTier={requiredTier} compact />
          }

          const hasImages = Array.isArray(post.media_urls) && post.media_urls.length > 0

          return (
            <article
              key={post.id}
              className="break-inside-avoid rounded-xl bg-[#14121b] border border-stone-800 hover:border-amber-500/40 overflow-hidden transition group"
            >
              {hasImages && (
                <div
                  className="relative cursor-zoom-in overflow-hidden bg-black/40"
                  onClick={() => onOpenLightbox(post.media_urls, 0)}
                >
                  <img
                    src={post.media_urls[0]}
                    alt={post.title || ''}
                    className="w-full h-auto object-cover group-hover:scale-[1.02] transition duration-300"
                  />
                  <div className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-stone-200 opacity-0 group-hover:opacity-100 transition">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </div>
                  {post.media_urls.length > 1 && (
                    <span className="absolute bottom-2 right-2 text-[11px] px-2 py-0.5 rounded-full bg-black/75 text-amber-300 border border-amber-500/40">
                      +{post.media_urls.length - 1} รูป
                    </span>
                  )}
                </div>
              )}

              <div className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {post.title && <h3 className="text-sm font-semibold text-stone-100">{post.title}</h3>}
                    <span className="text-[11px] text-stone-500">{formatDate(post.created_at)}</span>
                  </div>
                  <AdminActions
                    isMythic={isMythic}
                    small
                    onEdit={() => onEditPost(post)}
                    onDelete={() => onDeletePost(post.id)}
                  />
                </div>
                {post.content && (
                  <p className="text-xs text-stone-400 whitespace-pre-wrap leading-relaxed">{post.content}</p>
                )}
                <TagList tags={post.tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />
                <PostInteractions postId={post.id} session={session} isMythic={isMythic} compact />
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  // 3. SHOWCASE GRID
  if (layoutType === 'showcase') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {posts.map((post) => {
          const requiredTier = TIERS[post.min_tier] || TIERS.common
          if (getTierLevel(currentTier) < getTierLevel(post.min_tier)) {
            return <LockedCard key={post.id} requiredTier={requiredTier} compact />
          }

          const hasImages = Array.isArray(post.media_urls) && post.media_urls.length > 0

          return (
            <article
              key={post.id}
              className="rounded-xl bg-[#14121b] border border-stone-800 hover:border-amber-500/40 overflow-hidden flex flex-col justify-between transition shadow-lg"
            >
              <div>
                {hasImages && (
                  <div
                    className="aspect-video bg-black/60 overflow-hidden cursor-zoom-in relative border-b border-stone-800"
                    onClick={() => onOpenLightbox(post.media_urls, 0)}
                  >
                    <img
                      src={post.media_urls[0]}
                      alt={post.title || ''}
                      className="w-full h-full object-contain hover:scale-[1.02] transition duration-300"
                    />
                    {post.media_urls.length > 1 && (
                      <span className="absolute bottom-2 right-2 text-[11px] px-2 py-0.5 rounded-full bg-black/80 text-amber-300 border border-amber-500/40">
                        {post.media_urls.length} ภาพตัวอย่าง
                      </span>
                    )}
                  </div>
                )}

                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-stone-100">
                        {post.title || 'ผลงานไม่มีชื่อ'}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-stone-500">{formatDate(post.created_at)}</span>
                        {post.min_tier !== 'common' && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${requiredTier.badge}`}>
                            {requiredTier.label}+
                          </span>
                        )}
                      </div>
                    </div>
                    <AdminActions
                      isMythic={isMythic}
                      onEdit={() => onEditPost(post)}
                      onDelete={() => onDeletePost(post.id)}
                    />
                  </div>

                  <p className="text-sm text-stone-300 whitespace-pre-wrap leading-relaxed">
                    {post.content}
                  </p>

                  <TagList tags={post.tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />
                </div>
              </div>

              <div className="px-5 pb-4 space-y-2">
                {post.external_url && (
                  <a
                    href={post.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2 px-4 rounded-lg bg-amber-600/15 hover:bg-amber-600/25 border border-amber-500/40 text-amber-300 text-xs font-medium flex items-center justify-center gap-2 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> เปิดใช้งาน / ดูรายละเอียดผลงาน
                  </a>
                )}
                <PostInteractions postId={post.id} session={session} isMythic={isMythic} compact />
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  // 4. NOVEL
  if (layoutType === 'novel') {
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {posts.map((post) => {
            const requiredTier = TIERS[post.min_tier] || TIERS.common
            if (getTierLevel(currentTier) < getTierLevel(post.min_tier)) {
              return <LockedCard key={post.id} requiredTier={requiredTier} compact />
            }

            const coverUrl = Array.isArray(post.media_urls) && post.media_urls[0]

            return (
              <article
                key={post.id}
                className="rounded-xl bg-[#14121b] border border-stone-800 hover:border-amber-500/40 p-5 flex flex-col justify-between transition"
              >
                <div className="flex gap-4">
                  {coverUrl && (
                    <img
                      src={coverUrl}
                      alt={post.title || ''}
                      onClick={() => onOpenLightbox(post.media_urls, 0)}
                      className="w-24 h-36 object-cover rounded-lg border border-stone-700 shrink-0 cursor-zoom-in shadow-md"
                    />
                  )}
                  <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif-occ text-lg font-bold text-amber-200 leading-snug">
                          {post.title || 'บันทึกไร้ชื่อเรื่อง'}
                        </h3>
                        <AdminActions
                          isMythic={isMythic}
                          onEdit={() => onEditPost(post)}
                          onDelete={() => onDeletePost(post.id)}
                        />
                      </div>
                      <p className="text-xs text-stone-400 line-clamp-3 leading-relaxed">
                        {post.content}
                      </p>
                      <TagList tags={post.tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={() => setReadingNovel(post)}
                        className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold transition cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> เปิดอ่าน
                      </button>
                      {post.external_url && (
                        <a
                          href={post.external_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-stone-700 hover:border-amber-500/40 text-stone-300 hover:text-amber-300 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> อ่านบนเว็บภายนอก
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <PostInteractions postId={post.id} session={session} isMythic={isMythic} compact />
              </article>
            )
          })}
        </div>

        {readingNovel && (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setReadingNovel(null)}
          >
            <div
              className="bg-[#121018] border border-amber-500/30 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-stone-800 flex items-center justify-between bg-[#171420]">
                <div>
                  <h3 className="font-serif-occ text-xl font-bold text-amber-200">
                    {readingNovel.title || 'บันทึกไร้ชื่อเรื่อง'}
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">{formatDate(readingNovel.created_at)}</p>
                </div>
                <button onClick={() => setReadingNovel(null)} className="text-stone-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 sm:p-8 overflow-y-auto space-y-5">
                <p className="text-stone-200 text-base leading-8 whitespace-pre-wrap font-serif-occ">
                  {readingNovel.content}
                </p>
                {readingNovel.external_url && (
                  <div className="pt-4 border-t border-stone-800">
                    <a
                      href={readingNovel.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300"
                    >
                      <ExternalLink className="w-4 h-4" /> อ่านตอนต่อไปที่ลิงก์ต้นฉบับ
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  // 5. VIDEO & MEDIA
  if (layoutType === 'video') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {posts.map((post) => {
          const requiredTier = TIERS[post.min_tier] || TIERS.common
          if (getTierLevel(currentTier) < getTierLevel(post.min_tier)) {
            return <LockedCard key={post.id} requiredTier={requiredTier} compact />
          }

          const embedUrl = getYouTubeEmbedUrl(post.external_url)

          return (
            <article
              key={post.id}
              className="rounded-xl bg-[#14121b] border border-stone-800 overflow-hidden flex flex-col justify-between"
            >
              <div>
                {embedUrl ? (
                  <div className="aspect-video bg-black border-b border-stone-800">
                    <iframe
                      src={embedUrl}
                      title={post.title || 'video'}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : Array.isArray(post.media_urls) && post.media_urls.length > 0 ? (
                  <div
                    className="aspect-video bg-black/60 cursor-zoom-in border-b border-stone-800"
                    onClick={() => onOpenLightbox(post.media_urls, 0)}
                  >
                    <img src={post.media_urls[0]} alt="" className="w-full h-full object-contain" />
                  </div>
                ) : null}

                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {post.title && <h3 className="font-semibold text-stone-100">{post.title}</h3>}
                      <span className="text-[11px] text-stone-500">{formatDate(post.created_at)}</span>
                    </div>
                    <AdminActions
                      isMythic={isMythic}
                      onEdit={() => onEditPost(post)}
                      onDelete={() => onDeletePost(post.id)}
                    />
                  </div>
                  <p className="text-sm text-stone-300 whitespace-pre-wrap">{post.content}</p>
                  <TagList tags={post.tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />
                </div>
              </div>

              <div className="px-4 pb-4 space-y-2">
                {post.external_url && !embedUrl && (
                  <a
                    href={post.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 border border-amber-500/30 bg-amber-950/30 px-3 py-1.5 rounded-lg"
                  >
                    <Play className="w-3.5 h-3.5" /> เปิดดูสื่อภายนอก
                  </a>
                )}
                <PostInteractions postId={post.id} session={session} isMythic={isMythic} compact />
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  // 6. FEED
  return (
    <div className="space-y-5">
      {posts.map((post) => {
        const requiredTier = TIERS[post.min_tier] || TIERS.common
        if (getTierLevel(currentTier) < getTierLevel(post.min_tier)) {
          return <LockedCard key={post.id} requiredTier={requiredTier} />
        }

        return (
          <article
            key={post.id}
            className="p-5 sm:p-6 rounded-xl bg-[#14121b] border border-stone-800 hover:border-stone-700 transition space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                {post.title && <h3 className="text-lg font-semibold text-stone-100">{post.title}</h3>}
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-stone-500">{formatDate(post.created_at)}</span>
                  {post.min_tier !== 'common' && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${requiredTier.badge}`}>
                      {requiredTier.label}+
                    </span>
                  )}
                </div>
              </div>

              <AdminActions
                isMythic={isMythic}
                onEdit={() => onEditPost(post)}
                onDelete={() => onDeletePost(post.id)}
              />
            </div>

            <p className="text-sm text-stone-300 whitespace-pre-wrap leading-relaxed">
              {post.content}
            </p>

            <TagList tags={post.tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />

            <FacebookPhotoGrid images={post.media_urls} onOpenLightbox={onOpenLightbox} />

            {post.external_url && (
              <a
                href={post.external_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 border border-amber-500/30 bg-amber-950/30 px-3 py-1.5 rounded-lg"
              >
                <ExternalLink className="w-3.5 h-3.5" /> เปิดดูลิงก์ที่แนบไว้
              </a>
            )}

            <PostInteractions postId={post.id} session={session} isMythic={isMythic} />
          </article>
        )
      })}
    </div>
  )
}