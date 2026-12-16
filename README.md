# GREEN CITY: UDON THANI ADVENTURE
เกมพิกเซลอาร์ตสอนสิ่งแวดล้อม (HTML5 Canvas + Vanilla JS, ไม่ใช้ไลบรารีภายนอก)

## วิธีเล่น
เกมนี้ออกแบบให้เล่นบนคอมพิวเตอร์ที่มีคีย์บอร์ดและเมาส์เท่านั้น เปิด `index.html` ด้วย Chrome หรือ Edge ได้โดยตรง หรือรัน `serve.ps1` แล้วเปิด `http://localhost:8765/` บนคอมเครื่องเดียวกัน เกมเล่นออฟไลน์ได้

สามารถเผยแพร่เกมด้วย GitHub Pages ตามหัวข้อด้านล่างได้ โดยอุปกรณ์เคลื่อนที่จะแสดงข้อความแจ้งให้เล่นบนคอมพิวเตอร์

## โครงสร้าง
- `index.html` ไฟล์เกมสำเร็จรูป (สร้างจาก build.py)
- `serve.ps1` เซิร์ฟเวอร์เฉพาะเครื่องสำหรับเปิดเกมบนคอมเครื่องนี้
- `.github/workflows/pages.yml` workflow สำหรับเผยแพร่เกมด้วย GitHub Pages
- `src/index.template.html`, `src/style.css`, `src/game.js` โค้ดต้นฉบับ
- `assets/green_city_sprite_sheet.png` sprite sheet ชุดภาพใหม่ที่ใช้กับฉากภารกิจและ HUD
- `assets/female_character_sprite_sheet.png` sprite sheet ตัวละครจากผู้ใช้; ใช้แทนเฟรมยืน เดิน และวิ่งหันขวาของตัวละครหญิง
- `assets/walk_mask_1364x768.png` พื้นที่สีขาวคือน้ำและท้องฟ้าที่ห้ามเดิน; พื้นที่อื่นเดินได้
- `assets/navigation_icons.png` สไปรต์ชีตหมุดและเอฟเฟกต์นำทางภารกิจ
- ลูกศรนำทางชี้ไปยังภารกิจถัดไปตามลำดับ: บำบัดน้ำ → ปลูกต้นไม้ → คัดแยกขยะ → ติดตั้งโซลาร์เซลล์
- `assets/` แผนที่และไฟล์ภาพประกอบ
- `assets/map.png` พื้นหลังความละเอียดสูงที่ใช้ทั้งในเกมและเมนู
- `assets/pixelify-sans.ttf` ฟอนต์พิกเซลสำหรับอักษรละติน และ `assets/chakra-petch-*.ttf` ฟอนต์ทรงเหลี่ยมที่รองรับภาษาไทย; ฝังในเกมเพื่อเล่นออฟไลน์ ใบอนุญาตอยู่ใน `assets/OFL-*.txt`
- `tools/prep_sprite_sheet.ps1` ตัดพื้นหลังและเตรียม `assets/sprites.json` รวมทั้งครอปเฟรมหันขวาของตัวละครหญิงจากชีตใหม่
- `tools/prep_sprites.py` เตรียมไฟล์แอนิเมชันนักเรียนชุดเดิมไว้ใน `assets/legacy_sprites.json`
- `build.py` รวมทุกอย่างเป็น index.html: `python3 build.py`

## เปลี่ยนรูปพื้นหลัง
แทนที่ `assets/map.png` ด้วยภาพอัตราส่วน 16:9 ความละเอียดสูง แล้ววาด `walk_mask_1364x768.png` ใหม่ให้ตรงภาพ
จากนั้นรัน `python3 build.py`

## ปุ่ม
WASD/ลูกศร เดิน · Shift วิ่ง · E โต้ตอบ/เก็บขยะในหน้าฟื้นฟูน้ำทีละชิ้น · Enter ไปต่อหลังจบภารกิจ · M แผนที่ · I กระเป๋า · J ภารกิจ · G เปิด/ปิดตัวช่วยภารกิจ · Tab เปิด/ปิดสถิติ · Esc เปิด/ปิดตั้งค่า

## เผยแพร่เป็นเว็บด้วย GitHub Pages

ลิงก์จะใช้งานได้เมื่อ GitHub Pages เปิดใช้งานและมีอินเทอร์เน็ต เกมยังคงเล่นได้เฉพาะบนคอมพิวเตอร์ และ repository ต้องเป็นสาธารณะสำหรับแพ็กเกจ GitHub Free

1. สร้าง **public repository** บน GitHub
2. อัปโหลด `index.html` และ `.github/workflows/pages.yml` ไปที่ branch `main`
3. ไปที่ **Settings → Pages → Build and deployment** แล้วเลือก **GitHub Actions**
4. รอ workflow ชื่อ **Deploy Green City to GitHub Pages** ทำงานสำเร็จ แล้วเปิด URL ที่แสดงในงาน deploy ซึ่งมักอยู่ในรูป `https://<ชื่อบัญชี>.github.io/<ชื่อ repository>/`

workflow เผยแพร่เฉพาะ `index.html` ซึ่งรวมเกมไว้ในไฟล์เดียว
