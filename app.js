const db = SUPABASE_URL.includes('YOUR-PROJECT') ? null : supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const main = document.querySelector('main'), nav = document.querySelector('nav'), stampEl = document.getElementById('stamp');
let me = null, note = '';
const COLORS = ['#14284b', '#8c2f39', '#2f6b4f', '#b8892b', '#4a3b6b', '#2b6277'];
const h = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const date = v => v ? new Date(v).toLocaleString('th-TH') : 'ยังไม่คืน';
const field = (n, l, type = 'text', max = 100) => `<label>${l}<input name="${n}" type="${type}" maxlength="${max}" required></label>`;
const card = (body, btn = '', cls = '') => `<article class="${cls}"><div>${body}</div>${btn}</article>`;
const check = ({ data, error }) => { if (error) throw error; return data; };
const go = (page, msg = '') => { note = msg; location.hash === '#' + page ? render() : location.hash = page; };
const stamp = t => { stampEl.firstChild.textContent = t; stampEl.className = ''; void stampEl.offsetWidth; stampEl.className = 'show'; };
const shelf = bs => `<div class="shelf">${bs.slice(0, 14).map((b, i) =>
  `<i class="spine${b.borrowed ? ' out' : ''}" style="--c:${COLORS[i % 6]};--h:${110 + (i * 37) % 46}px" title="${h(b.title)}${b.borrowed ? ' (ถูกยืม)' : ''}">${h(b.title)}</i>`).join('')}</div>`;

async function render() {
  try {
    if (!db) throw Error('ยังไม่ได้ตั้งค่า config.js (ใส่ Project URL และ publishable key)');
    if (location.hash === '#logout') { await db.auth.signOut(); return go('home', 'ออกจากระบบแล้ว'); }
    const { data: { session } } = await db.auth.getSession();
    me = null;
    if (session) {
      me = check(await db.from('profiles').select().eq('id', session.user.id).maybeSingle());
      if (!me) throw Error('บัญชีนี้ไม่มีข้อมูลโปรไฟล์ ให้รัน supabase.sql ใหม่ในหน้า SQL Editor แล้วรีเฟรช');
    }
    const admin = me?.role === 'admin';
    const menu = { home: 'หน้าหลัก', books: 'หนังสือ',
      ...(admin ? { borrowed: 'ถูกยืม', add: 'เพิ่มหนังสือ', members: 'สมาชิก' }
        : me ? { return: 'คืนหนังสือ', history: 'ประวัติ' }
        : { login: 'เข้าสู่ระบบ', register: 'สมัครสมาชิก', admin: 'ผู้ดูแล' }),
      ...(me && { logout: 'ออกจากระบบ' }) };
    let [p, id] = location.hash.slice(1).split('-');
    if (!menu[p] && !(p === 'borrow' && me && !admin)) p = 'home';
    nav.innerHTML = Object.entries(menu).map(([k, v]) => `<a href="#${k}" class="${k === p ? 'on' : ''}">${v}</a>`).join('');
    let out = '';
    if (p === 'home' || p === 'books') {
      const books = check(await db.from('book_status').select().order('book_id'));
      out = p === 'home'
        ? `<section class="hero"><p class="hi">${me ? 'สวัสดี ' + h(me.fullname) : 'ค้นหา ยืม และคืนหนังสือได้จากมือถือ'}</p>
           <div class="count"><b>${books.filter(b => !b.borrowed).length}</b><span>เล่มว่างให้ยืม จากทั้งหมด ${books.length} เล่ม</span></div>
           ${shelf(books)}<a class="btn" href="#books">ดูรายการหนังสือ</a></section>`
        : books.map(b => card(`<h2>${h(b.title)}</h2>${h(b.author)}<p>${b.borrowed ? 'หนังสือถูกยืมแล้ว' : 'หนังสือว่าง สามารถยืมได้'}</p>`,
            !b.borrowed && me && !admin ? `<a class="btn" href="#borrow-${b.book_id}">ยืม</a>` : '', b.borrowed ? 'out' : '')).join('');
    } else if (p === 'borrow') {
      const b = check(await db.from('books').select().eq('book_id', Number(id)).single());
      out = `<form data-p="borrow" data-id="${b.book_id}"><h2>${h(b.title)}</h2><p>ผู้แต่ง ${h(b.author)}<br>ผู้ยืม ${h(me.fullname)}</p><button>ยืนยันการยืม</button></form>`;
    } else if (['login', 'admin', 'register'].includes(p)) {
      out = `<form data-p="${p}">${field('email', 'อีเมล', 'email')}${field('password', 'รหัสผ่าน', 'password', 50)}
        ${p === 'register' ? field('fullname', 'ชื่อ-นามสกุล') + field('phone', 'เบอร์โทร', 'tel', 10) : ''}
        <button>${p === 'register' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button></form>`;
    } else if (p === 'add') {
      out = `<form data-p="add">${field('title', 'ชื่อหนังสือ', 'text', 150)}${field('author', 'ผู้แต่ง')}<button>เพิ่มหนังสือ</button></form>`;
    } else if (p === 'members') {
      out = check(await db.from('profiles').select().eq('role', 'member')).map(m => card(`<h2>${h(m.fullname)}</h2>โทร ${h(m.phone)}`)).join('');
    } else {
      let query = db.from('borrows').select('*, books(title), profiles(fullname)').order('borrow_date', { ascending: false });
      if (p !== 'history') query = query.is('return_date', null);
      out = check(await query).map(r => card(`<h2>${h(r.books.title)}</h2>${admin ? 'ผู้ยืม ' + h(r.profiles.fullname) + '<br>' : ''}ยืม ${date(r.borrow_date)}<br>คืน ${date(r.return_date)}`,
        p === 'return' ? `<button data-return="${r.borrow_id}">คืน</button>` : '')).join('');
    }
    main.innerHTML = (note ? `<p class="msg">${h(note)}</p>` : '') + `<h1>${menu[p] ?? 'ยืมหนังสือ'}</h1>` + (out || '<p class="empty">ยังไม่มีรายการ</p>');
    note = '';
  } catch (e) {
    main.innerHTML = `<p class="msg">เกิดข้อผิดพลาด: ${h(e.message)}</p><p><a class="btn" href="#logout">ออกจากระบบ</a></p>`;
  }
}

