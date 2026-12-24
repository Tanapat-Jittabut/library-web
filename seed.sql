-- รันหลังสมัครครบ 4 บัญชีผ่านเว็บ (สมาชิก 3 + ผู้ดูแล 1)
-- แก้อีเมลในบรรทัดล่างเป็นอีเมลที่คุณสมัครไว้เพื่อใช้เป็นผู้ดูแล
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'ใส่อีเมลผู้ดูแลที่นี่');
insert into public.borrows(user_id, book_id, return_date)
select id, n, case when n > 1 then now() end
from (select id, row_number() over (order by fullname)::int as n from public.profiles where role = 'member') m
where n <= 3;
