-- เปลี่ยนรายการหนังสือเป็น 15 เล่ม (หมวดรถแต่งญี่ปุ่น) ข้อมูลตัวอย่างสำหรับทดสอบ
truncate public.borrows, public.books restart identity;
insert into public.books(title, author) values
('คู่มือแต่งรถญี่ปุ่นสำหรับมือใหม่','อ.ธนากร'),
('Skyline GT-R ปลุกพลัง RB26','อ.วีรพล'),
('Silvia S15 ดริฟต์และการเซ็ตช่วงล่าง','อ.ปกรณ์'),
('Toyota Supra 2JZ เร่งแรงม้าอย่างปลอดภัย','อ.ชัยวัฒน์'),
('Mazda RX-7 FD กับเครื่องยนต์โรตารี','อ.นพดล'),
('AE86 ตำนานรถดริฟต์','อ.สมศักดิ์'),
('Honda Civic Type R จูนเครื่อง VTEC','อ.กฤษณะ'),
('Lancer Evolution กับระบบขับเคลื่อน 4 ล้อ','อ.ภานุ'),
('Subaru WRX STI จูนเทอร์โบและแรลลี่','อ.อนุสรณ์'),
('Honda NSX วิศวกรรมซูเปอร์คาร์ญี่ปุ่น','อ.ธีรพงษ์'),
('เทอร์โบและซุปเปอร์ชาร์จเจอร์เบื้องต้น','อ.ศุภชัย'),
('ช่วงล่างและเบรกสำหรับรถแต่ง','อ.วิทยา'),
('ล้อ ยาง และการเซ็ตทรงสไตล์ JDM','อ.พีรพัฒน์'),
('ECU จูนและการตั้งค่าบน Dyno','อ.สุรเชษฐ์'),
('ท่อไอเสียและระบบดูดอากาศสมรรถนะสูง','อ.ประเสริฐ');
-- ตัวอย่างการยืมคืน 3 รายการ (ใช้สมาชิก 3 คนแรก)
insert into public.borrows(user_id, book_id, return_date)
select id, n, case when n > 1 then now() end
from (select id, row_number() over (order by fullname)::int as n from public.profiles where role = 'member') m
where n <= 3;
