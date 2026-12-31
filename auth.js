// SATR: Google bilan kirish, profil va qo'llab-quvvatlovchilar ro'yxati (Firebase Auth + Firestore).
// index.html: <script type="module" src="auth.js"></script>
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyCbCnbgSUXrSEPh0pfqyn40REALnQPqNFk",
  authDomain: "satr-uz.firebaseapp.com",
  projectId: "satr-uz",
  storageBucket: "satr-uz.firebasestorage.app",
  messagingSenderId: "602573605189",
  appId: "1:602573605189:web:b084644271777276fed62c"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const css = `
.ubtn{display:inline-flex;align-items:center;gap:9px;height:42px;padding:0 16px 0 6px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#fff;font:600 14px var(--body);cursor:pointer;margin-right:10px}
.ubtn:hover{background:rgba(255,255,255,.16)}
.ubtn img,.ubtn .gl{width:30px;height:30px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:#fff}
.ubtn .nm{max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ubtn .bd{color:var(--gold)}
.pbox{max-width:520px!important;padding:34px}
.pbox h2{margin:0 0 6px;font-family:var(--disp);font-size:34px}
.pbox .em{color:var(--mut);margin:0 0 22px;font-size:14px}
.pbox label{display:block;font:700 12px var(--body);letter-spacing:.12em;color:var(--mut);text-transform:uppercase;margin:18px 0 8px}
.pbox input[type=text]{width:100%;box-sizing:border-box;height:46px;border-radius:10px;border:1px solid var(--line);background:var(--deep);color:#fff;padding:0 14px;font:500 15px var(--body)}
.pbox .ck{display:flex;gap:10px;align-items:center;margin-top:16px;color:var(--txt2);font-size:14px;text-transform:none;letter-spacing:0;font-weight:500}
.pbox .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:26px}
.pbox .row .btn{flex:1}
.pbox .badge{display:inline-flex;gap:8px;align-items:center;padding:6px 12px;border-radius:999px;background:rgba(251,191,36,.16);color:var(--gold);font-weight:700;font-size:13px;margin-bottom:8px}
.pbox .msg{min-height:20px;margin-top:12px;color:var(--ok);font-size:14px}
.pbox .del{background:none;border:0;color:var(--mut);text-decoration:underline;cursor:pointer;margin-top:18px;font-size:13px;padding:0}
.donors{display:flex;flex-wrap:wrap;gap:10px}
.donors span{padding:8px 14px;border-radius:999px;background:rgba(251,191,36,.12);color:var(--gold);font-weight:600}
`;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const GSVG = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

let profile = null;

// Nav tugmasi
const nav = document.querySelector('#nav .wrap');
const ubtn = el('button', 'ubtn');
if (nav) nav.insertBefore(ubtn, nav.querySelector('.cta'));
function renderBtn(u) {
  ubtn.textContent = '';
  if (!u) {
    const g = el('span', 'gl'); g.innerHTML = GSVG; ubtn.appendChild(g); ubtn.appendChild(el('span', 'nm', 'Kirish'));
    ubtn.onclick = login; return;
  }
  if (u.photoURL) { const i = el('img'); i.src = u.photoURL; i.referrerPolicy = 'no-referrer'; i.alt = ''; ubtn.appendChild(i); }
  ubtn.appendChild(el('span', 'nm', (profile && profile.nick) || (u.displayName || '').split(' ')[0] || 'Profil'));
  if (profile && profile.donor) ubtn.appendChild(el('span', 'bd', '★'));
  ubtn.onclick = openProfile;
}

export async function login() {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') alert("Kirib bo'lmadi: " + (e.code || e.message)); }
}

async function loadProfile(u) {
  const ref = doc(db, 'users', u.uid);
  let s = await getDoc(ref);
  if (!s.exists()) {
    await setDoc(ref, { name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', nick: (u.displayName || '').split(' ')[0].slice(0, 24),
                        showDonor: false, donor: false, created: serverTimestamp(), lastSeen: serverTimestamp() });
    s = await getDoc(ref);
  } else {
    updateDoc(ref, { lastSeen: serverTimestamp(), name: u.displayName || '', photo: u.photoURL || '' }).catch(() => {});
  }
  profile = s.data();
}

