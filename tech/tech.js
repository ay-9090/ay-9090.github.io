/* 안동얀마 기사앱 (2026-11-29) — 서버: 통합앱 TechApp.gs (POST {app:'tech'}) · 알림: Firebase (TechPush.gs)
   아래 메뉴: 내 일 · 수리 요청 · 내 매출 · 에러코드 · 더보기 (시안 8번)
   수리 입력 · 부품 · 서명은 지금 쓰는 통합앱 화면을 그대로 연다 */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbzqba8hKPS6CQFwZhgsP9z9tAmQT9g5W6Actuaok_hBUyUeFrdknsGMENH8WPg4E_yY/exec';
  var OLD = API;   // 수리 입력 · 서명 — 지금 쓰는 통합앱 화면
  var VAPID = 'BAsTViDplvmy3dXrkRcFz0UVS7WuE42HSXnXCNR8Y3APe2QluvkTvfchtySMYAtVxxXUWG52gIt7knHFQrKYtjI';
  var FB = { apiKey: 'AIzaSyCe9DETXB4cLEwpI_2KsQ_21QRTky4-on4', authDomain: 'andong-yanmar.firebaseapp.com', projectId: 'andong-yanmar',
    storageBucket: 'andong-yanmar.firebasestorage.app', messagingSenderId: '1079503655490', appId: '1:1079503655490:web:e25927717bbbf2df6dd3db' };
  var DAYS30 = 30 * 86400000;
  var TABS = [
    { id: 'mine', label: '내 일', icon: '🚚', title: '내 일' },
    { id: 'req', label: '수리 요청', icon: '🔔', title: '수리 요청' },
    { id: 'cust', label: '고객 찾기', icon: '📇', title: '고객 찾기' },
    { id: 'err', label: '에러코드', icon: '⚠️', title: '에러코드' },
    { id: 'sales', label: '매출', icon: '📊', title: '매출' }
  ];
  var MORE = { id: 'more', label: '더보기', icon: '☰', title: '더보기' };
  var SOLVE = { id: 'solve', label: '해결 기록', icon: '📒', title: '📒 해결 기록' };   // 맨 위 ☰ 버튼으로
  var APPR = { id: 'appr', label: '승인함', icon: '✅', title: '승인함' };
  /* 2026-11-29 관리자(사장님)는 에러코드 자리에 승인함 — 에러코드는 ☰ 안으로 */
  function tabs() { return admin() ? TABS.map(function (t) { return t.id === 'err' ? APPR : t; }) : TABS; }
  var S = { gen: 0, k: '', tab: 'mine', home: null, busy: false, rk: '전체', start: false, sales: null, errQ: '', errR: null, errD: null, open: {},
    cq: '', cr: null, cd: null, ch: null, sp: 'month', sAll: null, sWho: '' };
  function admin() { return ls('ayt_role') === 'admin'; }

  function $(id) { return document.getElementById(id); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return ''; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(v) { return Math.round(Number(v) || 0).toLocaleString('ko-KR'); }
  function toast(t) { var e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(e._t); e._t = setTimeout(function () { e.style.display = 'none'; }, 3200); }
  function post(body) {
    if (S.k && S.k !== ls('ayt_key')) { reLogin(); return never(); }   // 다른 창에서 로그인이 바뀜 — 앞 사람 화면으로 저장하지 않음
    body.app = 'tech'; if (!body.key && ls('ayt_key')) body.key = ls('ayt_key');
    var k = body.key || '', g = S.gen, old = function () { return g !== S.gen || (k && k !== ls('ayt_key')); };   // 앞 로그인 때 보낸 것의 늦은 답은 버림
    return fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (r) {
      if (old()) return never();
      if (r && r.badKey) { logout(); return never(); }
      return r;
    }).catch(function () { return old() ? never() : { ok: false, net: true, error: '연결이 안 됐어요. 신호를 확인하고 다시 해 주세요.' }; });
  }
  function never() { return new Promise(function () {}); }
  /* 로그인이 끝나거나 바뀌면 화면에 들고 있던 손님 자료를 버림 (2026-12-24) */
  function wipe() { dsShut(); apWipe(); S.gen++; S.k = S.ptok = ''; S.busy = false; ['home', 'sch', 'schMc', 'rp', 'rpMc', 'rpCuL', 'cr', 'cd', 'ch', 'sales', 'sAll', 'ap', 'bk', 'op', 'phc', 'phcRk', 'dev', 'sh', 'shOpen'].forEach(function (x) { S[x] = null; }); S.cq = ''; S.sWho = ''; S.open = {}; S.apN = 0; $('main').innerHTML = ''; }
  function reLogin() { wipe(); if (ls('ayt_key')) start(); else showLogin(); }
  function logout() { wipe(); ls('ayt_ap', null); ls('ayt_role', null); ls('ayt_key', null); ls('ayt_at', null); ls('ayt_name', null); showLogin(); }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent); }

  /* ───── 로그인 (휴대폰 번호 → 문자 6자리) ───── */
  function showLogin(msg) {
    $('nav').hidden = true; $('hdT').textContent = '안동얀마 기사앱'; $('hdN').textContent = ''; $('hdM').hidden = true;
    $('main').innerHTML = '<div class="login"><h2>📱 휴대폰 번호로 로그인</h2>' +
      '<p class="s">내 번호를 넣고, 문자로 온 숫자 6자리를 넣으면 끝이에요. 30일 동안 다시 안 물어요.</p>' +
      '<label class="s" for="ph">휴대폰 번호</label><input class="in" id="ph" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000">' +
      '<button class="big" id="send">인증번호 받기</button>' +
      '<div id="codeBox" hidden><label class="s" for="code">문자로 온 숫자 6자리</label><input class="in" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></div>' +
      '<div class="er" id="er">' + esc(msg || '') + '</div></div>';
    $('send').onclick = function () {
      var b = this; b.disabled = true; $('er').textContent = '';
      post({ a: 'send', phone: $('ph').value }).then(function (r) {
        b.disabled = false;
        if (!r.ok) { $('er').textContent = r.error || '문자를 못 보냈어요.'; return; }
        $('codeBox').hidden = false; b.textContent = '다시 받기'; $('code').focus();
      });
    };
    $('code').addEventListener('input', function () {
      var v = this.value.replace(/\D/g, ''); if (v.length !== 6 || S.busy) return;
      S.busy = true; $('er').textContent = '확인하는 중...';
      post({ a: 'verify', phone: $('ph').value, code: v }).then(function (r) {
        S.busy = false;
        if (!r.ok) { $('er').textContent = r.error || '인증번호가 맞지 않아요.'; return; }
        ls('ayt_key', r.key); ls('ayt_at', String(Date.now())); ls('ayt_name', r.name); ls('ayt_role', r.role || '');
        start();
      });
    });
  }

  /* ───── 틀 ───── */
  function drawNav() {
    var n = $('nav'); n.hidden = false;
    var reqN = S.home ? S.home.reqs.length : 0;
    n.innerHTML = tabs().map(function (t) {
      return '<button type="button" data-t="' + t.id + '" class="' + (S.tab === t.id ? 'on' : '') + '" aria-label="' + t.label + '"><b>' + t.icon + '</b>' + t.label +
        (t.id === 'req' && reqN ? '<span class="dot">' + reqN + '</span>' : '') + (t.id === 'appr' && S.apN ? '<span class="dot">' + S.apN + '</span>' : '') + '</button>';
    }).join('');
    Array.prototype.forEach.call(n.querySelectorAll('button'), function (b) { b.onclick = function () { go(b.getAttribute('data-t')); }; });
  }
  function go(t) {
    dsShut();
    S.tab = t; var d = TABS.concat([MORE, APPR, SOLVE]).filter(function (x) { return x.id === t; })[0];
    if (t === 'sales' && !admin()) d = { title: '내 매출' };
    $('hdT').textContent = d.title; drawNav(); window.scrollTo(0, 0); draw();
    if ((t === 'mine' || t === 'req') && !S.busy) loadHome();
    if (t === 'sales') { if (admin() && !S.sWho) loadAll(); else loadSales(); }
    if (t === 'appr') loadAppr();
    if (t === 'solve' && !S.sv) svLoad();
  }
  function draw() {
    var m = $('main');
    if (S.tab === 'mine') m.innerHTML = vMine();
    else if (S.tab === 'req') m.innerHTML = vReq();
    else if (S.tab === 'sales') m.innerHTML = (admin() && !S.sWho) ? vAll() : vSales();
    else if (S.tab === 'cust') m.innerHTML = vCust();
    else if (S.tab === 'err') m.innerHTML = vErr();
    else if (S.tab === 'appr') m.innerHTML = vAppr();
    else if (S.tab === 'solve') m.innerHTML = vSolve();
    else if (S.tab === 'sch') m.innerHTML = vSch();
    else if (S.tab === 'rep') { try { m.innerHTML = vRep(); } catch (e) { rpForget(); S.rp = null; S.tab = 'mine'; m.innerHTML = vMine(); toast('수리 화면을 못 열었어요. 다시 눌러 주세요.'); } }
    else m.innerHTML = vMore();
    bind();
  }

  /* ───── 내 일 ───── */
  function card(x, mode) {
    var st = x.review ? '<span class="tag st-검토">경리 확인 중</span>' : '<span class="tag st-' + esc(x.state) + '">' + esc(x.state === '접수' ? '예정' : x.state) + '</span>';
    var when = [x.date ? x.date.slice(5).replace('-', '/') : '', x.time].filter(Boolean).join(' ');
    var h = '<div class="card"><div class="row"><span class="t"><span class="tag k-' + esc(x.type) + '">' + esc(x.type) + '</span> ' + esc(x.customer || '(이름 없음)') + '</span>' + (mode === 'req' ? '' : st) + '</div>' +
      '<div class="m">' + esc([x.machine, x.repair || x.memo].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="s">' + esc([when, x.region].filter(Boolean).join(' · ')) + (x.overdue ? ' · <b style="color:#b91c1c">날짜 지남</b>' : '') + (x.engineer && mode !== 'req' && x.engineer.indexOf(',') >= 0 ? ' · ' + esc(x.engineer) : '') + '</div>';
    if (mode === 'req') {
      h += '<button class="b r" data-pick="' + x.row + '|' + esc(x.rk) + '">' + (x.type === '입고' ? '내가 맡을게요' : '내가 갈게요') + '</button>';
    } else {
      if (x.needAck) h += '<div class="note" style="background:#fff7ed;border-color:#fdba74"><b>📋 경리부가 맡겨 준 일이에요.</b> 확인을 눌러야 알림이 멈춰요.</div>' +
        '<div class="btns" style="grid-template-columns:1.4fr 1fr"><button class="b p" data-ack="' + x.row + '|' + esc(x.rk) + '">✔ 확인 (갈게요)</button><button class="b" style="color:#b91c1c" data-rej="' + x.row + '|' + esc(x.rk) + '">거절</button></div>';
      if (x.cph) h += '<button class="b" data-phc="' + esc(x.rk) + '" style="min-height:40px">🖼 손님이 보낸 사진 ' + x.cph + '장</button>' + (S.phcRk === x.rk ? vPhc() : '');
      h += '<div class="btns">' +
        (x.phone ? '<a class="b" href="tel:' + esc(x.phone) + '">📞 전화</a>' : '<span></span>') +
        (x.region && x.type === '출장' ? '<a class="b" target="_blank" rel="noopener" href="https://map.naver.com/p/search/' + encodeURIComponent(x.region) + '">🗺 길찾기</a>' : '<span></span>') +
        (x.review ? '<span></span>' : '<button class="b p" data-rp="' + esc(x.rk) + '">🔧 수리 입력</button>') + '</div>';
      h += '<button class="b" data-ph="' + esc(x.rk) + '" style="min-height:44px">📷 수리 사진 ' + (x.ph || 0) + '/5</button>' + (S.phRk === x.rk ? vPhoto() : '');
      if (!x.review && x.state === '수리중') h += '<button class="b" style="min-height:40px;font-size:14px;color:#5b616b" data-unpick="' + x.row + '|' + esc(x.rk) + '">맡기 취소 (경리부로 돌려보내기)</button>';
    }
    return h + '</div>';
  }
  function vMine() {
    var h = '<button class="big" id="startBtn">＋ 수리 시작</button>';
    if (S.start) h += '<div class="kinds"><a href="#" data-kind="출장">출장<small>현장 · 방문수리</small></a><a href="#" data-kind="입고">입고<small>공장에 맡김</small></a><a href="#" data-kind="중고">중고<small>우리 중고 정비</small></a></div>';
    h += pushNote();
    if (!S.home) return h + '<div class="empty">불러오는 중...</div>';
    var today = S.home.today, a = [], b = [], c = [], d = [];
    S.home.mine.forEach(function (x) {
      if (x.review) d.push(x);
      else if (x.date && x.date > today) c.push(x);
      else if (x.state === '수리중' && x.date && x.date < today) b.push(x);
      else a.push(x);
    });
    if (!S.home.mine.length) return h + '<div class="empty">맡은 일이 없어요.<br>「수리 요청」 탭에서 맡을 수 있어요.</div>';
    if (a.length) h += '<h2>오늘 (' + a.length + ')</h2>' + a.map(card).join('');
    if (b.length) h += '<h2>밀린 일 (' + b.length + ')</h2>' + b.map(card).join('');
    if (c.length) h += '<h2>예정 (' + c.length + ')</h2>' + c.map(card).join('');
    if (d.length) h += '<h3>끝냄 · 경리 확인 중 (' + d.length + ')</h3>' + d.map(card).join('');
    return h;
  }
  /* ───── 🔧 수리 입력 (TechRepair.gs) — 옛 수리 화면과 같은 4단계 · 기능 그대로, 가볍게 (2026-11-29 v2) ─────
     STEP 1 수리정보 → 2 비용입력 → 3 확인 · 사진 · 서명 → 4 완료
     새 출장(tr_new) · 접수 건(tr_get → tr_save / tr_done) · 입고 · 중고 시작(tr_start) */
  var MACH = ['트랙터', '콤바인', '이앙기', '관리기', '기타'];
  var ACCOUNT = '농협 302-2060-6547-21 (김기현)';
  function parsePartsText(text) {
    var out = [], pieces = String(text || '').split(','), buf = '';
    for (var i = 0; i < pieces.length; i++) {
      buf += (buf ? ',' : '') + pieces[i];
      var s = buf.trim();
      if (!s) { buf = ''; continue; }
      if (/:[\d,]+원(\s*[xX×]\d+)?$/.test(s)) {
        var m = s.match(/^(.*):([\d,]+)원(?:\s*[xX×](\d+))?$/);
        if (m) {
          var raw = m[1].trim(), it = { price: Number(m[2].replace(/,/g, '')) || 0, qty: Number(m[3]) || 1 };
          if (raw.indexOf('|') !== -1) { var p3 = raw.split('|'); it.name = (p3[0] || '').trim(); it.spec = (p3[1] || '').trim(); it.code = (p3[2] || '').trim(); }
          else it.name = raw;
          out.push(it);
        } else out.push({ name: s, price: 0, qty: 1 });
        buf = '';
      }
    }
    if (buf.trim()) out.push({ name: buf.trim(), price: 0, qty: 1 });
    return out;
  }
  function pasteLines(text, mode) {   // 엑셀 칸 구분(탭 · 공백 2칸) — 옛 화면과 같음
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var c = line.split(/\t|\s{2,}/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!c.length) return;
      var n2 = c[1] != null ? Number(c[1].replace(/[^0-9]/g, '')) || 0 : 0, n3 = c[2] != null ? Number(c[2].replace(/[^0-9]/g, '')) || 0 : 0;
      if (mode === 'code') out.push({ key: c[0], price: 0, qty: n2 || 1 });
      else out.push({ key: c[0], price: n2, qty: n3 || 1 });
    });
    return out.slice(0, 40);
  }
  function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function rpKey() { return 'ayt_dr_' + (S.rp && S.rp.rk ? S.rp.rk : 'new'); }
  function rpKeep() {
    try { if (S.rp && S.rp.mode !== 'start' && S.rp.step < 4) { var c = {}; for (var k in S.rp) if (k !== 'photos' && k !== 'done') c[k] = S.rp[k]; ls(rpKey(), JSON.stringify(c)); } } catch (e) {}
  }
  function rpForget() { ls(rpKey(), null); }
  function rpPartsSum() { return (S.rp.parts || []).reduce(function (s, p) { return s + (Number(p.price) || 0) * (Number(p.qty) || 1); }, 0); }
  function rpTrip() { var p = S.rp; return p.mode === 'new' ? !p.visit : p.type === '출장'; }   // 서명 받는 건
  function rpFeeName() { var p = S.rp; return (p.mode === 'new' && !p.visit) || (p.mode === 'card' && p.type === '출장') ? '출장비' : '공임비'; }
  function rpEngLoad() {
    if (S.engList) return;
    post({ a: 'tr_eng' }).then(function (r) { if (r.ok) { S.engList = r.list; if (S.tab === 'rep') draw(); } });
  }
  function rpMcLoad() {
    var p = S.rp; if (!p || p.type === '중고' || !(p.customer || '').trim()) { S.rpMc = null; return; }
    var c = p.customer.trim(); S.rpMc = { c: c, items: null };
    post({ a: 'mc_list', customer: c }).then(function (r) { if (S.rpMc && S.rpMc.c === c) { S.rpMc.items = r.ok ? r.items : []; if (S.tab === 'rep') draw(); } });
  }
  function rpGo() {
    S.tab = 'rep'; S.rpPaste = ''; S.rpSi = -1; S.rpCu = null; S.rpNewMc = false;
    $('hdT').textContent = S.rp.mode === 'start' ? S.rp.type + ' 수리 시작' : (S.rp.mode === 'new' ? '수리 입력' : S.rp.type + ' 수리 입력');
    drawNav(); rpEngLoad(); window.scrollTo(0, 0); draw();
  }
  function rpFix(d) {   // 예전 판(v1)에 쓰던 임시 내용도 열리게 — 빠진 칸 채우기
    var me = S.home ? S.home.name : ls('ayt_name');
    d.step = Number(d.step) >= 1 && Number(d.step) <= 3 ? Number(d.step) : 1;
    if (!Array.isArray(d.engineers) || !d.engineers.length) d.engineers = d.engineer ? String(d.engineer).split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [me];
    if (!Array.isArray(d.parts)) d.parts = [];
    d.parts = d.parts.filter(function (x) { return x && typeof x === 'object'; });
    ['customer', 'phone', 'region', 'machine', 'model', 'repair', 'sign', 'memo'].forEach(function (k) { if (d[k] == null) d[k] = ''; });
    if (MACH.indexOf(d.machine) < 0 && d.machine) d.machine = '기타';
    d.machineRow = Number(d.machineRow) || 0; d.payType = d.payType || '유상'; d.photos = [];
    return d;
  }
  function rpNewTrip() {
    var d = null; try { d = JSON.parse(ls('ayt_dr_new') || 'null'); } catch (e) {}
    if (d && d.mode === 'new' && (d.customer || d.repair) && confirm('쓰던 수리가 있어요 (' + (d.customer || '이름 없음') + '). 이어서 쓸까요?\n「취소」 를 누르면 새로 써요.')) S.rp = rpFix(d);
    else S.rp = { mode: 'new', step: 1, type: '출장', uid: uid(), engineers: [S.home ? S.home.name : ls('ayt_name')], visit: false, customer: '', phone: '', region: '', machine: '', model: '', machineRow: 0,
      repair: '', hours: '', payType: '유상', tripFee: '', parts: [], noSign: false, sign: '' };
    S.rp.photos = []; rpGo(); rpMcLoad();
  }
  function rpStart(type) {
    S.rp = { mode: 'start', step: 1, type: type, uid: uid(), engineers: [S.home ? S.home.name : ls('ayt_name')], customer: '', phone: '', region: '', machine: '', model: '', memo: '' };
    rpGo();
  }
  function rpOpen(rk) {
    S.rp = { mode: 'load', rk: rk }; rpGo();
    post({ a: 'tr_get', rk: rk }).then(function (r) {
      if (!r.ok) { toast(r.error || '못 불러왔어요.'); go('mine'); return; }
      var saved = null; try { saved = JSON.parse(ls('ayt_dr_' + rk) || 'null'); } catch (e) {}
      S.rp = { mode: 'card', step: 1, rk: rk, type: r.type, state: r.state, engineers: String(r.engineer || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        customer: r.customer, phone: r.phone, region: r.region, machine: r.machine, model: r.model, machineRow: 0, memo: r.memo,
        repair: r.repair, hours: '', payType: r.type === '중고' ? '중고' : (r.payType || '유상'), tripFee: r.tripFee || '', parts: parsePartsText(r.partsText), noSign: false, sign: '' };
      if (saved && saved.mode === 'card' && saved.rk === rk && confirm('이 폰에 저장 안 한 입력이 남아 있어요. 그걸로 이어서 쓸까요?')) S.rp = rpFix(saved);
      S.rp.step = 1; S.rp.photos = [];
      if (S.tab === 'rep') { $('hdT').textContent = S.rp.type + ' 수리 입력'; rpMcLoad(); draw(); }
    });
  }
  function fld(id, label, v, extra, hint) {
    return '<div class="fd"><label for="' + id + '">' + label + (hint ? ' <span class="lh">' + hint + '</span>' : '') + '</label><input class="in" id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (extra || '') + '></div>';
  }
  function engChips(p) {
    var list = S.engList || p.engineers;
    return '<div class="fd"><label>담당기사 <span class="lh">(여러 명 선택 가능)</span></label><div class="ec">' + list.map(function (n) {
      return '<button type="button" class="eg' + (p.engineers.indexOf(n) >= 0 ? ' on' : '') + '" data-eng="' + esc(n) + '">' + esc(n) + '</button>';
    }).join('') + '</div></div>';
  }
  function mcBox(p) {
    if (p.type === '중고') return '';
    var h = '<div class="fd"><div class="row"><label>보유 기계 <span class="lh">— 선택하거나 등록해 주세요</span></label><button type="button" class="b" id="rpMcNew" style="min-height:36px;padding:0 10px;font-size:14px">＋ 새 기계</button></div>';
    if (!(p.customer || '').trim()) h += '<div class="s">고객명을 넣으면 보유 기계가 나와요.</div>';
    else if (!S.rpMc || S.rpMc.items === null) h += '<div class="s">불러오는 중...</div>';
    else if (!S.rpMc.items.length) h += '<div class="s">등록된 기계가 없어요. 「＋ 새 기계」로 넣어 주세요.</div>';
    else h += '<div class="mcl">' + S.rpMc.items.map(function (m) {
      var ic = m.type === '콤바인' ? '🌾' : m.type === '이앙기' ? '🌱' : m.type === '트랙터' ? '🚜' : '⚙️';
      return '<button type="button" class="mc' + (p.machineRow === m.row ? ' on' : '') + '" data-mc="' + m.row + '"><b>' + ic + ' ' + esc(m.type) + (m.model ? ' ' + esc(m.model) : '') + '</b><small>' +
        (m.year ? m.year + '년식' : '연식-') + (m.hours ? ' · ' + won(m.hours) + 'h' : '') + (m.needReplace ? ' ⚠' : '') + '</small></button>';
    }).join('') + '</div>';
    if (S.rpNewMc) h += '<div class="card" style="background:#f8f9fa"><select class="in" id="mcT">' + MACH.map(function (t) { return '<option' + (p.machine === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      '<input class="in" id="mcM" placeholder="모델명 (예: YM357)"><input class="in" id="mcY" inputmode="numeric" placeholder="연식 (예: 2020)">' +
      '<div class="btns" style="grid-template-columns:1fr 1fr"><button type="button" class="b" id="mcX">취소</button><button type="button" class="b p" id="mcOk">등록</button></div></div>';
    return h + '</div>';
  }
  function partRows(p) {
    return (p.parts || []).map(function (x, i) {
      var h = '<div class="pr"><input class="in" data-pn="' + i + '" value="' + esc(x.name) + '" placeholder="부품명">' +
        '<button type="button" class="pb" data-ps="' + i + '" aria-label="부품 찾기">🔍</button>' +
        '<input class="in" data-pp="' + i + '" inputmode="numeric" value="' + (Number(x.price) || '') + '" placeholder="가격">' +
        '<input class="in" data-pq="' + i + '" inputmode="numeric" value="' + (Number(x.qty) || 1) + '">' +
        '<button type="button" class="pb" data-px="' + i + '" aria-label="빼기" style="color:#b91c1c">✕</button></div>';
      if (x.code || x.spec) h += '<div class="s" style="margin:-4px 0 4px 4px">' + esc([x.code, x.spec].filter(Boolean).join(' · ')) + '</div>';
      if (S.rpSi === i) h += '<div id="rpPres"><div class="s">찾는 중...</div></div>';
      return h;
    }).join('');
  }
  function rpReview(p) {
    var fee = Number(p.tripFee) || 0, pt = rpPartsSum();
    var rows = [['담당기사', p.engineers.join(', ')], [p.type === '중고' ? '기계' : '고객명', p.customer], ['지역', p.region], ['연락처', p.phone],
      ['기계', [p.machine, p.model].filter(Boolean).join(' ')], ['수리유형', p.payType]];
    var h = '<div class="rc">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div class="rr"><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
      '<hr><div class="rr"><span>수리내용</span></div><p class="rt">' + esc(p.repair) + '</p><hr>' +
      '<div class="rr"><span>' + rpFeeName() + '</span><b>' + won(fee) + '원</b></div>' +
      (p.parts || []).map(function (x) { return '<div class="rr sm"><span>' + esc(x.name) + ' × ' + x.qty + '</span><b>' + won(x.price * x.qty) + '원</b></div>'; }).join('') +
      '<div class="rr"><span>부품비 합계</span><b>' + won(pt) + '원</b></div><div class="rr tot"><span>총 합계금액</span><b>' + won(fee + pt) + '원</b></div></div>';
    return h;
  }
  function rpPhotoBox(p) {
    if (p.mode === 'card') return '<div class="fd"><label>📷 수리 사진 <span class="lh">— 최대 5장, 손님 명세서 링크에 보여요</span></label>' +
      (S.phRk === p.rk ? vPhoto() : '<button type="button" class="b" data-ph="' + esc(p.rk) + '">사진 보기 · 올리기</button>') + '</div>';
    var ph = p.photos || [];
    var h = '<div class="fd"><label>📷 수리 사진 <span class="lh">— 최대 5장, 저장할 때 같이 올라가요</span></label><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + ph.map(function (src, i) {
      return '<div style="position:relative"><img src="' + src + '" alt="수리 사진" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px"><button type="button" data-npx="' + i + '" aria-label="사진 빼기" style="position:absolute;top:2px;right:2px;width:32px;height:32px;border:0;border-radius:16px;background:rgba(0,0,0,.6);color:#fff">✕</button></div>';
    }).join('') + '</div>';
    if (ph.length < 5) h += '<label class="b p" style="min-height:48px">＋ 사진 찍기 · 고르기<input type="file" accept="image/*" multiple id="npIn" hidden></label>';
    return h + '<div class="s">기계 위주로 찍어 주세요 (얼굴 · 집 안 X).</div></div>';
  }
  function vRep() {
    var p = S.rp;
    if (!p || p.mode === 'load') return '<div class="empty">불러오는 중...</div>';
    var used = p.type === '중고', h = '';
    if (p.mode === 'start') {
      return '<p class="ew">' + esc(p.type) + ' 접수 · 내가 맡아요</p><h1 class="h1">' + (used ? '정비할 중고 기계를<br>넣어 주세요' : '맡은 기계를<br>넣어 주세요') + '</h1>' + engChips(p) +
        fld('rpCust', used ? '기계명 (예: YT357 2019)' : '고객명', p.customer, 'data-k="customer" autocomplete="off"') +
        (used ? '' : fld('rpRegion', '지역', p.region, 'data-k="region" placeholder="예) 안동시 풍산읍"') + fld('rpPhone', '전화번호', p.phone, 'data-k="phone" inputmode="tel" placeholder="예) 010-1234-5678"')) +
        '<div class="fd"><label for="rpMach">기계종류</label><select class="in" id="rpMach" data-k="machine"><option value="">고르기</option>' + MACH.map(function (t) { return '<option' + (p.machine === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
        fld('rpModel', '모델', p.model, 'data-k="model"') +
        '<div class="fd"><label for="rpMemo">' + (used ? '정비할 것' : '손님 요청 · 증상') + '</label><textarea class="in" id="rpMemo" data-k="memo" rows="4">' + esc(p.memo) + '</textarea></div>' +
        '<div class="ft"><button type="button" class="fb bk" id="rpBack">← 홈</button><button type="button" class="fb nx" id="rpStartGo">시작 (수리중) →</button></div>';
    }
    h += '<div class="gs">' + [1, 2, 3, 4].map(function (n) { return '<i class="' + (n <= p.step ? 'on' : '') + '"></i>'; }).join('') + '<span>' + p.step + '/4</span></div>';
    if (p.step === 1) {
      h += '<p class="ew">STEP 1 · 수리정보</p><h1 class="h1">수리 정보를<br>입력하세요</h1>';
      if (p.mode === 'new') h += '<div class="fd"><label>어디서 고쳐요?</label><div class="ec"><button type="button" class="eg' + (!p.visit ? ' on' : '') + '" data-visit="0">🚚 출장 (손님 댁)</button><button type="button" class="eg' + (p.visit ? ' on' : '') + '" data-visit="1">🏭 공장 방문 (바로 수리)</button></div></div>';
      h += engChips(p);
      if (p.mode === 'new') {
        h += '<div class="fd"><label for="rpCust">고객명</label><div class="ir"><input class="in" id="rpCust" data-k="customer" value="' + esc(p.customer) + '" placeholder="예) 김농부" autocomplete="off"><button type="button" class="pb" id="rpFind" aria-label="고객 찾기">🔍</button></div>' +
          '<div class="s">이름을 넣고 🔍를 누르면 지역 · 연락처가 채워져요.</div><div id="rpFound"></div></div>' +
          fld('rpRegion', '지역', p.region, 'data-k="region" placeholder="예) 안동시 풍산읍"') + fld('rpPhone', '전화번호', p.phone, 'data-k="phone" inputmode="tel" placeholder="예) 010-1234-5678"');
      } else {
        h += '<div class="card"><div class="t">' + esc(p.customer) + '</div><div class="s">' + esc([p.region, p.phone].filter(Boolean).join(' · ')) + '</div>' + (p.memo ? '<div class="note">요청: ' + esc(p.memo) + '</div>' : '') + '</div>';
      }
      h += mcBox(p) +
        '<div class="fd"><label for="rpMach">기계종류</label><select class="in" id="rpMach" data-k="machine"><option value="">고르기</option>' + MACH.map(function (t) { return '<option' + (p.machine === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
        fld('rpModel', '모델', p.model, 'data-k="model" placeholder="예) YT357"') +
        '<div class="fd"><label for="rpRep">수리내용</label><textarea class="in" id="rpRep" data-k="repair" rows="5" placeholder="예) 벨트 끊어짐 교체, 유압호스 누유 조임 작업">' + esc(p.repair) + '</textarea></div>' +
        fld('rpHours', '현재 사용시간 (h)', p.hours, 'data-k="hours" inputmode="numeric" placeholder="예) 906"', '— 넣으면 보유기계에 기록');
    } else if (p.step === 2) {
      var fee = rpFeeName();
      h += '<p class="ew">STEP 2 · 비용입력</p><h1 class="h1">' + fee + '와 부품비용을<br>입력하세요</h1>' +
        '<div class="fd"><label>수리 유형</label><div class="pt">' + ['유상', '무상', '중고'].map(function (k) { return '<button type="button" class="' + (p.payType === k ? 'on' : '') + '" data-pay="' + k + '">' + k + '수리</button>'; }).join('') + '</div></div>' +
        fld('rpFee', fee + ' (원)', Number(p.tripFee) || '', 'inputmode="numeric" placeholder="0"') +
        '<div class="fd"><label>부품내역</label>' + partRows(p) + '<div class="s">부품명 · 🔍찾기 · 가격 · 수량</div>' +
        '<div class="pf"><button type="button" class="b" data-paste="name">📋 이름·가격</button><button type="button" class="b" data-paste="code">📋 품번·수량</button><button type="button" class="b p" id="rpPadd">+ 부품 추가</button></div>';
      if (S.rpPaste) h += '<div class="card" style="background:#f8f9fa"><b>' + (S.rpPaste === 'code' ? '품번 · 수량 붙여넣기' : '이름 · 가격 붙여넣기') + '</b><div class="s">' +
        (S.rpPaste === 'code' ? '엑셀에서 품번과 수량을 복사해 붙여넣어요. 이름 · 가격이 자동으로 채워져요.' : '엑셀에서 바코드나 부품명(옆 칸에 가격)을 복사해 붙여넣어요. 부품마스터에 있으면 가격이 채워져요.') +
        '</div><textarea class="in" id="rpPaste" rows="5" placeholder="' + (S.rpPaste === 'code' ? '1E8255-73060\t1' : '오일필터\t8000') + '"></textarea>' +
        '<div class="btns" style="grid-template-columns:1fr 1fr"><button type="button" class="b" id="rpPx">닫기</button><button type="button" class="b p" id="rpPgo">넣기</button></div></div>';
      h += '</div><div class="sc"><div class="rr"><span>' + fee + '</span><b id="sF">' + won(p.tripFee) + '원</b></div><div class="rr"><span>부품비 합계</span><b id="sP">' + won(rpPartsSum()) + '원</b></div>' +
        '<div class="rr tot"><span>총 합계</span><b id="sT">' + won((Number(p.tripFee) || 0) + rpPartsSum()) + '원</b></div></div>';
    } else if (p.step === 3) {
      var trip = rpTrip();
      h += '<p class="ew">STEP 3 · 확인' + (trip ? ' 및 서명' : '') + '</p><h1 class="h1">' + (trip ? '내용을 확인하고<br>서명을 받으세요' : '내용을 확인하고<br>저장하세요') + '</h1>' + rpReview(p) +
        '<div class="wb">⚠ 대금은 즉시 결제를 원칙으로 하며, <b>외상 시 연이자 8%</b>가 별도 부과됨을 고객에게 안내하고 동의를 받습니다.<br>✅ 수리 후 사용시간 <b>20시간 이내 동일증상</b> 발생 시 <b>무상공임</b>으로 처리됩니다.</div>' + rpPhotoBox(p);
      if (trip) h += '<div class="fd"><div class="row"><label>고객 서명 (' + esc(p.customer || '고객') + ')</label><button type="button" class="b" id="rpSignClr" style="min-height:36px;padding:0 12px;color:#b91c1c">지우기</button></div>' +
        '<canvas id="rpSign" width="600" height="260" style="width:100%;height:180px;border:2px dashed #c9ccd1;border-radius:12px;background:#fff;touch-action:none"></canvas><div class="s">네모 칸에 손가락으로 서명해 주세요.</div>' +
        '<label class="row" style="justify-content:flex-start;gap:8px;font-size:14px"><input type="checkbox" id="rpNoSign"' + (p.noSign ? ' checked' : '') + ' style="width:20px;height:20px"> 서명 없이 (손님이 안 계심)</label></div>';
      else h += '<div class="note">📦 ' + (p.type === '중고' ? '중고' : '입고') + '수리는 서명을 받지 않아요. 저장하면 경리부 「확인할 것」으로 넘어가요.</div>';
      h += '<label class="row" style="justify-content:flex-start;gap:8px;font-size:15px"><input type="checkbox" id="rpSolve"' + (p.solve ? ' checked' : '') + ' style="width:22px;height:22px"> 📒 해결 기록에도 남기기 <span class="s">(다른 기사님 · 블로그 자료, 손님 이름 · 금액은 안 들어가요)</span></label>';
    } else {
      var d = p.done || {};
      h += '<p class="ew">STEP 4 · 완료</p><h1 class="h1">' + (d.wait ? '저장했어요<br>경리부 확인을 기다려요' : '수리 완료로<br>저장했어요') + '</h1>' + dsLine(p) +
        '<div class="rcp"><div class="row"><b style="color:#b91c1c;letter-spacing:1px">YANMAR</b><b>' + (rpTrip() ? '출장 ' : '') + '수리 확인서</b></div>' + rpReview(p) +
        '<div class="s" style="text-align:center">외상 시 연이자 8% 부과 · 수리 후 20시간 이내 동일증상 무상공임</div><div class="ac"><span>입금계좌</span><b>' + ACCOUNT + '</b></div>' +
        (p.sign ? '<div class="rr"><span>고객 서명</span><img src="' + p.sign + '" alt="서명" style="height:60px"></div>' : '') + '<div class="s">담당기사 : ' + esc(p.engineers.join(', ')) + '</div></div>' +
        (d.ph ? '<div class="note">📷 ' + esc(d.ph) + '</div>' : '') + (d.warn ? '<div class="note">' + esc(d.warn) + '</div>' : '') +
        '';
    }
    var last = p.step === 3, done = p.step === 4;
    if (done && dsCan(p)) h += '<div style="height:64px"></div>';   // 단추 두 줄에 확인서 끝이 안 가리게
    h += '<div class="ft">' + (done ? (dsCan(p) ? '<button type="button" class="fb nx" id="dsOpen" style="grid-row:1">' + (dsAsk(p) ? '결과 확인' : p.sms && p.sms.st === 'fail' ? '다시 문자 보기' : '완료 문자 보내기') + '</button>' : '') + '<button type="button" class="fb" id="rpHome" style="grid-row:2">홈으로</button>' :
      '<button type="button" class="fb bk" id="rpPrev">← ' + (p.step === 1 ? '홈' : '이전') + '</button>' +
      (p.mode === 'card' ? '<button type="button" class="fb sv" id="rpSave">💾 임시저장</button>' : '') +
      '<button type="button" class="fb ' + (last ? 'ok' : 'nx') + '" id="' + (last ? 'rpDone' : 'rpNext') + '">' + (last ? (rpTrip() ? '서명 완료 · 저장' : '완료 · 저장') : '다음 →') + '</button>') + '</div>';
    return h;
  }
  function rpCheck(step) {
    var p = S.rp;
    if (step === 1) {
      if (!p.engineers.length) { toast('담당기사를 골라 주세요.'); return false; }
      if (p.mode === 'new') {
        if (!(p.customer || '').trim() || !(p.region || '').trim() || !(p.phone || '').trim()) { toast('고객명, 지역, 전화번호를 모두 넣어 주세요.'); return false; }
        var same = ((S.home && S.home.mine) || []).filter(function (x) { return x.customer === p.customer.trim() && x.state !== '완료'; })[0];
        if (same && !confirm(p.customer + ' 님 안 끝난 ' + same.type + ' 건이 「내 일」에 있어요 (' + (same.machine || '') + ').\n그 건이면 「취소」 → 카드의 「수리 입력」으로 해 주세요.\n그래도 새로 쓸까요?')) return false;
        if (!p.machineRow && S.rpMc && S.rpMc.items && S.rpMc.items.length) { toast('보유 기계를 고르거나 「＋ 새 기계」로 등록해 주세요.'); return false; }
      }
      if (!p.machine) { toast('기계종류를 골라 주세요.'); return false; }
      if (!(p.repair || '').trim()) { toast('수리내용을 넣어 주세요.'); return false; }
    }
    if (step === 2) {
      if (p.payType !== '무상' && !(Number(p.tripFee) > 0) && rpPartsSum() <= 0) { toast(rpFeeName() + ' 또는 부품비를 넣어 주세요.'); return false; }
      if ((p.parts || []).some(function (x) { return !(x.name || '').trim(); })) { toast('이름 없는 부품 줄이 있어요. 넣거나 ✕로 빼 주세요.'); return false; }
    }
    return true;
  }
  function rpSums() {
    var p = S.rp, f = $('sF'); if (!f) return;
    f.textContent = won(p.tripFee) + '원'; $('sP').textContent = won(rpPartsSum()) + '원'; $('sT').textContent = won((Number(p.tripFee) || 0) + rpPartsSum()) + '원';
  }
  function rpBody() {
    var p = S.rp;
    return { rk: p.rk, uid: p.uid, engineers: p.engineers, customer: p.customer, phone: p.phone, region: p.region, machine: p.machine, model: p.model, machineRow: p.machineRow,
      repair: p.repair, tripFee: Number(p.tripFee) || 0, payType: p.payType, parts: p.parts, hours: p.hours, visit: !!p.visit, noSign: p.noSign, sign: p.sign, solve: !!p.solve, symptom: p.memo || '' };
  }
  function rpUpPhotos(rk, list, done) {   // 새 출장 — 저장 뒤 사진 올리기
    var i = 0, fail = 0;
    var next = function () {
      if (i >= list.length) { done(fail); return; }
      post({ a: 'ph_add', rk: rk, img: list[i] }).then(function (r) { if (!r || !r.ok) fail++; i++; next(); }).catch(function () { fail++; i++; next(); });
    };
    next();
  }
  function rpBind(m) {
    if (S.tab !== 'rep' || !S.rp) return;
    var p = S.rp;
    Array.prototype.forEach.call(m.querySelectorAll('[data-k]'), function (el) {
      el.oninput = el.onchange = function () { p[el.getAttribute('data-k')] = el.value; rpKeep(); };
    });
    var cu = $('rpCust');
    if (cu && p.mode === 'new') cu.onblur = function () { if (!S.rpMc || S.rpMc.c !== (p.customer || '').trim()) { p.machineRow = 0; rpMcLoad(); draw(); } };
    Array.prototype.forEach.call(m.querySelectorAll('[data-eng]'), function (b) {
      b.onclick = function () {
        var n = b.getAttribute('data-eng'), i = p.engineers.indexOf(n);
        if (i >= 0) { if (!admin() && n === (S.home && S.home.name)) { toast('본인은 뺄 수 없어요.'); return; } p.engineers.splice(i, 1); } else p.engineers.push(n);
        rpKeep(); draw();
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-visit]'), function (b) { b.onclick = function () { p.visit = b.getAttribute('data-visit') === '1'; rpKeep(); draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-mc]'), function (b) {
      b.onclick = function () {
        var row = Number(b.getAttribute('data-mc')), it = S.rpMc.items.filter(function (x) { return x.row === row; })[0];
        if (p.machineRow === row) p.machineRow = 0; else { p.machineRow = row; p.machine = MACH.indexOf(it.type) >= 0 ? it.type : '기타'; p.model = it.model || p.model; }
        rpKeep(); draw();
      };
    });
    var mn = $('rpMcNew'); if (mn) mn.onclick = function () { if (!(p.customer || '').trim()) { toast('고객명을 먼저 넣어 주세요.'); return; } S.rpNewMc = !S.rpNewMc; draw(); };
    var mx = $('mcX'); if (mx) mx.onclick = function () { S.rpNewMc = false; draw(); };
    var mo = $('mcOk'); if (mo) mo.onclick = function () {
      var t = $('mcT').value, md = $('mcM').value.trim(), yr = $('mcY').value.replace(/[^0-9]/g, '');
      mo.disabled = true; mo.textContent = '등록 중...';
      post({ a: 'mc_add', customer: p.customer, phone: p.phone, type: t, model: md, year: yr }).then(function (r) {
        if (!r.ok) { mo.disabled = false; mo.textContent = '등록'; toast(r.error || '등록 실패'); return; }
        S.rpNewMc = false; S.rpMc = { c: p.customer.trim(), items: r.items };
        var last = r.items.filter(function (x) { return x.type === t && x.model === md; }).pop() || r.items[r.items.length - 1];
        if (last) { p.machineRow = last.row; p.machine = t; p.model = md || p.model; }
        rpKeep(); toast('기계를 등록했어요.'); draw();
      });
    };
    var rf = $('rpFind'); if (rf) rf.onclick = function () {
      var q = (p.customer || '').trim(); if (q.length < 2) { toast('고객명을 두 글자 이상 넣어 주세요.'); return; }
      $('rpFound').innerHTML = '<div class="s">찾는 중...</div>';
      post({ a: 'cust', q: q }).then(function (r) {
        if (!r.ok || !r.items.length) { $('rpFound').innerHTML = '<div class="s">기존 기록이 없어요. 새 손님으로 적어 주세요.</div>'; return; }
        S.rpCuL = r.items;
        $('rpFound').innerHTML = '<div class="list">' + r.items.slice(0, 8).map(function (c, i) { return '<button type="button" data-cpick="' + i + '"><span>' + esc(c.name) + '<br><small>' + esc([c.phone, c.region].filter(Boolean).join(' · ')) + '</small></span><small>고르기</small></button>'; }).join('') + '</div>';
        Array.prototype.forEach.call($('rpFound').querySelectorAll('[data-cpick]'), function (b) {
          b.onclick = function () { var c = S.rpCuL[Number(b.getAttribute('data-cpick'))]; p.customer = c.name; p.phone = c.phone || p.phone; p.region = c.region || p.region; p.machineRow = 0; rpKeep(); rpMcLoad(); draw(); };
        });
      });
    };
    // STEP 2 비용
    var fee = $('rpFee'); if (fee) fee.oninput = function () { p.tripFee = Number(fee.value.replace(/[^0-9]/g, '')) || 0; rpSums(); rpKeep(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-pay]'), function (b) { b.onclick = function () { p.payType = b.getAttribute('data-pay'); rpKeep(); draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-pn]'), function (el) { el.oninput = function () { p.parts[Number(el.getAttribute('data-pn'))].name = el.value; rpKeep(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-pp]'), function (el) { el.oninput = function () { p.parts[Number(el.getAttribute('data-pp'))].price = Number(el.value.replace(/[^0-9]/g, '')) || 0; rpSums(); rpKeep(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-pq]'), function (el) { el.oninput = function () { p.parts[Number(el.getAttribute('data-pq'))].qty = Math.max(1, Number(el.value.replace(/[^0-9]/g, '')) || 1); rpSums(); rpKeep(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-px]'), function (b) { b.onclick = function () { p.parts.splice(Number(b.getAttribute('data-px')), 1); S.rpSi = -1; rpKeep(); draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-ps]'), function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-ps')), q = (p.parts[i].name || '').trim();
        if (q.length < 2) { toast('부품명이나 품번을 두 글자 이상 넣고 🔍를 눌러 주세요.'); return; }
        S.rpSi = i; draw();
        post({ a: 'parts', q: q }).then(function (r) {
          var box = $('rpPres'); if (!box || S.rpSi !== i) return;
          if (!r.ok || !r.matches.length) { box.innerHTML = '<div class="s">' + esc(r.error || '못 찾았어요.') + ' 이름 · 가격을 직접 넣어도 돼요.</div>'; return; }
          S.rpRes = r.matches;
          box.innerHTML = '<div class="list">' + r.matches.slice(0, 12).map(function (x, k) {
            return '<button type="button" data-padd="' + k + '" style="min-height:52px"><span>' + esc(x.name) + '<br><small>' + esc([x.code, x.spec, x.stock != null ? '재고 ' + x.stock : ''].filter(Boolean).join(' · ')) + '</small></span><small>' + won(x.price) + '원</small></button>';
          }).join('') + '</div>';
          Array.prototype.forEach.call(box.querySelectorAll('[data-padd]'), function (bb) {
            bb.onclick = function () { var x = S.rpRes[Number(bb.getAttribute('data-padd'))], it = p.parts[i]; it.name = x.name; it.code = x.code || ''; it.spec = x.spec || ''; it.price = Number(x.price) || 0; S.rpSi = -1; rpKeep(); draw(); };
          });
        });
      };
    });
    var pa = $('rpPadd'); if (pa) pa.onclick = function () { p.parts.push({ name: '', price: 0, qty: 1 }); rpKeep(); draw(); var ins = m.querySelectorAll('[data-pn]'); if (ins.length) ins[ins.length - 1].focus(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-paste]'), function (b) { b.onclick = function () { S.rpPaste = b.getAttribute('data-paste'); draw(); var t = $('rpPaste'); if (t) t.focus(); }; });
    var px = $('rpPx'); if (px) px.onclick = function () { S.rpPaste = ''; draw(); };
    var pg = $('rpPgo'); if (pg) pg.onclick = function () {
      var mode = S.rpPaste, lines = pasteLines($('rpPaste').value, mode);
      if (!lines.length) { toast('인식된 줄이 없어요. 형식을 확인해 주세요.'); return; }
      pg.disabled = true; pg.textContent = lines.length + '개 찾는 중...';
      post({ a: 'parts_batch', list: lines.map(function (x) { return x.key; }) }).then(function (r) {
        var found = 0, res = (r && r.ok && r.results) || [];
        lines.forEach(function (x, k) {
          var f = res[k];
          if (f && f.found) { found++; p.parts.push({ name: f.name, spec: f.spec || '', code: f.code || '', price: x.price > 0 ? x.price : (Number(f.price) || 0), qty: x.qty }); }
          else p.parts.push({ name: x.key, price: x.price || 0, qty: x.qty });
        });
        S.rpPaste = ''; rpKeep(); draw();
        toast(lines.length + '개 추가 · ' + found + '개 자동조회' + (lines.length - found ? ' · ' + (lines.length - found) + '개는 🔍로 다시 찾아 주세요' : ''));
      });
    };
    // STEP 3 사진 · 서명
    var np = $('npIn'); if (np) np.onchange = function () {
      var list = Array.prototype.slice.call(np.files || []), left = 5 - p.photos.length;
      if (list.length > left) { toast(left + '장만 더 넣을 수 있어요.'); list = list.slice(0, left); }
      var k = 0, nx = function () { if (k >= list.length) { draw(); return; } shrink(list[k]).then(function (d) { p.photos.push(d); k++; nx(); }).catch(function () { k++; nx(); }); };
      toast('사진 줄이는 중...'); nx();
    };
    Array.prototype.forEach.call(m.querySelectorAll('[data-npx]'), function (b) { b.onclick = function () { p.photos.splice(Number(b.getAttribute('data-npx')), 1); draw(); }; });
    var ns = $('rpNoSign'); if (ns) ns.onchange = function () { p.noSign = ns.checked; rpKeep(); };
    var sv = $('rpSolve'); if (sv) sv.onchange = function () { p.solve = sv.checked; rpKeep(); };
    var cv = $('rpSign');
    if (cv) {
      var ctx = cv.getContext('2d'); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
      if (p.sign) { var im = new Image(); im.onload = function () { ctx.drawImage(im, 0, 0); }; im.src = p.sign; }
      var drawing = false, pt = function (e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
      cv.onpointerdown = function (e) { drawing = true; cv.setPointerCapture(e.pointerId); var q = pt(e); ctx.beginPath(); ctx.moveTo(q.x, q.y); };
      cv.onpointermove = function (e) { if (!drawing) return; var q = pt(e); ctx.lineTo(q.x, q.y); ctx.stroke(); };
      cv.onpointerup = cv.onpointercancel = function () { if (!drawing) return; drawing = false; p.sign = cv.toDataURL('image/png'); rpKeep(); };
      $('rpSignClr').onclick = function () { ctx.clearRect(0, 0, cv.width, cv.height); p.sign = ''; rpKeep(); };
    }
    // 아래 버튼
    var pv = $('rpPrev'); if (pv) pv.onclick = function () { if (p.step === 1) { rpKeep(); go('mine'); return; } p.step--; S.rpSi = -1; S.rpPaste = ''; rpKeep(); window.scrollTo(0, 0); draw(); };
    var bk = $('rpBack'); if (bk) bk.onclick = function () { go('mine'); };
    var dso = $('dsOpen'); if (dso) dso.onclick = function () { if (dsAsk(p)) dsCheck(p, dso); else dsShow(p); };
    var hm = $('rpHome'); if (hm) hm.onclick = function () { S.rp = null; go('mine'); };
    var nt = $('rpNext'); if (nt) nt.onclick = function () { if (!rpCheck(p.step)) return; p.step++; S.rpSi = -1; S.rpPaste = ''; rpKeep(); window.scrollTo(0, 0); draw(); };
    var sg = $('rpStartGo'); if (sg) sg.onclick = function () {
      if (!(p.customer || '').trim()) { toast(p.type === '중고' ? '기계명을 넣어 주세요.' : '고객명을 넣어 주세요.'); return; }
      if (p.type !== '중고' && (!(p.region || '').trim() || !(p.phone || '').trim())) { toast('지역과 전화번호를 넣어 주세요.'); return; }
      if (!p.engineers.length) { toast('담당기사를 골라 주세요.'); return; }
      sg.disabled = true; sg.textContent = '시작하는 중...';
      post({ a: 'tr_start', type: p.type, uid: p.uid, engineers: p.engineers, customer: p.customer, phone: p.phone, region: p.region, machine: p.machine, model: p.model, memo: p.memo }).then(function (r) {
        if (!r.ok) { sg.disabled = false; sg.textContent = '시작 (수리중) →'; toast(r.error || '못 했어요.'); return; }
        toast('시작했어요. 「내 일」에 들어갔어요.'); loadHome(); rpOpen(r.rk);
      });
    };
    var sv = $('rpSave'); if (sv) sv.onclick = function () {
      sv.disabled = true; toast('저장하는 중...');
      var b = rpBody(); b.a = 'tr_save';
      post(b).then(function (r) { sv.disabled = false; if (r.ok) { rpForget(); toast('임시저장했어요.' + (r.stockWarn ? ' ' + r.stockWarn : '')); } else toast('저장 실패: ' + (r.error || '') + ' — 이 폰에는 남아 있어요.'); });
    };
    var dn = $('rpDone'); if (dn) dn.onclick = function () {
      if (rpTrip() && !p.sign && !p.noSign) { toast('고객 서명을 받아 주세요.'); return; }
      dn.disabled = true; dn.textContent = '저장하는 중...';
      var b = rpBody(); b.a = p.mode === 'new' ? 'tr_new' : 'tr_done';
      post(b).then(function (r) {
        if (!r.ok) { dn.disabled = false; dn.textContent = rpTrip() ? '서명 완료 · 저장' : '완료 · 저장'; rpKeep(); toast('저장 실패: ' + (r.error || '') + ' — 입력한 건 이 폰에 남아 있어요. 다시 눌러 주세요.'); return; }
        rpForget();
        p.done = { wait: r.finalized === false, warn: r.stockWarn || '' }; p.step = 4; p.key = r.key || p.rk || ''; p.sms = null;
        var ph = (p.photos || []).slice(), rk = r.key || p.rk;
        if (ph.length && rk) { p.done.ph = '사진 ' + ph.length + '장 올리는 중...'; rpUpPhotos(rk, ph, function (fail) { p.done.ph = fail ? fail + '장 실패 — 「내 일」 카드 📷에서 다시 올려 주세요.' : '사진 ' + ph.length + '장 올렸어요.'; p.photos = []; if (S.tab === 'rep') draw(); loadHome(); }); }
        else loadHome();
        window.scrollTo(0, 0); draw();
      });
    };
  }

  /* ───── 📨 수리 완료 문자 (서버 DoneSms.gs, 2026-12-25 · 화면은 챗지피티 확정 PR #319 Q365) ─────
     받는 번호 · 금액 · 글은 서버가 저장된 수리에서 만듦. 여기서는 이름표 · 고른 계좌 · 본 내용의 지문 · 시도번호만 보냄.
     답이 끊기면 «모름» — 다시 보내지 않고 같은 시도번호로 결과만 물음 */
  function dsCan(p) { return !!p.key && !(p.done || {}).wait && p.type !== '중고' && !(p.sms && ['sent', 'old', 'stop'].indexOf(p.sms.st) >= 0); }
  function dsAsk(p) { return !!p.sms && (p.sms.st === 'ask' || p.sms.st === 'ing'); }
  function dsLine(p) {
    var m = p.sms || {}, box = function (t, c) { return '<div class="note" role="status" id="dsSay"' + (c ? ' style="' + c + '"' : '') + '>' + esc(t) + '</div>'; };
    if (p.type === '중고') return '';
    if ((p.done || {}).wait) return box('경리부에서 수리비를 확인한 뒤 문자를 보내요.');
    if (m.st === 'sent') return box('회사 번호로 보냈어요 · ' + String(m.at || '').slice(5, 16).replace('-', '/') + (m.by && S.home && m.by !== S.home.name ? ' · ' + m.by : '') + (m.warn ? ' · ' + m.warn : ''), 'background:#ecfdf5;border-color:#a7f3d0;font-weight:700');
    if (dsAsk(p)) return box('문자가 나갔는지 확인하지 못했어요. 다시 보내지 말고 경리부에 알려 주세요. 수리 저장은 끝났어요.');
    if (m.st) return box(m.error || '문자가 보내지지 않았어요. 다시 확인해 주세요.');
    return p.key ? '<p class="s" style="text-align:center">손님께 완료 문자를 아직 안 보냈어요.</p>' : box('완료 문자는 경리부에서 보내요.');
  }
  function dsSet(p, r) {   // 결과를 이 수리에만 적음 (다른 수리 화면은 안 바뀜)
    p.sms = r.ok ? { st: 'sent', at: r.at, by: r.by, warn: r.warn } : { st: r.st || 'stop', at: r.at, by: r.by, error: r.error };
    if (S.tab === 'rep' && S.rp === p) draw();
  }
  var DS = null;   // 열린 문자 창 { p, v, uid, busy }
  function dsShut() { DS = null; var e = $('dsW'); if (e) e.remove(); document.body.style.overflow = ''; }
  function dsShow(p) {
    dsShut(); var d = DS = { p: p, v: null, uid: '', busy: true, moved: false }, w = document.createElement('div');
    w.id = 'dsW'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'dsH'); document.body.appendChild(w); document.body.style.overflow = 'hidden'; dsLoad(d, '');
  }
  function dsFoot(go) { return '<div class="dsf">' + (go || '') + '<button type="button" class="fb" id="dsX">닫기</button></div>'; }
  function dsPut(d, body, foot) { var w = $('dsW'); if (DS !== d || !w) return; w.innerHTML = '<div class="dsb"><h2 id="dsH">수리 완료 문자</h2><div class="dsm">' + body + '</div>' + foot + '</div>'; $('dsX').onclick = function () { if (!d.busy) dsShut(); }; $('dsX').disabled = d.sending; }
  function dsLoad(d, acct) {
    d.busy = false; d.sending = false; dsPut(d, '<div class="empty" role="status">문자를 만드는 중...</div>', dsFoot()); var n = d.n = (d.n || 0) + 1;
    post({ a: 'ds_view', rk: d.p.key, acct: acct || undefined }).then(function (r) {
      if (DS !== d || d.n !== n) return;
      if (!r.ok) { if (r.net || r.why === 'stop' || !r.why) { dsPut(d, '<div class="note" role="status">' + esc(r.net ? r.error : '문자를 만들지 못했어요. 닫고 다시 눌러 주세요.') + '</div>', dsFoot()); return; } dsShut(); dsSet(d.p, { ok: false, st: r.why === 'phone' || r.why === 'name' || r.why === 'money' || r.why === 'review' ? 'stop' : r.why === 'hold' ? 'fail' : 'stop', error: r.error }); return; }
      if (r.st && r.st !== 'fail') { dsShut(); dsSet(d.p, r.st === 'sent' ? { ok: true, at: r.at, by: r.by } : { ok: false, st: r.st, at: r.at, error: r.say }); return; }
      d.v = r; dsDraw(d);
    });
  }
  function dsDraw(d) {
    var v = d.v; d.uid = 't' + uid(); d.busy = false; d.sending = false;
    dsPut(d, (v.off ? '<div class="note" role="status">' + esc(v.off) + '</div>' : '') + (d.moved ? '<div class="note" role="status"><b>저장된 내용이 바뀌었어요.</b> 새 내용을 확인하고 보내 주세요.</div>' : '') +
      '<div class="rc"><div class="rr"><span>받는 분</span><b>' + esc(v.name) + '</b></div><div class="rr"><span>전화번호</span><b style="font-size:19px">' + esc(v.tel) + '</b></div><div class="rr sm"><span>보내는 회사 번호</span><b>' + esc(v.from) + '</b></div><div class="rr sm"><span>' + esc([v.mc, v.day.slice(5).replace('-', '/') + ' 수리'].filter(Boolean).join(' · ')) + '</span></div></div>' +
      '<div class="rc">' + v.money.map(function (m, i) { return '<div class="rr' + (i && i === v.money.length - 1 ? ' tot' : '') + '"><span>' + esc(m[0]) + '</span><b>' + esc(m[1]) + '</b></div>'; }).join('') + (v.unk ? '<div class="s">지난 거래 중 확인할 것이 있어요. 경리부가 따로 확인해요.</div>' : '') + '</div>' +
      (v.accts.length ? '<div class="fd"><label>입금계좌</label>' + v.accts.map(function (a) { return '<button type="button" class="dsa' + (a.id === v.acct ? ' on' : '') + '" aria-pressed="' + (a.id === v.acct) + '" data-dsa="' + esc(a.id) + '"><b>' + esc(a.name) + '</b>' + esc(a.t) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="fd"><label>손님이 받는 글</label><div class="dst">' + esc(v.text) + '</div></div><div class="er" id="dsE" role="status"></div>',
      dsFoot(v.off ? '' : '<button type="button" class="fb nx" id="dsGo">회사 번호로 보내기</button>'));
    Array.prototype.forEach.call($('dsW').querySelectorAll('[data-dsa]'), function (b) { b.onclick = function () { if (d.busy || b.getAttribute('data-dsa') === v.acct) return; d.moved = false; dsLoad(d, b.getAttribute('data-dsa')); }; });
    if ($('dsGo')) $('dsGo').onclick = function () { dsGo(d); };
  }
  function dsGo(d) {
    if (d.busy) return; d.busy = d.sending = true; Array.prototype.forEach.call($('dsW').querySelectorAll('button'), function (b) { b.disabled = true; }); $('dsGo').textContent = '보내는 중...';
    var p = d.p, id = d.uid; p.smsUid = id;
    post({ a: 'ds_send', rk: p.key, acct: d.v.acct, h: d.v.h, t: d.v.t, uid: id }).then(function (r) {
      if (!r.net) return r;   // 답이 끊김 → 보내지 말고 결과만 물음
      return new Promise(function (y) { setTimeout(y, 6000); }).then(function () { return post({ a: 'ds_stat', rk: p.key, uid: id }); }).then(function (q) { return q.net || q.none || q.why || !q.st ? { ok: false, st: 'ask' } : q; });
    }).then(function (r) {
      if (r.st === 'changed' && r.view) { if (DS === d) { d.v = r.view; d.moved = true; dsDraw(d); } return; }
      if (!r.ok && !r.st) { if (DS === d) { d.busy = d.sending = false; dsDraw(d); $('dsE').textContent = r.error || '문자가 보내지지 않았어요. 다시 확인해 주세요.'; } return; }
      if (DS === d) dsShut(); dsSet(p, r);
    });
  }
  function dsCheck(p, b) {   // 결과 확인 — 조회만
    b.disabled = true; b.textContent = '확인하는 중...';
    post({ a: 'ds_stat', rk: p.key, uid: p.smsUid || '' }).then(function (r) {
      if (r.net) { toast(r.error); if (S.rp === p) draw(); return; }
      var none = r.none && !r.st;   // 서버에 시도 기록이 없음 = 보내기가 시작되지 않음
      if (none) { p.sms = null; if (S.tab === 'rep' && S.rp === p) draw(); toast('문자는 아직 안 보냈어요. 다시 보낼 수 있어요.'); return; }
      if (r.none) { p.sms = null; if (S.tab === 'rep' && S.rp === p) { draw(); dsShow(p); } return; }
      dsSet(p, r); if (dsAsk(p)) toast('아직 결과를 몰라요. 경리부에 알려 주세요.');
    });
  }

  /* ───── 수리 사진 (RepairPhoto.gs) — 한 건 5장까지, 손님 거래명세서 링크에 보임 ───── */
  function vPhoto() {
    var p = S.ph;
    if (!p) return '<div class="s">불러오는 중...</div>';
    if (!p.ok) return '<div class="er">' + esc(p.error || '못 불러왔어요.') + '</div>';
    var h = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + p.items.map(function (it) {
      return '<div style="position:relative"><img src="' + it.src + '" alt="수리 사진" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:#e5e7eb">' +
        '<button data-phdel="' + esc(it.id) + '" aria-label="사진 빼기" style="position:absolute;top:2px;right:2px;width:32px;height:32px;border:0;border-radius:16px;background:rgba(0,0,0,.6);color:#fff;font-size:16px">✕</button></div>';
    }).join('') + '</div>';
    if (p.items.length < 5) h += '<label class="b p" style="min-height:48px">' + (S.phBusy ? '올리는 중... ' + S.phBusy : '＋ 사진 찍기 · 고르기') + '<input type="file" accept="image/*" multiple id="phIn" hidden' + (S.phBusy ? ' disabled' : '') + '></label>';
    return h + '<div class="s">손님이 받는 거래명세서 링크 맨 아래에 보여요. 기계 위주로 찍어 주세요 (얼굴 · 집 안 X).</div>';
  }
  function phOpen(rk) {
    if (S.phRk === rk) { S.phRk = ''; draw(); return; }
    S.phRk = rk; S.ph = null; draw();
    post({ a: 'ph_list', rk: rk }).then(function (r) { if (S.phRk === rk) { S.ph = r; draw(); } });
  }
  function shrink(file) {   // 가로(긴 쪽) 1280 · JPEG 0.8
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var m = 1280, w = img.width, h = img.height, k = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(); };
      img.src = url;
    });
  }
  function phUpload(files) {
    var rk = S.phRk, list = Array.prototype.slice.call(files || []), left = 5 - ((S.ph && S.ph.items) || []).length;
    if (list.length > left) { toast(left + '장만 더 올릴 수 있어요. 앞의 ' + left + '장만 올려요.'); list = list.slice(0, left); }
    var i = 0, fail = 0;
    var next = function () {
      if (i >= list.length) {
        S.phBusy = ''; toast(fail ? fail + '장 실패 — 신호 확인 후 다시 올려 주세요.' : '사진을 올렸어요.');
        post({ a: 'ph_list', rk: rk }).then(function (r) { S.ph = r; loadHome(); });
        return;
      }
      S.phBusy = (i + 1) + '/' + list.length; draw();
      shrink(list[i]).then(function (d) { return post({ a: 'ph_add', rk: rk, img: d }); })
        .then(function (r) { if (!r || !r.ok) { fail++; if (r && r.error) toast(r.error); } i++; next(); })
        .catch(function () { fail++; i++; next(); });
    };
    next();
  }
  /* 손님이 고객앱 예약 때 보낸 사진 (RepairPhoto.gs rpCustThumbs_) — 맡기 전에도 보기 */
  function vPhc() {
    var r = S.phc;
    if (!r) return '<div class="s">불러오는 중...</div>';
    if (!r.ok) return '<div class="s">' + esc(r.error || '못 불러왔어요.') + '</div>';
    return '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0">' + r.items.map(function (p) {
      return p.src ? '<img src="' + p.src + '" alt="손님이 보낸 사진" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px">' : '<div class="s">사진</div>';
    }).join('') + '</div>';
  }
  /* ───── 수리 요청 — 많아도 쭉 내려 보기 쉽게: 날짜별 묶음 · 한 건 두 줄 · 누르면 펼침 ───── */
  function dayLabel(d, today) {
    if (!d) return '날짜 없음';
    if (d < today) return '날짜 지남';
    var t = new Date(today + 'T00:00:00'), x = new Date(d + 'T00:00:00'), diff = Math.round((x - t) / 86400000);
    var w = '일월화수목금토'.charAt(x.getDay());
    if (diff === 0) return '오늘 (' + w + ')';
    if (diff === 1) return '내일 (' + w + ')';
    return d.slice(5).replace('-', '/') + ' (' + w + ')';
  }
  function reqRow(x) {
    var id = x.row + '|' + x.rk, open = S.open[id];
    var h = '<div class="rq' + (open ? ' op' : '') + '"><div class="rq1" data-open="' + esc(id) + '">' +
      '<div class="rqm"><div class="rqt"><span class="tag k-' + esc(x.type) + '">' + esc(x.type) + '</span> ' + esc(x.customer || '(이름 없음)') + ' <span class="rqk">' + esc(x.machine) + '</span></div>' +
      '<div class="rqs">' + esc([x.time, x.region, (x.repair || x.memo || '').slice(0, 30)].filter(Boolean).join(' · ')) + '</div></div>' +
      (S.home && S.home.canPick === false ? '' : '<button class="rqb" data-pick="' + esc(id) + '">' + (x.type === '입고' ? '맡기' : '갈게요') + '</button>') + '</div>';
    if (open) {
      h += '<div class="rq2">' + (x.repair ? '<div class="m">' + esc(x.repair) + '</div>' : '') + (x.memo ? '<div class="s">메모: ' + esc(x.memo) + '</div>' : '') +
        (x.cph ? '<button class="b" data-phc="' + esc(x.rk) + '" style="min-height:40px">🖼 손님이 보낸 사진 ' + x.cph + '장</button>' + (S.phcRk === x.rk ? vPhc() : '') : '') +
        '<div class="btns" style="grid-template-columns:1fr 1fr">' + (x.phone ? (x.masked ? '<span class="b" style="color:#5b616b">📞 ' + esc(x.phone) + '<br><small>맡으면 보여요</small></span>' : '<a class="b" href="tel:' + esc(x.phone) + '">📞 전화</a>') : '<span></span>') +
        (x.region ? '<a class="b" target="_blank" rel="noopener" href="https://map.naver.com/p/search/' + encodeURIComponent(x.region) + '">🗺 길찾기</a>' : '<span></span>') + '</div></div>';
    }
    return h + '</div>';
  }
  function vReq() {
    var all = S.home ? S.home.reqs : [];
    var cnt = { '전체': all.length, '출장': 0, '입고': 0 };
    all.forEach(function (x) { if (cnt[x.type] !== undefined) cnt[x.type]++; });
    var h = '<div class="chips sticky">' + ['전체', '출장', '입고'].map(function (k) { return '<button class="chip' + (S.rk === k ? ' on' : '') + '" data-rk="' + k + '">' + k + ' ' + cnt[k] + '</button>'; }).join('') + '</div>';
    if (!S.home) return h + '<div class="empty">불러오는 중...</div>';
    if (S.home.canPick !== false) h += '<button type="button" class="big" id="schNew" style="min-height:52px">＋ 수리 일정 등록</button>';
    var list = all.filter(function (x) { return S.rk === '전체' || x.type === S.rk; });
    if (!list.length) return h + '<div class="empty">지금은 수리 요청이 없어요.</div>';
    list.sort(function (a, b) { return ((a.date || '9') + (a.time || '')) < ((b.date || '9') + (b.time || '')) ? -1 : 1; });
    var today = S.home.today, cur = null;
    list.forEach(function (x) {
      var g = dayLabel(x.date, today);
      if (g !== cur) { if (cur !== null) h += '</div>'; cur = g; h += '<h3 class="' + (g === '날짜 지남' ? 'late' : '') + '">' + esc(g) + '</h3><div class="rqg">'; }
      h += reqRow(x);
    });
    return h + '</div><p class="s" style="text-align:center">건을 누르면 내용 · 전화 · 길찾기가 나와요. 먼저 누른 기사님이 맡아요.</p>';
  }
  /* ───── ＋ 수리 일정 등록 (2026-12-24 사장님) — 서버 TechSched.gs · 경리부 접수와 같은 기록 한 줄, 손님 문자 없음 ───── */
  function schOpen() {
    if (!S.sch) S.sch = { uid: uid(), type: '출장', customer: '', phone: '', region: '', machine: '', model: '', memo: '', date: S.home.today, time: '', who: 'me', seen: [], dup: null, pick: null, err: '' };
    S.tab = 'sch'; S.schMc = null; $('hdT').textContent = '수리 일정 등록'; drawNav(); window.scrollTo(0, 0); draw(); schMc(); schLock();
  }
  function schDay(n) { var d = new Date(S.home.today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function schDup(p) {
    if (!p.dup) return '';
    return '<div class="note" id="schDup" role="alert"><b>이 손님은 아직 안 끝난 접수가 있어요</b>' + p.dup.map(function (x) {
      return '<div style="margin-top:6px">' + esc([x.type, x.customer, x.machine].filter(Boolean).join(' · ')) + '<br><span class="s">' + esc((x.date ? x.date.slice(5).replace('-', '/') + ' · ' : '') + x.who) + '</span></div>';
    }).join('') + '<div class="btns" style="grid-template-columns:1fr 1fr;margin-top:10px"><button type="button" class="b" id="schStop">등록 안 함</button><button type="button" class="b r" id="schForce">다른 건이라 등록</button></div></div>';
  }
  function vSch() {
    var p = S.sch, on = function (v) { return v ? ' on' : ''; }, chip = function (k, v, t) { return '<button type="button" class="eg' + on(p[k] === v) + '" data-sch="' + k + '" data-v="' + esc(v) + '" aria-pressed="' + (p[k] === v) + '">' + esc(t) + '</button>'; };
    var td = S.home.today, tm = schDay(1);
    return '<div class="fd"><label>어디서 고쳐요?</label><div class="ec">' + chip('type', '출장', '🚚 출장') + chip('type', '입고', '🏭 입고') + '</div></div>' +
      '<div class="fd"><label for="schC">손님 이름</label><div class="ir"><input class="in" id="schC" data-sk="customer" value="' + esc(p.customer) + '" placeholder="예) 김농부" autocomplete="off" maxlength="40"><button type="button" class="pb" id="schFind" aria-label="고객 찾기">🔍</button></div>' +
      '<div class="s">🔍 를 누르면 연락처 · 주소가 채워져요. 새 손님은 그대로 적어 주세요.</div><div id="schFound"></div></div>' +
      fld('schP', '연락처', p.phone, 'data-sk="phone" inputmode="tel" placeholder="예) 010-1234-5678" maxlength="20"') +
      fld('schR', p.type === '출장' ? '출장 주소' : '주소', p.region, 'data-sk="region" placeholder="예) 안동시 풍산읍" maxlength="80"', p.type === '출장' ? '' : '(없어도 돼요)') +
      '<div id="schMc"></div>' +
      '<div class="fd"><label for="schM">기계</label><select class="in" id="schM" data-sk="machine"><option value="">고르기</option>' + MACH.map(function (t) { return '<option' + (p.machine === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      fld('schMo', '모델', p.model, 'data-sk="model" placeholder="예) YT357" maxlength="40"', '(몰라도 돼요)') +
      '<div class="fd"><label for="schW">수리 내용</label><textarea class="in" id="schW" data-sk="memo" rows="3" maxlength="300" placeholder="예) 시동이 안 걸림">' + esc(p.memo) + '</textarea></div>' +
      '<div class="fd"><label for="schD">예정일</label><div class="ec">' + chip('date', td, '오늘') + chip('date', tm, '내일') + '</div><input class="in" type="date" id="schD" data-sk="date" min="' + td + '" value="' + esc(p.date) + '"></div>' +
      '<div class="fd"><label for="schT">시간 <span class="lh">(비워 두면 시간 미정)</span></label><div class="ir"><input class="in" type="time" id="schT" data-sk="time" value="' + esc(p.time) + '"><button type="button" class="b" id="schT0" style="white-space:nowrap;padding:0 14px">시간 미정</button></div></div>' +
      '<div class="fd"><label>누가 맡아요?</label><div class="ec">' + chip('who', 'me', '나 (' + S.home.name + ')') + chip('who', 'open', '담당 미정') + '</div><div class="s">' +
      (p.who === 'me' ? '등록하면 바로 「내 일」에 들어가요.' : '「수리 요청」 목록에 올라가고, 먼저 누른 기사님이 맡아요.') + '</div></div>' + schDup(p) +
      '<div class="er" id="schEr" role="alert">' + esc(p.err || '') + '</div><div style="height:72px"></div>' +
      '<div class="ft"><button type="button" class="fb bk" id="schX">취소</button><button type="button" class="fb ok" id="schGo">일정 등록</button></div>';
  }
  /* 보유 기계 — 이 칸만 다시 그림 (적는 중에 키보드가 안 내려가게) */
  function schMcDraw() {
    var box = $('schMc'), p = S.sch; if (!box || !p) return;
    var l = S.schMc && S.schMc.c === p.customer.trim() ? S.schMc.items : null;
    box.innerHTML = l && l.length ? '<div class="fd"><label>이 손님 기계 <span class="lh">— 누르면 채워져요</span></label><div class="ec">' + l.map(function (x, i) { return '<button type="button" class="eg" data-smc="' + i + '">' + esc([x.type, x.model].filter(Boolean).join(' ')) + '</button>'; }).join('') + '</div></div>' : '';
    Array.prototype.forEach.call(box.querySelectorAll('[data-smc]'), function (b) {
      b.onclick = function () { if (p.busy) return; var x = l[Number(b.getAttribute('data-smc'))]; if (p.pick) p.pick.mc = true; p.machine = MACH.indexOf(x.type) >= 0 ? x.type : '기타'; p.model = x.model || ''; $('schM').value = p.machine; $('schMo').value = p.model; };
    });
    schLock();
  }
  function schMc() {   // 찾아서 고른 손님만 (이름만 적은 손님 · 동명이인은 남의 기계가 섞일 수 있어 안 보여 줌)
    var p = S.sch, k = p.pick; if (!k) { S.schMc = null; schMcDraw(); return; }
    var q = S.schMc = { c: k.name, items: null }; schMcDraw();
    post({ a: 'sch_mc', customer: k.name, phone: k.phone }).then(function (r) { if (S.schMc !== q || p.pick !== k) return; q.items = r.ok ? r.items || [] : []; if (S.tab === 'sch' && S.sch === p) schMcDraw(); });
  }
  /* 고른 손님의 이름 · 연락처를 고치면 다른 손님 — 채워 둔 주소 · 기계 · 확인한 것을 버림 */
  function schUnpick(p, k) {
    p.seen = []; if (p.dup) { p.dup = null; var d = $('schDup'); if (d) d.remove(); }
    var f = $('schFound'); if (f) f.innerHTML = '';
    var o = p.pick; if (!o) return; p.pick = null; S.schMc = null; schMcDraw();
    if (k === 'customer' && p.phone === o.phone) { p.phone = ''; $('schP').value = ''; }
    if (p.region === o.region) { p.region = ''; $('schR').value = ''; }
    if (o.mc) { p.machine = ''; p.model = ''; $('schM').value = ''; $('schMo').value = ''; }
    toast('손님이 바뀌어 채워 둔 연락처 · 주소 · 기계를 비웠어요. 다시 확인해 주세요.');
  }
  function schLock() {   // 저장 중에는 다시 그려도 못 고치게
    var p = S.sch; if (S.tab !== 'sch' || !p || !p.busy) return;
    Array.prototype.forEach.call($('main').querySelectorAll('input,select,textarea,button'), function (x) { x.disabled = true; }); $('schGo').textContent = '등록하는 중...';
  }
  function schSend() {
    var p = S.sch, er = $('schEr'), need = [['customer', '손님 이름을 넣어 주세요.', 'schC'], ['phone', '연락처를 넣어 주세요.', 'schP'], ['region', '출장 주소를 넣어 주세요.', 'schR'], ['machine', '기계를 골라 주세요.', 'schM'], ['memo', '수리 내용을 넣어 주세요.', 'schW'], ['date', '예정일을 골라 주세요.', 'schD']];
    if (p.busy) return;
    for (var i = 0; i < need.length; i++) if (!String(p[need[i][0]] || '').trim() && !(need[i][0] === 'region' && p.type !== '출장')) { er.textContent = need[i][1]; toast(need[i][1]); $(need[i][2]).focus(); return; }
    p.busy = true; p.dup = null; p.err = er.textContent = ''; schLock();
    post({ a: 'sch_add', uid: p.uid, type: p.type, customer: p.customer, phone: p.phone, region: p.region, machine: p.machine, model: p.model, memo: p.memo, date: p.date, time: p.time, who: p.who, seen: p.seen }).then(function (r) {
      p.busy = false; if (S.sch !== p) return;
      if (r.ok) { var w = r.who || p.who; S.sch = null; S.rk = '전체'; toast(r.note || (w === 'me' ? '등록했어요. 「내 일」에 들어갔어요.' : '등록했어요. 「수리 요청」에 올라갔어요.')); if (S.tab === 'sch') go(w === 'me' ? 'mine' : 'req'); else loadHome(); return; }
      if (r.dup && r.dup.length) p.dup = r.dup;
      else p.err = r.net ? '연결이 끊겨 등록됐는지 몰라요. 「일정 등록」을 한 번 더 눌러 주세요 — 두 번 들어가지 않아요.' : (r.error || '등록하지 못했어요. 다시 눌러 주세요.');
      p.unk = !!r.net;
      if (S.tab !== 'sch') { toast('수리 일정이 아직 등록 안 됐어요. 「수리 요청 › ＋ 수리 일정 등록」에서 다시 봐 주세요.'); return; }
      draw(); schMcDraw();
      if (p.dup) $('schDup').scrollIntoView({ block: 'center' }); else toast(p.err);
    });
  }
  function schBind(m) {
    var nw = $('schNew'); if (nw) nw.onclick = schOpen;
    if (S.tab !== 'sch' || !S.sch) return;
    var p = S.sch, all = function (q, f) { Array.prototype.forEach.call(m.querySelectorAll(q), f); };
    all('[data-sk]', function (el) { el.oninput = el.onchange = function () { var k = el.getAttribute('data-sk'); if (p.busy || p[k] === el.value) return; p[k] = el.value; if (k === 'customer' || k === 'phone') schUnpick(p, k); if (k === 'date') all('[data-sch=date]', function (b) { var o = b.getAttribute('data-v') === p.date; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); }); }; });
    all('[data-sch]', function (b) { b.onclick = function () { if (p.busy) return; p[b.getAttribute('data-sch')] = b.getAttribute('data-v'); draw(); schMcDraw(); }; });
    $('schT0').onclick = function () { p.time = ''; $('schT').value = ''; };
    $('schFind').onclick = function () {
      var q = p.customer.trim(), tel = p.phone, box = $('schFound'); if (q.length < 2) { toast('이름을 두 글자 이상 넣어 주세요.'); return; }
      box.innerHTML = '<div class="s">찾는 중...</div>';
      post({ a: 'cust', q: q }).then(function (r) {
        if (S.sch !== p || !box.isConnected || p.busy || p.phone !== tel || p.customer.trim() !== q) { if (box.isConnected) box.innerHTML = ''; return; }
        if (!r.ok) { box.innerHTML = '<div class="s">' + esc(r.error || '못 찾았어요.') + '</div>'; return; }
        if (!r.items.length) { box.innerHTML = '<div class="s">기존 기록이 없어요. 새 손님으로 적어 주세요.</div>'; return; }
        box.innerHTML = '<div class="list">' + r.items.slice(0, 8).map(function (c, i) { return '<button type="button" data-spick="' + i + '"><span>' + esc(c.name) + '<br><small>' + esc([c.phone, c.region].filter(Boolean).join(' · ')) + '</small></span><small>고르기</small></button>'; }).join('') + '</div>';
        Array.prototype.forEach.call(box.querySelectorAll('[data-spick]'), function (b) { b.onclick = function () { if (p.busy) return; var c = r.items[Number(b.getAttribute('data-spick'))]; p.customer = c.name; p.phone = c.phone || ''; p.region = c.region || ''; p.machine = ''; p.model = ''; p.seen = []; p.dup = null; p.pick = { name: c.name, phone: p.phone, region: p.region, mc: false }; draw(); schMc(); }; });
      });
    };
    $('schX').onclick = function () { if (p.busy) return; if (p.unk ? !confirm('아까 등록이 됐는지 확인이 안 됐어요. 나간 뒤 「내 일」 · 「수리 요청」을 먼저 봐 주세요. 나갈까요?') : (p.customer || p.phone || p.memo) && !confirm('적던 내용을 지우고 나갈까요?')) return; S.sch = null; go('req'); };
    $('schGo').onclick = schSend;
    var st = $('schStop'); if (st) st.onclick = function () { S.sch = null; go('req'); };
    var fo = $('schForce'); if (fo) fo.onclick = function () { p.seen = p.seen.concat(p.dup.map(function (x) { return x.rk; })); schSend(); };
  }
  function loadHome() {
    S.busy = true;
    post({ a: 'home' }).then(function (r) {
      S.busy = false;
      if (!r.ok) { if (!r.badKey) toast(r.error || '못 불러왔어요.'); return; }
      S.home = r; $('hdN').textContent = r.name + (r.role === 'admin' ? ' 님' : ' 기사님'); if (r.role) ls('ayt_role', r.role); drawNav();
      if (S.tab === 'mine' || S.tab === 'req') draw();
    });
  }
  /* ───── 내 매출 ───── */
  function loadSales() {
    post({ a: 'sales', who: S.sWho || '' }).then(function (r) { S.sales = r; if (S.tab === 'sales') draw(); });
  }
  function vSales() {
    var r = S.sales, back = admin() ? '<button class="b" id="sBack" style="min-height:40px">← 기사별 합계로</button>' : '';
    if (!r) return back + '<div class="empty">불러오는 중...</div>';
    if (!r.ok) return back + '<div class="empty">' + esc(r.error || '못 불러왔어요.') + '</div>';
    if (admin()) back += '<h2>' + esc(r.name) + '</h2>';
    var rule = '<p class="s" style="margin:0">수리완료한 날 기준 · 공임 100% + 부품 10% · 할인하면 받은 돈만큼 · 같이 가면 나눠서</p>';
    if (!r.rows.length) return back + rule + '<div class="empty">아직 수리완료한 건이 없어요.</div>' + vSell(r.sell);
    var ym = (r.months[0] || {}).ym, t = r.total;
    var h = back + '<div class="card tot"><span class="s">전체 인정 매출</span><b>' + won(t.credit) + '원</b><span class="s">' + t.count + '건 · 공임 ' + won(t.labor) + ' · 부품 ' + won(t.parts) + ' × 10%</span></div>' + rule;
    r.months.forEach(function (m, i) {
      h += '<div class="mo"><button data-mo="' + i + '"><span>' + esc(m.ym.replace('-', '년 ')) + (m.ym.length === 7 ? '월' : '') + ' <small class="s">' + m.count + '건</small></span><em>' + won(m.credit) + '원</em></button><div' + (m.ym === ym ? '' : ' hidden') + '>';
      r.rows.forEach(function (x) {
        if ((x.day.slice(0, 7) || '날짜없음') !== m.ym) return;
        h += '<div class="it"><span class="n">' + won(x.credit) + '</span>' + esc(x.day.slice(5)) + ' ' + esc(x.customer) + ' <span class="s">' + esc(x.machine) + '</span><br><span class="s">공임 ' + won(x.labor) + ' + 부품 ' + won(x.parts) + '×10%' + (x.n > 1 ? ' · ' + esc(x.with) + '님과 ' + x.n + '명' : '') + '</span></div>';
      });
      h += '</div></div>';
    });
    return h + vSell(r.sell);
  }
  /* ───── 판매 수수료 (제품 판매 · 3%) ───── */
  function vSell(x) {
    if (!x) return '';
    var h = '<h2>판매 수수료</h2><div class="card"><div class="row"><span class="s">(실판매가 − 중고 인수액) × 3% · 11/29 판매부터</span></div><b style="font-size:22px;color:#b91c1c">' + won(x.fee) + '원</b><span class="s">' + x.count + '대</span></div>';
    if (x.rows && x.rows.length) h += '<div class="mo"><div>' + x.rows.map(function (y) { return '<div class="it"><span class="n">' + won(y.fee) + '</span>' + esc(y.day.slice(5)) + ' ' + esc(y.cust) + ' <span class="s">' + esc(y.model) + ' · 기준 ' + won(y.base) + '</span></div>'; }).join('') + '</div></div>';
    return h;
  }
  /* ───── 관리자 — 기사별 합계 ───── */
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function period() {
    var n = new Date(), y = n.getFullYear(), m = n.getMonth();
    if (S.sp === 'month') return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) };
    if (S.sp === 'last') return { from: ymd(new Date(y, m - 1, 1)), to: ymd(new Date(y, m, 0)) };
    if (S.sp === 'year') return { from: y + '-01-01', to: y + '-12-31' };
    return { from: '', to: '' };
  }
  function loadAll() { var p = period(); post({ a: 'sales_all', from: p.from, to: p.to }).then(function (r) { S.sAll = r; if (S.tab === 'sales') draw(); }); }
  function vAll() {
    var h = '<div class="chips">' + [['month', '이번 달'], ['last', '지난달'], ['year', '올해'], ['all', '전체']].map(function (k) { return '<button class="chip' + (S.sp === k[0] ? ' on' : '') + '" data-sp="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
    var r = S.sAll;
    if (!r) return h + '<div class="empty">불러오는 중...</div>';
    if (!r.ok) return h + '<div class="empty">' + esc(r.error) + '</div>';
    h += '<div class="card tot"><span class="s">기사 전체 수리 인정 매출</span><b>' + won(r.sum) + '원</b><span class="s">공임 100% + 부품 10% · 같이 간 건은 나눠서' + (r.feeSum ? ' · 판매 수수료 ' + won(r.feeSum) + '원 따로' : '') + '</span></div>';
    if (r.none && r.none.length) {
      h += '<div class="note"><b>⚠ 판매 담당을 안 정한 판매 ' + r.none.length + '건</b> — 담당을 눌러 주세요 (수수료 3%)</div>' + r.none.map(function (x) {
        return '<div class="card"><div class="t" style="font-size:16px">' + esc(x.cust) + ' <span class="s">' + esc(x.model) + ' · ' + esc(x.day.slice(5)) + '</span></div><div class="s">수수료 ' + won(x.fee) + '원 (기준 ' + won(x.base) + ')</div><div class="chips" style="flex-wrap:wrap">' +
          (r.names || []).map(function (n) { return '<button class="chip" data-sell="' + esc(x.qid) + '|' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div></div>';
      }).join('');
    }
    if (!r.list.length) return h + '<div class="empty">이 기간에 수리완료한 건이 없어요.</div>';
    h += '<div class="list">' + r.list.map(function (m) {
      return '<button data-who="' + esc(m.name) + '"><span>' + esc(m.name) + (m.unknown ? ' <b style="color:#b91c1c">⚠ 명단에 없는 이름 (오타?)</b>' : '') + '<br><small>' + m.count + '건 · 공임 ' + won(m.labor) + ' · 부품 ' + won(m.parts) + (m.fee ? ' · 판매 ' + m.feeN + '대 수수료 ' + won(m.fee) : '') + '</small></span><span style="color:#b91c1c">' + won(m.credit + (m.fee || 0)) + ' ›</span></button>';
    }).join('') + '</div>';
    return h + '<p class="s" style="text-align:center">이름을 누르면 그 기사님 월별 · 건별 내역이 나와요.</p>';
  }
  /* ───── 고객 찾기 ───── */
  function custFind() {
    S.cq = $('cq').value.trim(); if (S.cq.length < 2) { toast('이름이나 전화번호를 두 글자 이상 넣어 주세요.'); return; }
    S.cd = null; S.cr = { busy: true }; draw();
    post({ a: 'cust', q: S.cq }).then(function (r) { S.cr = r; if (S.tab === 'cust') draw(); });
  }
  function vCust() {
    var h = '<div class="row"><input class="in" id="cq" value="' + esc(S.cq) + '" placeholder="이름 또는 전화번호" autocomplete="off"><button class="b p" id="cGo" style="min-width:76px;min-height:52px">찾기</button></div>';
    if (S.cd) {
      var c = S.cd;
      h += '<button class="b" id="cBack" style="min-height:40px">← 목록으로</button><div class="card"><div class="t">' + esc(c.name) + '</div>' +
        '<div class="s">' + esc([c.phone, c.region].filter(Boolean).join(' · ')) + '</div>' + (c.machines ? '<div class="m">' + esc(c.machines) + '</div>' : '') + (c.note ? '<div class="s">' + esc(c.note) + '</div>' : '') +
        '<div class="btns" style="grid-template-columns:1fr 1fr">' + (c.phone ? '<a class="b p" href="tel:' + esc(c.phone) + '">📞 전화</a>' : '<span></span>') +
        (c.region ? '<a class="b" target="_blank" rel="noopener" href="https://map.naver.com/p/search/' + encodeURIComponent(c.region) + '">🗺 길찾기</a>' : '<span></span>') + '</div></div><h2>지난 수리</h2>';
      var r = S.ch;
      if (!r) return h + '<div class="empty">불러오는 중...</div>';
      if (!r.ok) return h + '<div class="empty">' + esc(r.error) + '</div>';
      if (!r.items.length) return h + '<div class="empty">수리 기록이 없어요.</div>';
      return h + r.items.map(function (x) {
        return '<div class="card"><div class="row"><span class="t" style="font-size:15px"><span class="tag k-' + esc(x.type) + '">' + esc(x.type) + '</span> ' + esc(x.date) + '</span><span class="s">' + esc(x.engineer) + '</span></div>' +
          '<div class="m">' + esc([x.machine, x.model].filter(Boolean).join(' ')) + '</div>' + (x.repair ? '<div class="s">' + esc(x.repair) + '</div>' : '') +
          (x.parts && x.parts.length ? '<div class="s">부품: ' + esc(x.parts.join(', ')) + '</div>' : '') + '</div>';
      }).join('');
    }
    var r2 = S.cr;
    if (!r2) return h + '<p class="s">전화 · 주소 · 기계 · 지난 수리를 봐요.</p>';
    if (r2.busy) return h + '<div class="empty">찾는 중...</div>';
    if (!r2.ok) return h + '<div class="empty">' + esc(r2.error) + '</div>';
    return h + '<p class="s" style="margin:0">' + r2.hit + '명' + (r2.hit > 30 ? ' 중 30명' : '') + '</p><div class="list">' + r2.items.map(function (c, i) {
      return '<button data-cu="' + i + '"><span>' + esc(c.name) + '<br><small>' + esc([c.phone, c.region, c.lastMachine].filter(Boolean).join(' · ')) + '</small></span><small>›</small></button>';
    }).join('') + '</div>';
  }
  /* ───── 승인함 (사장님) — OwnerApp.gs. 승인 비밀번호 한 번 → 30일 (2026-11-29) ───── */
  function loadApprCount() { if (!admin()) return; post({ a: 'appr_count' }).then(function (r) { if (r.ok) { S.apN = r.n; drawNav(); } }); }
  function loadAppr() {
    if (!ls('ayt_ap')) { apWipe(); S.ap = { needPin: true }; draw(); return; }
    var n = S.apSeq = (S.apSeq || 0) + 1, sess = ls('ayt_ap');
    S.ap = null; draw();
    post({ a: 'appr_list', sess: sess }).then(function (r) {
      if (n !== S.apSeq || bkStop(r, sess)) return;   // 늦게 온 앞 답 · 승인 비밀번호 끝남
      S.ap = r; if (r.ok) { S.apN = (r.wait || []).length + bankN(); drawNav(); }
      if (S.tab === 'appr') draw();
    });
    loadBank(); loadShip();
  }
  /* 통장 입금 (BankIn.gs) — 농협 입금 문자 → 미수 후보 → [입금 처리] */
  function bkId(x) { return [x.rn, x.key, x.id || ''].join('|'); }   // 통장 줄 · 회차 · 작업 — 목록 순서가 바뀌어도 다른 카드에 안 붙게
  function bkWipe() { S.bkSeq = (S.bkSeq || 0) + 1; S.bk = S.bkF = S.bkH = null; S.bkErr = false; }
  /* 승인함에 들고 있던 손님 자료를 모두 버림 */
  function apWipe() { bkWipe(); S.shSeq = (S.shSeq || 0) + 1; S.sh = S.shOpen = null; S.shBusy = false; S.shN = (S.shN || 0) + 1; S.shOp = null; S.shNo = ''; S.apSeq = (S.apSeq || 0) + 1; S.ap = S.op = S.opP = S.dev = null; S.opQ = ''; }
  /* 승인 비밀번호가 끝났거나 그사이 로그인이 바뀐 답이면 true — 뒤를 멈춤 */
  function bkStop(r, sess) {
    if (sess !== ls('ayt_ap')) return true; if (!r.needPin) return false;
    ls('ayt_ap', null); apWipe(); S.ap = { needPin: true }; if (S.tab === 'appr') draw(); return true;
  }
  function loadBank() {
    var n = S.bkSeq = (S.bkSeq || 0) + 1, sess = ls('ayt_ap');
    post({ a: 'appr_bank', sess: sess }).then(function (r) {
      if (n !== S.bkSeq || bkStop(r, sess)) return;   // 늦게 온 앞 목록은 버림
      S.bkErr = !r.ok;
      if (r.ok) {
        S.bk = r; var on = {}; r.items.concat(r.hold || []).forEach(function (x) { on[bkId(x)] = 1; });
        if (S.bkH && !S.bkH.busy && !on[S.bkH.k]) S.bkH = null; if (S.bkF && !on[S.bkF.k]) S.bkF = null;
        S.apN = bankN() + ((S.ap && S.ap.wait) || []).length; drawNav();
      }
      if (S.tab === 'appr') draw();
    });
  }
  /* 📦 출고 대기 (ShipNotice.gs, 2026-12-26) — 경리부 서류가 다 끝난 계약. 보기만 하고 판매확정은 통합앱에서. 대표님 폰에서만 보임. 폰에 저장하지 않음 */
  function loadShip() {   // 읽는 동안은 앞 목록을 숨김 — 옛 「서류 완료」 를 보고 출고하지 않게
    if (!ls('ayt_ap')) return; var n = S.shSeq = (S.shSeq || 0) + 1, sess = ls('ayt_ap'); S.shBusy = true; if (S.tab === 'appr') draw();
    shTok().then(function (pt) {
      if (n !== S.shSeq || sess !== ls('ayt_ap')) return;
      return post({ a: 'appr_ship', sess: sess, pt: pt }).then(function (r) {
        if (n !== S.shSeq || bkStop(r, sess)) return;
        S.shBusy = false; S.sh = r; if (S.tab === 'appr') draw();
      });
    });
  }
  function shTok() {   // 이 폰의 알림 등록값 (없으면 '') — 5초 안에 못 받으면 없는 것으로
    if (!('Notification' in window) || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) { S.ptok = ''; return Promise.resolve(''); }
    if (S.ptok) return Promise.resolve(S.ptok); var g = S.gen;
    var get = navigator.serviceWorker.register('/tech/firebase-messaging-sw.js', { scope: '/tech/' }).then(function (reg) { return messaging().getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg }); }).then(function (t) { return g === S.gen ? t || '' : ''; });
    return Promise.race([get, new Promise(function (ok) { setTimeout(function () { ok(''); }, 5000); })]).catch(function () { return ''; });
  }
  function shSet(step) {   // 'test' 시험 알림 → 'on' 왔어요 → 'off'. 하는 중에는 다른 단추를 막고, 늦은 답은 버림
    if (S.shOp && S.shOp !== 'ask') return; if (step === 'off' && !confirm('출고 알림을 끌까요? 목록은 그대로 보여요.')) return;
    var sess = ls('ayt_ap'), n = S.shN = (S.shN || 0) + 1; S.shOp = step; draw();
    shTok().then(function (pt) {
      if (n !== S.shN || sess !== ls('ayt_ap')) return;
      if (step !== 'off' && !pt) { S.shOp = null; toast('이 폰의 알림이 꺼져 있어요. 메뉴에서 「알림 켜기」를 먼저 눌러 주세요.'); draw(); return; }
      return post({ a: 'appr_ship_set', sess: sess, step: step, pt: pt, n: S.shNo || '' }).then(function (r) {
        if (n !== S.shN || bkStop(r, sess)) return;
        S.shOp = r.ok && r.ask ? 'ask' : null; S.shNo = r.ok && r.ask || ''; toast(r.ok ? r.msg : (r.error || '바꾸지 못했어요.')); if (S.shOp) { if (S.tab === 'appr') draw(); } else loadShip();
      });
    });
  }
  function shDay(v) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return !v ? '인도일 안 적음' : !m ? '인도 ' + esc(v) : '인도 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일' + (v < today() ? ' <b style="color:#b45309">· 지났어요</b>' : ''); }
  function vShip() {
    var r = S.sh, box = function (t, c) { return '<div class="card" style="border-color:' + (c || '#d5d8dd') + '">' + t + '</div>'; }, re = '<button class="b" data-shre="1" style="min-height:44px"' + '>다시 읽기</button>';
    if (S.shBusy && (!r || r.mine)) return '<h2>📦 출고 대기</h2><div class="empty">' + (r ? '다시 확인 중이에요...' : '불러오는 중...') + '</div>'; if (!r) return ''; if (r.ok && !r.mine) return ''; if (!r.ok && r.error === '알 수 없는 요청') return '';
    if (!r.ok) return '<h2>📦 출고 대기</h2>' + box('<b>목록을 확인하지 못했어요.</b><div class="s">다시 읽기 전에는 출고 준비가 끝났는지 알 수 없어요.</div>' + re, '#b91c1c');
    var n = r.ready.reduce(function (a, x) { return a + x.left; }, 0), ln = function (k, v, c) { return '<div class="row"><span class="s">' + k + '</span><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b></div>'; };
    var card = function (x, hold) {
      var o = S.shOpen === x.id, due = x.items.reduce(function (a, i) { return a + Math.max(i.due, 0); }, 0), over = x.items.reduce(function (a, i) { return a + Math.max(-i.due, 0); }, 0), odd = x.items.some(function (i) { return i.odd; });
      return '<div class="card" style="border-left:5px solid ' + (hold ? '#dc2626' : '#16a34a') + '"><div class="row"><span class="tag" style="background:' + (hold ? '#fee2e2;color:#b91c1c">출고 보류' : '#dcfce7;color:#166534">서류 완료') + '</span><span class="s">' + shDay(x.deliver) + '</span></div>' +
        '<div class="row"><span class="t" style="font-size:18px">' + (x.name ? esc(x.name) + ' 님' : '계약 ' + esc(x.id)) + '</span>' + (x.left ? '<b>남은 ' + x.left + '대</b>' : '') + '</div>' + (hold ? '<div class="note" style="color:#b91c1c;font-weight:700">' + esc(x.why) + '</div>' : '') +
        x.items.map(function (i) { return '<div class="m"><b>' + esc(i.m) + '</b> · ' + (i.s ? '제조번호 ' + esc(i.s) : i.used ? '중고' : '<span style="color:#b45309">제조번호 확인 필요</span>') + (hold && i.bad ? '<div class="s">' + esc(i.bad) + '</div>' : '') +
          (o ? ln('고객님 부담', won(i.self) + '원') + (i.odd ? ln('받은 고객 입금', '입금 확인 필요', '#b91c1c') : ln('받은 고객 입금', won(i.paid) + '원')) + (i.odd ? '' : i.due < 0 ? ln('더 받은 돈', won(-i.due) + '원', '#b45309') : ln('남은 고객 부담', won(i.due) + '원', i.due ? '#b45309' : '#166534')) : '') + '</div>'; }).join('') +
        (hold || o ? '' : odd ? ln('고객 입금', '입금 확인 필요', '#b91c1c') : (due || !over ? ln(due ? '수금 확인 필요' : '고객 부담', due ? '남은 돈 ' + won(due) + '원' : '다 받음', due ? '#b45309' : '#166534') : '') + (over ? ln('더 받은 돈', won(over) + '원', '#b45309') : '')) +
        (o ? '<div class="s">계약 ' + esc(x.id) + '</div><div class="s">' + x.docs.map(function (d) { return esc(d.label) + (d.done ? ' ✓' : ' <b style="color:#b91c1c">확인 전</b>'); }).join(' · ') + '</div>' : '') +
        (!x.items.length && !x.docs.length ? '' : '<button class="b" data-sho="' + esc(x.id) + '" aria-expanded="' + o + '" style="min-height:44px">' + (o ? '접기' : '자세히') + '</button>') + '</div>';
    };
    return '<h2>📦 출고 대기' + (r.ready.length ? ' ' + r.ready.length + '건 · ' + n + '대' : '') + '</h2>' + (r.ready.length ? '<p class="s" style="margin:0">서류 확인이 끝난 계약이에요. 출고 전에 기계와 대금을 확인하세요.</p>' + r.ready.map(function (x) { return card(x); }).join('') : '<div class="empty">출고 대기 중인 계약이 없어요.</div>') +
      (r.hold.length ? '<h2>출고 보류 ' + r.hold.length + '건</h2>' + r.hold.map(function (x) { return card(x, true); }).join('') : '') +
      (r.doing ? '<p class="s">서류 준비 중 ' + r.doing + '건 — 다 끝나면 위에 나와요.</p>' : '') +
      box('<div class="row"><span class="s">' + esc(String(r.at).slice(5, 16)) + '에 읽음</span>' + re + '</div>' + shBell(r));
  }
  function shBell(r) {   // 알림 켜기 — 이 폰으로 시험 → 왔어요
    var op = S.shOp, bt = function (st, t, p) { return '<button class="b' + (p ? ' p' : '') + '" data-shon="' + st + '" style="min-height:44px"' + (op && op !== 'ask' ? ' disabled' : '') + '>' + t + '</button>'; };
    if (op === 'ask') return '<div class="m"><b>시험 알림이 이 폰에 왔나요?</b></div><div class="s">안 왔으면 폰 설정에서 알림을 확인하고 다시 보내 주세요.</div><div class="row">' + bt('test', '다시 보내기') + bt('on', '왔어요', true) + '</div>';
    var lost = r.on && r.here === 'lost';
    return '<div class="row"><span class="m">출고 알림 <b style="color:' + (lost ? '#b91c1c' : r.on ? '#166534' : '#5b616b') + '">' + (lost ? '받을 폰 없음' : r.on ? '켜짐' : '꺼짐') + '</b></span>' + (op ? bt(op, op === 'test' ? '보내는 중...' : op === 'on' ? '켜는 중...' : '끄는 중...') : r.on ? bt('off', '끄기') : bt('test', '알림 켜기', true)) + '</div>' +
      (r.stuck ? '<div class="note" style="color:#b91c1c;font-weight:700">알림이 잠시 멈춰 있어요. 이 목록을 직접 확인해 주세요.</div>' : '') +
      (!r.on ? '<div class="s">켜면 서류가 다 끝났을 때 이 폰으로 한 번 알려 드려요. 먼저 시험 알림이 한 통 와요.</div>' : r.here === 'me' ? '<div class="s">이 폰으로 보내요.</div>' : '<div class="row"><span class="s">' + (lost ? '받던 폰의 로그인이나 알림이 끝났어요.' : '다른 폰으로 보내고 있어요.') + '</span>' + (op ? '' : bt('test', '이 폰으로 받기')) + '</div>');
  }
  function bankN() { return S.bk && S.bk.ok ? S.bk.items.length + (S.bk.hold || []).length : 0; }
  /* 저장하다 멈췄거나 나중에 지운 통장 입금 (서버 BankHold.gs) — 경리부 화면 「저장 확인 필요」 와 같은 글 · 같은 단추 */
  function vHold(l) {
    if (!l.length) return '';
    return '<h2>🏦 저장 확인 필요 (' + l.length + ')</h2>' + l.map(function (x, i) {
      var o = S.bkH && S.bkH.k === bkId(x) ? S.bkH : null, v = o && o.v, off = S.bkErr || (S.bkH && S.bkH.busy) ? ' disabled' : '', h = '<div class="card" style="border-color:#f59e0b;border-left:5px solid #f59e0b"><div class="row"><span class="t" style="font-size:18px">' + won(x.all) + '원</span><span class="s">' + esc(String(x.when).slice(5, 16)) + '</span></div>' +
        '<div class="m"><b>' + esc(x.name || '(이름 없음)') + '</b>' + (x.cust ? ' → <b>' + esc(x.cust) + '</b>' + (x.p4 ? ' (끝 ' + esc(x.p4) + ')' : '') : '') + ' · 통장 끝 ' + esc(x.a4) + '</div>' + (x.label && x.kind !== 'repair' ? '<div class="s">' + esc(x.label) + (x.sid ? ' · ' + esc(x.sid) : '') + '</div>' : '');
      if (!v) return h + '<div class="note">' + (x.gone ? esc(x.gone) : '저장하다가 멈췄어요. 돈을 다시 넣지 말고 결과를 먼저 확인해 주세요.') + '</div><button class="b p" data-bhck="' + i + '"' + off + '>' + (o ? '확인하는 중...' : '결과 확인') + '</button></div>';
      var ln = function (k, t) { return '<div class="row"><span class="s">' + k + '</span><b>' + t + '</b></div>'; }, w, B = [], t = '';
      if (v.gone) { w = '이 통장 입금으로 넣었던 돈을 나중에 앱에서 지웠어요. 다른 손님 돈이면 「입금 넣기」로 그 손님에게 넣은 뒤 [이대로 두기]를 눌러 주세요. 이미 다시 넣었다면 그대로 두면 돼요.'; B = [['keep', '이대로 두기', 1]]; }
      else if (v.st === 'half') { w = '앞서 저장하다 연결이 끊겼어요. 돈을 다시 넣지 말고 아래에서 이어서 저장해 주세요.'; B = [['go', '이어서 저장', 1]]; }
      else if (v.st === 'none') { w = '앞서 저장하다 연결이 끊겼는데, 확인해 보니 들어간 돈이 없어요.'; B = [['back', '미처리로 돌리기', 1]]; }
      else w = '자동으로 확인할 수 없어요. 경리부와 입금 기록을 확인해 주세요. 확인 전에는 이 돈을 다시 넣지 마세요.';
      if (v.amt !== v.all) t += ln('이번에 넣는 금액', won(v.amt) + '원');
      if (v.rows && !v.gone) t += (v.st === 'bad' ? '' : ln('저장 확인된 금액', won(v.saved) + '원') + ln('아직 확인 안 된 금액', won(v.left) + '원')) + v.rows.map(function (r) { return '<div style="border-top:1px solid #eceef1;padding-top:6px"><div class="s">' + esc(r.d) + ' ' + esc(r.m) + '</div><b>' + won(r.put) + '원 · ' + esc(r.s) + '</b></div>'; }).join('');
      if (!v.rows && !v.gone && v.was) {
        var n = v.now, sum = function (q) { return q ? won(q.p.reduce(function (s, p) { return s + p[2]; }, 0)) + '원' : '?'; }, two = function (k, a, b) { return ln(k, a === b ? a : a + ' → <span style="color:#b45309">' + b + '</span>'); };
        t += '<div class="s">넣기 전 → 지금 (달라진 것만 화살표)</div>' + two('손님이 낸 돈 합계', sum(v.was), sum(n)) + ['고객 부담', '정부융자', '판매금융', '보조금'].map(function (k, j) { return v.was.m[j] || (n && n.m[j]) ? two(k, won(v.was.m[j]) + '원', n ? won(n.m[j]) + '원' : '?') : ''; }).join('') +
          [['loan', '융자 들어옴'], ['yfin', '판매금융 들어옴'], ['subsidy', '보조금 들어옴']].map(function (k, j) { var g = function (q) { return !q ? '?' : q.f[k[0]] ? won(q.f[k[0]][1]) + '원' : '안 들어옴'; }; return v.was.m[j + 1] || (n && n.m[j + 1]) ? two(k[1], g(v.was), g(n)) : ''; }).join('');
      }
      return h + '<div class="note">' + w + '</div>' + t + (o.err ? '<div class="note" style="color:#b91c1c;font-weight:700">' + esc(o.err) + '</div>' : '') + (o.err ? '' : B.map(function (b) { return '<button class="b p" data-bhfix="' + b[0] + '"' + off + '>' + (o.busy ? '처리하는 중...' : b[1]) + '</button>'; }).join('')) + '<button class="b" data-bhx="1"' + (o.busy ? ' disabled' : '') + '>닫기</button></div>';
    }).join('');
  }
  function vBank() {
    var r = S.bk; if (!r || !r.ok) return '';
    var h = '';
    if (r.items.length) h += '<h2>🏦 통장 입금 (' + r.items.length + ')</h2><label class="row" style="justify-content:flex-start;gap:8px;font-size:15px"><input type="checkbox" id="bkT"' + (S.bkThanks !== false ? ' checked' : '') + ' style="width:22px;height:22px"> 수리비 입금이면 감사 문자도 보내기 (회사 번호)</label>' + r.items.map(function (x, i) {
      var head = '<div class="row"><span class="t" style="font-size:18px">' + won(x.amt) + '원</span><span class="s">' + esc(String(x.when).slice(5, 16)) + '</span></div>' +
        '<div class="m"><b>' + esc(x.name || '(이름 없음)') + '</b> · ' + esc(x.acct) + ' 통장</div>';
      if (x.state === '모름') return '<div class="card">' + '<div class="note">문자 모양을 못 읽었어요</div><div class="s">' + esc(x.raw) + '</div><button class="b" data-bkno="' + i + '">무시</button></div>';
      var c = (S.bkF && S.bkF.k === bkId(x)) ? S.bkF.cands : (x.cands || []);
      return '<div class="card">' + head +
        (c.length ? c.map(function (y, j) { return '<button class="b" style="justify-content:flex-start;text-align:left;padding:8px 12px;min-height:52px" data-bkok="' + i + '|' + j + '">✔ ' + esc(y.label) + '</button>'; }).join('') : '<div class="s">미수 후보가 없어요. 아래에서 손님 이름으로 찾아 주세요.</div>') +
        '<div class="row"><input class="in" id="bkq' + i + '" placeholder="다른 이름으로 찾기" style="min-height:44px;font-size:15px"><button class="b" data-bkfind="' + i + '" style="min-width:64px">찾기</button></div>' +
        '<button class="b" data-bkno="' + i + '" style="color:#5b616b;min-height:40px;font-size:14px">미수 아님 (무시)</button></div>';
    }).join('');
    if (r.done && r.done.length) h += '<h3>최근 입금 처리</h3><div class="mo"><div>' + r.done.map(function (x) { return '<div class="it"><span class="n">' + esc(x.state) + '</span>' + won(x.amt) + ' ' + esc(x.name) + '<br><span class="s">' + esc(x.done.slice(0, 60)) + '</span></div>'; }).join('') + '</div></div>';
    return h;
  }
  /* 💰 입금 넣기 (OwnerPay.gs) — 경리부 「수금검색」 처럼 손님 찾기 → 건별 [입금] / [한꺼번에] + ☑ 감사 문자 */
  function today() { var d = new Date(Date.now() + 9 * 3600000); return d.toISOString().slice(0, 10); }
  function vPay() {
    var h = '<h2>💰 입금 넣기</h2><div class="card"><div class="s">손님 이름이나 전화 뒷자리로 찾아서 건별로 넣어요.</div>' +
      '<div class="row"><input class="in" id="opQ" value="' + esc(S.opQ || '') + '" placeholder="예) 손인석 · 1234" autocomplete="off"><button class="b p" id="opGo" style="min-width:76px;min-height:52px">찾기</button></div></div>';
    var r = S.op;
    if (r === 0) return h + '<div class="empty">찾는 중...</div>';
    if (!r) return h;
    if (!r.ok) return h + '<div class="empty">' + esc(r.error) + '</div>';
    if (!r.items.length) return h + '<div class="empty">「' + esc(S.opQ) + '」 못 받은 돈이 없어요.</div>';
    return h + r.items.map(function (g, gi) {
      var c = '<div class="card"><div class="row"><span class="t">' + esc(g.name) + '</span><b style="color:#b91c1c">' + won(g.due) + '원</b></div>' +
        (g.phone ? '<div class="s">' + esc(g.phone) + '</div>' : '');
      if (g.repairs.length > 1) c += '<button class="b" data-opk="' + gi + '|all|0">💰 수리비 한꺼번에 (오래된 것부터 · ' + won(g.repairs.reduce(function (s, x) { return s + x.bal; }, 0)) + '원)</button>' + opForm(gi, 'all', 0, g.repairs.reduce(function (s, x) { return s + x.bal; }, 0), true);
      g.repairs.forEach(function (x, i) {
        c += '<div style="border-top:1px solid #eef0f2;padding-top:8px"><div class="row"><span><b>' + esc(x.date.slice(2).replace(/-/g, '.')) + '</b> ' + esc([x.machine, x.model].filter(Boolean).join(' ')) + (x.type === '부품판매' ? ' <span class="tag">부품</span>' : '') + (x.carry ? ' <span class="tag">이월</span>' : '') + '</span><b>' + won(x.bal) + '원</b></div>' +
          '<div class="s">' + esc(x.repair) + '</div><div class="s">청구 ' + won(x.total) + ' · 입금 ' + won(x.paid) + (x.discount ? ' · 할인 ' + won(x.discount) : '') + '</div>' +
          '<button class="b" data-opk="' + gi + '|r|' + i + '" style="min-height:44px">입금</button>' + opForm(gi, 'r', i, x.bal, true) + '</div>';
      });
      g.machines.forEach(function (x, i) {
        if (x.self > 0) c += '<div style="border-top:1px solid #eef0f2;padding-top:8px"><div class="row"><span><b>기계</b> ' + esc(x.model) + ' · 고객 부담</span><b>' + won(x.self) + '원</b></div>' +
          '<button class="b" data-opk="' + gi + '|m|' + i + '" style="min-height:44px">입금</button>' + opForm(gi, 'm', i, x.self, false) + '</div>';
        x.funds.forEach(function (f, j) {
          c += '<div style="border-top:1px solid #eef0f2;padding-top:8px"><div class="row"><span><b>' + esc(f.label) + '</b> ' + esc(x.model) + '</span><b>' + won(f.amt) + '원</b></div>' +
            '<button class="b" data-opk="' + gi + '|f|' + i + '.' + j + '" style="min-height:44px">들어옴</button>' + opForm(gi, 'f', i + '.' + j, f.amt, false) + '</div>';
        });
      });
      return c + '</div>';
    }).join('');
  }
  function opForm(gi, k, i, max, thanks) {
    var p = S.opP; if (!p || p.id !== gi + '|' + k + '|' + i) return '';
    return '<div class="card" style="background:#f8f9fa;gap:8px"><label class="s" for="opA">금액 (원)</label><input class="in" id="opA" inputmode="numeric" value="' + max + '">' +
      '<label class="s" for="opD">입금 날짜</label><input class="in" id="opD" type="date" value="' + today() + '">' +
      (k === 'f' ? '' : '<div class="chips">' + ['통장', '현금', '카드'].map(function (w) { return '<button class="chip' + (p.method === w ? ' on' : '') + '" data-opm="' + w + '">' + w + '</button>'; }).join('') + '</div>') +
      (thanks ? '<label class="row" style="justify-content:flex-start;gap:8px;font-size:15px"><input type="checkbox" id="opT"' + (p.thanks ? ' checked' : '') + ' style="width:22px;height:22px"> 저장하고 감사 문자 보내기 (회사 번호)</label>' : '') +
      '<div class="btns" style="grid-template-columns:1fr 1.4fr"><button class="b" id="opX">닫기</button><button class="b p" id="opSave">저장</button></div></div>';
  }
  function opBind(m) {
    var og = $('opGo');
    if (og) {
      var find = function () {
        var q = $('opQ').value.trim(); if (q.length < 2) { toast('두 글자 이상 넣어 주세요.'); return; }
        S.opQ = q; S.op = 0; S.opP = null; draw();
        post({ a: 'appr_pay_find', sess: ls('ayt_ap'), q: q }).then(function (r) { if (r.needPin) { ls('ayt_ap', null); loadAppr(); return; } S.op = r; if (S.tab === 'appr') draw(); });
      };
      og.onclick = find; $('opQ').onkeydown = function (e) { if (e.key === 'Enter') find(); };
    }
    Array.prototype.forEach.call(m.querySelectorAll('[data-opk]'), function (b) {
      b.onclick = function () { var id = b.getAttribute('data-opk'); S.opP = (S.opP && S.opP.id === id) ? null : { id: id, method: '통장', thanks: true }; draw(); };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-opm]'), function (b) { b.onclick = function () { S.opP.method = b.getAttribute('data-opm'); var a = $('opA').value, d = $('opD').value; draw(); $('opA').value = a; $('opD').value = d; }; });
    var ot = $('opT'); if (ot) ot.onchange = function () { S.opP.thanks = ot.checked; };
    var ox = $('opX'); if (ox) ox.onclick = function () { S.opP = null; draw(); };
    var os = $('opSave'); if (os) os.onclick = function () {
      var v = S.opP.id.split('|'), g = S.op.items[Number(v[0])], k = v[1], amt = Number($('opA').value.replace(/[^0-9]/g, '')) || 0, day = $('opD').value;
      if (!amt) { toast('금액을 넣어 주세요.'); return; }
      var body = { a: 'appr_pay', sess: ls('ayt_ap'), amount: amt, date: day, method: S.opP.method, thanks: !!S.opP.thanks }, what;
      if (k === 'all' || k === 'r') {
        body.kind = 'repair'; body.name = g.name; body.phone = g.phone;
        if (k === 'r') { var x = g.repairs[Number(v[2])]; body.rk = x.key; what = x.date + ' ' + (x.machine || '') + ' 수리'; } else what = '수리비 한꺼번에 (오래된 것부터)';
      } else if (k === 'm') {
        var mm = g.machines[Number(v[2])]; body.kind = mm.kind === 'etc' ? 'etc' : 'machine'; body.row = mm.row; body.id = mm.id; what = '기계 ' + mm.model + ' 고객 부담';
      } else {
        var ij = v[2].split('.'), mf = g.machines[Number(ij[0])], f = mf.funds[Number(ij[1])];
        body.kind = 'fund'; body.fund = f.fund; body.row = mf.row; body.id = mf.id; body.etc = mf.kind === 'etc'; body.thanks = false; what = f.label + ' 들어옴 · ' + mf.model;
      }
      if (!confirm(g.name + ' · ' + what + '\n' + won(amt) + '원 · ' + day + (body.kind === 'fund' ? '' : ' · ' + body.method) + (body.thanks ? '\n+ 감사 문자' : '') + '\n\n입금 넣을까요?')) return;
      os.disabled = true; os.textContent = '넣는 중...';
      post(body).then(function (r) {
        if (r.needPin) { ls('ayt_ap', null); loadAppr(); return; }
        if (!r.ok) { os.disabled = false; os.textContent = '저장'; toast('실패: ' + (r.error || '')); return; }
        toast('입금 넣었어요. ' + (r.sms ? '감사 문자: ' + r.sms : ''));
        S.opP = null; S.op = 0; draw();
        post({ a: 'appr_pay_find', sess: ls('ayt_ap'), q: S.opQ }).then(function (x) { S.op = x; if (S.tab === 'appr') draw(); });
      });
    };
    var bt = $('bkT'); if (bt) bt.onchange = function () { S.bkThanks = bt.checked; };
  }
  /* 🔐 로그인된 기기 (AdminPhone.gs) — 경리부 · 견적서 휴대폰 로그인. 사람마다 휴대폰 1 · 컴퓨터 2 */
  function vDev() {
    var h = '<h3>🔐 경리부 · 견적서 로그인된 기기</h3>';
    if (!S.dev) return h + '<button class="b" id="devGo" style="min-height:44px">보기</button>';
    if (S.dev === 1) return h + '<div class="empty">불러오는 중...</div>';
    if (!S.dev.ok) return h + '<div class="empty">' + esc(S.dev.error || '못 불러왔어요.') + '</div>';
    if (!S.dev.items.length) return h + '<div class="s">휴대폰으로 로그인한 기기가 없어요. (비밀번호 로그인은 여기 안 나와요)</div>';
    return h + S.dev.items.map(function (x) {
      return '<div class="card"><div class="row"><span><b>' + esc(x.name) + '</b> · ' + esc(x.dev) + ' <span class="s">' + esc(x.grade) + '</span></span><button class="b" data-devk="' + esc(x.id) + '" style="min-height:40px;color:#b91c1c">끊기</button></div>' +
        '<div class="s">' + esc(x.ua) + ' · ' + esc(String(x.at).slice(5, 16)) + ' 로그인</div></div>';
    }).join('');
  }
  function bankCand(L, i, j) { var x = L.items[i]; var c = (S.bkF && S.bkF.k === bkId(x)) ? S.bkF.cands : x.cands; return { x: x, c: c[j] }; }
  function vAppr() {
    var r = S.ap;
    if (r && r.needPin) return '<div class="card"><div class="t">🔒 승인 비밀번호</div><p class="s" style="margin:0">돈 · 확정이 바뀌는 일이라 한 번 더 확인해요. 이 폰에서 30일 유지돼요.</p>' +
      '<input class="in" id="apPin" type="password" inputmode="numeric" autocomplete="off" placeholder="승인 비밀번호"><button class="big" id="apGo">열기</button><div class="er" id="apEr"></div></div>';
    if (!r) return '<div class="empty">불러오는 중...</div>';
    if (!r.ok) return '<div class="empty">' + esc(r.error || '못 불러왔어요.') + '</div>';
    var hd = S.bk && S.bk.ok ? S.bk.hold || [] : [], bh = vBank(); if (S.bkErr) bh = bh.replace(/data-bk(ok|find|no)=/g, 'disabled $&');
    var h = (S.bkErr ? '<div class="card" style="border-color:#b91c1c"><b>통장 입금 목록을 읽지 못했어요.</b><div class="s">' + (S.bk ? '아래는 앞에 읽은 목록이라 단추를 막아 두었어요. ' : '저장 확인이 필요한 입금이 있는지 아직 몰라요. ') + '신호를 확인하고 다시 읽어 주세요.</div><button class="b p" data-bhre="1">다시 읽기</button></div>' : '') + vHold(hd) + vShip() + vPay() + bh;
    if (!r.wait.length) h += '<div class="empty">' + (hd.length || S.bkErr ? '그 밖의 승인 대기는 없어요.' : '승인 기다리는 일이 없어요. 👍') + '</div>';
    else h += '<h2>승인 기다림 (' + r.wait.length + ')</h2>' + r.wait.map(function (x) {
      var pc = x.name === 'settle_apply';
      return '<div class="card"><div class="row"><span class="t" style="font-size:16px">' + esc(x.label) + '</span><span class="s">' + esc(x.id) + '</span></div>' +
        '<div class="s">' + esc(String(x.at).slice(5, 16)) + ' · ' + esc(x.agent) + '</div>' +
        '<div class="m" style="white-space:pre-wrap;background:#f6f7f9;border-radius:10px;padding:10px">' + esc(x.desc) + '</div>' +
        (pc ? '<a class="b" target="_blank" rel="noopener" href="' + API + '?app=agent&q=approve">정산서는 줄을 골라야 해요 — PC 승인 화면 열기</a>' :
          '<div class="btns" style="grid-template-columns:1fr 1.4fr"><button class="b" data-apno="' + esc(x.id) + '" style="color:#b91c1c">거절</button><button class="b p" data-apok="' + esc(x.id) + '">승인</button></div>') + '</div>';
    }).join('');
    h += vDev();
    if (r.done && r.done.length) h += '<h3>최근 처리</h3><div class="mo"><div>' + r.done.slice(0, 10).map(function (x) {
      return '<div class="it"><span class="n" style="color:' + (/실패/.test(x.state) ? '#b91c1c' : /거절/.test(x.state) ? '#5b616b' : '#15803d') + '">' + esc(x.state) + '</span>' + esc(x.label) + '<br><span class="s">' + esc(String(x.desc).split('\n')[0].slice(0, 50)) + '</span></div>';
    }).join('') + '</div></div>';
    return h;
  }
  function apDo(id, yes) {
    if (!confirm(yes ? id + ' 승인해서 실행할까요?' : id + ' 거절할까요?')) return;
    toast(yes ? '실행하는 중...' : '거절하는 중...');
    post({ a: 'appr_do', sess: ls('ayt_ap'), id: id, yes: yes }).then(function (r) {
      if (r.needPin) { ls('ayt_ap', null); }
      toast(r.ok ? (yes ? '승인 · 완료 ' + (r.msg || '') : '거절했어요.') : ('실패: ' + (r.error || '')));
      loadAppr();
    });
  }
  /* ───── 📒 해결 기록 (Solve.gs · FixMemo.gs) — 통합앱 「해결 기록」 과 같은 자료. 손님 이름 · 전화 · 금액 없음 ───── */
  var SV_KINDS = ['', '에러코드', '출장수리', '입고수리', '중고수리', '직접'];
  function svLoad() {
    S.sv = 0; draw();
    post({ a: 'sv_list', q: S.svQ || '', kind: S.svK || '' }).then(function (r) { S.sv = r; if (S.tab === 'solve') draw(); });
  }
  function vSolve() {
    var h = '<div class="row"><input class="in" id="svQ" value="' + esc(S.svQ || '') + '" placeholder="코드 · 모델 · 증상 · 부품 (예: E01, YH400)" autocomplete="off" style="flex:1"><button class="b p" id="svGo" style="min-width:76px;min-height:52px">찾기</button></div>' +
      '<div class="chips" style="flex-wrap:wrap">' + SV_KINDS.map(function (k) { return '<button class="chip' + ((S.svK || '') === k ? ' on' : '') + '" data-svk="' + k + '">' + (k || '전체') + '</button>'; }).join('') + '</div>' +
      (S.svF ? svForm() : '<button class="big" id="svNew">✏ 해결 기록 쓰기</button>');
    var r = S.sv;
    if (r === 0 || r === undefined) return h + '<div class="empty">불러오는 중...</div>';
    if (!r || !r.ok) return h + '<div class="empty">' + esc((r && r.error) || '못 불러왔어요.') + '</div>';
    if (r.books && r.books.length) h += '<h3>📘 책 자료</h3>' + r.books.map(function (b) {
      return '<div class="card"><div class="t" style="font-size:16px">' + esc(b.code || '') + ' <span class="s">' + esc([b.maker, b.kind].filter(Boolean).join(' · ')) + '</span></div>' +
        (b.cause ? '<div class="m"><b>원인</b> ' + esc(b.cause) + '</div>' : '') + (b.action ? '<div class="m"><b>조치</b> ' + esc(b.action) + '</div>' : '') + '</div>';
    }).join('');
    if (!r.items.length) return h + '<div class="empty">' + (S.svQ ? '「' + esc(S.svQ) + '」 기록이 없어요.' : '아직 기록이 없어요.') + '</div>';
    h += '<p class="s">' + r.total + '건' + (r.total > r.items.length ? ' (최근 ' + r.items.length + '건)' : '') + '</p>';
    return h + r.items.map(function (x) {
      var mine = x.by === ls('ayt_name');
      return '<div class="card"><div class="row"><span><span class="tag">' + esc(x.kind) + '</span> <b>' + esc([x.code, x.mkind, x.model].filter(Boolean).join(' · ') || '기록') + '</b></span><span class="s">' + esc(x.date) + '</span></div>' +
        (x.symptom ? '<div class="m"><b>증상</b> ' + esc(x.symptom) + '</div>' : '') + '<div class="m"><b>해결</b> ' + esc(x.fix) + '</div>' +
        (x.parts ? '<div class="s">부품: ' + esc(x.parts) + '</div>' : '') +
        (x.photos && x.photos.length ? '<div class="s">' + x.photos.map(function (u, i) { return '<a target="_blank" rel="noopener" href="' + esc(u) + '">📷 사진 ' + (i + 1) + '</a>'; }).join(' · ') + '</div>' : '') +
        '<div class="row"><span class="s">' + esc(x.by) + (x.edited ? ' · 고침' : '') + '</span>' +
        (mine ? '<span><button class="b" data-sve="' + esc(x.tag) + '" style="min-height:36px">고치기</button> <button class="b" data-svd="' + esc(x.tag) + '" style="min-height:36px;color:#b91c1c">지우기</button></span>' : '') + '</div></div>';
    }).join('');
  }
  function svForm() {
    var f = S.svF;
    return '<div class="card" style="gap:8px"><b>' + (f.tag ? '해결 기록 고치기' : '해결 기록 쓰기') + '</b><div class="s">손님 이름 · 전화 · 금액은 적지 마세요 (블로그 글 자료로도 써요).</div>' +
      (f.tag ? '' : '<label class="s" for="svM">기종</label><select class="in" id="svM">' + ['', '트랙터', '콤바인', '이앙기', '관리기', '기타'].map(function (t) { return '<option' + (f.mkind === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>') +
      '<label class="s" for="svMo">모델</label><input class="in" id="svMo" value="' + esc(f.model || '') + '" placeholder="예: YH400">' +
      '<label class="s" for="svSy">증상</label><textarea class="in" id="svSy" style="min-height:70px;padding:10px">' + esc(f.symptom || '') + '</textarea>' +
      '<label class="s" for="svFx">해결 방법</label><textarea class="in" id="svFx" style="min-height:100px;padding:10px">' + esc(f.fix || '') + '</textarea>' +
      '<label class="s" for="svPa">쓴 부품</label><input class="in" id="svPa" value="' + esc(f.parts || '') + '">' +
      '<div class="s">' + (f.photos || []).map(function (u, i) { return '📷 ' + (i + 1); }).join(' ') + '</div>' +
      ((f.photos || []).length < 6 ? '<label class="b" style="min-height:44px">📷 사진 넣기<input type="file" accept="image/*" id="svPh" hidden></label>' : '') +
      '<div class="btns" style="grid-template-columns:1fr 1.4fr"><button class="b" id="svX">닫기</button><button class="b p" id="svOk">저장</button></div></div>';
  }
  function svBind(m) {
    if (S.tab !== 'solve') return;
    var g = $('svGo');
    if (g) { g.onclick = function () { S.svQ = $('svQ').value.trim(); svLoad(); }; $('svQ').onkeydown = function (e) { if (e.key === 'Enter') { S.svQ = $('svQ').value.trim(); svLoad(); } }; }
    Array.prototype.forEach.call(m.querySelectorAll('[data-svk]'), function (b) { b.onclick = function () { S.svK = b.getAttribute('data-svk'); svLoad(); }; });
    var nw = $('svNew'); if (nw) nw.onclick = function () { S.svF = { photos: [] }; draw(); };
    var keep = function () { var f = S.svF; if (!f) return; if ($('svM')) f.mkind = $('svM').value; f.model = $('svMo').value; f.symptom = $('svSy').value; f.fix = $('svFx').value; f.parts = $('svPa').value; };
    var x = $('svX'); if (x) x.onclick = function () { S.svF = null; draw(); };
    var ph = $('svPh'); if (ph) ph.onchange = function () {
      var file = ph.files && ph.files[0]; if (!file) return; keep(); toast('사진 올리는 중...');
      shrink(file).then(function (d) { return post({ a: 'sv_photo', img: d }); }).then(function (r) {
        if (r && r.ok) { S.svF.photos.push(r.url); toast('사진을 넣었어요.'); } else toast((r && r.error) || '사진을 못 올렸어요.');
        draw();
      });
    };
    var ok = $('svOk'); if (ok) ok.onclick = function () {
      keep(); var f = S.svF;
      if (String(f.fix || '').trim().length < 2) { toast('해결 방법을 적어 주세요.'); return; }
      ok.disabled = true;
      post({ a: 'sv_save', tag: f.tag || '', mkind: f.mkind || '', model: f.model, symptom: f.symptom, fix: f.fix, parts: f.parts, photos: f.photos }).then(function (r) {
        if (!r.ok) { ok.disabled = false; toast(r.error || '못 저장했어요.'); return; }
        toast('해결 기록에 남겼어요.'); S.svF = null; svLoad();
      });
    };
    Array.prototype.forEach.call(m.querySelectorAll('[data-sve]'), function (b) {
      b.onclick = function () { var t = b.getAttribute('data-sve'), it = S.sv.items.filter(function (y) { return y.tag === t; })[0]; S.svF = { tag: t, model: it.model, symptom: it.symptom, fix: it.fix, parts: it.parts, photos: it.photos || [] }; window.scrollTo(0, 0); draw(); };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-svd]'), function (b) {
      b.onclick = function () { if (!confirm('이 해결 기록을 지울까요?')) return; post({ a: 'sv_del', tag: b.getAttribute('data-svd') }).then(function (r) { toast(r.ok ? '지웠어요.' : (r.error || '')); svLoad(); }); };
    });
  }
  /* ───── 에러코드 ───── */
  function vErr() {
    var h = '<label class="s" for="eq">에러코드 · 증상 (예: E01, 시동, 유압)</label><div class="row"><input class="in" id="eq" value="' + esc(S.errQ) + '" autocomplete="off"><button class="b p" id="eGo" style="min-width:76px;min-height:52px">찾기</button></div>';
    if (S.errD) {
      var d = S.errD;
      if (!d.ok) return h + '<div class="empty">' + esc(d.error) + '</div>';
      var it = d.item;
      h += '<button class="b" id="eBack" style="min-height:40px">← 목록으로</button><div class="card"><div class="t">' + esc(it.code) + ' <span class="s">' + esc(it.maker + ' · ' + it.kind) + '</span></div>' +
        (it.cause ? '<div class="m"><b>원인</b> ' + esc(it.cause) + '</div>' : '') + (it.symptom ? '<div class="m"><b>증상</b> ' + esc(it.symptom) + '</div>' : '') + (it.action ? '<div class="m"><b>조치</b> ' + esc(it.action) + '</div>' : '') +
        '<div class="s">' + esc(it.book + (it.page ? ' · ' + it.page : '')) + '</div></div>';
      if (d.repairs && d.repairs.length) h += '<h3>우리 지난 수리</h3>' + d.repairs.slice(0, 5).map(function (x) { return '<div class="card"><div class="s">' + esc((x.date || '') + ' ' + (x.engineer || '')) + '</div><div class="m">' + esc(x.repair || x.text || '') + '</div></div>'; }).join('');
      return h;
    }
    var r = S.errR;
    if (!r) return h + '<p class="s">책(얀마 TTS · 대동 매뉴얼)과 우리 해결 기록에서 찾아요.</p>';
    if (r.busy) return h + '<div class="empty">찾는 중...</div>';
    if (!r.ok) return h + '<div class="empty">' + esc(r.error) + '</div>';
    if (!r.items.length) return h + '<div class="empty">못 찾았어요. 다른 글자로 찾아 보세요.</div>';
    return h + '<div class="list">' + r.items.map(function (it) { return '<button data-ec="' + it.id + '"><span>' + esc(it.code) + (it.memo ? ' 💡' + it.memo : '') + '<br><small>' + esc((it.cause || it.symptom || '').slice(0, 40)) + '</small></span><small>' + esc(it.maker) + ' ›</small></button>'; }).join('') + '</div>';
  }
  function errFind() {
    S.errQ = $('eq').value.trim(); if (S.errQ.length < 2) { toast('두 글자 이상 넣어 주세요.'); return; }
    S.errD = null; S.errR = { busy: true }; draw();
    post({ a: 'err', q: S.errQ }).then(function (r) { S.errR = r; if (S.tab === 'err') draw(); });
  }
  /* ───── 더보기 ───── */
  function vMore() {
    return '<div class="list">' +
      '<button id="pushOn"><span>🔔 알림 켜기 · 시험</span><small>' + esc(pushState()) + ' ›</small></button>' +
      (admin() ? '<button id="toErr"><span>⚠️ 에러코드</span><small>›</small></button>' : '') +
      '<button id="toSolve"><span>📒 해결 기록</span><small>찾기 · 쓰기 ›</small></button>' +
      '<a target="_blank" rel="noopener" href="' + OLD + '?go=quote"><span>견적 쓰기</span><small>통합앱 ›</small></a>' +
      '<button id="out"><span>로그아웃</span><small>이 폰에서 지우기 ›</small></button></div>' +
      (isIOS() && !standalone() ? '<div class="note">아이폰은 <b>공유 버튼 → 「홈 화면에 추가」</b> 한 뒤, 홈 화면의 「얀마기사」 아이콘으로 열어야 알림이 와요.</div>' : '') +
      '<p class="s">' + esc(ls('ayt_name')) + (admin() ? ' 님 (관리자)' : ' 기사님') + ' · 로그인 ' + new Date(Number(ls('ayt_at')) || Date.now()).toLocaleDateString('ko-KR') + '</p>';
  }

  /* ───── 알림 (Firebase) ───── */
  function pushState() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return isIOS() ? '홈 화면에 추가 필요' : '이 폰은 안 됨';
    if (Notification.permission === 'granted' && ls('ayt_push') && !(S.home && S.home.pushOk === false)) return '켜짐';   // 서버에 켜진 폰이 없으면 꺼짐 (2026-11-29)
    if (Notification.permission === 'denied') return '막힘 — 폰 설정에서 허용';
    return '꺼짐';
  }
  function pushNote() {
    if (pushState() === '켜짐') return '';
    return '<div class="note">🔔 <b>알림이 꺼져 있어요.</b> 수리 요청이 와도 폰이 안 울려요. <button class="b r" id="pushOn2" style="margin-top:8px;width:100%">알림 켜기</button>' +
      (isIOS() && !standalone() ? '<br>아이폰은 공유 버튼 → 「홈 화면에 추가」 → 홈 화면 아이콘으로 연 다음 눌러 주세요.' : '') + '</div>';
  }
  var MSG = null;
  function messaging() {
    if (MSG) return MSG;
    if (!firebase.apps.length) firebase.initializeApp(FB);
    MSG = firebase.messaging();
    MSG.onMessage(function (p) {   // 앱을 보고 있을 때 온 알림
      var n = (p && p.notification) || {};
      toast((n.title || '알림') + ' — ' + (n.body || ''));
      try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
      loadHome(); if (S.tab === 'appr') loadAppr();
    });
    return MSG;
  }
  function pushOn() {
    var g = S.gen;   // 그사이 로그인이 바뀌면 멈춤
    if (!('Notification' in window) || !('serviceWorker' in navigator)) { toast(isIOS() ? '아이폰은 홈 화면에 추가한 아이콘으로 열어야 해요.' : '이 폰에서는 알림을 켤 수 없어요.'); return; }
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { toast('알림이 막혀 있어요. 폰 설정 → 알림에서 허용해 주세요.'); return; }
      return navigator.serviceWorker.register('/tech/firebase-messaging-sw.js', { scope: '/tech/' }).then(function (reg) {
        return messaging().getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg });
      }).then(function (tok) {
        if (!tok) throw new Error('no token'); if (g !== S.gen) return;
        return post({ a: 'push_reg', token: tok, ua: navigator.userAgent }).then(function (r) {
          if (!r.ok) { toast(r.error || '등록을 못 했어요.'); return; }
          S.ptok = tok; ls('ayt_push', '1'); toast('알림을 켰어요. 시험 알림을 보낼게요.');
          draw();
          return post({ a: 'push_test' }).then(function (t) { if (!t.ok) toast(t.error || '시험 알림을 못 보냈어요.'); });
        });
      });
    }).catch(function () { toast('알림 켜기에 실패했어요. 다시 눌러 주세요.'); });
  }
  function pushRefresh() { var g = S.gen;   // 이미 허용된 폰은 켤 때마다 등록을 새로 (토큰이 바뀌는 경우 대비)
    if (!('Notification' in window) || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/tech/firebase-messaging-sw.js', { scope: '/tech/' }).then(function (reg) {
      return messaging().getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg });
    }).then(function (tok) {
      if (!tok) throw new Error('no token'); if (g !== S.gen) return;
      return post({ a: 'push_reg', token: tok, ua: navigator.userAgent }).then(function (r) { if (r.ok) { S.ptok = tok; ls('ayt_push', '1'); if (S.home) S.home.pushOk = true; } else ls('ayt_push', null); draw(); });
    }).catch(function () { ls('ayt_push', null); draw(); });   // 등록 실패 → 「알림 켜기」 안내가 다시 뜨게
  }

  /* ───── 버튼 연결 ───── */
  function bind() {
    var m = $('main');
    var sb = $('startBtn'); if (sb) sb.onclick = function () { S.start = !S.start; draw(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-kind]'), function (b) { b.onclick = function (e) { e.preventDefault(); var k = b.getAttribute('data-kind'); S.start = false; if (k === '출장') rpNewTrip(); else rpStart(k); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-rp]'), function (b) { b.onclick = function () { rpOpen(b.getAttribute('data-rp')); }; });
    rpBind(m);
    var p1 = $('pushOn'), p2 = $('pushOn2'); if (p1) p1.onclick = pushOn; if (p2) p2.onclick = pushOn;
    var o = $('out'); if (o) o.onclick = function () { if (!confirm('이 폰에서 로그아웃할까요?')) return; if (ls('ayt_name') !== '김기현') { logout(); return; }
      var g = S.gen; o.disabled = true; o.textContent = '로그아웃하는 중...';   // 출고 알림도 이 폰으로는 그만 (ShipNotice.gs) — 됐는지 보고 나감
      Promise.race([post({ a: 'ship_out' }), new Promise(function (y) { setTimeout(function () { y({ ok: false }); }, 12000); })]).then(function (r) {
        if (g !== S.gen) return; if (r.ok || r.error === '알 수 없는 요청' || confirm('출고 알림 해제를 확인하지 못했어요.\n그래도 로그아웃할까요?\n\n[취소]를 누르고 다시 시도하거나, 나중에 다른 폰의 「출고 대기」에서 끌 수 있어요.')) { logout(); return; }
        draw();
      });
    };
    var eg = $('eGo'); if (eg) { eg.onclick = errFind; $('eq').onkeydown = function (e) { if (e.key === 'Enter') errFind(); }; }
    var eb = $('eBack'); if (eb) eb.onclick = function () { S.errD = null; draw(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-ec]'), function (b) {
      b.onclick = function () { S.errD = { ok: false, error: '불러오는 중...' }; draw(); post({ a: 'errd', id: b.getAttribute('data-ec') }).then(function (r) { S.errD = r; draw(); }); };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-ph]'), function (b) { b.onclick = function () { phOpen(b.getAttribute('data-ph')); }; });
    var pin = $('phIn'); if (pin) pin.onchange = function () { phUpload(pin.files); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-phdel]'), function (b) {
      b.onclick = function () {
        if (!confirm('이 사진을 뺄까요? (손님 링크에서도 빠져요)')) return;
        var rk = S.phRk;
        post({ a: 'ph_del', rk: rk, id: b.getAttribute('data-phdel') }).then(function (r) {
          toast(r.ok ? '뺐어요.' : (r.error || '못 뺐어요.'));
          post({ a: 'ph_list', rk: rk }).then(function (x) { S.ph = x; loadHome(); });
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-open]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-open'); S.open[k] = !S.open[k]; draw(); }; });
    var cg = $('cGo'); if (cg) { cg.onclick = custFind; $('cq').onkeydown = function (e) { if (e.key === 'Enter') custFind(); }; }
    var cb = $('cBack'); if (cb) cb.onclick = function () { S.cd = null; S.ch = null; draw(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-cu]'), function (b) {
      b.onclick = function () {
        var it = S.cr.items[Number(b.getAttribute('data-cu'))]; S.cd = it; S.ch = null; draw(); window.scrollTo(0, 0);
        post({ a: 'custh', name: it.name, phone: it.phone }).then(function (r) { if (S.cd === it) { S.ch = r; draw(); } });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-sp]'), function (b) { b.onclick = function () { S.sp = b.getAttribute('data-sp'); S.sAll = null; draw(); loadAll(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-who]'), function (b) { b.onclick = function () { S.sWho = b.getAttribute('data-who'); S.sales = null; draw(); loadSales(); window.scrollTo(0, 0); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-sell]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-sell').split('|');
        if (!confirm(v[1] + ' 님을 판매 담당으로 정할까요?')) return;
        b.disabled = true;
        post({ a: 'seller_set', qid: v[0], name: v[1] }).then(function (r) { toast(r.ok ? '정했어요.' : (r.error || '못 정했어요.')); S.sAll = null; draw(); loadAll(); });
      };
    });
    var ag = $('apGo'); if (ag) ag.onclick = function () {
      $('apEr').textContent = ''; ag.disabled = true;
      post({ a: 'appr_unlock', pin: $('apPin').value }).then(function (r) {
        ag.disabled = false;
        if (!r.ok) { $('apEr').textContent = r.error || '비밀번호가 틀렸어요.'; return; }
        ls('ayt_ap', r.sess); loadAppr();
      });
    };
    Array.prototype.forEach.call(m.querySelectorAll('[data-apok]'), function (b) { b.onclick = function () { apDo(b.getAttribute('data-apok'), true); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-apno]'), function (b) { b.onclick = function () { apDo(b.getAttribute('data-apno'), false); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-shre]'), function (b) { b.onclick = function () { loadShip(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-sho]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-sho'); S.shOpen = S.shOpen === id ? null : id; draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-shon]'), function (b) { b.onclick = function () { shSet(b.getAttribute('data-shon')); }; });
    var L = S.bk || { items: [], hold: [] };   // 이 화면에 그려진 목록 — 누르는 사이 새 목록이 와도 그려진 줄로
    Array.prototype.forEach.call(m.querySelectorAll('[data-bkok]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-bkok').split('|'), o = bankCand(L, Number(v[0]), Number(v[1])), sess = ls('ayt_ap');
        var amt = o.x.amt;
        if (o.c.max && amt > o.c.max) {
          var p = prompt('입금 ' + won(amt) + '원이 이 손님 남은 돈 ' + won(o.c.max) + '원보다 많아요.\n이 손님에게 넣을 금액을 확인해 주세요. 나머지는 앱에 남지 않으니 꼭 따로 적어 두세요.', o.c.max);
          if (p === null) return; amt = Number(String(p).replace(/[^0-9]/g, '')) || 0; if (!amt) return;
        } else if (!confirm(won(amt) + '원 → ' + o.c.label + '\n입금 처리할까요?')) return;
        b.disabled = true; toast('처리하는 중...');
        post({ a: 'appr_bank_apply', sess: ls('ayt_ap'), rn: o.x.rn, bk: o.x.key, c: o.c, amt: amt, thanks: S.bkThanks !== false }).then(function (r) {
          if (bkStop(r, sess)) return;
          if (r.net || r.unsure) { toast('결과를 확인해 주세요'); alert('입금 결과를 받지 못했어요.\n같은 돈을 다시 넣지 말고, 맨 위 「저장 확인 필요」의 [결과 확인]으로 확인해 주세요.\n거기에 없으면 이 화면을 다시 열어 통장 입금과 최근 입금 처리를 확인해 주세요.'); }
          else toast(r.ok ? '입금 처리했어요. ' + (r.msg || '') + (r.sms ? ' · 감사 문자: ' + r.sms : '') : ('저장 안 됨: ' + (r.error || '')));
          S.bkF = null; loadBank();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bhck]'), function (b) {
      b.onclick = function () {
        var x = L.hold[Number(b.getAttribute('data-bhck'))], sess = ls('ayt_ap'), o; if (S.bkH && S.bkH.busy) return; o = S.bkH = { k: bkId(x), busy: true }; draw();
        post({ a: 'appr_bank_check', sess: ls('ayt_ap'), rn: x.rn, bk: x.key }).then(function (r) {
          if (bkStop(r, sess) || S.bkH !== o) return; o.busy = false;
          if (r.ok && !r.done && (!r.view || r.view.rn !== x.rn || (x.id && r.view.id !== x.id))) r = { ok: false, error: '그사이 목록이 바뀌었어요. 다시 확인해 주세요.' };
          if (!r.ok || r.done) { S.bkH = null; toast(r.ok ? r.msg : (r.error || '확인하지 못했어요.') + ' 돈을 다시 넣지 말고 [결과 확인]을 다시 눌러 주세요.'); draw(); loadBank(); return; }
          o.v = r.view; draw();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bhfix]'), function (b) {
      b.onclick = function () {
        var how = b.getAttribute('data-bhfix'), o = S.bkH, sess = ls('ayt_ap'); if (!o || o.busy || !o.v) return; o.busy = true; draw();
        post({ a: 'appr_bank_fix', sess: ls('ayt_ap'), rn: o.v.rn, bk: o.v.key, id: o.v.id, how: how }).then(function (r) {
          if (bkStop(r, sess) || S.bkH !== o) return; o.busy = false;
          if (r.ok) { S.bkH = null; toast(r.msg || '정리했어요.'); loadBank(); return; }
          o.err = (r.net ? '결과를 받지 못했어요.' : (r.error || '정리하지 못했어요.')) + ' 돈을 다시 넣지 말고, 닫은 뒤 [결과 확인]을 다시 눌러 주세요.'; toast(o.err); draw(); loadBank();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bhx]'), function (b) { b.onclick = function () { S.bkH = null; draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bhre]'), function (b) { b.onclick = function () { b.disabled = true; loadBank(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bkfind]'), function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-bkfind')), x = L.items[i], sess = ls('ayt_ap'), q = $('bkq' + i).value.trim();
        post({ a: 'appr_bank_find', sess: ls('ayt_ap'), rn: x.rn, bk: x.key, q: q }).then(function (r) {
          if (bkStop(r, sess)) return; if (!S.bk || !S.bk.items.some(function (y) { return bkId(y) === bkId(x); })) return;   // 그사이 없어진 줄
          if (!r.ok) { toast(r.error || '못 찾았어요.'); return; }
          if (!r.cands.length) { toast('「' + q + '」 미수가 없어요.'); return; }
          S.bkF = { k: bkId(x), cands: r.cands }; draw();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bkno]'), function (b) {
      b.onclick = function () {
        var x = L.items[Number(b.getAttribute('data-bkno'))], sess = ls('ayt_ap');
        var why = prompt('왜 무시할까요? (예: 개인 돈, 이미 처리함)', '미수 아님'); if (why === null) return;
        post({ a: 'appr_bank_ignore', sess: ls('ayt_ap'), rn: x.rn, bk: x.key, why: why }).then(function (r) { if (bkStop(r, sess)) return; toast(r.ok ? '무시했어요.' : (r.error || '')); loadBank(); });
      };
    });
    opBind(m);
    Array.prototype.forEach.call(m.querySelectorAll('[data-ack]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-ack').split('|'); b.disabled = true;
        post({ a: 'ack', row: v[0], rk: v[1] }).then(function (r) { toast(r.ok ? '확인했어요. 알림이 멈춰요.' : (r.error || '못 했어요.')); loadHome(); });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-rej]'), function (b) {
      b.onclick = function () {
        if (!confirm('거절할까요? 다른 기사님 · 사장님께 다시 알림이 가요.')) return;
        var v = b.getAttribute('data-rej').split('|'); b.disabled = true;
        post({ a: 'reject', row: v[0], rk: v[1] }).then(function (r) { toast(r.ok ? '거절했어요. 수리 요청으로 돌아갔어요.' : (r.error || '못 했어요.')); loadHome(); });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-phc]'), function (b) {
      b.onclick = function (e) {
        if (e) e.stopPropagation();
        var rk = b.getAttribute('data-phc');
        if (S.phcRk === rk) { S.phcRk = ''; draw(); return; }
        S.phcRk = rk; S.phc = null; draw();
        post({ a: 'phc_list', rk: rk }).then(function (r) { if (S.phcRk === rk) { S.phc = r; draw(); } });
      };
    });
    var dg = $('devGo'); if (dg) dg.onclick = function () { S.dev = 1; draw(); post({ a: 'appr_dev', sess: ls('ayt_ap') }).then(function (r) { if (r.needPin) { ls('ayt_ap', null); loadAppr(); return; } S.dev = r; draw(); }); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-devk]'), function (b) {
      b.onclick = function () {
        if (!confirm('이 기기 로그인을 끊을까요? 그 기기는 다시 문자 인증을 해야 해요.')) return;
        b.disabled = true;
        post({ a: 'appr_dev_kick', sess: ls('ayt_ap'), id: b.getAttribute('data-devk') }).then(function (r) { toast(r.ok ? '끊었어요.' : (r.error || '')); if (r.ok) S.dev = r; draw(); });
      };
    });
    var te = $('toErr'); if (te) te.onclick = function () { go('err'); };
    var ts = $('toSolve'); if (ts) ts.onclick = function () { go('solve'); };
    svBind(m); schBind(m); schLock();
    var sb2 = $('sBack'); if (sb2) sb2.onclick = function () { S.sWho = ''; draw(); };
    var sm = $('sMine'); if (sm) sm.onclick = function () { S.sWho = ls('ayt_name'); S.sales = null; draw(); loadSales(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-rk]'), function (b) { b.onclick = function () { S.rk = b.getAttribute('data-rk'); draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-mo]'), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-pick]'), function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        var v = b.getAttribute('data-pick').split('|'); b.disabled = true; b.textContent = '...';
        post({ a: 'pick', row: v[0], rk: v[1] }).then(function (r) {
          if (!r.ok) { toast(r.error || '못 맡았어요.'); } else { toast('맡았어요. 「내 일」에 들어갔어요.'); S.tab = 'mine'; $('hdT').textContent = '내 일'; }
          loadHome();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-unpick]'), function (b) {
      b.onclick = function () {
        if (!confirm('맡기를 취소하고 경리부로 돌려보낼까요?')) return;
        var v = b.getAttribute('data-unpick').split('|'); b.disabled = true;
        post({ a: 'unpick', row: v[0], rk: v[1] }).then(function (r) { toast(r.ok ? '취소했어요.' : (r.error || '못 했어요.')); loadHome(); });
      };
    });
  }

  function start() {
    if (!ls('ayt_key') || Date.now() - (Number(ls('ayt_at')) || 0) > DAYS30) { if (ls('ayt_key')) logout(); else showLogin(); return; }
    S.k = ls('ayt_key');
    if (!S.stg) { S.stg = true; window.addEventListener('storage', function (e) { if ((e.key === 'ayt_key' || e.key === null) && S.k !== ls('ayt_key')) reLogin(); else if (e.key === 'ayt_ap') { apWipe(); if (S.tab === 'appr') loadAppr(); } }); }   // 다른 창에서 승인 비밀번호가 바뀌면 들고 있던 손님 자료를 버림
    $('hdN').textContent = ls('ayt_name') + (admin() ? ' 님' : ' 기사님');
    $('hdM').hidden = false; $('hdM').onclick = function () { go('more'); };
    var t = (location.hash || '').replace('#', '');
    go(tabs().concat([MORE]).some(function (x) { return x.id === t; }) ? t : 'mine');
    loadApprCount();
    if (!S.hc) { S.hc = true; window.addEventListener('hashchange', function () { var h = (location.hash || '').replace('#', ''); if (h && ls('ayt_key')) go(h === 'appr' && !admin() ? 'mine' : h); }); }
    pushRefresh();
    if (!S.vis) { S.vis = true; document.addEventListener('visibilitychange', function () { if (!document.hidden && ls('ayt_key')) { loadHome(); loadApprCount(); if (S.tab === 'appr') loadAppr(); } }); }
  }
  start();
})();
