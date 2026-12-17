-- รันหลังสมัครครบ 4 บัญชีผ่านเว็บ: 3 สมาชิก และ admin@example.com
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'admin@example.com');
insert into public.borrows(user_id, book_id, return_date)
select id, n, case when n > 1 then now() end
from (select id, row_number() over (order by fullname)::int as n from public.profiles where role = 'member') m
where n <= 3;