main.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, p = f.dataset.p, v = Object.fromEntries(new FormData(f));
  for (const k in v) if (k !== 'password') v[k] = v[k].trim();
  const button = f.querySelector('button'); button.disabled = true;
  try {
    if (p === 'register') {
      if (!v.fullname || !/^\d{9,10}$/.test(v.phone) || v.password.length < 6) throw Error('กรอกให้ครบ รหัสผ่าน 6 ตัวขึ้นไป เบอร์โทร 9-10 หลัก');
      const d = check(await db.auth.signUp({ email: v.email, password: v.password, options: { data: { fullname: v.fullname, phone: v.phone } } }));
      d.session ? go('books', 'สมัครสมาชิกแล้ว') : go('login', 'สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ');
    } else if (p === 'login' || p === 'admin') {
      const { user } = check(await db.auth.signInWithPassword({ email: v.email, password: v.password }));
      const prof = check(await db.from('profiles').select('role').eq('id', user.id).maybeSingle());
      if (prof?.role !== (p === 'admin' ? 'admin' : 'member')) { await db.auth.signOut(); throw Error(prof ? 'บัญชีนี้ใช้หน้าเข้าสู่ระบบนี้ไม่ได้' : 'ไม่พบโปรไฟล์ผู้ใช้ ให้รัน supabase.sql ใหม่'); }
      go(p === 'admin' ? 'borrowed' : 'books', 'เข้าสู่ระบบแล้ว');
    } else if (p === 'borrow') {
      const { error } = await db.from('borrows').insert({ book_id: Number(f.dataset.id) });
      if (error) throw error.code === '23505' ? Error('หนังสือถูกยืมแล้ว') : error;
      stamp('ยืมแล้ว'); go('return', 'ยืมหนังสือแล้ว');
    } else {
      if (!v.title || !v.author) throw Error('กรอกข้อมูลให้ครบ');
      check(await db.from('books').insert(v));
      stamp('บันทึกแล้ว'); go('books', 'เพิ่มหนังสือแล้ว');
    }
  } catch (err) { alert(err.message); button.disabled = false; }
});
main.addEventListener('click', async e => {
  const id = e.target.dataset.return;
  if (!id) return;
  const { error } = await db.rpc('return_book', { p_id: Number(id) });
  if (error) return alert(error.message);
  stamp('คืนแล้ว'); go('history', 'คืนหนังสือแล้ว');
});
addEventListener('hashchange', render);
render();
