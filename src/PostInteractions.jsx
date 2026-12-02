import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { TIERS } from './constants'
import { Flame, Sparkles, Eye, MessageSquare, Send, Trash2, User } from 'lucide-react'

const REACTION_TYPES = [
  { key: 'candle', label: 'จุดเทียน', icon: Flame, activeClass: 'bg-amber-950/70 border-amber-500/70 text-amber-300' },
  { key: 'pray', label: 'สวดภาวนา', icon: Sparkles, activeClass: 'bg-purple-950/70 border-purple-500/70 text-purple-300' },
  { key: 'witness', label: 'เฝ้ามอง', icon: Eye, activeClass: 'bg-sky-950/70 border-sky-500/70 text-sky-300' },
]

export default function PostInteractions({ postId, session, isMythic, compact = false }) {
  const [reactions, setReactions] = useState([])
  const [comments, setComments] = useState([])
  const [showComments, setShowComments] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')

  const userId = session?.user?.id

  useEffect(() => {
    fetchInteractions()
  }, [postId])

  async function fetchInteractions() {
    const [{ data: rData }, { data: cData }] = await Promise.all([
      supabase.from('post_reactions').select('id, user_id, reaction_type').eq('post_id', postId),
      supabase
        .from('post_comments')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: true }),
    ])
    if (rData) setReactions(rData)
    if (cData) setComments(cData)
  }

  async function handleToggleReaction(type) {
    if (!userId) {
      setNotice('กรุณาเข้าสู่ระบบด้วย Google เพื่อร่วมตอบสนองบันทึก')
      setTimeout(() => setNotice(''), 3000)
      return
    }

    const existing = reactions.find((r) => r.user_id === userId && r.reaction_type === type)

    if (existing) {
      setReactions((prev) => prev.filter((r) => r.id !== existing.id))
      await supabase.from('post_reactions').delete().eq('id', existing.id)
    } else {
      const { data, error } = await supabase
        .from('post_reactions')
        .insert({ post_id: postId, user_id: userId, reaction_type: type })
        .select('id, user_id, reaction_type')
        .single()
      if (!error && data) {
        setReactions((prev) => [...prev, data])
      }
    }
  }

  async function handleAddComment(e) {
    e.preventDefault()
    if (!userId || !newComment.trim()) return
    setSubmitting(true)
    const { data, error } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        user_id: userId,
        content: newComment.trim(),
      })
      .select('*')
      .single()
    setSubmitting(false)

    if (!error && data) {
      setComments((prev) => [...prev, data])
      setNewComment('')
    }
  }

  async function handleDeleteComment(commentId) {
    const { error } = await supabase.from('post_comments').delete().eq('id', commentId)
    if (!error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId))
    }
  }

  return (
    <div className="pt-3 mt-3 border-t border-stone-800/80 space-y-3">
      {/* แถบปุ่ม Reaction + ปุ่มเปิดคอมเมนต์ */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {REACTION_TYPES.map((item) => {
            const Icon = item.icon
            const count = reactions.filter((r) => r.reaction_type === item.key).length
            const isReacted = userId && reactions.some((r) => r.user_id === userId && r.reaction_type === item.key)
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleToggleReaction(item.key)}
                title={item.label}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                  isReacted
                    ? item.activeClass
                    : 'bg-[#0e0c14] border-stone-800 text-stone-400 hover:border-stone-600 hover:text-stone-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {!compact && <span>{item.label}</span>}
                {count > 0 && <span className="font-semibold">{count}</span>}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowComments((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
            showComments
              ? 'bg-stone-800 border-stone-600 text-stone-100'
              : 'bg-transparent border-stone-800 text-stone-400 hover:border-stone-600 hover:text-stone-200'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{comments.length > 0 ? `ความเห็น (${comments.length})` : 'แสดงความเห็น'}</span>
        </button>
      </div>

      {notice && (
        <p className="text-xs text-amber-400/90">{notice}</p>
      )}

      {/* กล่องคอมเมนต์ */}
      {showComments && (
        <div className="space-y-3 pt-1">
          {comments.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-2">ยังไม่มีเสียงสะท้อนในบันทึกนี้</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {comments.map((c) => {
                const tierInfo = TIERS[c.author_tier] || TIERS.common
                const canDelete = isMythic || (userId && userId === c.user_id)
                return (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-lg bg-[#0d0b13] border border-stone-800/80 flex items-start gap-2.5"
                  >
                    {c.author_avatar ? (
                      <img
                        src={c.author_avatar}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full border border-stone-700 object-cover shrink-0 mt-0.5"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-stone-800 flex items-center justify-center text-stone-400 shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-medium text-stone-200">
                            {c.author_name || 'ผู้มาเยือน'}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full border ${tierInfo.badge}`}>
                            {c.author_tarot || tierInfo.label}
                          </span>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            className="text-stone-600 hover:text-red-400 cursor-pointer shrink-0"
                            title="ลบความเห็น"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-stone-300 mt-1 whitespace-pre-wrap leading-relaxed">
                        {c.content}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* ฟอร์มพิมพ์คอมเมนต์ */}
          {userId ? (
            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="ฝากข้อความไว้เหนือสายหมอก..."
                className="flex-1 bg-[#0d0b13] border border-stone-700 focus:border-amber-500/60 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-stone-200"
              />
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs flex items-center gap-1 transition cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" /> ส่ง
              </button>
            </form>
          ) : (
            <p className="text-[11px] text-stone-500 text-center">
              เข้าสู่ระบบด้วย Google เพื่อร่วมแสดงความคิดเห็น
            </p>
          )}
        </div>
      )}
    </div>
  )
}