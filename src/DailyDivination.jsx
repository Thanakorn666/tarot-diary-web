import { useState, useEffect } from 'react'
import { Sparkles, X, Shuffle } from 'lucide-react'

const DIVINATION_DECK = [
  { num: '0', name: 'The Fool', message: 'การเริ่มต้นใหม่ที่ไม่คาดฝันกำลังรออยู่ จงก้าวออกไปโดยไม่แบกความกังวลเดิมไว้' },
  { num: 'I', name: 'The Magician', message: 'เครื่องมือและศักยภาพอยู่ในมือคุณครบแล้ว วันนี้เหมาะกับการลงมือทำสิ่งที่คิดไว้' },
  { num: 'II', name: 'The High Priestess', message: 'ฟังเสียงสัญชาตญาณให้มากกว่าเสียงรอบข้าง คำตอบบางอย่างซ่อนอยู่ในความเงียบ' },
  { num: 'III', name: 'The Empress', message: 'เป็นวันที่อุดมสมบูรณ์ด้วยความคิดสร้างสรรค์ จงให้เวลากับสิ่งที่คุณรัก' },
  { num: 'IV', name: 'The Emperor', message: 'ระเบียบและความชัดเจนจะพาคุณผ่านเรื่องยุ่งยาก วางโครงสร้างให้มั่นคงก่อนเดินต่อ' },
  { num: 'V', name: 'The Hierophant', message: 'ความรู้จากประสบการณ์หรือคำแนะนำของผู้รู้จะช่วยเปิดมุมมองใหม่ในวันนี้' },
  { num: 'VI', name: 'The Lovers', message: 'ทางเลือกสำคัญต้องการความซื่อสัตย์ต่อใจตัวเอง เลือกเส้นทางที่คุณจะไม่เสียใจภายหลัง' },
  { num: 'VII', name: 'The Chariot', message: 'แรงผลักดันกำลังพุ่งสูง คุมทิศทางให้มั่นแล้วเดินหน้าต่อโดยไม่ต้องลังเล' },
  { num: 'VIII', name: 'Strength', message: 'ความนิ่งและความอ่อนโยนคือพลังที่แข็งแกร่งที่สุด อย่าปล่อยให้อารมณ์นำทาง' },
  { num: 'IX', name: 'The Hermit', message: 'การถอยออกมาอยู่กับตัวเองชั่วครู่จะช่วยให้เห็นแสงสว่างที่มองข้ามไป' },
  { num: 'X', name: 'Wheel of Fortune', message: 'วงล้อแห่งโชคชะตากำลังหมุน จงยืดหยุ่นและพร้อมรับจังหวะดีๆ ที่กำลังจะเข้ามา' },
  { num: 'XI', name: 'Justice', message: 'ความเที่ยงตรงและการตัดสินใจด้วยเหตุผลจะนำพาผลลัพธ์ที่ยุติธรรมกลับมาหาคุณ' },
  { num: 'XII', name: 'The Hanged Man', message: 'ลองหยุดพักและมองปัญหาจากมุมกลับด้าน บางครั้งการช้าลงคือทางลัดที่ดีที่สุด' },
  { num: 'XIII', name: 'Death', message: 'การปิดฉากเรื่องเก่าไม่ใช่จุดจบ แต่คือการเปิดพื้นที่ให้บทใหม่ที่ดีกว่าเริ่มต้นขึ้น' },
  { num: 'XIV', name: 'Temperance', message: 'ความสมดุลคือกุญแจของวันนี้ ค่อยๆ ผสานเรื่องงานและการพักผ่อนให้ลงตัว' },
  { num: 'XV', name: 'The Devil', message: 'ระวังความเคยชินหรือสิ่งล่อใจที่ดึงเวลาคุณไป คุณมีอำนาจปลดโซ่ตรวนนั้นออกได้เสมอ' },
  { num: 'XVI', name: 'The Tower', message: 'ความเปลี่ยนแปลงกะทันหันช่วยรื้อสิ่งที่ไม่มั่นคงออกไป เพื่อให้คุณสร้างฐานใหม่ที่แข็งแรงกว่า' },
  { num: 'XVII', name: 'The Star', message: 'ความหวังและแรงบันดาลใจกำลังส่องสว่าง เดินตามเป้าหมายระยะยาวของคุณต่อไปได้อย่างมั่นใจ' },
  { num: 'XVIII', name: 'The Moon', message: 'บางเรื่องยังคลุมเครือเหมือนอยู่ท่ามกลางสายหมอก อย่าเพิ่งด่วนสรุปจนกว่าจะเห็นความจริงทั้งหมด' },
  { num: 'XIX', name: 'The Sun', message: 'พลังงานสดใสและความสำเร็จเล็กๆ กำลังรออยู่ แบ่งปันรอยยิ้มและเรื่องดีๆ ให้คนรอบข้าง' },
  { num: 'XX', name: 'Judgement', message: 'ถึงเวลาทบทวนสิ่งที่ผ่านมาและปลดปล่อยความผิดพลาดเก่าๆ เพื่อก้าวสู่ระดับที่สูงขึ้น' },
  { num: 'XXI', name: 'The World', message: 'วงรอบหนึ่งกำลังจบลงอย่างงดงาม จงภูมิใจกับความก้าวหน้าทั้งหมดที่คุณสร้างมา' },
]

