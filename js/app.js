import { fbConfig } from './firebase-config.js';
import { ic } from './icons.js';
const G = 'https://www.gstatic.com/firebasejs/10.14.1/';
const [{ initializeApp }, A, F] = await Promise.all([import(G + 'firebase-app.js'), import(G + 'firebase-auth.js'), import(G + 'firebase-firestore.js')]);
const { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup, signOut, updatePassword, deleteUser } = A;
const { getFirestore, collection, query, where, onSnapshot, doc, setDoc, deleteDoc, writeBatch, increment, serverTimestamp, updateDoc, arrayUnion, arrayRemove } = F;
const fapp = initializeApp(fbConfig), auth = getAuth(fapp), db = getFirestore(fapp);

// ---------- helpers ----------
const $ = (s) => document.querySelector(s), p = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { user: null, tx: [], acc: [], bud: [], goal: [], set: { currency: 'BDT', theme: 'light', notif: { tx: true, bud: true, goal: true, week: true } }, photo: '', perm: { core: 0, fam: 0 }, family: null, ftx: [], fmem: [], rng: 'month', an: 6, cm: '', cd: '', f: { q: '', type: 'all', cat: '', acc: '', from: '', to: '', sort: 'new', page: 0 } };
const CUR = { BDT: '৳', USD: '$', EUR: '€', GBP: '£' };
const money = (n) => (n < 0 ? '-' : '') + CUR[S.set.currency] + Math.abs(+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const EXP = ['Food', 'Transport', 'Education', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Technology', 'Travel', 'Other'];
const INC = ['Salary', 'Freelance', 'Business', 'Allowance', 'Gift', 'Investment', 'Other'];
const CI = { Food: 'utensils', Transport: 'bus', Education: 'book', Shopping: 'bag', Bills: 'receipt', Entertainment: 'film', Health: 'heart', Technology: 'laptop', Travel: 'plane', Salary: 'briefcase', Freelance: 'code', Business: 'store', Allowance: 'backpack', Gift: 'gift', Investment: 'trending' };
const ci = (c) => ic(CI[c] || 'tag', 20);
const INS = { tip: 'lightbulb', up: 'trending', warn: 'alert', bad: 'octagon', goal: 'target', week: 'calendar' };
const insRow = (x) => `<div class="ins ${x.k}"><span>${ic(INS[x.k], 18)}</span><p>${esc(x.t)}</p></div>`;
const ATYPES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Other'], AI = { Cash: 'cash', Bank: 'bank', bKash: 'phone', Nagad: 'phone', Other: 'wallet' }, ai = (t) => ic(AI[t] || 'wallet', 18);
const ERR = { 'auth/invalid-credential': 'Wrong email or password.', 'auth/invalid-email': 'Enter a valid email address.', 'auth/email-already-in-use': 'An account with this email already exists.', 'auth/weak-password': 'Choose a stronger password.', 'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.', 'auth/network-request-failed': 'No internet connection. Check it and try again.', 'auth/popup-closed-by-user': 'Sign-in was cancelled.', 'auth/requires-recent-login': 'For security, sign out, sign in again, then retry.', 'permission-denied': 'Database rules are not published yet. In Firebase Console open Firestore Database → Rules and publish firestore.rules.', unavailable: 'Cannot reach the server. Check your connection.' };
const fail = (e) => toast(ERR[e.code] || 'Something went wrong. Please try again.', 1);
const toast = (m, bad) => { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.innerHTML = ic(bad ? 'x' : 'check', 16) + ' <span></span>'; d.lastChild.textContent = m; $('#toasts').append(d); setTimeout(() => d.remove(), 3200); };
const sum = (a, f = (x) => x) => a.reduce((t, x) => t + f(x), 0);
const fd = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, TODAY = () => fd(new Date());
const mk = (o = 0) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + o); return fd(d).slice(0, 7); };
const addD = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return fd(d); };
const mr = (o) => [mk(o) + '-01', mk(o) + '-31'];
const RNG = { today: () => [TODAY(), TODAY()], '7d': () => [addD(TODAY(), -6), TODAY()], month: () => mr(0), last: () => mr(-1), year: () => [TODAY().slice(0, 4) + '-01-01', TODAY().slice(0, 4) + '-12-31'] };
const inR = (t, [a, b]) => t.date >= a && t.date <= b;
const tot = (type, r) => sum(S.tx.filter((t) => t.type === type && (!r || inR(t, r))), (t) => t.amount);
const catT = (type, r) => { const o = {}; S.tx.filter((t) => t.type === type && inR(t, r)).forEach((t) => (o[t.category] = (o[t.category] || 0) + t.amount)); return o; };
const pct = (a, b) => (b ? Math.round(((a - b) / Math.abs(b)) * 100) : null);
const delta = (v, inv) => (v == null ? '' : `<small class="${(v >= 0) !== !!inv ? 'up' : 'dn'}">${v >= 0 ? '↑' : '↓'} ${Math.abs(v)}% vs last month</small>`);
const accName = (id) => S.acc.find((a) => a.id === id)?.name || 'Deleted account';
const opts = (a, v) => a.map((x) => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}" ${k == v ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
const inp = (l, n, v = '', t = 'text', x = '') => `<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${x}></label>`;
const sel = (l, n, a, v, x = '') => `<label>${l}<select name="${n}" ${x}>${opts(a, v)}</select></label>`;
const empty = (t, s, b = '') => `<div class="empty"><b>${t}</b><p>${s}</p>${b}</div>`;
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

// ---------- insights (calculated from real data) ----------
const spent = (b) => { const r = b.period === 'custom' && b.startDate ? [b.startDate, b.endDate || '9999'] : mr(0); return sum(S.tx.filter((t) => t.type === 'expense' && t.category === b.category && inR(t, r)), (t) => t.amount); };
const insights = () => {
  const o = [], ca = catT('expense', mr(0)), cb = catT('expense', mr(-1));
  Object.keys(ca).forEach((k) => { if (cb[k]) { const v = pct(ca[k], cb[k]); if (Math.abs(v) >= 10) o.push({ k: 'tip', t: `${k} spending ${v > 0 ? 'increased' : 'decreased'} ${Math.abs(v)}% vs last month.` }); } });
  const i = tot('income', mr(0)), e = tot('expense', mr(0));
  if (i > 0) o.push({ k: 'up', t: `Your savings rate this month is ${Math.round(((i - e) / i) * 100)}%.` });
  if (S.set.notif.bud) S.bud.forEach((b) => { const u = Math.round((spent(b) / b.amount) * 100); if (u >= 100) o.push({ k: 'bad', t: `${b.category} budget exceeded.` }); else if (u >= 80) o.push({ k: 'warn', t: `${b.category} budget is ${u}% used.` }); });
  if (S.set.notif.goal) S.goal.forEach((g) => { const u = g.currentAmount / g.targetAmount; if (u >= 0.9 && u < 1) o.push({ k: 'goal', t: `You're close to reaching your ${g.name} goal.` }); });
  return o;
};

// ---------- charts ----------
const PAL = ['#498A25', '#10B981', '#F59E0B', '#EF4444', '#3AAF20', '#8B5CF6', '#EC4899', '#14B8A6', '#64748B', '#F97316'];
const CH = [], Q = [], defer = (f) => Q.push(f);
const ch = (id, cfg) => { const c = document.getElementById(id); if (c && window.Chart) CH.push(new Chart(c, { ...cfg, options: { responsive: true, maintainAspectRatio: false, animation: $('#app').classList.contains('enter') ? { duration: 800 } : false, ...cfg.options } })); };
const donut = (id, o) => ch(id, { type: 'doughnut', data: { labels: Object.keys(o), datasets: [{ data: Object.values(o), backgroundColor: PAL, borderWidth: 0 }] }, options: { cutout: '68%', plugins: { legend: { position: 'right' } } } });

