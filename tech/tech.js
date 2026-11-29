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
  var MORE = { id: 'more', label: '더보기', icon: '☰', title: '더보기' };   // 맨 위 ☰ 버튼으로
  var APPR = { id: 'appr', label: '승인함', icon: '✅', title: '승인함' };
  /* 2026-11-29 관리자(사장님)는 에러코드 자리에 승인함 — 에러코드는 ☰ 안으로 */
  function tabs() { return admin() ? TABS.map(function (t) { return t.id === 'err' ? APPR : t; }) : TABS; }
  var S = { tab: 'mine', home: null, busy: false, rk: '전체', start: false, sales: null, errQ: '', errR: null, errD: null, open: {},
    cq: '', cr: null, cd: null, ch: null, sp: 'month', sAll: null, sWho: '' };
  function admin() { return ls('ayt_role') === 'admin'; }

  function $(id) { return document.getElementById(id); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return ''; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(v) { return Math.round(Number(v) || 0).toLocaleString('ko-KR'); }
  function toast(t) { var e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(e._t); e._t = setTimeout(function () { e.style.display = 'none'; }, 3200); }
  function post(body) {
    body.app = 'tech'; if (!body.key && ls('ayt_key')) body.key = ls('ayt_key');
    return fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (r) {
      if (r && r.badKey) { logout(); }
      return r;
    }).catch(function () { return { ok: false, error: '연결이 안 됐어요. 신호를 확인하고 다시 해 주세요.' }; });
  }
  function logout() { ls('ayt_ap', null); ls('ayt_role', null); ls('ayt_key', null); ls('ayt_at', null); ls('ayt_name', null); showLogin(); }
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
    S.tab = t; var d = TABS.concat([MORE, APPR]).filter(function (x) { return x.id === t; })[0];
    if (t === 'sales' && !admin()) d = { title: '내 매출' };
    $('hdT').textContent = d.title; drawNav(); window.scrollTo(0, 0); draw();
    if ((t === 'mine' || t === 'req') && !S.busy) loadHome();
    if (t === 'sales') { if (admin() && !S.sWho) loadAll(); else loadSales(); }
    if (t === 'appr') loadAppr();
  }
  function draw() {
    var m = $('main');
    if (S.tab === 'mine') m.innerHTML = vMine();
    else if (S.tab === 'req') m.innerHTML = vReq();
    else if (S.tab === 'sales') m.innerHTML = (admin() && !S.sWho) ? vAll() : vSales();
    else if (S.tab === 'cust') m.innerHTML = vCust();
    else if (S.tab === 'err') m.innerHTML = vErr();
    else if (S.tab === 'appr') m.innerHTML = vAppr();
    else if (S.tab === 'rep') m.innerHTML = vRep();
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
  /* ───── 🔧 수리 입력 (TechRepair.gs) — 옛 화면 대신. 시트에 넣는 길은 옛 화면과 같음 ───── */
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
  function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function rpKey() { return 'ayt_dr_' + (S.rp && S.rp.rk ? S.rp.rk : 'new'); }
  function rpKeep() { try { if (S.rp && S.rp.mode !== 'start') ls(rpKey(), JSON.stringify(S.rp)); } catch (e) {} }
  function rpForget() { ls(rpKey(), null); }
  function rpPartsSum() { return (S.rp.parts || []).reduce(function (s, p) { return s + (Number(p.price) || 0) * (Number(p.qty) || 1); }, 0); }
  function rpGo() { S.tab = 'rep'; $('hdT').textContent = S.rp.mode === 'start' ? (S.rp.type + ' 수리 시작') : '🔧 수리 입력'; drawNav(); window.scrollTo(0, 0); draw(); }
  /* 「＋ 수리 시작」 → 출장 (새로) */
  function rpNewTrip() {
    var old = ls('ayt_dr_new'), d = null;
    try { d = old ? JSON.parse(old) : null; } catch (e) { d = null; }
    if (d && d.mode === 'new' && confirm('쓰던 출장 수리가 있어요 (' + (d.customer || '이름 없음') + '). 이어서 쓸까요?\n「취소」 를 누르면 새로 써요.')) S.rp = d;
    else S.rp = { mode: 'new', type: '출장', uid: uid(), customer: '', phone: '', region: '', machine: '', model: '', repair: '', tripFee: 0, payType: '유상', parts: [], hours: '', visit: false, noSign: false, sign: '' };
    rpGo();
  }
  /* 「＋ 수리 시작」 → 입고 · 중고 (새로 접수 · 내가 맡음) */
  function rpStart(type) {
    S.rp = { mode: 'start', type: type, uid: uid(), customer: '', phone: '', region: '', machine: '', model: '', memo: '' };
    rpGo();
  }
  /* 「내 일」 카드 「수리 입력」 */
  function rpOpen(rk) {
    S.rp = { mode: 'load', rk: rk }; rpGo();
    post({ a: 'tr_get', rk: rk }).then(function (r) {
      if (!r.ok) { toast(r.error || '못 불러왔어요.'); go('mine'); return; }
      var saved = null; try { saved = JSON.parse(ls('ayt_dr_' + rk) || 'null'); } catch (e) {}
      S.rp = { mode: 'card', rk: rk, type: r.type, state: r.state, customer: r.customer, phone: r.phone, region: r.region, machine: r.machine, model: r.model,
        repair: r.repair, tripFee: r.tripFee, payType: r.type === '중고' ? '중고' : (r.payType || '유상'), parts: parsePartsText(r.partsText), hours: '', noSign: false, sign: '', memo: r.memo };
      if (saved && saved.mode === 'card' && saved.rk === rk && confirm('이 폰에 저장 안 한 입력이 남아 있어요. 그걸로 이어서 쓸까요?')) { saved.sign = ''; S.rp = saved; }
      if (S.tab === 'rep') draw();
    });
  }
  function fld(id, label, v, extra) { return '<label class="s" for="' + id + '">' + label + '</label><input class="in" id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (extra || '') + '>'; }
  function vRep() {
    var p = S.rp;
    if (!p || p.mode === 'load') return '<div class="empty">불러오는 중...</div>';
    var h = '<button class="b" id="rpBack" style="min-height:40px">← 내 일로</button>';
    if (p.mode === 'start') {
      var used = p.type === '중고';
      return h + '<div class="card"><div class="t">' + esc(p.type) + ' 수리 시작 — 내가 맡아요</div>' +
        fld('rpCust', used ? '중고 기계 이름 · 모델 (예: YT357 2019)' : '손님 이름', p.customer, 'data-k="customer" autocomplete="off"') +
        (used ? '' : fld('rpPhone', '전화', p.phone, 'data-k="phone" inputmode="tel"') + fld('rpRegion', '지역', p.region, 'data-k="region"')) +
        fld('rpMach', '기종 (트랙터 · 이앙기 · 콤바인 …)', p.machine, 'data-k="machine"') + fld('rpModel', '모델', p.model, 'data-k="model"') +
        '<label class="s" for="rpMemo">' + (used ? '정비할 것' : '손님 요청 · 증상') + '</label><textarea class="in" id="rpMemo" data-k="memo" style="min-height:80px;padding:10px">' + esc(p.memo) + '</textarea>' +
        '<button class="big" id="rpStartGo">시작 (수리중으로)</button></div>';
    }
    var trip = p.type === '출장';
    h += '<div class="card">';
    if (p.mode === 'new') {
      h += '<div class="t">새 출장 수리 — 현장에서 바로</div>' +
        '<div class="row">' + fld('rpCust', '손님 이름', p.customer, 'data-k="customer" autocomplete="off"').replace('class="in"', 'class="in" style="flex:1"') + '</div>' +
        '<button class="b" id="rpFind" style="min-height:40px">📇 고객 찾기 (전화 · 지역 채우기)</button><div id="rpFound"></div>' +
        fld('rpPhone', '전화', p.phone, 'data-k="phone" inputmode="tel"') + fld('rpRegion', '지역', p.region, 'data-k="region"') +
        fld('rpMach', '기종', p.machine, 'data-k="machine"') + fld('rpModel', '모델', p.model, 'data-k="model"') +
        '<label class="row" style="justify-content:flex-start;gap:8px;font-size:15px"><input type="checkbox" id="rpVisit"' + (p.visit ? ' checked' : '') + ' style="width:22px;height:22px"> 손님이 공장에 몰고 와서 바로 고침 (방문수리)</label>';
    } else {
      h += '<div class="row"><span class="t"><span class="tag k-' + esc(p.type) + '">' + esc(p.type) + '</span> ' + esc(p.customer) + '</span><span class="s">' + esc(p.state) + '</span></div>' +
        '<div class="s">' + esc([p.machine, p.model, p.region].filter(Boolean).join(' · ')) + '</div>' + (p.memo ? '<div class="note">요청: ' + esc(p.memo) + '</div>' : '') +
        fld('rpModel', '모델 (고칠 게 있으면)', p.model, 'data-k="model"');
    }
    h += '</div><div class="card"><label class="s" for="rpRep">수리 내용</label><textarea class="in" id="rpRep" data-k="repair" style="min-height:110px;padding:10px" placeholder="예) 엔진오일 · 필터 교환, 유압 호스 교체">' + esc(p.repair) + '</textarea>' +
      '<div class="chips" style="flex-wrap:wrap">' + ['오일 교환', '필터 교환', '점검', '배선 수리', '용접'].map(function (w) { return '<button class="chip" data-word="' + w + '">+ ' + w + '</button>'; }).join('') + '</div></div>';
    h += '<div class="card"><div class="row"><label class="s" for="rpFee" style="flex:1">' + (trip ? '출장비 · 공임' : '공임') + ' (원)</label></div><input class="in" id="rpFee" inputmode="numeric" value="' + (Number(p.tripFee) || '') + '" placeholder="0">' +
      (p.type === '중고' ? '' : '<div class="chips">' + ['유상', '무상', '보증'].map(function (k) { return '<button class="chip' + (p.payType === k ? ' on' : '') + '" data-pay="' + k + '">' + k + '</button>'; }).join('') + '</div>') + '</div>';
    h += '<div class="card"><div class="t" style="font-size:16px">부품</div>' + (p.parts || []).map(function (x, i) {
      return '<div class="row" style="border-bottom:1px solid #eef0f2;padding:6px 0"><span style="flex:1;min-width:0"><b>' + esc(x.name) + '</b>' + (x.code ? ' <span class="s">' + esc(x.code) + '</span>' : '') + '<br><span class="s">' + won(x.price) + '원 × ' + x.qty + ' = ' + won(x.price * x.qty) + '</span></span>' +
        '<button class="b" data-pq="' + i + '|-1" style="min-width:40px;min-height:40px">−</button><button class="b" data-pq="' + i + '|1" style="min-width:40px;min-height:40px">＋</button><button class="b" data-pq="' + i + '|x" style="min-width:40px;min-height:40px;color:#b91c1c">✕</button></div>';
    }).join('') +
      '<div class="row" style="margin-top:8px"><input class="in" id="rpPq" placeholder="품번 · 부품 이름으로 찾기" autocomplete="off" style="flex:1"><button class="b p" id="rpPgo" style="min-width:64px;min-height:52px">찾기</button></div><div id="rpPres"></div>' +
      '<details style="margin-top:6px"><summary class="s">목록에 없으면 직접 넣기</summary><div class="row"><input class="in" id="rpPn" placeholder="부품 이름" style="flex:2"><input class="in" id="rpPp" inputmode="numeric" placeholder="가격" style="flex:1"><button class="b" id="rpPadd" style="min-width:56px;min-height:52px">추가</button></div></details>' +
      '<div class="row" style="margin-top:10px"><span class="s">부품 합계</span><b>' + won(rpPartsSum()) + '원</b></div></div>';
    var total = (Number(p.tripFee) || 0) + rpPartsSum();
    h += '<div class="card"><div class="row"><b style="font-size:17px">합계</b><b style="font-size:24px;color:#b91c1c">' + won(total) + '원</b></div>' +
      fld('rpHours', '기계 사용시간 (선택)', p.hours, 'data-k="hours" inputmode="numeric"') + '</div>';
    if (p.mode === 'card') h += '<button class="b" data-ph="' + esc(p.rk) + '" style="min-height:44px">📷 수리 사진</button>' + (S.phRk === p.rk ? vPhoto() : '');
    else h += '<p class="s">📷 사진은 저장한 뒤 「내 일」 카드에서 붙일 수 있어요.</p>';
    if (trip) {
      h += '<div class="card"><div class="row"><b>손님 서명</b><button class="b" id="rpSignClr" style="min-height:36px;min-width:64px">지우기</button></div>' +
        '<canvas id="rpSign" width="600" height="220" style="width:100%;height:160px;border:2px dashed #c9ccd1;border-radius:10px;background:#fff;touch-action:none"></canvas>' +
        '<label class="row" style="justify-content:flex-start;gap:8px;font-size:14px"><input type="checkbox" id="rpNoSign"' + (p.noSign ? ' checked' : '') + ' style="width:20px;height:20px"> 서명 없이 (손님이 안 계심)</label></div>';
    }
    h += (p.mode === 'card' ? '<button class="b" id="rpSave" style="min-height:52px">💾 임시저장</button>' : '') +
      '<button class="big" id="rpDone" style="margin-top:8px">✔ 수리 완료 · 저장</button>' +
      '<p class="s" style="text-align:center">' + (trip || (p.mode === 'new') ? '출장은 바로 완료돼요.' : '입고 · 중고는 경리부 확인 뒤 완료돼요.') + ' 손님 완료 문자는 경리부가 보내요.</p>';
    return h;
  }
  function rpBind(m) {
    if (S.tab !== 'rep' || !S.rp) return;
    var p = S.rp;
    var back = $('rpBack'); if (back) back.onclick = function () { rpKeep(); go('mine'); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-k]'), function (el) { el.oninput = function () { p[el.getAttribute('data-k')] = el.value; rpKeep(); }; });
    var fee = $('rpFee'); if (fee) { fee.oninput = function () { p.tripFee = Number(fee.value.replace(/[^0-9]/g, '')) || 0; rpKeep(); }; fee.onchange = function () { draw(); }; }
    var vis = $('rpVisit'); if (vis) vis.onchange = function () { p.visit = vis.checked; rpKeep(); };
    var ns = $('rpNoSign'); if (ns) ns.onchange = function () { p.noSign = ns.checked; rpKeep(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-pay]'), function (b) { b.onclick = function () { p.payType = b.getAttribute('data-pay'); rpKeep(); draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-word]'), function (b) { b.onclick = function () { var w = b.getAttribute('data-word'); p.repair = (p.repair ? p.repair.replace(/\s+$/, '') + ', ' : '') + w; rpKeep(); draw(); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-pq]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-pq').split('|'), i = Number(v[0]);
        if (v[1] === 'x') p.parts.splice(i, 1); else p.parts[i].qty = Math.max(1, (Number(p.parts[i].qty) || 1) + Number(v[1]));
        rpKeep(); draw();
      };
    });
    var pgo = $('rpPgo');
    if (pgo) {
      var find = function () {
        var q = $('rpPq').value.trim(); if (q.length < 2) { toast('두 글자 이상 넣어 주세요.'); return; }
        $('rpPres').innerHTML = '<div class="s">찾는 중...</div>';
        post({ a: 'parts', q: q }).then(function (r) {
          if (!r.ok || !r.matches.length) { $('rpPres').innerHTML = '<div class="s">' + esc(r.error || '못 찾았어요.') + '</div>'; return; }
          S.rpRes = r.matches;
          $('rpPres').innerHTML = '<div class="list">' + r.matches.slice(0, 12).map(function (x, i) {
            return '<button data-padd="' + i + '" style="min-height:52px"><span>' + esc(x.name) + '<br><small>' + esc([x.code, x.spec, x.stock != null ? '재고 ' + x.stock : ''].filter(Boolean).join(' · ')) + '</small></span><small>' + won(x.price) + '원 ＋</small></button>';
          }).join('') + '</div>';
          Array.prototype.forEach.call($('rpPres').querySelectorAll('[data-padd]'), function (b) {
            b.onclick = function () { var x = S.rpRes[Number(b.getAttribute('data-padd'))]; p.parts.push({ name: x.name, code: x.code || '', spec: x.spec || '', price: Number(x.price) || 0, qty: 1 }); rpKeep(); draw(); toast(x.name + ' 추가'); };
          });
        });
      };
      pgo.onclick = find; $('rpPq').onkeydown = function (e) { if (e.key === 'Enter') find(); };
    }
    var padd = $('rpPadd'); if (padd) padd.onclick = function () {
      var n = $('rpPn').value.trim(), pr = Number($('rpPp').value.replace(/[^0-9]/g, '')) || 0;
      if (!n) { toast('부품 이름을 넣어 주세요.'); return; }
      p.parts.push({ name: n, price: pr, qty: 1 }); rpKeep(); draw();
    };
    var rf = $('rpFind'); if (rf) rf.onclick = function () {
      var q = (p.customer || '').trim(); if (q.length < 2) { toast('손님 이름을 두 글자 이상 넣어 주세요.'); return; }
      $('rpFound').innerHTML = '<div class="s">찾는 중...</div>';
      post({ a: 'cust', q: q }).then(function (r) {
        if (!r.ok || !r.items.length) { $('rpFound').innerHTML = '<div class="s">못 찾았어요. 그대로 새 손님으로 적어 주세요.</div>'; return; }
        S.rpCu = r.items;
        $('rpFound').innerHTML = '<div class="list">' + r.items.slice(0, 8).map(function (c, i) { return '<button data-cpick="' + i + '"><span>' + esc(c.name) + '<br><small>' + esc([c.phone, c.region, c.lastMachine].filter(Boolean).join(' · ')) + '</small></span><small>고르기</small></button>'; }).join('') + '</div>';
        Array.prototype.forEach.call($('rpFound').querySelectorAll('[data-cpick]'), function (b) {
          b.onclick = function () { var c = S.rpCu[Number(b.getAttribute('data-cpick'))]; p.customer = c.name; p.phone = c.phone || ''; p.region = c.region || ''; if (!p.machine && c.lastMachine) p.machine = String(c.lastMachine).split(' ')[0]; rpKeep(); draw(); };
        });
      });
    };
    // 서명
    var cv = $('rpSign');
    if (cv) {
      var ctx = cv.getContext('2d'); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#111';
      if (p.sign) { var im = new Image(); im.onload = function () { ctx.drawImage(im, 0, 0); }; im.src = p.sign; }
      var drawing = false;
      var pt = function (e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
      cv.onpointerdown = function (e) { drawing = true; cv.setPointerCapture(e.pointerId); var q = pt(e); ctx.beginPath(); ctx.moveTo(q.x, q.y); };
      cv.onpointermove = function (e) { if (!drawing) return; var q = pt(e); ctx.lineTo(q.x, q.y); ctx.stroke(); };
      cv.onpointerup = cv.onpointercancel = function () { if (!drawing) return; drawing = false; p.sign = cv.toDataURL('image/png'); };
      $('rpSignClr').onclick = function () { ctx.clearRect(0, 0, cv.width, cv.height); p.sign = ''; };
    }
    var sg = $('rpStartGo'); if (sg) sg.onclick = function () {
      if (!(p.customer || '').trim()) { toast(p.type === '중고' ? '중고 기계 이름을 넣어 주세요.' : '손님 이름을 넣어 주세요.'); return; }
      sg.disabled = true; sg.textContent = '시작하는 중...';
      post({ a: 'tr_start', type: p.type, uid: p.uid, customer: p.customer, phone: p.phone, region: p.region, machine: p.machine, model: p.model, memo: p.memo }).then(function (r) {
        if (!r.ok) { sg.disabled = false; sg.textContent = '시작 (수리중으로)'; toast(r.error || '못 했어요.'); return; }
        toast('시작했어요. 「내 일」 에 들어갔어요.'); loadHome(); rpOpen(r.rk);
      });
    };
    var body = function () { return { rk: p.rk, uid: p.uid, customer: p.customer, phone: p.phone, region: p.region, machine: p.machine, model: p.model, repair: p.repair, tripFee: Number(p.tripFee) || 0, payType: p.payType, parts: p.parts, hours: p.hours, visit: p.visit, noSign: p.noSign, sign: p.sign }; };
    var sv = $('rpSave'); if (sv) sv.onclick = function () {
      sv.disabled = true; toast('저장하는 중...');
      var b = body(); b.a = 'tr_save';
      post(b).then(function (r) { sv.disabled = false; if (r.ok) { rpForget(); toast('임시저장했어요.' + (r.stockWarn ? ' ' + r.stockWarn : '')); } else toast('저장 실패: ' + (r.error || '') + ' — 이 폰에는 남아 있어요.'); });
    };
    var dn = $('rpDone'); if (dn) dn.onclick = function () {
      var trip = p.type === '출장';
      if (!(p.repair || '').trim()) { toast('수리 내용을 적어 주세요.'); return; }
      if (p.mode === 'new' && (!(p.customer || '').trim() || !(p.machine || '').trim())) { toast('손님 이름과 기종을 넣어 주세요.'); return; }
      if (trip && !p.sign && !p.noSign) { toast('손님 서명을 받아 주세요.'); return; }
      if (!confirm('합계 ' + won((Number(p.tripFee) || 0) + rpPartsSum()) + '원으로 수리 완료할까요?')) return;
      dn.disabled = true; dn.textContent = '저장하는 중...';
      var b = body(); b.a = p.mode === 'new' ? 'tr_new' : 'tr_done';
      post(b).then(function (r) {
        if (!r.ok) { dn.disabled = false; dn.textContent = '✔ 수리 완료 · 저장'; toast('저장 실패: ' + (r.error || '') + ' — 입력한 건 이 폰에 남아 있어요. 다시 눌러 주세요.'); rpKeep(); return; }
        rpForget();
        toast(r.finalized === false ? '저장했어요. 경리부 확인을 기다려요.' : '수리 완료로 저장했어요.' + (r.stockWarn ? ' ' + r.stockWarn : ''));
        S.rp = null; loadHome(); go('mine');
      });
    };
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
      '<button class="rqb" data-pick="' + esc(id) + '">' + (x.type === '입고' ? '맡기' : '갈게요') + '</button></div>';
    if (open) {
      h += '<div class="rq2">' + (x.repair ? '<div class="m">' + esc(x.repair) + '</div>' : '') + (x.memo ? '<div class="s">메모: ' + esc(x.memo) + '</div>' : '') +
        '<div class="btns" style="grid-template-columns:1fr 1fr">' + (x.phone ? '<a class="b" href="tel:' + esc(x.phone) + '">📞 전화</a>' : '<span></span>') +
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
  /* ───── 승인함 (사장님) — OwnerApp.gs. 승인 비밀번호 한 번 → 6시간 ───── */
  function loadApprCount() { if (!admin()) return; post({ a: 'appr_count' }).then(function (r) { if (r.ok) { S.apN = r.n; drawNav(); } }); }
  function loadAppr() {
    if (!ls('ayt_ap')) { S.ap = { needPin: true }; draw(); return; }
    S.ap = null; draw();
    post({ a: 'appr_list', sess: ls('ayt_ap') }).then(function (r) {
      if (r.needPin) { ls('ayt_ap', null); S.ap = { needPin: true }; }
      else { S.ap = r; if (r.ok) { S.apN = (r.wait || []).length + ((S.bk && S.bk.items) || []).length; drawNav(); } }
      if (S.tab === 'appr') draw();
    });
    loadBank();
  }
  /* 통장 입금 (BankIn.gs) — 농협 입금 문자 → 미수 후보 → [입금 처리] */
  function loadBank() {
    post({ a: 'appr_bank', sess: ls('ayt_ap') }).then(function (r) { if (r.ok) { S.bk = r; S.apN = r.items.length + ((S.ap && S.ap.wait) || []).length; drawNav(); if (S.tab === 'appr') draw(); } });
  }
  function vBank() {
    var r = S.bk; if (!r || !r.ok) return '';
    var h = '';
    if (r.items.length) h += '<h2>💰 통장 입금 (' + r.items.length + ')</h2>' + r.items.map(function (x, i) {
      var head = '<div class="row"><span class="t" style="font-size:18px">' + won(x.amt) + '원</span><span class="s">' + esc(String(x.when).slice(5, 16)) + '</span></div>' +
        '<div class="m"><b>' + esc(x.name || '(이름 없음)') + '</b> · ' + esc(x.acct) + ' 통장</div>';
      if (x.state === '모름') return '<div class="card">' + '<div class="note">문자 모양을 못 읽었어요</div><div class="s">' + esc(x.raw) + '</div><button class="b" data-bkno="' + i + '">무시</button></div>';
      var c = (S.bkF && S.bkF.i === i) ? S.bkF.cands : (x.cands || []);
      return '<div class="card">' + head +
        (c.length ? c.map(function (y, j) { return '<button class="b" style="justify-content:flex-start;text-align:left;padding:8px 12px;min-height:52px" data-bkok="' + i + '|' + j + '">✔ ' + esc(y.label) + '</button>'; }).join('') : '<div class="s">미수 후보가 없어요. 아래에서 손님 이름으로 찾아 주세요.</div>') +
        '<div class="row"><input class="in" id="bkq' + i + '" placeholder="다른 이름으로 찾기" style="min-height:44px;font-size:15px"><button class="b" data-bkfind="' + i + '" style="min-width:64px">찾기</button></div>' +
        '<button class="b" data-bkno="' + i + '" style="color:#5b616b;min-height:40px;font-size:14px">미수 아님 (무시)</button></div>';
    }).join('');
    if (r.done && r.done.length) h += '<h3>최근 입금 처리</h3><div class="mo"><div>' + r.done.map(function (x) { return '<div class="it"><span class="n">' + esc(x.state) + '</span>' + won(x.amt) + ' ' + esc(x.name) + '<br><span class="s">' + esc(x.done.slice(0, 60)) + '</span></div>'; }).join('') + '</div></div>';
    return h;
  }
  function bankCand(i, j) { var x = S.bk.items[i]; var c = (S.bkF && S.bkF.i === i) ? S.bkF.cands : x.cands; return { x: x, c: c[j] }; }
  function vAppr() {
    var r = S.ap;
    if (r && r.needPin) return '<div class="card"><div class="t">🔒 승인 비밀번호</div><p class="s" style="margin:0">돈 · 확정이 바뀌는 일이라 한 번 더 확인해요. 이 폰에서 6시간 유지돼요.</p>' +
      '<input class="in" id="apPin" type="password" inputmode="numeric" autocomplete="off" placeholder="승인 비밀번호"><button class="big" id="apGo">열기</button><div class="er" id="apEr"></div></div>';
    if (!r) return '<div class="empty">불러오는 중...</div>';
    if (!r.ok) return '<div class="empty">' + esc(r.error || '못 불러왔어요.') + '</div>';
    var h = vBank();
    if (!r.wait.length) h += '<div class="empty">승인 기다리는 일이 없어요. 👍</div>';
    else h += '<h2>승인 기다림 (' + r.wait.length + ')</h2>' + r.wait.map(function (x) {
      var pc = x.name === 'settle_apply';
      return '<div class="card"><div class="row"><span class="t" style="font-size:16px">' + esc(x.label) + '</span><span class="s">' + esc(x.id) + '</span></div>' +
        '<div class="s">' + esc(String(x.at).slice(5, 16)) + ' · ' + esc(x.agent) + '</div>' +
        '<div class="m" style="white-space:pre-wrap;background:#f6f7f9;border-radius:10px;padding:10px">' + esc(x.desc) + '</div>' +
        (pc ? '<a class="b" target="_blank" rel="noopener" href="' + API + '?app=agent&q=approve">정산서는 줄을 골라야 해요 — PC 승인 화면 열기</a>' :
          '<div class="btns" style="grid-template-columns:1fr 1.4fr"><button class="b" data-apno="' + esc(x.id) + '" style="color:#b91c1c">거절</button><button class="b p" data-apok="' + esc(x.id) + '">승인</button></div>') + '</div>';
    }).join('');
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
      '<a target="_blank" rel="noopener" href="' + OLD + '"><span>해결 기록 남기기</span><small>통합앱 ›</small></a>' +
      '<a target="_blank" rel="noopener" href="' + OLD + '?go=quote"><span>견적 쓰기</span><small>통합앱 ›</small></a>' +
      '<button id="out"><span>로그아웃</span><small>이 폰에서 지우기 ›</small></button></div>' +
      (isIOS() && !standalone() ? '<div class="note">아이폰은 <b>공유 버튼 → 「홈 화면에 추가」</b> 한 뒤, 홈 화면의 「얀마기사」 아이콘으로 열어야 알림이 와요.</div>' : '') +
      '<p class="s">' + esc(ls('ayt_name')) + (admin() ? ' 님 (관리자)' : ' 기사님') + ' · 로그인 ' + new Date(Number(ls('ayt_at')) || Date.now()).toLocaleDateString('ko-KR') + '</p>';
  }

  /* ───── 알림 (Firebase) ───── */
  function pushState() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return isIOS() ? '홈 화면에 추가 필요' : '이 폰은 안 됨';
    if (Notification.permission === 'granted' && ls('ayt_push')) return '켜짐';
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
      loadHome();
    });
    return MSG;
  }
  function pushOn() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) { toast(isIOS() ? '아이폰은 홈 화면에 추가한 아이콘으로 열어야 해요.' : '이 폰에서는 알림을 켤 수 없어요.'); return; }
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { toast('알림이 막혀 있어요. 폰 설정 → 알림에서 허용해 주세요.'); return; }
      return navigator.serviceWorker.register('/tech/firebase-messaging-sw.js', { scope: '/tech/' }).then(function (reg) {
        return messaging().getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg });
      }).then(function (tok) {
        if (!tok) throw new Error('no token');
        return post({ a: 'push_reg', token: tok, ua: navigator.userAgent }).then(function (r) {
          if (!r.ok) { toast(r.error || '등록을 못 했어요.'); return; }
          ls('ayt_push', '1'); toast('알림을 켰어요. 시험 알림을 보낼게요.');
          draw();
          return post({ a: 'push_test' }).then(function (t) { if (!t.ok) toast(t.error || '시험 알림을 못 보냈어요.'); });
        });
      });
    }).catch(function () { toast('알림 켜기에 실패했어요. 다시 눌러 주세요.'); });
  }
  function pushRefresh() {   // 이미 허용된 폰은 켤 때마다 등록을 새로 (토큰이 바뀌는 경우 대비)
    if (!('Notification' in window) || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/tech/firebase-messaging-sw.js', { scope: '/tech/' }).then(function (reg) {
      return messaging().getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg });
    }).then(function (tok) { if (tok) post({ a: 'push_reg', token: tok, ua: navigator.userAgent }).then(function (r) { if (r.ok) ls('ayt_push', '1'); }); }).catch(function () {});
  }

  /* ───── 버튼 연결 ───── */
  function bind() {
    var m = $('main');
    var sb = $('startBtn'); if (sb) sb.onclick = function () { S.start = !S.start; draw(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-kind]'), function (b) { b.onclick = function (e) { e.preventDefault(); var k = b.getAttribute('data-kind'); S.start = false; if (k === '출장') rpNewTrip(); else rpStart(k); }; });
    Array.prototype.forEach.call(m.querySelectorAll('[data-rp]'), function (b) { b.onclick = function () { rpOpen(b.getAttribute('data-rp')); }; });
    rpBind(m);
    var p1 = $('pushOn'), p2 = $('pushOn2'); if (p1) p1.onclick = pushOn; if (p2) p2.onclick = pushOn;
    var o = $('out'); if (o) o.onclick = function () { if (confirm('이 폰에서 로그아웃할까요?')) logout(); };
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
    Array.prototype.forEach.call(m.querySelectorAll('[data-bkok]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-bkok').split('|'), o = bankCand(Number(v[0]), Number(v[1]));
        var amt = o.x.amt;
        if (o.c.max && amt > o.c.max) {
          var p = prompt('입금 ' + won(amt) + '원이 이 손님 남은 돈 ' + won(o.c.max) + '원보다 많아요.\n이 손님에게 넣을 금액을 확인해 주세요 (나머지는 그대로 남아요).', o.c.max);
          if (p === null) return; amt = Number(String(p).replace(/[^0-9]/g, '')) || 0; if (!amt) return;
        } else if (!confirm(won(amt) + '원 → ' + o.c.label + '\n입금 처리할까요?')) return;
        b.disabled = true; toast('처리하는 중...');
        post({ a: 'appr_bank_apply', sess: ls('ayt_ap'), rn: o.x.rn, bk: o.x.key, c: o.c, amt: amt }).then(function (r) {
          toast(r.ok ? '입금 처리했어요. ' + (r.msg || '') : ('실패: ' + (r.error || ''))); S.bkF = null; loadBank();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bkfind]'), function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-bkfind')), x = S.bk.items[i], q = $('bkq' + i).value.trim();
        post({ a: 'appr_bank_find', sess: ls('ayt_ap'), rn: x.rn, bk: x.key, q: q }).then(function (r) {
          if (!r.ok) { toast(r.error || '못 찾았어요.'); return; }
          if (!r.cands.length) { toast('「' + q + '」 미수가 없어요.'); return; }
          S.bkF = { i: i, cands: r.cands }; draw();
        });
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-bkno]'), function (b) {
      b.onclick = function () {
        var x = S.bk.items[Number(b.getAttribute('data-bkno'))];
        var why = prompt('왜 무시할까요? (예: 개인 돈, 이미 처리함)', '미수 아님'); if (why === null) return;
        post({ a: 'appr_bank_ignore', sess: ls('ayt_ap'), rn: x.rn, bk: x.key, why: why }).then(function (r) { toast(r.ok ? '무시했어요.' : (r.error || '')); loadBank(); });
      };
    });
    var te = $('toErr'); if (te) te.onclick = function () { go('err'); };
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