function getTodayKey() {
  const now = new Date()
  return `fool-divination-${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
}

export default function DailyDivination() {
  const [open, setOpen] = useState(false)
  const [card, setCard] = useState(null)
  const [shuffling, setShuffling] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(getTodayKey())
    if (saved) {
      try {
        setCard(JSON.parse(saved))
      } catch {
        setCard(null)
      }
    }
  }, [])

  function drawCard() {
    setShuffling(true)
    setTimeout(() => {
      const picked = DIVINATION_DECK[Math.floor(Math.random() * DIVINATION_DECK.length)]
      setCard(picked)
      localStorage.setItem(getTodayKey(), JSON.stringify(picked))
      setShuffling(false)
    }, 350)
  }

  function handleOpen() {
    setOpen(true)
    if (!card) drawCard()
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="w-full py-2 px-3 rounded-lg bg-[#181522] hover:bg-amber-950/30 border border-stone-800 hover:border-amber-500/40 text-stone-300 hover:text-amber-200 text-xs flex items-center justify-between transition cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          เสี่ยงทายประจำวัน
        </span>
        {card && (
          <span className="text-[10px] text-amber-400/80 font-serif-occ truncate max-w-[90px]">
            {card.num}. {card.name}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-[#12101a] border-2 border-amber-500/40 rounded-2xl w-full max-w-sm p-6 text-center space-y-5 shadow-[0_0_50px_rgba(217,119,6,0.18)] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-stone-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.3em] text-amber-400/80 font-serif-occ">
                Daily Divination
              </p>
              <h3 className="font-serif-occ text-lg font-bold text-stone-100">
                คำทำนายเหนือสายหมอก
              </h3>
            </div>

            <div
              className={`border border-amber-500/30 rounded-xl p-6 bg-gradient-to-b from-[#1a1626] to-[#100e17] space-y-4 transition duration-300 ${
                shuffling ? 'opacity-40 scale-95' : 'opacity-100 scale-100'
              }`}
            >
              {card ? (
                <>
                  <p className="font-serif-occ text-sm tracking-[0.3em] text-amber-400">
                    ✦ {card.num} ✦
                  </p>
                  <h4 className="font-serif-occ text-2xl font-bold text-amber-200 tracking-wide">
                    {card.name}
                  </h4>
                  <div className="w-12 h-px bg-amber-500/40 mx-auto" />
                  <p className="text-sm text-stone-300 leading-relaxed">
                    “{card.message}”
                  </p>
                </>
              ) : (
                <p className="text-sm text-stone-400 py-8">กำลังเปิดสายหมอก...</p>
              )}
            </div>

            <button
              type="button"
              onClick={drawCard}
              disabled={shuffling}
              className="w-full py-2.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 text-amber-200 text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {shuffling ? 'กำลังสับสำรับ...' : 'สับไพ่เสี่ยงทายใหม่อีกครั้ง'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}