// ---------- views ----------
const row = (t) => `<button class="tx" data-act="edit" data-id="${t.id}"><i class="${t.type}">${ci(t.category)}</i><div><b>${esc(t.title || t.category)}</b><small>${esc(t.category)} · ${t.date} · ${esc(accName(t.accountId))}${t.recurring ? ' · ' + ic('repeat', 12) + ' ' + t.recurring : ''}${t.recurringFrom ? ' · auto' : ''}</small></div><strong class="${t.type === 'income' ? 'up' : 'dn'}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</strong></button>`;
const byDate = (x, y) => (y.date + (y.time || '')).localeCompare(x.date + (x.time || ''));
const budCard = (b) => { const s = spent(b), u = Math.round((s / b.amount) * 100), c = u >= 100 ? 'no' : u >= 80 ? 'wa' : 'ok'; return `<div class="card"><div class="rw"><b>${ci(b.category)} ${esc(b.category)}</b><span>${u}%</span></div><div class="bar"><i class="${c}" style="width:${Math.min(u, 100)}%"></i></div><small>${money(s)} of ${money(b.amount)} · ${money(Math.max(b.amount - s, 0))} left</small>${u >= 100 ? `<p class="no ins-l">${ic('octagon', 16)} Budget exceeded.</p>` : u >= 80 ? `<p class="wa ins-l">${ic('alert', 16)} ${esc(b.category)} budget almost exceeded.</p>` : ''}<div class="rw"><button class="btn s g" data-act="editBud" data-id="${b.id}">Edit</button><button class="btn s g" data-act="del" data-c="budgets" data-id="${b.id}">Delete</button></div></div>`; };
const goalEta = (g) => { const c = g.createdAt?.toDate?.(); if (!c || g.currentAmount <= 0 || g.currentAmount >= g.targetAmount) return ''; const days = Math.max(1, (Date.now() - c) / 864e5), left = (g.targetAmount - g.currentAmount) / (g.currentAmount / days); return left > 3650 ? '' : ` · est. ${fd(new Date(Date.now() + left * 864e5))}`; };
const goalCard = (g) => { const u = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)); return `<div class="card"><div class="rw"><b>${ic('target', 18)} ${esc(g.name)}</b><span>${u}%</span></div><div class="bar"><i style="width:${u}%"></i></div><small>${money(g.currentAmount)} / ${money(g.targetAmount)}${g.deadline ? ' · due ' + g.deadline : ''}${goalEta(g)}</small><div class="rw"><button class="btn s" data-act="gm" data-id="${g.id}" data-m="add">Add money</button><button class="btn s g" data-act="gm" data-id="${g.id}" data-m="withdraw">Withdraw</button><button class="btn s g" data-act="editGoal" data-id="${g.id}">Edit</button><button class="btn s g" data-act="del" data-c="goals" data-id="${g.id}">Delete</button></div></div>`; };
const SUB = { Transactions: 'Everything you earned and spent', Income: 'Where your money comes from', Expenses: 'Where your money goes', Budgets: 'Stay in control of your spending', 'Savings Goals': 'Save toward what matters', Accounts: 'All your wallets in one place', Analytics: 'Understand your money', Family: 'Manage household money together', Calendar: 'Your cash flow, day by day', 'Profile & Settings': 'Manage your account and preferences' };
const head = (t, btn) => `<div class="rw ph"><div><h2>${t}</h2><small>${SUB[t] || ''}</small></div>${btn}</div>`;
const SKEL = '<div class="sk" style="height:150px"></div><div class="sk"></div><div class="sk"></div>';
const dlabel = (d) => d === TODAY() ? 'Today' : d === addD(TODAY(), -1) ? 'Yesterday' : new Date(d + 'T00:00').toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const grp = (l, so) => { let last = ''; return l.map((t) => { const h = (so === 'new' || so === 'old') && t.date !== last ? (last = t.date, `<div class="dh">${dlabel(t.date)}</div>`) : ''; return h + row(t); }).join(''); };

const dash = () => {
  const A_ = mr(0), B_ = mr(-1), i = tot('income', A_), e = tot('expense', A_), pi = tot('income', B_), pe = tot('expense', B_), bal = sum(S.acc, (a) => a.balance), r = RNG[S.rng]();
  defer(() => donut('c1', catT('expense', r)));
  const ins = insights(), recent = [...S.tx].sort(byDate).slice(0, 5);
  return `${!S.acc.length ? `<div class="card">${empty('Add an account to start managing your money.', 'Accounts hold your balance. Add Cash, Bank, bKash or Nagad.', '<button class="btn" data-act="newAcc">Add account</button>')}</div>` : ''}
  <div class="hero-card"><small>Total balance</small><h2 data-n="${bal}">${money(bal)}</h2>${delta(pct(i - e, pi - pe)).replace('vs last month', 'net cash flow vs last month')}</div><div class="qa"><button class="btn s" data-act="addI">${ic('down', 16)} Income</button><button class="btn s g" data-act="addE">${ic('up', 16)} Expense</button><button class="btn s g" data-act="xfer">${ic('repeat', 16)} Transfer</button></div><div class="more only-m">${[['income', 'Income', 'down'], ['expenses', 'Expenses', 'up'], ['budgets', 'Budgets', 'target'], ['goals', 'Goals', 'flag'], ['accounts', 'Accounts', 'wallet'], ['calendar', 'Calendar', 'calendar'], ['family', 'Family', 'users'], ['settings', 'Settings', 'sliders']].map(([k, l, i]) => `<a href="#/${k}">${ic(i, 22)}<span>${l}</span></a>`).join('')}</div>
  <div class="g3" style="margin-bottom:16px">${[['Income', i, delta(pct(i, pi)), 'up'], ['Expense', e, delta(pct(e, pe), 1), 'dn'], ['Savings', i - e, i ? `<small>${Math.round(((i - e) / i) * 100)}% savings rate</small>` : '', '']].map(([l, v, d, c]) => `<div class="card stat" style="margin:0"><div class="sh"><span class="ci ${c}">${ic(l === 'Income' ? 'down' : l === 'Expense' ? 'up' : 'wallet', 18)}</span><small>${l} · this month</small></div><b class="${c}">${money(v)}</b>${d}</div>`).join('')}</div>
  <div class="g2"><div class="card"><div class="rw"><h3>Spending overview</h3><select data-s="rng" aria-label="Date range" style="width:auto;margin:0">${opts([['today', 'Today'], ['7d', '7 Days'], ['month', 'This Month'], ['last', 'Last Month'], ['year', 'This Year']], S.rng)}</select></div>${Object.keys(catT('expense', r)).length ? '<div class="cv"><canvas id="c1"></canvas></div>' : empty('No spending in this period', 'Add an expense to see your breakdown.')}</div>
  <div class="card"><div class="rw"><h3>Recent transactions</h3><a href="#/transactions">View All</a></div>${recent.length ? recent.map(row).join('') : empty('No transactions yet', 'Add your first transaction to start tracking your money.', '<button class="btn" data-act="add">Add transaction</button>')}</div></div>
  ${(() => { const u = S.tx.filter((t) => t.recurring && t.nextDate).sort((a, b) => a.nextDate.localeCompare(b.nextDate)).slice(0, 4); return u.length ? `<div class="card"><h3>Upcoming recurring</h3>${u.map((t) => `<button class="tx" data-act="edit" data-id="${t.id}"><i>${ic('repeat')}</i><div><b>${esc(t.title || t.category)}</b><small>Next: ${t.nextDate} · ${t.recurring}</small></div><strong class="${t.type === 'income' ? 'up' : 'dn'}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</strong></button>`).join('')}</div>` : ''; })()}<div class="g2"><div class="card"><div class="rw"><h3>Budgets</h3><a href="#/budgets">Manage</a></div>${S.bud.length ? S.bud.slice(0, 3).map((b) => { const u = Math.round((spent(b) / b.amount) * 100); return `<div class="rw"><span>${esc(b.category)}</span><small>${u}%</small></div><div class="bar"><i class="${u >= 100 ? 'no' : u >= 80 ? 'wa' : 'ok'}" style="width:${Math.min(u, 100)}%"></i></div>`; }).join('') : empty('No budgets created.', 'Set a limit to control spending.')}</div>
  <div class="card"><div class="rw"><h3>Insights</h3><a href="#/goals">Goals</a></div>${ins.length ? ins.map(insRow).join('') : empty('No insights yet', 'Add transactions and budgets to get insights.')}</div></div>`;
};

