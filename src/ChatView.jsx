import { useState, useEffect, useRef } from 'react'
import { supabase } from './supabaseClient'
import { TIERS } from './constants'
import { Send, Lock, Trash2, Users, Sparkles, MessageCircle, User, LogIn } from 'lucide-react'

export default function ChatView({ session, profile, onLogin }) {
  const [room, setRoom] = useState('general') // 'general' | 'tarot_club' | 'direct'
  const [messages, setMessages] = useState([])
  const [members, setMembers] = useState([])
  const [partner, setPartner] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  const userId = session?.user?.id
  const currentTier = profile?.tier || 'common'
  const isMythic = currentTier === 'mythic'
  const canEnterTarotClub = currentTier === 'legendary' || currentTier === 'mythic'

  // ดึงรายชื่อสมาชิกสำหรับแชทส่วนตัว 1-ต่อ-1
  useEffect(() => {
    if (!userId) return
    supabase.rpc('get_public_members').then(({ data }) => {
      if (data) {
        const others = data.filter((m) => m.id !== userId)
        setMembers(others)
        if (!partner && others.length > 0) {
          const theFool = others.find((m) => m.tier === 'mythic')
          setPartner(theFool || others[0])
        }
      }
    })
  }, [userId])

  // โหลดข้อความและเปิดรับข้อความแบบ Realtime
  useEffect(() => {
    if (!userId) return
    if (room === 'tarot_club' && !canEnterTarotClub) {
      setMessages([])
      return
    }
    if (room === 'direct' && !partner) {
      setMessages([])
      return
    }

    fetchMessages()

    const channel = supabase
      .channel(`chat-${room}-${partner?.id || 'all'}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const msg = payload.new
          if (msg.room_type !== room) return
          if (room === 'direct') {
            const isMatch =
              (msg.sender_id === userId && msg.recipient_id === partner?.id) ||
              (msg.sender_id === partner?.id && msg.recipient_id === userId)
            if (!isMatch) return
          }
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          setMessages((prev) => prev.filter((m) => m.id !== payload.old.id))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [room, partner?.id, userId, canEnterTarotClub])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function fetchMessages() {
    setLoading(true)
    let query = supabase
      .from('chat_messages')
      .select('*')
      .eq('room_type', room)
      .order('created_at', { ascending: true })
      .limit(100)

    if (room === 'direct' && partner) {
      query = query.or(
        `and(sender_id.eq.${userId},recipient_id.eq.${partner.id}),and(sender_id.eq.${partner.id},recipient_id.eq.${userId})`
      )
    }

    const { data } = await query
    if (data) setMessages(data)
    setLoading(false)
  }

  async function handleSend(e) {
    e.preventDefault()
    if (!text.trim() || !userId || sending) return
    if (room === 'direct' && !partner) return

    setSending(true)
    const content = text.trim()
    setText('')

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        room_type: room,
        sender_id: userId,
        recipient_id: room === 'direct' ? partner.id : null,
        content,
      })
      .select('*')
      .single()

    if (!error && data) {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]))
    }
    setSending(false)
  }

  async function handleDelete(id) {
    setMessages((prev) => prev.filter((m) => m.id !== id))
    await supabase.from('chat_messages').delete().eq('id', id)
  }

  if (!session) {
    return (
      <div className="p-8 rounded-2xl bg-[#14121b] border border-stone-800 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-amber-950/40 border border-amber-500/40 flex items-center justify-center text-amber-300">
          <MessageCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="font-serif-occ text-lg font-bold text-stone-100">ห้องสนทนาเหนือสายหมอก</h3>
          <p className="text-xs text-stone-400">กรุณาเข้าสู่ระบบด้วย Google เพื่อเข้าร่วมพูดคุยและส่งสารลับ</p>
        </div>
        <button
          onClick={onLogin}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm cursor-pointer"
        >
          <LogIn className="w-4 h-4" /> เข้าสู่ระบบด้วย Google
        </button>
      </div>
    )
  }

  const formatTime = (str) =>
    new Date(str).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="rounded-2xl bg-[#14121b] border border-stone-800 overflow-hidden flex flex-col h-[72vh] min-h-[480px]">
      {/* แถบเลือกห้องแชททั้ง 3 โหมด */}
      <div className="grid grid-cols-3 border-b border-stone-800 bg-[#181522] text-xs sm:text-sm">
        <button
          onClick={() => setRoom('general')}
          className={`py-3 px-2 flex items-center justify-center gap-1.5 transition cursor-pointer ${
            room === 'general'
              ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20 font-medium'
              : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span className="truncate">ลานสายหมอก</span>
        </button>

        <button
          onClick={() => setRoom('tarot_club')}
          className={`py-3 px-2 flex items-center justify-center gap-1.5 transition cursor-pointer ${
            room === 'tarot_club'
              ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20 font-medium'
              : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          {canEnterTarotClub ? (
            <Sparkles className="w-4 h-4 shrink-0" />
          ) : (
            <Lock className="w-3.5 h-3.5 shrink-0 text-stone-500" />
          )}
          <span className="truncate">สมาคมไพ่ทาโรต์</span>
        </button>

        <button
          onClick={() => setRoom('direct')}
          className={`py-3 px-2 flex items-center justify-center gap-1.5 transition cursor-pointer ${
            room === 'direct'
              ? 'text-amber-300 border-b-2 border-amber-400 bg-amber-950/20 font-medium'
              : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">สารลับส่วนตัว</span>
        </button>
      </div>

      {/* ตัวเลือกคู่สนทนาสำหรับโหมดแชทส่วนตัว */}
      {room === 'direct' && (
        <div className="px-4 py-2.5 border-b border-stone-800 bg-[#100e17] flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] text-stone-500 shrink-0">คุยกับ:</span>
          {members.length === 0 ? (
            <span className="text-xs text-stone-500">ยังไม่มีสมาชิกท่านอื่นในระบบ</span>
          ) : (
            members.map((m) => {
              const isSelected = partner?.id === m.id
              return (
                <button
                  key={m.id}
                  onClick={() => setPartner(m)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border shrink-0 transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                      : 'bg-[#171422] border-stone-800 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {m.avatar_url ? (
                    <img
                      src={m.avatar_url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                  <span>{m.tarot_card || m.full_name || 'ผู้มาเยือน'}</span>
                </button>
              )
            })
          )}
        </div>
      )}

      {/* พื้นที่แสดงข้อความ */}
      {room === 'tarot_club' && !canEnterTarotClub ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-stone-900 border border-amber-500/30 flex items-center justify-center text-amber-400/80">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-serif-occ text-lg font-bold text-stone-200">
            ห้องประชุมลับสมาคมไพ่ทาโรต์
          </h3>
          <p className="text-xs text-stone-400 max-w-xs leading-relaxed">
            โต๊ะยาวสีบรอนซ์กลางสายหมอกสีเทาเปิดรับเฉพาะสมาชิกผู้ถือครองไพ่ระดับ{' '}
            <span className="text-amber-300 font-medium">Legendary</span> ขึ้นไปเท่านั้น
          </p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#0d0b13]">
            {loading ? (
              <p className="text-xs text-stone-500 text-center py-8">กำลังเปิดสายหมอก...</p>
            ) : messages.length === 0 ? (
              <div className="text-center py-12 space-y-1">
                <p className="text-sm text-stone-400 font-serif-occ">
                  {room === 'tarot_club'
                    ? '✦ ยินดีต้อนรับสู่การประชุมสมาคมไพ่ทาโรต์ ✦'
                    : room === 'direct'
                      ? `เริ่มต้นส่งสารลับถึง ${partner?.tarot_card || partner?.full_name || ''}`
                      : 'ยังไม่มีข้อความในลานสายหมอก เริ่มทักทายได้เลย'}
                </p>
                <p className="text-[11px] text-stone-600">ข้อความจะแสดงผลแบบเรียลไทม์ทันที</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.sender_id === userId
                const tierInfo = TIERS[msg.sender_tier] || TIERS.common
                const canDelete = isOwn || isMythic

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${isOwn ? 'flex-row-reverse' : ''}`}
                  >
                    {msg.sender_avatar ? (
                      <img
                        src={msg.sender_avatar}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full border border-stone-700 object-cover shrink-0 mt-0.5"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-stone-400 shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}

                    <div className={`max-w-[78%] space-y-1 ${isOwn ? 'items-end flex flex-col' : ''}`}>
                      <div className={`flex items-center gap-1.5 flex-wrap ${isOwn ? 'justify-end' : ''}`}>
                        <span className="text-xs font-medium text-stone-300">
                          {msg.sender_name || 'ผู้มาเยือน'}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full border ${tierInfo.badge}`}>
                          {msg.sender_tarot || tierInfo.label}
                        </span>
                        <span className="text-[10px] text-stone-600">{formatTime(msg.created_at)}</span>
                      </div>

                      <div className={`flex items-center gap-1.5 ${isOwn ? 'flex-row-reverse' : ''}`}>
                        <div
                          className={`px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words leading-relaxed ${
                            isOwn
                              ? 'bg-amber-600/20 border border-amber-500/40 text-stone-100 rounded-tr-sm'
                              : 'bg-[#171422] border border-stone-800 text-stone-200 rounded-tl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(msg.id)}
                            className="text-stone-700 hover:text-red-400 p-1 cursor-pointer shrink-0"
                            title="ลบข้อความ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* ช่องพิมพ์ข้อความ */}
          <form onSubmit={handleSend} className="p-3 border-t border-stone-800 bg-[#14121b] flex gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={room === 'direct' && !partner}
              placeholder={
                room === 'tarot_club'
                  ? 'กล่าวถ้อยคำในสมาคมไพ่ทาโรต์...'
                  : room === 'direct'
                    ? 'พิมพ์สารลับส่วนตัว...'
                    : 'พิมพ์ข้อความถึงลานสายหมอก...'
              }
              className="flex-1 bg-[#0c0a12] border border-stone-700 focus:border-amber-500/60 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-stone-100 placeholder:text-stone-500"
            />
            <button
              type="submit"
              disabled={sending || !text.trim() || (room === 'direct' && !partner)}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">ส่ง</span>
            </button>
          </form>
        </>
      )}
    </div>
  )
}