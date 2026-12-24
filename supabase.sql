-- รันซ้ำได้: ลบของเดิมก่อนสร้างใหม่ (บัญชีผู้ใช้ใน Authentication ไม่ถูกลบ)
drop view if exists public.book_status;
drop table if exists public.borrows, public.books, public.profiles cascade;
drop trigger if exists on_new_user on auth.users;
drop function if exists public.new_user(), public.is_admin(), public.return_book(int);

create table public.profiles(id uuid primary key references auth.users on delete cascade,
  fullname varchar(100) not null, phone varchar(10) not null,
  role varchar(10) not null default 'member' check (role in ('member','admin')));
create table public.books(book_id int generated always as identity primary key,
  title varchar(150) not null, author varchar(100) not null);
create table public.borrows(borrow_id int generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles,
  book_id int not null references public.books,
  borrow_date timestamptz not null default now(), return_date timestamptz);
create unique index one_active_borrow on public.borrows(book_id) where return_date is null;

create function public.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, fullname, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'fullname', new.email), coalesce(new.raw_user_meta_data->>'phone', ''));
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function public.new_user();
-- สร้างโปรไฟล์ให้บัญชีที่สมัครไว้ก่อนหน้านี้
insert into public.profiles(id, fullname, phone)
select id, coalesce(raw_user_meta_data->>'fullname', email), coalesce(raw_user_meta_data->>'phone', '') from auth.users on conflict do nothing;

create function public.is_admin() returns boolean language sql security definer set search_path = '' as
$$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
create function public.return_book(p_id int) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.borrows set return_date = now() where borrow_id = p_id and user_id = auth.uid() and return_date is null;
  if not found then raise exception 'ไม่พบรายการยืม'; end if;
end $$;
-- แสดงเฉพาะสถานะว่าง/ถูกยืม ไม่เปิดเผยว่าใครยืม
create view public.book_status as select b.*, exists(select 1 from public.borrows r
  where r.book_id = b.book_id and r.return_date is null) as borrowed from public.books b;

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.borrows enable row level security;
create policy p1 on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy b1 on public.books for select using (true);
create policy b2 on public.books for insert with check (public.is_admin());
create policy r1 on public.borrows for select using (user_id = auth.uid() or public.is_admin());
create policy r2 on public.borrows for insert with check (user_id = auth.uid() and not public.is_admin());

revoke all on public.profiles, public.books, public.borrows, public.book_status from anon, authenticated;
grant select on public.books, public.book_status to anon, authenticated;
grant select on public.profiles, public.borrows to authenticated;
grant insert (title, author) on public.books to authenticated;
grant insert (book_id) on public.borrows to authenticated;
revoke execute on function public.new_user(), public.is_admin(), public.return_book(int) from public, anon, authenticated;
grant execute on function public.is_admin(), public.return_book(int) to authenticated;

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