const fx = () => ({ income: 'income', expenses: 'expense' }[route()] || null);
const filtered = () => {
  const f = S.f, ty = fx() || f.type, q = f.q.toLowerCase();
  let a = S.tx.filter((t) => (ty === 'all' || t.type === ty) && (!f.cat || t.category === f.cat) && (!f.acc || t.accountId === f.acc) && (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to) && (!q || [t.title, t.category, t.note, accName(t.accountId)].join(' ').toLowerCase().includes(q)));
  a.sort({ new: byDate, old: (x, y) => byDate(y, x), high: (x, y) => y.amount - x.amount, low: (x, y) => x.amount - y.amount }[f.sort]);
  return a;
};
const txRows = () => {
  const f = S.f, a = filtered();
  const N = 10, pages = Math.max(1, Math.ceil(a.length / N)); f.page = Math.min(f.page, pages - 1);
  if (!a.length) return S.tx.length ? empty('No matching transactions', 'Try changing your search or filters.') : empty('No transactions yet.', 'Add your first transaction to start tracking your money.', '<button class="btn" data-act="add">Add transaction</button>');
  return grp(a.slice(f.page * N, (f.page + 1) * N), f.sort) + `<div class="rw"><button class="btn s g" data-act="page" data-d="-1" ${f.page ? '' : 'disabled'}>Previous</button><small>Page ${f.page + 1} of ${pages} · ${a.length} results</small><button class="btn s g" data-act="page" data-d="1" ${f.page < pages - 1 ? '' : 'disabled'}>Next</button></div>`;
};
const txPage = () => {
  const ft = fx(), f = S.f, title = ft === 'income' ? 'Income' : ft === 'expense' ? 'Expenses' : 'Transactions', L = S.tx.filter((t) => !ft || t.type === ft), cats = ft === 'income' ? INC : ft === 'expense' ? EXP : [...new Set([...EXP, ...INC])];
  let stats = '';
  if (ft) {
    const m = tot(ft, mr(0)), day = new Date().getDate();
    stats = `<div class="g4" style="margin-bottom:16px">${[['Total', sum(L, (t) => t.amount)], ['This month', m], ft === 'income' ? ['Growth', null, pct(m, tot(ft, mr(-1)))] : ['Daily average', m / day], ft === 'expense' ? ['Largest', Math.max(0, ...L.map((t) => t.amount))] : ['Transactions', null, L.length]].map(([l, v, x]) => `<div class="card stat" style="margin:0"><small>${l}</small><b>${v != null ? money(v) : x == null ? '—' : l === 'Growth' ? x + '%' : x}</b></div>`).join('')}</div>`;
    defer(() => donut('c1', catT(ft, [ '0000-01-01', '9999-12-31' ])));
    if (L.length) stats += `<div class="card"><h3>${ft === 'income' ? 'Income sources' : 'Category breakdown'}</h3><div class="cv"><canvas id="c1"></canvas></div></div>`;
  }
  return `${head(title, '<button class="btn" data-act="add">+ Add</button>')}${stats}<div class="tb"><input data-f="q" type="search" placeholder="Search" aria-label="Search transactions" value="${esc(f.q)}">${ft ? '' : `<select data-f="type" aria-label="Type">${opts([['all', 'All'], ['income', 'Income'], ['expense', 'Expense']], f.type)}</select>`}<select data-f="cat" aria-label="Category"><option value="">All categories</option>${opts(cats, f.cat)}</select><select data-f="acc" aria-label="Account"><option value="">All accounts</option>${opts(S.acc.map((a) => [a.id, a.name]), f.acc)}</select><input data-f="from" type="date" aria-label="From date" value="${f.from}"><input data-f="to" type="date" aria-label="To date" value="${f.to}"><select data-f="sort" aria-label="Sort">${opts([['new', 'Newest'], ['old', 'Oldest'], ['high', 'Highest'], ['low', 'Lowest']], f.sort)}</select><button class="btn g" data-act="export">Export CSV</button><button class="btn g" data-act="pdf">Export PDF</button></div><div class="card" id="txl">${txRows()}</div>`;
};
const budPage = () => {
  const tb = sum(S.bud, (b) => b.amount), ts = sum(S.bud, spent);
  return head('Budgets', '<button class="btn" data-act="newBud">+ Set budget</button>') + (S.bud.length ? `<div class="hero-card"><small>Total monthly budget</small><h2>${money(tb)}</h2><small>${money(ts)} spent · ${money(Math.max(tb - ts, 0))} left</small><div class="bar" style="background:#ffffff26"><i style="width:${Math.min(100, Math.round((ts / tb) * 100))}%"></i></div></div><div class="g2">${S.bud.map(budCard).join('')}</div>` : `<div class="card">${empty('No budgets created.', 'Set a monthly limit for a category and Money Hisab will warn you before you overspend.', '<button class="btn" data-act="newBud">Create budget</button>')}</div>`);
};
const goalPage = () => {
  const ts = sum(S.goal, (g) => g.currentAmount), tt = sum(S.goal, (g) => g.targetAmount);
  defer(() => ch('c1', { type: 'bar', data: { labels: S.goal.map((g) => g.name), datasets: [{ label: 'Progress %', data: S.goal.map((g) => Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))), backgroundColor: PAL, borderRadius: 8 }] }, options: { indexAxis: 'y', scales: { x: { max: 100 } }, plugins: { legend: { display: false } } } }));
  return head('Savings Goals', '<button class="btn" data-act="newGoal">+ New goal</button>') + (S.goal.length ? `<div class="hero-card"><small>Total saved</small><h2>${money(ts)}</h2><small>of ${money(tt)} across ${S.goal.length} goal${S.goal.length > 1 ? 's' : ''}</small></div><div class="card"><h3>Progress</h3><div class="cv" style="height:${70 + S.goal.length * 42}px"><canvas id="c1"></canvas></div></div><div class="g2">${S.goal.map(goalCard).join('')}</div>` : `<div class="card">${empty('Create your first savings goal.', 'Pick a target, then add money as you save.', '<button class="btn" data-act="newGoal">Create goal</button>')}</div>`);
};
const accPage = () => head('Accounts', `<div><button class="btn g" data-act="xfer">Transfer</button> <button class="btn" data-act="newAcc">+ Add account</button></div>`) + `<div class="hero-card"><small>Total balance</small><h2>${money(sum(S.acc, (a) => a.balance))}</h2></div>` + (S.acc.length ? `<div class="g2">${S.acc.map((a) => `<div class="card ac a-${esc(a.type)}"><div class="rw"><b>${ai(a.type)} ${esc(a.name)}</b><small>${esc(a.type)}</small></div><h2>${money(a.balance)}</h2><div class="rw"><button class="btn s" data-act="viewAcc" data-id="${a.id}">Transactions</button><button class="btn s g" data-act="editAcc" data-id="${a.id}">Edit</button><button class="btn s g" data-act="del" data-c="accounts" data-id="${a.id}">Delete</button></div></div>`).join('')}</div>` : `<div class="card">${empty('Add an account to start managing your money.', 'Cash, bank, bKash or Nagad all work.', '<button class="btn" data-act="newAcc">Add account</button>')}</div>`);
const anPage = () => {
  const N = S.an, ms = Array.from({ length: N }, (_, k) => mk(-(N - 1 - k))), inc = ms.map((m) => tot('income', [m + '-01', m + '-31'])), exp = ms.map((m) => tot('expense', [m + '-01', m + '-31'])), r = [ms[0] + '-01', mk() + '-31'];
  const days = Array.from({ length: 30 }, (_, k) => addD(TODAY(), k - 29)), ds = days.map((d) => sum(S.tx.filter((t) => t.type === 'expense' && t.date === d), (t) => t.amount));
  let run = 0; const sv = inc.map((v, k) => (run += v - exp[k]));
  defer(() => { ch('c1', { type: 'bar', data: { labels: ms, datasets: [{ label: 'Income', data: inc, backgroundColor: '#10B981', borderRadius: 6 }, { label: 'Expense', data: exp, backgroundColor: '#EF4444', borderRadius: 6 }] } }); donut('c2', catT('expense', r)); ch('c3', { type: 'line', data: { labels: days.map((d) => d.slice(5)), datasets: [{ label: 'Daily spending', data: ds, borderColor: '#498A25', tension: .3 }] } }); ch('c4', { type: 'line', data: { labels: ms, datasets: [{ label: 'Cumulative savings', data: sv, borderColor: '#3AAF20', backgroundColor: '#0EA5E933', fill: true, tension: .3 }] } }); });
  const sp = pct(tot('expense', mr(0)), tot('expense', mr(-1))), top = Object.entries(catT('expense', r)).sort((a, b) => b[1] - a[1])[0];
  const notes = [sp != null && `Your spending ${sp >= 0 ? 'increased' : 'decreased'} by ${Math.abs(sp)}% compared with last month.`, top && `${top[0]} is your highest spending category (${money(top[1])}).`].filter(Boolean);
  return `${head('Analytics', `<select data-s="an" aria-label="Period" style="width:auto;margin:0">${opts([[1, '1M'], [3, '3M'], [6, '6M'], [12, '1Y']], N)}</select>`)}${!S.tx.length ? `<div class="card">${empty('No data to analyse yet', 'Add transactions to see charts.')}</div>` : `<div class="g3" style="margin-bottom:16px">${[['Income', money(sum(inc)), 'up'], ['Expense', money(sum(exp)), 'dn'], ['Savings rate', sum(inc) ? Math.round(((sum(inc) - sum(exp)) / sum(inc)) * 100) + '%' : '—', '']].map(([l, v, c]) => `<div class="card stat" style="margin:0"><small>${l} · selected period</small><b class="${c}">${v}</b></div>`).join('')}</div>${notes.length ? `<div class="card">${notes.map((n) => insRow({ k: 'tip', t: n })).join('')}</div>` : ''}<div class="g2"><div class="card"><h3>Income vs expense</h3><div class="cv"><canvas id="c1"></canvas></div></div><div class="card"><h3>Category spending</h3><div class="cv"><canvas id="c2"></canvas></div></div><div class="card"><h3>Daily spending (30 days)</h3><div class="cv"><canvas id="c3"></canvas></div></div><div class="card"><h3>Savings trend</h3><div class="cv"><canvas id="c4"></canvas></div></div></div>`}`;
};
const shiftM = (s, n) => { const [y, m] = s.split('-').map(Number); return fd(new Date(y, m - 1 + n, 1)).slice(0, 7); };
const calPage = () => {
  const [y, m] = S.cm.split('-').map(Number), f0 = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate(), by = {};
  S.tx.forEach((t) => (by[t.date] ??= []).push(t));
  let c = '<b class="mu">S</b><b class="mu">M</b><b class="mu">T</b><b class="mu">W</b><b class="mu">T</b><b class="mu">F</b><b class="mu">S</b>' + '<i></i>'.repeat(f0);
  for (let d = 1; d <= n; d++) { const k = `${S.cm}-${p(d)}`; c += `<button class="d ${k === S.cd ? 'sel' : ''} ${k === TODAY() ? 'now' : ''}" data-act="day" data-d="${k}" aria-label="${k}">${d}${by[k] ? `<u class="${sum(by[k], (t) => (t.type === 'income' ? t.amount : -t.amount)) >= 0 ? 'p' : 'n'}"></u>` : ''}</button>`; }
  const L = by[S.cd] || [], i = sum(L.filter((t) => t.type === 'income'), (t) => t.amount), e = sum(L.filter((t) => t.type === 'expense'), (t) => t.amount);
  return `${head('Calendar', '<button class="btn g s" data-act="today">Today</button>')}<div class="g2"><div class="card"><div class="rw"><button class="btn s g" data-act="cmv" data-d="-1" aria-label="Previous month">${ic('left', 18)}</button><b>${new Date(y, m - 1).toLocaleString('en', { month: 'long', year: 'numeric' })}</b><button class="btn s g" data-act="cmv" data-d="1" aria-label="Next month">${ic('right', 18)}</button></div><div class="cal">${c}</div></div><div class="card"><h3>${S.cd}</h3><div class="rw"><span>Income</span><b class="up">${money(i)}</b></div><div class="rw"><span>Expense</span><b class="dn">${money(e)}</b></div><div class="rw"><span>Net</span><b>${money(i - e)}</b></div>${L.map(row).join('') || '<p class="mu">No transactions on this day.</p>'}</div></div>`;
};
const sw = (k, l, s) => `<label class="swr"><span><b>${l}</b><small>${s}</small></span><input type="checkbox" class="swc" data-n="${k}" ${S.set.notif[k] ? 'checked' : ''}></label>`;
const ini = () => esc((S.user.displayName || S.user.email || '?')[0].toUpperCase());
const avatar = () => `<a href="#/settings" class="av" aria-label="Profile">${S.photo ? `<img src="${S.photo}" alt="">` : ini()}</a>`;
const setAvatar = (file) => {
  if (!file) return; const im = new Image();
  im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 160; const m = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 160, 160); S.photo = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(im.src); render(); setDoc(doc(db, 'users', uid()), { photo: S.photo, userId: uid() }, { merge: true }).then(() => toast('Profile photo updated')).catch(fail); };
  im.onerror = () => toast('That file is not a valid image.', 1); im.src = URL.createObjectURL(file);
};
const setPage = () => {
  const L = [...(S.set.logins || [])].reverse();
  return `${head('Profile & Settings', '')}
<div class="hero-card" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><label class="av big" style="margin:0;cursor:pointer;position:relative;z-index:1" aria-label="Change profile photo">${S.photo ? `<img src="${S.photo}" alt="">` : ini()}<input type="file" accept="image/*" data-av hidden></label><div style="position:relative;z-index:1"><h2 style="font-size:1.5rem">${esc(S.user.displayName || 'Your profile')}</h2><small>${esc(S.user.email)}</small><br><small>Tap the photo to change it</small></div></div>
<div class="g4" style="margin-bottom:16px">${[['Transactions', S.tx.length], ['Active goals', S.goal.filter((g) => g.currentAmount < g.targetAmount).length], ['Budgets', S.bud.length], ['Balance', money(sum(S.acc, (a) => a.balance))]].map(([l, v]) => `<div class="card stat" style="margin:0"><small>${l}</small><b>${v}</b></div>`).join('')}</div>
<div class="g2">
<div class="card"><h3>Profile</h3><form data-form="profile" style="margin-top:12px">${inp('Full name', 'name', S.user.displayName || '', 'text', 'required')}<button class="btn" type="submit">Save name</button></form></div>
<div class="card"><h3>Appearance & currency</h3><label style="margin-top:12px">Theme<select data-s="theme">${opts([['light', 'Light'], ['dark', 'Dark'], ['system', 'System']], S.set.theme)}</select></label><label>Currency<select data-s="currency">${opts(Object.keys(CUR), S.set.currency)}</select></label><button class="btn g" data-act="install" id="inst" hidden>Install App</button></div>
<div class="card"><h3>Notifications</h3>${sw('tx', 'Transaction alerts', 'Confirm when you add or edit a transaction')}${sw('bud', 'Budget alerts', 'Warn me at 80% and 100% of a budget')}${sw('goal', 'Goal reminders', 'Tell me when a goal is close')}${sw('week', 'Weekly summary', 'Show a 7-day summary in notifications')}</div>
<div class="card"><h3>Data</h3><p class="mu" style="margin:6px 0 14px">Download your data any time.</p><div class="rw" style="justify-content:flex-start"><button class="btn g s" data-act="export">CSV</button><button class="btn g s" data-act="pdf">PDF</button><button class="btn g s" data-act="backup">Backup (JSON)</button></div></div>
<div class="card"><h3>Security</h3><form data-form="pw" style="margin-top:12px">${inp('New password', 'pw', '', 'password', 'required minlength="8" autocomplete="new-password"')}<button class="btn" type="submit">Change password</button></form></div>
<div class="card"><h3>Login activity</h3>${L.length ? L.map((l) => `<div class="rw"><span>${esc(l.d)}</span><small>${new Date(l.t).toLocaleString()}</small></div>`).join('') : '<p class="mu">Your sign-ins will appear here.</p>'}</div>
<div class="card danger"><h3>Delete account</h3><p class="mu" style="margin:6px 0 14px">Permanently deletes your account and all of your data.</p><button class="btn g" data-act="delAcct">Delete account…</button></div>
<div class="card"><h3>About</h3><p>Money Hisab · Version 1.1.0</p><br><button class="btn g" data-act="out">Log out</button></div></div>`;
};

