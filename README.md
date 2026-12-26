# 🏎️ Hot Stunt Tracks 3D (2P) · เกมรถแข่งฮอตวิลล์ 3D

เล่นออนไลน์ / Play: https://fairable-game-studio.github.io/hot-stunt-tracks-2p/

เกมรถของเล่นสตันท์ 3D บนเว็บ เล่นบนมือถือได้ รองรับ 1 คน, 2 คนจอเดียว และออนไลน์ 2–4 คน
A 3D browser toy stunt-car game for phones: 1P vs AI, 2P split-screen and online 2–4P.

## ฟีเจอร์ / Features
1. **รถของเล่น 60 คัน** ใน 6 หมวด: สปอร์ต, รถบรรทุก/กู้ภัย, สัตว์และไดโนเสาร์, กระดูก/ผี/อวกาศ, ซูเปอร์ฮีโร่และฮอตวิลล์คลาสสิก, รถประหลาดและรถก่อสร้าง
2. **ลูกรางส้ม** แบบริบบิ้น 3D: ลูป 360° ที่รถกลับหัว, ท่อหมุน, โค้งชัน, แรมป์กระโดด และประตูบูสต์ ⚡
3. **4 ลูกราง**: Giant Loop Arena, Corkscrew Speedway, Mega Jump Sky Track และ 🛠️ ต่อรางเอง
4. **มุมกล้อง**: ไล่ตามหลัง, กระโปรงหน้ารถ, มุมกว้างเห็นทั้งลูป
5. **โหมด**: 1 คนแข่งกับ AI 5 คัน, 2 คนจอเดียวพร้อม 🔄 หมุนจอ P2, ออนไลน์ 2–4 คน

## เทคนิค / Tech
- ไฟล์เดียว `index.html` รวม Three.js r160 ไว้ในตัว ไม่มีคำขอไปเซิร์ฟเวอร์ภายนอก (ยกเว้น WebSocket ออนไลน์ของ Supabase Realtime)
- PWA เล่นออฟไลน์ได้: `sw.js` แบบ network-first พร้อมแคชสำรอง, `manifest.json`, ไอคอน
- สร้างไฟล์: `python3 src/build.py` · ทดสอบ: `python3 test/stunt.py [URL]`
