/* kynde days – data bersama untuk semua halaman prototype.
   Disimpan di localStorage browser, jadi aplikasi pelanggan, asisten WhatsApp AI,
   dashboard resepsionis, dan hub terapis membaca dan menulis pesanan yang sama, real-time antar tab. */
const KD = (() => {
  const KEY = 'kd_store_v1';
  const SV = {
    m: { n: 'Full body massage', d: 'melemaskan otot dan melancarkan sirkulasi', p: { 60: 260, 90: 340, 120: 420 } },
    r: { n: 'Refleksologi & pundak', d: 'titik saraf kaki dan peregangan pundak', p: { 60: 210, 90: 280, 120: 350 } }
  };
  const TH = [
    { n: 'Sari', sk: 'mr', g: 'Wanita' },
    { n: 'Dimas', sk: 'm', g: 'Pria' },
    { n: 'Ayu', sk: 'mr', g: 'Wanita' }
  ];
  const DAYS = [0, 1, 2, 3, 4].map(i => new Date(2026, 11, 10 + i)); // Kamis 10 Des 2026 = "hari ini"
  const OPEN = 600, CLOSE = 1320; // 10:00–22:00
  const ST = { W: 'Menunggu konfirmasi', OK: 'Terkonfirmasi', X: 'Dibatalkan', NO: 'Ditolak' };
  const hm = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const rp = n => 'Rp ' + n + '.000';
  const dname = (i, f = 'long') => DAYS[i].toLocaleDateString('id-ID', f == 'short' ? { weekday: 'short', day: 'numeric', month: 'short' } : { weekday: 'long', day: 'numeric', month: 'short' });
  const phone = v => String(v || '').replace(/\D/g, '').replace(/^(62|0)/, '');
  const clock = () => { const d = new Date(); return hm(d.getHours() * 60 + d.getMinutes()); };

  // [terapis, hari, mulai, durasi, layanan, nama, sumber, status]
  const SEED = [
    ['Sari', 0, 600, 90, 'm', 'Dewi Lestari', 'Walk-in', ST.OK], ['Sari', 0, 780, 120, 'm', 'Andi Wijaya', 'Aplikasi', ST.OK],
    ['Dimas', 0, 720, 90, 'm', 'Rudi Hartono', 'WhatsApp AI', ST.OK], ['Ayu', 0, 960, 120, 'r', 'Nadia Putri', 'Aplikasi', ST.W],
    ['Sari', 1, 840, 120, 'm', 'Kevin Tan', 'Aplikasi', ST.OK], ['Sari', 1, 1080, 90, 'r', 'Lina Marlina', 'WhatsApp AI', ST.OK],
    ['Dimas', 1, 600, 90, 'm', 'Joko Susilo', 'Walk-in', ST.OK], ['Dimas', 1, 930, 90, 'm', 'Fajar Nugroho', 'Aplikasi', ST.OK],
    ['Dimas', 1, 1140, 60, 'm', 'Siti Aminah', 'WhatsApp AI', ST.OK], ['Ayu', 1, 810, 120, 'm', 'Grace Natalia', 'Aplikasi', ST.OK],
    ['Ayu', 1, 1170, 90, 'r', 'Bayu Saputra', 'Walk-in', ST.OK], ['Sari', 2, 660, 60, 'r', 'Hendra Gunawan', 'Aplikasi', ST.OK],
    ['Dimas', 2, 1020, 90, 'm', 'Agus Salim', 'WhatsApp AI', ST.OK], ['Ayu', 2, 1140, 120, 'm', 'Citra Melati', 'Aplikasi', ST.OK],
    ['Dimas', 3, 720, 60, 'm', 'Yusuf Ramadhan', 'Walk-in', ST.OK], ['Ayu', 3, 600, 120, 'r', 'Wulan Dari', 'Aplikasi', ST.OK],
    ['Sari', 4, 900, 90, 'm', 'Tomi Kurniawan', 'WhatsApp AI', ST.OK], ['Ayu', 4, 660, 60, 'r', 'Indah Permata', 'Aplikasi', ST.OK]
  ];
  function seed() {
    return {
      seq: 100, ver: 1,
      bookings: SEED.map(([th, day, start, dur, sv, name, src, st], i) => ({
        code: 'KD-' + (720301 + i * 137), name, wa: '0812' + String(10000000 + i * 7919).slice(0, 8), sv, dur, day, start, th,
        room: ['Single Room', 'Couples Room', 'VIP Room'][i % 3], src, st, note: '', created: '08:' + String(10 + i).padStart(2, '0')
      })),
      notes: [], handoffs: []
    };
  }
  let db = load();
  function load() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.ver == 1) return x; } catch (e) {} const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
  const subs = [];
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); subs.forEach(f => f('local')); }
  addEventListener('storage', e => { if (e.key == KEY) { db = load(); subs.forEach(f => f('remote')); } });
  const on = f => subs.push(f);

  const active = b => b.st != ST.X && b.st != ST.NO;
  const get = code => db.bookings.find(b => b.code == String(code || '').trim().toUpperCase());
  const thFree = (th, day, start, dur, ignore) => start >= OPEN && start + dur <= CLOSE &&
    !db.bookings.some(b => active(b) && b.th == th && b.day == day && b.code != ignore && start < b.start + b.dur && b.start < start + dur);
  const freeTherapists = (sv, day, start, dur, ignore, gen) => TH.filter(t => t.sk.includes(sv) && (!gen || gen == 'Tidak ada' || t.g == gen) && thFree(t.n, day, start, dur, ignore));
  const isFree = (sv, day, start, dur, ignore, gen) => freeTherapists(sv, day, start, dur, ignore, gen).length > 0;
  const load7 = th => db.bookings.filter(b => active(b) && b.th == th).length;
  const pickTh = (sv, day, start, dur, ignore, gen, prefer) => { const f = freeTherapists(sv, day, start, dur, ignore, gen); return (f.find(t => t.n == prefer) || f.sort((a, b) => load7(a.n) - load7(b.n))[0] || {}).n || null; };

  function note(to, text) { db.notes.unshift({ t: clock(), to, text }); db.notes = db.notes.slice(0, 60); }
  function add(b) {
    db.seq++;
    const code = 'KD-' + (830000 + db.seq * 47);
    const th = b.th || pickTh(b.sv, b.day, b.start, b.dur, null, b.gen);
    const nb = { code, name: b.name, wa: b.wa || '', sv: b.sv, dur: b.dur, day: b.day, start: b.start, th, room: b.room || 'Single Room', src: b.src || 'Aplikasi', st: b.st || ST.W, note: b.note || '', created: clock(), n: db.seq };
    db.bookings.push(nb);
    note('Resepsionis', `Pesanan baru <b>${code}</b> dari ${nb.src}: ${nb.name}, ${dname(nb.day, 'short')} ${hm(nb.start)}.`);
    if (nb.st == ST.OK) note('Terapis ' + th, `Tugas baru ${dname(nb.day, 'short')} ${hm(nb.start)}–${hm(nb.start + nb.dur)} (${nb.name}).`);
    save(); return nb;
  }
  function confirm(code) {
    const b = get(code); if (!b) return;
    const moved = !!b.prev; b.st = ST.OK; delete b.prev;
    note('Terapis ' + b.th, `${moved ? 'Jadwal baru' : 'Tugas baru'} ${dname(b.day, 'short')} ${hm(b.start)}–${hm(b.start + b.dur)} (${b.name}) masuk ke jadwal harian.`);
    note('Pelanggan', `${b.code} dikonfirmasi, dikirim ke WhatsApp ${b.name}.`);
    save();
  }
  function reject(code) {
    const b = get(code); if (!b) return;
    if (b.prev) { Object.assign(b, b.prev); delete b.prev; b.st = ST.OK; note('Pelanggan', `Perubahan jadwal ${b.code} ditolak, jadwal lama tetap berlaku.`); }
    else { b.st = ST.NO; note('Pelanggan', `${b.code} ditolak resepsionis.`); }
    save();
  }
  function cancel(code, by) {
    const b = get(code); if (!b) return;
    b.st = ST.X; delete b.prev;
    note('Terapis ' + b.th, `Jadwal ${dname(b.day, 'short')} ${hm(b.start)} (${b.name}) dibatalkan. Slot dibuka kembali.`);
    note('Resepsionis', `${b.code} dibatalkan oleh pelanggan lewat ${by}.`);
    save();
  }
  function reschedule(code, day, start, by, th) {
    const b = get(code); if (!b) return;
    const prev = b.prev || { day: b.day, start: b.start, th: b.th };
    const nt = th || pickTh(b.sv, day, start, b.dur, b.code, null, b.th);
    Object.assign(b, { day, start, th: nt, st: ST.W, prev, n: ++db.seq }); delete b.prog; delete b.pt;
    note('Terapis ' + prev.th, `Jadwal ${dname(prev.day, 'short')} ${hm(prev.start)} (${b.name}) akan dipindah. Menunggu konfirmasi resepsionis.`);
    note('Resepsionis', `${b.code} minta pindah ke ${dname(day, 'short')} ${hm(start)} lewat ${by}.`);
    save();
  }
  function assign(code, th) {
    const b = get(code); if (!b || b.th == th) return;
    const old = b.th; b.th = th;
    note('Terapis ' + old, `${b.code} (${b.name}) dialihkan ke ${th}.`);
    note('Terapis ' + th, `Tugas ${dname(b.day, 'short')} ${hm(b.start)} (${b.name}) dialihkan ke kamu.`);
    save();
  }
  function progress(code, p) {
    const b = get(code); if (!b || b.st != ST.OK) return;
    b.prog = p; b.pt = clock();
    note('Resepsionis', `Terapis ${b.th} ${p == 'mulai' ? 'mulai sesi' : 'selesai sesi'} ${b.code} (${b.name}) di ${b.room}.`);
    save();
  }
  function handoff(name, wa, text) { const h = { id: 'H' + Date.now(), name, wa, text, t: clock(), reply: null }; db.handoffs.unshift(h); note('Resepsionis', `Chat WhatsApp dari ${name} perlu dibalas manual.`); save(); return h; }
  function reply(id, text) { const h = db.handoffs.find(x => x.id == id); if (!h) return; h.reply = text; h.rt = clock(); note('Pelanggan', `Resepsionis membalas chat ${h.name}.`); save(); }
  function reset() { db = seed(); save(); }

  return {
    SV, TH, DAYS, OPEN, CLOSE, ST, hm, rp, dname, phone, clock,
    get db() { return db; }, get bookings() { return db.bookings; }, get notes() { return db.notes; }, get handoffs() { return db.handoffs; },
    on, get, active, thFree, freeTherapists, isFree, pickTh, load: load7,
    add, confirm, reject, cancel, reschedule, assign, progress, handoff, reply, reset
  };
})();