// ---------- shell / public ----------
// ---------- family (shared household money) ----------
const fsum = (type, r) => sum(S.ftx.filter((t) => t.type === type && (!r || inR(t, r))), (t) => t.amount);
const fname = (u) => S.fmem.find((m) => m.userId === u)?.name || 'Member';
const frow = (t) => `<button class="tx" ${t.userId === uid() ? `data-act="editF" data-id="${t.id}"` : 'disabled'}><i class="${t.type}">${ci(t.category)}</i><div><b>${esc(t.note || t.category)}</b><small>${esc(t.category)} · ${t.date} · ${t.userId === uid() ? 'You' : esc(fname(t.userId))}</small></div><strong class="${t.type === 'income' ? 'up' : 'dn'}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</strong></button>`;
const famTxModal = (t = {}) => { const ty = t.type || 'expense'; modal(t.id ? 'Edit shared transaction' : 'Add shared transaction', form('famtx', `<input type="hidden" name="id" value="${t.id || ''}"><div class="tabs"><label><input type="radio" name="type" value="income" ${ty === 'income' ? 'checked' : ''}><span>+ Income</span></label><label><input type="radio" name="type" value="expense" ${ty === 'expense' ? 'checked' : ''}><span>− Expense</span></label></div>${inp('Amount', 'amount', t.amount ?? '', 'number', 'required min="0.01" step="0.01" inputmode="decimal"')}${sel('Category', 'category', ty === 'income' ? INC : EXP, t.category)}${inp('Date', 'date', t.date || TODAY(), 'date', 'required')}${inp('Note', 'note', t.note || '')}`, 'Save') + (t.id ? `<button class="btn g w" style="margin-top:8px" data-act="delF" data-id="${t.id}">Delete</button>` : '')); };
const famPage = () => {
  if (S.perm.fam) return head('Family', '') + PERM_FAM;
  const F = S.family;
  if (!F) return head('Family', '') + `<div class="g2"><div class="card"><h3>Create a family</h3><p class="mu" style="margin:6px 0 16px">Track household income and spending together with the people you trust.</p>${form('famnew', inp('Family name', 'name', '', 'text', 'required maxlength="40" placeholder="e.g. Hassan Family"'), 'Create family')}</div><div class="card"><h3>Join with a code</h3><p class="mu" style="margin:6px 0 16px">Ask a family member for their 8-character invite code.</p>${form('famjoin', inp('Invite code', 'code', '', 'text', 'required maxlength="8" autocomplete="off" style="text-transform:uppercase;letter-spacing:.15em"'), 'Join family')}</div></div>`;
  const r = mr(0), i = fsum('income', r), e = fsum('expense', r), owner = F.ownerId === uid(), fc = {};
  S.ftx.filter((t) => t.type === 'expense' && inR(t, r)).forEach((t) => (fc[t.category] = (fc[t.category] || 0) + t.amount));
  const per = F.members.map((u) => [u, sum(S.ftx.filter((t) => t.userId === u && t.type === 'expense' && inR(t, r)), (t) => t.amount)]);
  defer(() => { donut('c1', fc); ch('c2', { type: 'bar', data: { labels: per.map(([u]) => fname(u)), datasets: [{ label: 'Spent this month', data: per.map(([, v]) => v), backgroundColor: PAL, borderRadius: 8 }] }, options: { plugins: { legend: { display: false } } } }); });
  return `${head('Family', '<button class="btn" data-act="newFamTx">+ Shared transaction</button>')}
<div class="hero-card"><small>${esc(F.name)} · this month</small><h2>${money(i - e)}</h2><small>${money(i)} in · ${money(e)} out · ${F.members.length} member${F.members.length > 1 ? 's' : ''}</small></div>
<div class="g2"><div class="card"><h3>Invite code</h3><p class="mu" style="margin:4px 0 12px">Share this code. Family members join from the Family page.</p><div class="rw"><span class="code">${esc(F.id)}</span><button class="btn s g" data-act="famCopy">${ic('copy', 16)} Copy</button></div></div>
<div class="card"><h3>Members</h3>${F.members.map((u) => `<div class="rw mem"><span class="av sm">${esc(fname(u)[0].toUpperCase())}</span><div style="flex:1"><b>${esc(fname(u))}${u === F.ownerId ? ' <span class="badge">Owner</span>' : ''}${u === uid() ? ' <small>(you)</small>' : ''}</b><small>Spent ${money(per.find(([x]) => x === u)?.[1] || 0)} this month</small></div></div>`).join('')}</div></div>
<div class="g2"><div class="card"><h3>Spending by category</h3>${Object.keys(fc).length ? '<div class="cv"><canvas id="c1"></canvas></div>' : empty('No shared spending yet', 'Add a shared expense to see the breakdown.')}</div><div class="card"><h3>Spending by member</h3>${e ? '<div class="cv"><canvas id="c2"></canvas></div>' : empty('Nothing to compare yet', 'Each member\'s spending appears here.')}</div></div>
<div class="card"><h3>Shared transactions</h3><p class="mu" style="margin:4px 0 8px">These are separate from your personal accounts and balance.</p>${S.ftx.length ? [...S.ftx].sort(byDate).slice(0, 30).map(frow).join('') : empty('No shared transactions yet', 'Add the first one for your family.', '<button class="btn" data-act="newFamTx">Add shared transaction</button>')}</div>
<div class="card danger"><h3>${owner ? 'Delete family' : 'Leave family'}</h3><p class="mu" style="margin:6px 0 14px">${owner ? 'Deletes the family and all shared transactions for everyone.' : 'You will no longer see shared transactions. Your personal data is not affected.'}</p><button class="btn g" data-act="${owner ? 'famDel' : 'famLeave'}">${owner ? 'Delete family…' : 'Leave family…'}</button></div>`;
};
const LOGO_MARK = '<img class="lg-m" src="img/logo-icon.svg" alt="">', LOGO_FULL = '<img class="lg-f" src="img/logo-full.svg" alt="Money Hisab">';
const PERM = `<div class="card warnbox"><b>${ic('alert', 18)} Database permission problem</b><p class="mu">Your Firestore rules are missing or outdated, so Money Hisab cannot read or save data. Open <a href="https://console.firebase.google.com/project/${fbConfig.projectId}/firestore/databases/-default-/rules" target="_blank" rel="noopener">Firebase Console → Firestore → Rules</a>, paste the contents of <code>firestore.rules</code> from this project, press <b>Publish</b>, then refresh this page.</p></div>`;
const PERM_FAM = '<div class="card warnbox"><b>Family needs the latest rules</b><p class="mu">Publish the updated <code>firestore.rules</code> (it adds the families, familyMembers and familyTx collections), then refresh.</p></div>';
const NAV = [['dashboard', 'Dashboard', 'home'], ['transactions', 'Transactions', 'repeat'], ['income', 'Income', 'down'], ['expenses', 'Expenses', 'up'], ['budgets', 'Budgets', 'target'], ['goals', 'Goals', 'flag'], ['accounts', 'Accounts', 'wallet'], ['family', 'Family', 'users'], ['analytics', 'Analytics', 'chart'], ['calendar', 'Calendar', 'calendar'], ['settings', 'Settings', 'sliders']];
const route = () => location.hash.replace(/^#\/?/, '');
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'; };
const shell = (v, body) => {
  const al = insights().filter((x) => x.k === 'warn' || x.k === 'bad').length, bn = (k, l, i) => `<a href="#/${k}" class="${k === v ? 'on' : ''}">${ic(i, 22)}<span>${l}</span></a>`;
  return `<div class="shell"><aside class="side" id="side"><a class="logo" href="#/dashboard" aria-label="Money Hisab">${LOGO_FULL}${LOGO_MARK}</a>${NAV.map(([k, l, i]) => `<a href="#/${k}" class="${k === v ? 'on' : ''}" title="${l}" aria-label="${l}">${ic(i, 20)}<span class="t">${l}</span></a>`).join('')}</aside>
<main><div class="top"><div class="rw" style="margin:0;flex-wrap:nowrap"><button class="ib menu" data-act="menu" aria-label="Menu">${ic('menu', 20)}</button><div><small class="gr">${greet()}</small><h1>${esc((S.user.displayName || 'there').split(' ')[0])}</h1></div></div><div class="rw" style="margin:0;flex-wrap:nowrap"><label class="gs">${ic('search', 18)}<input data-gs type="search" placeholder="Search transactions" aria-label="Search transactions"></label><button class="ib" data-act="bell" aria-label="Notifications">${ic('bell', 20)}${al ? `<em>${al}</em>` : ''}</button>${avatar()}</div></div>${S.perm.core ? PERM : ''}${body}</main>
<button class="fab" data-act="add" aria-label="Add transaction">${ic('plus', 26)}</button>
<nav class="bn" aria-label="Main">${bn('dashboard', 'Home', 'home')}${bn('transactions', 'Activity', 'repeat')}<button class="plus" data-act="add" aria-label="Add transaction">${ic('plus', 26)}</button>${bn('analytics', 'Analytics', 'chart')}${bn('settings', 'Profile', 'user')}</nav></div>`;
};
const VIEWS = { dashboard: dash, transactions: txPage, income: txPage, expenses: txPage, budgets: budPage, goals: goalPage, accounts: accPage, family: famPage, analytics: anPage, calendar: calPage, settings: setPage };
const FEATS = [['down', 'Income tracking', 'Log salary, freelance and more by source.'], ['up', 'Expense tracking', 'Record spending in seconds.'], ['target', 'Smart budgets', 'Get warned before you overspend.'], ['flag', 'Savings goals', 'Track progress to every target.'], ['chart', 'Analytics', 'Income vs expense, trends and cash flow.'], ['users', 'Family sharing', 'Manage household money together.'], ['lightbulb', 'Smart insights', 'Tips calculated from your own data.'], ['shield', 'Secure cloud sync', 'Your data is private to your account.']];
let deferred; window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('#inst')?.removeAttribute('hidden'); $('#pin')?.removeAttribute('hidden'); });
const GIC = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
const authCard = (m) => {
  const cfg = fbConfig.apiKey.startsWith('PASTE'), T = { login: ['Sign in', 'Use your email and password.'], register: ['Create account', 'It only takes a minute.'], forgot: ['Reset password', 'We will email you a reset link.'] }[m];
  const pw = (n, l, ac, x = '') => `<label>${l}<div class="pw"><input name="${n}" type="password" required autocomplete="${ac}" placeholder="••••••••" ${x}><button type="button" data-act="eye" aria-label="Show or hide password">${ic('eye', 20)}</button></div></label>`;
  const fields = { login: pw('pw', 'Password', 'current-password') + '<p style="margin:-6px 0 16px;text-align:right"><a href="#/forgot">Forgot password?</a></p>', register: pw('pw', 'Password', 'new-password', 'data-pw') + '<div class="sm"><i></i></div>' + pw('pw2', 'Confirm password', 'new-password'), forgot: '' }[m];
  return `<div class="au"><div class="af"><div class="afi"><a href="#/" class="logo2">${LOGO_FULL}</a><h1>${T[0]}</h1><p class="mu" style="margin:6px 0 24px">${T[1]}</p>${cfg ? '<div class="note">Add your Firebase config in js/firebase-config.js to enable sign-in.</div>' : ''}
<form data-form="${m}" novalidate>${m === 'register' ? inp('Full name', 'name', '', 'text', 'required autocomplete="name" placeholder="Your name"') : ''}${inp('Email address', 'email', '', 'email', 'required autocomplete="email" placeholder="you@example.com"')}${fields}<button class="btn w" type="submit">${{ login: 'Sign In', register: 'Create Account', forgot: 'Send reset link' }[m]}</button></form>
${m !== 'forgot' ? `<div class="dv">or continue with</div><button class="btn g w" type="button" data-act="google">${GIC} Continue with Google</button>` : ''}
<p class="mu" style="text-align:center;margin-top:22px">${m === 'login' ? 'Don\'t have an account? <a href="#/register">Sign Up</a>' : m === 'register' ? 'Already have an account? <a href="#/login">Sign In</a>' : '<a href="#/login">← Back to sign in</a>'}</p></div></div></div>`;
};
const pub = () => { const r = route(); if (['login', 'register', 'forgot'].includes(r)) return authCard(r); return `<div class="pub"><nav aria-label="Main"><b class="brand">${LOGO_MARK} Money Hisab</b><div><button class="btn g s" id="pin" data-act="install" hidden>Install App</button> <a class="btn g s" href="#/login">Sign in</a></div></nav><div class="hr"><div><h1>Keep track of your money.</h1><p>Add your income and expenses, set budgets, save for goals and share household spending with your family.</p><a class="btn" href="#/register">Create account</a> <a class="btn g" href="#/login">Sign in</a></div>${LOGO_FULL}</div><section><h2>What you can do</h2><div class="g4">${FEATS.map(([e, t, s]) => `<div class="card" style="margin:0"><div class="fi">${ic(e, 22)}</div><h3>${t}</h3><p class="mu">${s}</p></div>`).join('')}</div></section><footer class="mu">© ${new Date().getFullYear()} Money Hisab · Track • Plan • Grow</footer></div>`; };

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const countUp = () => document.querySelectorAll('[data-n]').forEach((el) => {
  const to = +el.dataset.n, from = S.cn ?? 0; S.cn = to; if (RM || from === to) return;
  const t0 = performance.now(), step = (t) => { const p = Math.min(1, (t - t0) / 700); el.textContent = money(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
});
const reveal = () => { const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: 0.12 }); document.querySelectorAll('.pub .card, .pub section h2').forEach((el) => { el.classList.add('rv'); io.observe(el); }); };
const enter = (k) => { const a = $('#app'); a.classList.toggle('enter', a.dataset.v !== k); a.dataset.v = k; };
let ready = false;
function render() {
  CH.splice(0).forEach((c) => c.destroy());
  const app = $('#app');
  if (!ready) return (app.innerHTML = '<div class="boot"><i class="spin"></i></div>');
  if (!S.user) { enter('pub' + route()); app.innerHTML = pub(); return reveal(); }
  if (document.activeElement?.dataset?.f) return;
  const v = VIEWS[route()] ? route() : 'dashboard';
  if (window.Chart) { Chart.defaults.color = css('--mu'); Chart.defaults.borderColor = css('--bd'); }
  enter(v + (loaded.tx && loaded.acc && loaded.bud && loaded.goal ? 1 : 0));
  app.innerHTML = shell(v, loaded.tx && loaded.acc && loaded.bud && loaded.goal ? VIEWS[v]() : SKEL); Q.splice(0).forEach((f) => f()); countUp();
  if (deferred) $('#inst')?.removeAttribute('hidden');
}
const theme = () => { const t = S.set.theme; document.documentElement.dataset.theme = t === 'system' ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : t; };

