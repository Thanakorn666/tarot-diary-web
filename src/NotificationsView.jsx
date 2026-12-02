import { Bell, CheckCheck, Trash2, MessageSquare, Flame, Mail, Crown, LogIn } from 'lucide-react'

const TYPE_META = {
  comment: { icon: MessageSquare, color: 'text-sky-400 bg-sky-950/50 border-sky-700/40' },
  reaction: { icon: Flame, color: 'text-amber-400 bg-amber-950/50 border-amber-700/40' },
  direct_message: { icon: Mail, color: 'text-purple-400 bg-purple-950/50 border-purple-700/40' },
  tier_upgrade: { icon: Crown, color: 'text-yellow-300 bg-yellow-950/50 border-yellow-600/40' },
}

export default function NotificationsView({
  session,
  notifications,
  onMarkAllRead,
  onMarkOneRead,
  onDeleteOne,
  onOpenChat,
  onLogin,
}) {
  if (!session) {
    return (
      <div className="p-8 rounded-2xl bg-[#14121b] border border-stone-800 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-amber-950/40 border border-amber-500/40 flex items-center justify-center text-amber-300">
          <Bell className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="font-serif-occ text-lg font-bold text-stone-100">เสียงกระซิบแห่งการแจ้งเตือน</h3>
          <p className="text-xs text-stone-400">เข้าสู่ระบบด้วย Google เพื่อรับแจ้งเตือนข้อความและอัปเดตแรงก์ของคุณ</p>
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

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const formatDate = (str) =>
    new Date(str).toLocaleDateString('th-TH', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <button
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-600/15 hover:bg-amber-600/25 border border-amber-500/40 text-amber-300 transition cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> ทำเครื่องหมายว่าอ่านทั้งหมดแล้ว ({unreadCount})
          </button>
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-stone-800 rounded-xl text-stone-500 text-sm">
          ยังไม่มีการแจ้งเตือนในขณะนี้
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.comment
            const Icon = meta.icon
            return (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.is_read) onMarkOneRead(n.id)
                  if (n.type === 'direct_message') onOpenChat()
                }}
                className={`p-4 rounded-xl border transition flex items-start gap-3 cursor-pointer ${
                  n.is_read
                    ? 'bg-[#121018] border-stone-800/80 text-stone-400'
                    : 'bg-[#191524] border-amber-500/40 text-stone-100'
                }`}
              >
                <div className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${meta.color}`}>
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm leading-relaxed">{n.message}</p>
                  <div className="flex items-center gap-2 text-[11px] text-stone-500">
                    <span>{formatDate(n.created_at)}</span>
                    {!n.is_read && (
                      <span className="text-amber-400 font-medium">• ใหม่</span>
                    )}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteOne(n.id)
                  }}
                  className="text-stone-600 hover:text-red-400 p-1 cursor-pointer shrink-0"
                  title="ลบแจ้งเตือน"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}