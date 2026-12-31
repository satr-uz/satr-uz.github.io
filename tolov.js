// SATR: obuna va umrbod xarid. Buyurtma Firestore'ga yoziladi, administrator to'lovni ko'rib admin.html'da tasdiqlaydi.
// Narxlar va to'lov havolalari: narxlar.js
import { auth, db, login } from "./auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

const N = window.SATR_NARX;
const PAY = [['payme', "Payme orqali to'lash"], ['click', "Click orqali to'lash"], ['telegram', "Telegramda yozish"]].filter(([k]) => /^https:\/\//.test(N[k] || ''));
const OPEN = N.ochiq === true && PAY.length > 0;
const CHAT = PAY.length === 1 && PAY[0][0] === 'telegram';   // faqat Telegram: kod xabarda yuboriladi
const TITLE = { oylik: '1 oylik obuna', yillik: '1 yillik obuna', umrbod: 'Umrbod' };

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const som = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + "\u00a0so'm";
const date = d => d.toLocaleDateString('ru-RU');

let user = null, access = null, orders = [], loadError = null, choice = null, lastFocus = null;

// ---- Kirish huquqi
const subUntil = () => access && access.subUntil && access.subUntil.toDate ? access.subUntil.toDate() : null;
const forever = () => { const d = subUntil(); return !!d && d.getFullYear() >= 2090; };   // administrator sovg'asi
const subActive = () => { const d = subUntil(); return !!d && d > new Date(); };
const ownedGames = () => (access && access.games) || {};
window.satrAccess = id => subActive() || Object.prototype.hasOwnProperty.call(ownedGames(), id);

async function loadAccess(u) {
  access = null; orders = []; loadError = null;
  if (u) {
    try {
      const [a, o] = await Promise.all([getDoc(doc(db, 'access', u.uid)), getDocs(query(collection(db, 'orders'), where('uid', '==', u.uid)))]);
      if (user !== u) return;
      access = a.exists() ? a.data() : null;
      orders = o.docs.map(d => Object.assign({ id: d.id }, d.data()));
    } catch (e) { if (user !== u) return; loadError = e; console.warn('xaridlar:', e); }
  }
  window.dispatchEvent(new Event('satr:access'));
  if (choice) render();
}

// Profil oynasi uchun (auth.js chaqiradi)
window.satrProfileInfo = () => {
  const box = el('div'); box.appendChild(el('label', null, 'Xaridlarim'));
  const line = t => { const p = el('p', null, t); p.style.cssText = 'margin:0 0 6px;color:var(--txt2)'; box.appendChild(p); };
  if (loadError) { line(OPEN ? "Xaridlarni yuklab bo'lmadi. Sahifani yangilab ko'ring." : "Hozircha xarid yo'q."); return box; }
  const names = Object.values(ownedGames()), wait = orders.filter(o => o.status === 'new');
  if (subActive()) line(forever() ? "Barcha ovozli o'yinlar butun umrga ochiq" : 'Obuna ' + date(subUntil()) + ' gacha ochiq');
  if (names.length) line('Umrbod: ' + names.join(', '));
  wait.forEach(o => line('Tekshirilmoqda: ' + o.id + ', ' + som(o.amount)));
  if (!subActive() && !names.length && !wait.length) line("Hozircha xarid yo'q.");
  return box;
};
window.satrDeletePurchases = async uid => {
  if (loadError) { if (OPEN) throw loadError; return; }
  await Promise.all(orders.map(o => deleteDoc(doc(db, 'orders', o.id))));
  if (access) await deleteDoc(doc(db, 'access', uid));
};

// ---- To'lov oynasi
const modal = el('div', 'modal'), box = el('div', 'mbox obox');
modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', "To'lov");
modal.style.zIndex = 120; modal.appendChild(box); document.body.appendChild(modal);
modal.addEventListener('click', e => { if (e.target === modal) close(); });

function close() {
  if (!choice) return false;
  choice = null; modal.classList.remove('on');
  if (!document.getElementById('modal').classList.contains('on')) { document.body.classList.remove('locked'); document.documentElement.classList.remove('locked'); }
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  return true;
}
window.satrCloseBuy = close;
window.satrBuy = (plan, game) => {
  lastFocus = document.activeElement;
  choice = { plan, game: game || null, order: null, error: '', busy: false };
  render(); modal.classList.add('on');
  document.body.classList.add('locked'); document.documentElement.classList.add('locked');
  box.querySelector('.mclose').focus({ preventScroll: true });
};

function button(cls, txt, fn) { const b = el('button', 'btn ' + cls, txt); b.type = 'button'; b.onclick = fn; return b; }

function render() {
  const c = choice; box.textContent = '';
  const x = el('button', 'mclose', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Yopish'); x.onclick = close; box.appendChild(x);
  box.appendChild(el('h2', null, c.order ? "To'lov" : 'Buyurtma'));
  const sum = el('div', 'osum');
  sum.appendChild(el('b', null, c.game ? c.game.name + ', umrbod' : TITLE[c.plan])); sum.appendChild(el('strong', null, som(N[c.plan]))); box.appendChild(sum);

  if (!OPEN) {
    box.appendChild(el('p', null, "Onlayn to'lov hali ochilmagan. Tez orada shu yerda to'lash mumkin bo'ladi."));
    box.appendChild(button('ghost', 'Tushunarli', close)); return;
  }
  if (c.game && Object.prototype.hasOwnProperty.call(ownedGames(), c.game.id)) {
    box.appendChild(el('div', 'owned', "Bu o'yin sizda umrbod ochiq")); return;
  }
  if (forever()) { box.appendChild(el('div', 'owned', "Barcha ovozli o'yinlar sizda butun umrga ochiq")); return; }
  if (!user) {
    box.appendChild(el('p', null, "Xarid hisobingizga yoziladi, shuning uchun avval Google bilan kiring."));
    box.appendChild(button('red', 'Google bilan kirish', login)); return;
  }
  if (!c.order) {
    if (c.plan !== 'umrbod' && subActive()) box.appendChild(el('p', null, 'Obunangiz ' + date(subUntil()) + ' gacha ochiq. Yangi muddat shu kundan boshlab qo\'shiladi.'));
    box.appendChild(el('p', null, (CHAT ? "Buyurtma kodini olasiz va uni Telegramda yuborasiz. Qanday to'lashni o'sha yerda aytamiz." : "Buyurtma kodini olasiz va to'lov izohiga yozasiz.") + " To'lov tekshirilgach, xarid hisobingizda ochiladi."));
    const tr = el('p', null, "Davom etsangiz, "), ta = el('a', null, 'foydalanish shartlariga'); ta.href = 'shartlar.html'; ta.target = '_blank'; tr.appendChild(ta); tr.appendChild(document.createTextNode(" rozilik bildirasiz.")); box.appendChild(tr);
    const b = button('red', c.busy ? 'Yaratilmoqda...' : 'Kod olish', createOrder); b.disabled = c.busy; box.appendChild(b);
    if (c.error) box.appendChild(el('p', 'oerr', c.error));
    return;
  }
  box.appendChild(el('p', null, CHAT ? "Shu kodni Telegramda yuboring:" : "Shu kodni to'lov izohiga yozing:"));
  const code = el('div', 'ocode'); code.appendChild(el('span', null, c.order));
  const cp = button('ghost sm', 'Nusxalash', () => navigator.clipboard.writeText(c.order).then(() => { cp.textContent = 'Nusxalandi'; }, () => { cp.textContent = "Qo'lda ko'chiring"; }));
  code.appendChild(cp); box.appendChild(code);
  PAY.forEach(([k, t], i) => { const a = el('a', 'btn ' + (i ? 'ghost' : 'red'), t); a.href = k === 'telegram' ? N[k] + '?text=' + encodeURIComponent('Salom! SATR buyurtmasi: ' + c.order + ', ' + (c.game ? c.game.name + ', umrbod' : TITLE[c.plan]) + ', ' + N[c.plan] + " so'm") : N[k]; a.target = '_blank'; a.rel = 'noopener'; box.appendChild(a); });
  box.appendChild(el('p', null, 'Buyurtma holati profilingizda turadi.'));
}

function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'SATR-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % 32]).join('');
}
async function createOrder() {
  const c = choice, u = user, game = c.game ? c.game.id : '';
  const old = orders.find(o => o.status === 'new' && o.plan === c.plan && (o.game || '') === game && o.amount === N[c.plan]);
  if (old) { c.order = old.id; render(); return; }
  c.busy = true; c.error = ''; render();
  const id = newCode();
  const data = { uid: u.uid, name: u.displayName || '', email: u.email || '', plan: c.plan, game, gameName: c.game ? c.game.name : '', amount: N[c.plan], status: 'new' };
  try {
    await setDoc(doc(db, 'orders', id), Object.assign({ created: serverTimestamp() }, data));
    if (user === u) orders.push(Object.assign({ id }, data));
    c.order = id;
  } catch (e) { c.error = "Buyurtma yaratilmadi: " + (e.code || e.message); }
  c.busy = false;
  if (choice === c) render();
}

onAuthStateChanged(auth, u => { user = u; if (choice) choice.order = null; loadAccess(u); });
