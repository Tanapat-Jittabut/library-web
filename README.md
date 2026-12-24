# ระบบยืมคืนหนังสือ (GitHub Pages + Supabase)
## ตั้งค่า Supabase
1. สร้างโปรเจกต์ที่ supabase.com แล้วรัน `supabase.sql` ใน SQL Editor
2. Authentication > Sign In / Providers > Email: ปิด Confirm email
3. ใส่ Project URL และ publishable key ใน `config.js`
4. สมัครผ่านเว็บ 4 บัญชีด้วยอีเมลจริง (ออกจากระบบก่อนสมัครบัญชีถัดไป) แก้อีเมลผู้ดูแลใน `seed.sql` แล้วรัน

ถ้าเว็บขึ้น error ให้รัน `supabase.sql` ใหม่ได้เลย (รันซ้ำได้ และไม่ลบบัญชีผู้ใช้)

## อัปขึ้น GitHub
1. สร้าง repository แล้วอัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ไว้ที่ชั้นบนสุด
2. Settings > Pages > Deploy from a branch > main / (root)

## ER-Diagram
```mermaid
erDiagram
  profiles ||--o{ borrows : "ยืม"
  books ||--o{ borrows : "ถูกยืม"
  profiles { uuid id PK
    varchar fullname
    varchar phone
    varchar role }
  books { int book_id PK
    varchar title
    varchar author }
  borrows { int borrow_id PK
    uuid user_id FK
    int book_id FK
    timestamptz borrow_date
    timestamptz return_date }
```
อีเมลและรหัสผ่านเก็บในตาราง auth.users ของ Supabase (profiles.id อ้างถึง)
## บันทึกการทดสอบ (กรอกผลจริงของคุณ)
| กรณีทดสอบ | ผลที่คาดหวัง | ผลจริง | ประเภทข้อผิดพลาด | สาเหตุ | วิธีแก้ | ทดสอบซ้ำ |
|---|---|---|---|---|---|---|
| สมัครโดยกรอกไม่ครบ | ไม่บันทึก | | | | | |
| รหัสผ่านผิด | เข้าไม่ได้ | | | | | |
| แสดงรายการหนังสือ | ครบ พร้อมสถานะ | | | | | |
| ยืมเล่มที่ถูกยืมแล้ว | ยืมไม่ได้ | | | | | |
| คืนหนังสือ | สถานะกลับเป็นว่าง | | | | | |
| ผู้ดูแลเพิ่มหนังสือ | แสดงในรายการ | | | | | |