// Profil oynasi (sahifadagi .modal uslubida, alohida element)
const pm = el('div', 'modal'); const pb = el('div', 'mbox pbox'); pm.appendChild(pb); document.body.appendChild(pm);
pm.addEventListener('click', e => { if (e.target === pm) closeP(); });
function closeP() { pm.classList.remove('on'); document.body.style.overflow = ''; }
function openProfile() {
  const u = auth.currentUser; if (!u) return login();
  pb.textContent = '';
  const x = el('button', 'mclose', '×'); x.onclick = closeP; pb.appendChild(x);
  if (profile && profile.donor) pb.appendChild(el('div', 'badge', '★ Qo\'llab-quvvatlovchi'));
  pb.appendChild(el('h2', null, u.displayName || 'Profil'));
  pb.appendChild(el('p', 'em', u.email || ''));
  pb.appendChild(el('label', null, 'Nik (saytda ko\'rinadigan ism)'));
  const nick = el('input'); nick.type = 'text'; nick.maxLength = 24; nick.value = (profile && profile.nick) || ''; pb.appendChild(nick);
  const ck = el('label', 'ck'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!(profile && profile.showDonor);
  ck.appendChild(cb); ck.appendChild(document.createTextNode("Xayriya qilsam, nikim qo'llab-quvvatlovchilar ro'yxatida ko'rinsin")); pb.appendChild(ck);
  if (window.satrProfileInfo) pb.appendChild(window.satrProfileInfo());
  const msg = el('div', 'msg'); const row = el('div', 'row');
  const save = el('button', 'btn red sm', 'Saqlash'); const out = el('button', 'btn ghost sm', 'Chiqish');
  save.onclick = async () => {
    const n = nick.value.trim().slice(0, 24);
    try { await updateDoc(doc(db, 'users', u.uid), { nick: n, showDonor: cb.checked }); profile.nick = n; profile.showDonor = cb.checked; msg.style.color = 'var(--ok)'; msg.textContent = 'Saqlandi.'; renderBtn(u); }
    catch (e) { msg.style.color = 'var(--red2)'; msg.textContent = "Saqlab bo'lmadi: " + (e.code || e.message); }
  };
  out.onclick = async () => { await signOut(auth); closeP(); };
  row.appendChild(save); row.appendChild(out); pb.appendChild(row); pb.appendChild(msg);
  const del = el('button', 'del', "Hisobimni va ma'lumotlarimni o'chirish");
  del.onclick = async () => {
    if (!confirm("Profilingiz, obunangiz va umrbod olgan o'yinlaringiz o'chiriladi. Ularni qaytarib bo'lmaydi. Davom etasizmi?")) return;
    try { if (window.satrDeletePurchases) await window.satrDeletePurchases(u.uid); await deleteDoc(doc(db, 'users', u.uid)); await u.delete().catch(() => {}); await signOut(auth); closeP(); alert("O'chirildi."); }
    catch (e) { msg.style.color = 'var(--red2)'; msg.textContent = "O'chirib bo'lmadi: " + (e.code || e.message); }
  };
  pb.appendChild(del);
  pm.classList.add('on'); document.body.style.overflow = 'hidden';
}

// Qo'llab-quvvatlovchilar (agar sahifada #donors bo'lsa)
async function renderDonors() {
  const box = document.getElementById('donors'); if (!box) return;
  try {
    const s = await getDocs(query(collection(db, 'donors'), orderBy('since', 'desc'), limit(200)));
    box.textContent = '';
    s.forEach(d => { const n = (d.data().nick || '').trim(); if (n) box.appendChild(el('span', null, '★ ' + n)); });
    const sec = document.getElementById('qollab'); if (sec) sec.style.display = s.empty ? 'none' : '';
  } catch (e) { const sec = document.getElementById('qollab'); if (sec) sec.style.display = 'none'; }
}

renderBtn(null);
onAuthStateChanged(auth, async u => {
  profile = null;
  if (u) { try { await loadProfile(u); } catch (e) { console.warn('profil:', e); } }
  renderBtn(u);
});
renderDonors();