// ---------- modals & forms ----------
const modal = (title, body) => { $('#modal').innerHTML = `<div class="ov" data-act="close"><div class="mod" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mh"><h3>${esc(title)}</h3><button class="x" data-act="close" aria-label="Close">${ic('x', 18)}</button></div>${body}</div></div>`; $('#modal input:not([type=hidden]),#modal select')?.focus(); };
const form = (name, fields, btn = 'Save') => `<form data-form="${name}">${fields}<button class="btn w" type="submit">${btn}</button></form>`;
const txModal = (t = {}) => {
  if (!S.acc.length) { toast('Add an account first.', 1); return location.hash = '#/accounts'; }
  const ty = t.type || (fx() === 'income' ? 'income' : 'expense');
  modal(t.id ? 'Edit transaction' : 'Add Transaction', form('tx', `<input type="hidden" name="id" value="${t.id || ''}"><div class="tabs"><label><input type="radio" name="type" value="income" ${ty === 'income' ? 'checked' : ''}><span>+ Income</span></label><label><input type="radio" name="type" value="expense" ${ty === 'expense' ? 'checked' : ''}><span>− Expense</span></label></div>${inp('Amount', 'amount', t.amount ?? '', 'number', 'required min="0.01" step="0.01" inputmode="decimal"')}${inp('Title (optional)', 'title', t.title || '')}${sel('Category', 'category', ty === 'income' ? INC : EXP, t.category)}${sel('Account', 'accountId', S.acc.map((a) => [a.id, a.name]), t.accountId)}${inp('Date', 'date', t.date || TODAY(), 'date', 'required')}${inp('Time', 'time', t.time || new Date().toTimeString().slice(0, 5), 'time')}${inp('Note', 'note', t.note || '')}${sel('Repeat', 'recurring', [['', 'Does not repeat'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month']], t.recurring || '')}`, 'Save Transaction') + (t.id ? `<button class="btn g w" style="margin-top:8px" data-act="delTx" data-id="${t.id}">Delete transaction</button>` : ''));
};
const accModal = (a = {}) => modal(a.id ? 'Edit account' : 'Add account', form('acc', `<input type="hidden" name="id" value="${a.id || ''}">${inp('Name', 'name', a.name || '', 'text', 'required')}${sel('Type', 'type', ATYPES, a.type)}${inp(a.id ? 'Balance' : 'Opening balance', 'balance', a.balance ?? 0, 'number', 'required step="0.01"')}`));
const budModal = (b = {}) => modal(b.id ? 'Edit budget' : 'Set budget', form('bud', `<input type="hidden" name="id" value="${b.id || ''}">${sel('Category', 'category', EXP, b.category)}${inp('Budget amount', 'amount', b.amount ?? '', 'number', 'required min="1" step="0.01"')}${sel('Period', 'period', [['monthly', 'Monthly'], ['custom', 'Custom period']], b.period)}${inp('Start (custom only)', 'startDate', b.startDate || '', 'date')}${inp('End (custom only)', 'endDate', b.endDate || '', 'date')}`));
const goalModal = (g = {}) => modal(g.id ? 'Edit goal' : 'New goal', form('goal', `<input type="hidden" name="id" value="${g.id || ''}">${inp('Goal name', 'name', g.name || '', 'text', 'required')}${inp('Target amount', 'targetAmount', g.targetAmount ?? '', 'number', 'required min="1" step="0.01"')}${inp('Saved so far', 'currentAmount', g.currentAmount ?? 0, 'number', 'required min="0" step="0.01"')}${inp('Deadline (optional)', 'deadline', g.deadline || '', 'date')}`));
const uid = () => S.user.uid;
const ok = (msg) => { ACT.close(); toast(msg); };
const pwOk = (s) => s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s);
// ---------- recurring transactions & PDF ----------
const advance = (s, f, day) => {
  if (f === 'daily') return addD(s, 1);
  if (f === 'weekly') return addD(s, 7);
  const [y, m] = s.split('-').map(Number), dim = new Date(y, m + 1, 0).getDate();
  return fd(new Date(y, m, Math.min(day || +s.slice(8), dim)));
};
/** Creates every due occurrence of recurring transactions. Runs once per sign-in, after data loads. */
const runRec = async () => {
  const due = S.tx.filter((t) => t.recurring && t.nextDate && t.nextDate <= TODAY());
  if (!due.length) return;
  const b = writeBatch(db); let n = 0;
  for (const t of due) {
    if (n >= 150) break;
    let nd = t.nextDate, c = 0;
    while (nd <= TODAY() && c < 31) {
      b.set(doc(collection(db, 'transactions')), { type: t.type, amount: t.amount, category: t.category, accountId: t.accountId, date: nd, time: t.time || '', title: t.title || '', note: t.note || '', recurring: '', recurringFrom: t.id, userId: uid(), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      if (S.acc.some((a) => a.id === t.accountId)) b.update(doc(db, 'accounts', t.accountId), { balance: increment(t.type === 'income' ? t.amount : -t.amount) });
      nd = advance(nd, t.recurring, t.recDay); c++; n++;
    }
    b.update(doc(db, 'transactions', t.id), { nextDate: nd });
  }
  try { await b.commit(); toast(`${n} recurring transaction${n > 1 ? 's' : ''} added`); } catch (e) { fail(e); }
};
/** PDF via the browser's print dialog ("Save as PDF"): keeps ৳ and Bengali text intact. */
const pdf = () => {
  const rows = ['transactions', 'income', 'expenses'].includes(route()) ? filtered() : [...S.tx].sort(byDate);
  if (!rows.length) return toast('No transactions to export.', 1);
  const i = sum(rows.filter((t) => t.type === 'income'), (t) => t.amount), e = sum(rows.filter((t) => t.type === 'expense'), (t) => t.amount);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Money Hisab report</title><style>@page{margin:14mm}body{font:12px/1.5 system-ui,'Noto Sans Bengali',sans-serif;color:#0B1330}h1{font-size:22px;margin:0}.m{color:#64748B}.s{display:flex;gap:12px;margin:16px 0}.s div{flex:1;border:1px solid #E6EBF3;border-radius:10px;padding:10px}.s b{display:block;font-size:16px}table{width:100%;border-collapse:collapse}th{text-align:left;background:#061A4A;color:#fff;padding:7px 8px;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:6px 8px;border-bottom:1px solid #E6EBF3}tr{break-inside:avoid}.r{text-align:right}.i{color:#059669}.e{color:#DC2626}</style></head><body><h1>Money Hisab</h1><p class="m">Transaction report · ${S.user.displayName ? esc(S.user.displayName) + ' · ' : ''}${TODAY()}</p><div class="s"><div>Income<b class="i">${money(i)}</b></div><div>Expense<b class="e">${money(e)}</b></div><div>Net<b>${money(i - e)}</b></div></div><table><thead><tr><th>Date</th><th>Category</th><th>Details</th><th>Account</th><th class="r">Amount</th></tr></thead><tbody>${rows.map((t) => `<tr><td>${t.date}</td><td>${esc(t.category)}</td><td>${esc([t.title, t.note].filter(Boolean).join(' — '))}</td><td>${esc(accName(t.accountId))}</td><td class="r ${t.type === 'income' ? 'i' : 'e'}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</td></tr>`).join('')}</tbody></table></body></html>`;
  const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.append(fr);
  fr.onload = () => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 60000); };
  fr.srcdoc = html;
  toast('In the print window, choose "Save as PDF".');
};
const FORMS = {
  login: async (d) => { try { await signInWithEmailAndPassword(auth, d.email.trim(), d.pw); } catch (e) { fail(e); } },
  register: async (d) => {
    if (!d.name.trim()) return toast('Enter your full name.', 1);
    if (!pwOk(d.pw)) return toast('Password needs 8+ characters with a letter and a number.', 1);
    if (d.pw !== d.pw2) return toast('Passwords do not match.', 1);
    try { const c = await createUserWithEmailAndPassword(auth, d.email.trim(), d.pw); await updateProfile(c.user, { displayName: d.name.trim() }); S.user = auth.currentUser; render(); } catch (e) { fail(e); }
  },
  forgot: async (d) => { try { await sendPasswordResetEmail(auth, d.email.trim()); toast('If that email has an account, a reset link is on its way.'); } catch (e) { fail(e); } },
  tx: async (d) => {
    const amt = +d.amount; if (!(amt > 0)) return toast('Enter an amount greater than 0.', 1);
    const old = S.tx.find((t) => t.id === d.id), b = writeBatch(db), ref = old ? doc(db, 'transactions', old.id) : doc(collection(db, 'transactions'));
    const bal = (id, t, s) => { if (S.acc.some((a) => a.id === id)) b.update(doc(db, 'accounts', id), { balance: increment(s * (t.type === 'income' ? t.amount : -t.amount)) }); };
    const rec = d.recurring || '', day = +d.date.slice(8), same = old && old.recurring === rec && old.date === d.date;
    let nd = ''; if (rec) { nd = same ? old.nextDate : advance(d.date, rec, day); while (!same && nd <= TODAY()) nd = advance(nd, rec, day); }
    const nt = { type: d.type, amount: amt, category: d.category, accountId: d.accountId, date: d.date, time: d.time, title: d.title.trim(), note: d.note.trim(), recurring: rec, recDay: rec ? day : 0, nextDate: nd };
    if (old) bal(old.accountId, old, -1); bal(d.accountId, nt, 1);
    b.set(ref, { ...nt, userId: uid(), updatedAt: serverTimestamp(), ...(old ? {} : { createdAt: serverTimestamp() }) }, { merge: true });
    await b.commit(); S.set.notif.tx ? ok(old ? 'Transaction updated' : 'Transaction added') : ACT.close();
  },
  acc: async (d) => { const ref = d.id ? doc(db, 'accounts', d.id) : doc(collection(db, 'accounts')); await setDoc(ref, { name: d.name.trim(), type: d.type, balance: +d.balance || 0, userId: uid(), ...(d.id ? {} : { createdAt: serverTimestamp() }) }, { merge: true }); ok('Account saved'); },
  xfer: async (d) => {
    const a = +d.amount, from = S.acc.find((x) => x.id === d.from); if (d.from === d.to) return toast('Choose two different accounts.', 1); if (!(a > 0) || a > from.balance) return toast('Enter an amount within the available balance.', 1);
    const b = writeBatch(db); b.update(doc(db, 'accounts', d.from), { balance: increment(-a) }); b.update(doc(db, 'accounts', d.to), { balance: increment(a) }); await b.commit(); ok('Transfer complete');
  },
  bud: async (d) => { if (d.period === 'custom' && (!d.startDate || !d.endDate || d.endDate < d.startDate)) return toast('Choose a valid start and end date.', 1); const ref = d.id ? doc(db, 'budgets', d.id) : doc(collection(db, 'budgets')); await setDoc(ref, { category: d.category, amount: +d.amount, period: d.period, startDate: d.startDate, endDate: d.endDate, userId: uid() }, { merge: true }); ok('Budget saved'); },
  goal: async (d) => { const ref = d.id ? doc(db, 'goals', d.id) : doc(collection(db, 'goals')); await setDoc(ref, { name: d.name.trim(), targetAmount: +d.targetAmount, currentAmount: +d.currentAmount, deadline: d.deadline, userId: uid(), ...(d.id ? {} : { createdAt: serverTimestamp() }) }, { merge: true }); ok('Goal saved'); },
  gm: async (d) => { const g = S.goal.find((x) => x.id === d.id), a = +d.amount; if (!(a > 0)) return toast('Enter an amount greater than 0.', 1); if (d.mode === 'withdraw' && a > g.currentAmount) return toast('You cannot withdraw more than you saved.', 1); await setDoc(doc(db, 'goals', g.id), { currentAmount: g.currentAmount + (d.mode === 'add' ? a : -a), userId: uid() }, { merge: true }); ok(d.mode === 'add' ? 'Money added' : 'Money withdrawn'); },
  delacct: async (d) => {
    if (d.confirm !== 'DELETE') return toast('Type DELETE to confirm.', 1);
    const u = auth.currentUser; if (Date.now() - new Date(u.metadata.lastSignInTime) > 3e5) return toast('For security, sign out and sign in again, then delete your account.', 1);
    const refs = [...S.tx.map((x) => ['transactions', x.id]), ...S.acc.map((x) => ['accounts', x.id]), ...S.bud.map((x) => ['budgets', x.id]), ...S.goal.map((x) => ['goals', x.id]), ['settings', u.uid], ['users', u.uid]];
    for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach(([c, id]) => b.delete(doc(db, c, id))); await b.commit(); }
    await deleteUser(u); ACT.close();
  },
  famnew: async (d) => { const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => AL[x % 32]).join(''); await setDoc(doc(db, 'families', c), { name: d.name.trim(), ownerId: uid(), members: [uid()], createdAt: serverTimestamp() }); await setDoc(doc(db, 'familyMembers', `${c}_${uid()}`), { familyId: c, userId: uid(), name: S.user.displayName || 'Member' }); toast('Family created'); },
  famjoin: async (d) => { const c = d.code.trim().toUpperCase(); try { await updateDoc(doc(db, 'families', c), { members: arrayUnion(uid()) }); await setDoc(doc(db, 'familyMembers', `${c}_${uid()}`), { familyId: c, userId: uid(), name: S.user.displayName || 'Member' }); toast('You joined the family'); } catch (e) { toast('Could not join. Check the invite code and try again.', 1); } },
  famtx: async (d) => { const a = +d.amount; if (!(a > 0)) return toast('Enter an amount greater than 0.', 1); const ref = d.id ? doc(db, 'familyTx', d.id) : doc(collection(db, 'familyTx')); await setDoc(ref, { familyId: S.family.id, userId: uid(), type: d.type, amount: a, category: d.category, date: d.date, note: d.note.trim(), updatedAt: serverTimestamp(), ...(d.id ? {} : { createdAt: serverTimestamp() }) }, { merge: true }); ok('Saved'); },
  profile: async (d) => { await updateProfile(auth.currentUser, { displayName: d.name.trim() }); S.user = auth.currentUser; render(); toast('Profile updated'); },
  pw: async (d) => { if (!pwOk(d.pw)) return toast('Password needs 8+ characters with a letter and a number.', 1); await updatePassword(auth.currentUser, d.pw); toast('Password changed'); },
};
const csv = () => { const r = [['Date', 'Type', 'Category', 'Amount', 'Account', 'Note'], ...[...S.tx].sort(byDate).map((t) => [t.date, t.type, t.category, t.amount, accName(t.accountId), t.note || ''])]; const b = new Blob([r.map((x) => x.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'money-hisab-transactions.csv'; a.click(); };
const find = (k, id) => S[k].find((x) => x.id === id);
const ACT = {
  close: () => ($('#modal').innerHTML = ''), menu: () => $('#side').classList.toggle('open'),
  bell: () => { const i = insights(); if (S.set.notif.week) { const r = RNG['7d'](); i.push({ k: 'week', t: `Last 7 days: ${money(tot('income', r))} in, ${money(tot('expense', r))} out.` }); } modal('Notifications', i.length ? i.map(insRow).join('') : empty('You are all caught up', 'Budget and goal alerts appear here.')); },
  add: () => txModal(), edit: ({ id }) => txModal(find('tx', id)), page: ({ d }) => { S.f.page += +d; $('#txl').innerHTML = txRows(); },
  delTx: async ({ id }) => { const t = find('tx', id); if (!confirm('Delete this transaction?')) return; try { const b = writeBatch(db); if (S.acc.some((a) => a.id === t.accountId)) b.update(doc(db, 'accounts', t.accountId), { balance: increment(t.type === 'income' ? -t.amount : t.amount) }); b.delete(doc(db, 'transactions', id)); await b.commit(); ok('Transaction deleted'); } catch (e) { fail(e); } },
  del: ({ c, id }) => confirm('Delete this item?') && deleteDoc(doc(db, c, id)).then(() => toast('Deleted')).catch(fail),
  newAcc: () => accModal(), editAcc: ({ id }) => accModal(find('acc', id)), viewAcc: ({ id }) => { S.f = { ...S.f, acc: id, type: 'all', page: 0 }; location.hash = '#/transactions'; },
  xfer: () => S.acc.length < 2 ? toast('Add at least two accounts to transfer money.', 1) : modal('Transfer', form('xfer', sel('From', 'from', S.acc.map((a) => [a.id, `${a.name} (${money(a.balance)})`])) + sel('To', 'to', S.acc.map((a) => [a.id, a.name]), S.acc[1].id) + inp('Amount', 'amount', '', 'number', 'required min="0.01" step="0.01"'), 'Transfer')),
  newBud: () => budModal(), editBud: ({ id }) => budModal(find('bud', id)), newGoal: () => goalModal(), editGoal: ({ id }) => goalModal(find('goal', id)),
  gm: ({ id, m }) => modal(m === 'add' ? 'Add money' : 'Withdraw money', form('gm', `<input type="hidden" name="id" value="${id}"><input type="hidden" name="mode" value="${m}">${inp('Amount', 'amount', '', 'number', 'required min="0.01" step="0.01"')}`)),
  cmv: ({ d }) => { S.cm = shiftM(S.cm, +d); render(); }, today: () => { S.cm = TODAY().slice(0, 7); S.cd = TODAY(); render(); }, day: ({ d }) => { S.cd = d; render(); },
  pdf, eye: (d, t) => { const i = t.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; t.innerHTML = ic(i.type === 'password' ? 'eye' : 'eyeoff', 20); },
  addI: () => txModal({ type: 'income' }), addE: () => txModal({ type: 'expense' }),
  backup: () => { const b = new Blob([JSON.stringify({ app: 'Money Hisab', exportedAt: new Date().toISOString(), transactions: S.tx, accounts: S.acc, budgets: S.bud, goals: S.goal }, null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'money-hisab-backup.json'; a.click(); },
  delAcct: () => modal('Delete account', '<p class="mu" style="margin-bottom:14px">This permanently deletes your account, transactions, accounts, budgets, goals and settings. It cannot be undone.</p>' + form('delacct', inp('Type DELETE to confirm', 'confirm', '', 'text', 'required autocomplete="off"'), 'Delete everything')),
  newFamTx: () => famTxModal(), editF: ({ id }) => famTxModal(S.ftx.find((x) => x.id === id)),
  delF: ({ id }) => confirm('Delete this shared transaction?') && deleteDoc(doc(db, 'familyTx', id)).then(() => ok('Deleted')).catch(fail),
  famCopy: () => navigator.clipboard?.writeText(S.family.id).then(() => toast('Invite code copied')).catch(() => toast('Copy failed. Select the code manually.', 1)),
  famLeave: async () => { if (!confirm('Leave this family?')) return; try { await deleteDoc(doc(db, 'familyMembers', `${S.family.id}_${uid()}`)); await updateDoc(doc(db, 'families', S.family.id), { members: arrayRemove(uid()) }); toast('You left the family'); } catch (e) { fail(e); } },
  famDel: async () => { if (!confirm('Delete this family and all shared transactions for everyone?')) return; try { const refs = [...S.ftx.map((x) => ['familyTx', x.id]), ...S.fmem.map((x) => ['familyMembers', x.id]), ['families', S.family.id]]; for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach(([c, id]) => b.delete(doc(db, c, id))); await b.commit(); } toast('Family deleted'); } catch (e) { fail(e); } },
  export: () => (S.tx.length ? csv() : toast('No transactions to export.', 1)), out: () => signOut(auth), install: async () => { if (deferred) { deferred.prompt(); deferred = null; } },
  google: async () => { try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { fail(e); } },
};
document.addEventListener('click', (e) => { const t = e.target.closest('[data-act]'); if (!t || (t.classList.contains('ov') && e.target !== t)) return; ACT[t.dataset.act]?.(t.dataset, t); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ACT.close(); if (e.key === 'Enter' && e.target.dataset.gs !== undefined) { S.f.q = e.target.value; S.f.page = 0; if (route() === 'transactions') render(); else location.hash = '#/transactions'; } });
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  if (!f.checkValidity() && f.dataset.form !== 'login' && f.dataset.form !== 'register') return f.reportValidity();
  const b = f.querySelector('[type=submit]'); b.disabled = true; b.classList.add('load');
  try { await FORMS[f.dataset.form](Object.fromEntries(new FormData(f))); } catch (err) { fail(err); }
  b.disabled = false; b.classList.remove('load');
});
let T;
document.addEventListener('input', (e) => { if (e.target.dataset.pw !== undefined) { const v = e.target.value, sc = (v.length >= 8) + (/[A-Za-z]/.test(v) && /\d/.test(v)) + (/[A-Z]/.test(v) && /[^A-Za-z0-9]/.test(v)) + (v.length >= 12), m = $('.sm i'); m.style.width = sc * 25 + '%'; m.style.background = ['#EF4444', '#EF4444', '#F59E0B', '#10B981', '#10B981'][sc]; } const k = e.target.dataset.f; if (!k) return; S.f[k] = e.target.value; S.f.page = 0; clearTimeout(T); T = setTimeout(() => ($('#txl').innerHTML = txRows()), k === 'q' ? 250 : 0); });
document.addEventListener('change', (e) => {
  const t = e.target, k = t.dataset.s;
  if (t.name === 'type' && t.closest('form[data-form=tx],form[data-form=famtx]')) t.closest('form').querySelector('[name=category]').innerHTML = opts(t.value === 'income' ? INC : EXP);
  if (t.dataset.n) { S.set.notif = { ...S.set.notif, [t.dataset.n]: t.checked }; setDoc(doc(db, 'settings', uid()), { notif: S.set.notif, userId: uid() }, { merge: true }).catch(fail); return render(); }
  if (t.dataset.av !== undefined) return setAvatar(t.files[0]);
  if (!k) return;
  if (k === 'theme' || k === 'currency') { S.set[k] = t.value; theme(); render(); setDoc(doc(db, 'settings', uid()), { ...S.set, userId: uid() }, { merge: true }).catch(fail); } else { S[k] = k === 'an' ? +t.value : t.value; render(); }
});
window.addEventListener('hashchange', () => { $('#side')?.classList.remove('open'); if (S.user && ['login', 'register', 'forgot', ''].includes(route())) location.hash = '#/dashboard'; else { scrollTo(0, 0); render(); } });

// ---------- data ----------
let unsubs = [];
const loaded = {};
let finner = [];
const listen = (id) => {
  unsubs.forEach((f) => f()); for (const k in loaded) delete loaded[k]; S.recRan = 0; S.logged = 0; S.perm = { core: 0, fam: 0 };
  unsubs = [['tx', 'transactions'], ['acc', 'accounts'], ['bud', 'budgets'], ['goal', 'goals']].map(([k, c]) => onSnapshot(query(collection(db, c), where('userId', '==', id)), (s) => { S[k] = s.docs.map((d) => ({ id: d.id, ...d.data() })); loaded[k] = 1; render(); if (loaded.tx && loaded.acc && !S.recRan) { S.recRan = 1; runRec(); } }, (e) => { loaded[k] = 1; if (e.code === 'permission-denied') S.perm.core = 1; else fail(e); render(); }));
  unsubs.push(onSnapshot(doc(db, 'settings', id), (s) => {
    if (s.exists()) { S.set = { ...S.set, ...s.data(), notif: { ...S.set.notif, ...s.data().notif } }; theme(); render(); }
    if (!S.logged) { S.logged = 1; const ua = navigator.userAgent, dev = (/Android|iPhone|iPad/.test(ua) ? 'Mobile' : 'Desktop') + ' · ' + (/Edg/.test(ua) ? 'Edge' : /Chrome/.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Browser'); setDoc(doc(db, 'settings', id), { logins: [...(s.data()?.logins || []).slice(-9), { t: new Date().toISOString(), d: dev }], userId: id }, { merge: true }).catch(() => {}); }
  }, () => {}));
  unsubs.push(onSnapshot(doc(db, 'users', id), (s) => { S.photo = s.data()?.photo || ''; render(); }, () => {}));
  unsubs.push(() => { finner.forEach((f) => f()); finner = []; });
  unsubs.push(onSnapshot(query(collection(db, 'families'), where('members', 'array-contains', id)), (s) => {
    const d = s.docs[0], nf = d ? { id: d.id, ...d.data() } : null, changed = nf?.id !== S.family?.id; S.family = nf;
    if (changed) { finner.forEach((f) => f()); finner = []; S.ftx = []; S.fmem = [];
      if (nf) finner = [onSnapshot(query(collection(db, 'familyTx'), where('familyId', '==', nf.id)), (t) => { S.ftx = t.docs.map((x) => ({ id: x.id, ...x.data() })); render(); }, () => { S.perm.fam = 1; render(); }), onSnapshot(query(collection(db, 'familyMembers'), where('familyId', '==', nf.id)), (m) => { S.fmem = m.docs.map((x) => ({ id: x.id, ...x.data() })); render(); }, () => { S.perm.fam = 1; render(); })]; }
    render();
  }, () => { S.perm.fam = 1; render(); }));
};
S.cm = TODAY().slice(0, 7); S.cd = TODAY(); theme();
onAuthStateChanged(auth, (u) => {
  ready = true; S.user = u;
  if (u) { listen(u.uid); if (!VIEWS[route()]) location.hash = '#/dashboard'; }
  else { unsubs.forEach((f) => f()); Object.assign(S, { tx: [], acc: [], bud: [], goal: [], family: null, ftx: [], fmem: [] }); if (route() && !['login', 'register', 'forgot'].includes(route())) location.hash = '#/'; }
  render();
});
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
