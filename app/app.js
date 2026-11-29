/* 안동얀마 고객앱 v1 (2026-11-29) — 시안 6-1(처음 열 때) · 6(고객앱) 그대로
   서버: CustApp.gs (POST {app:'cust', a, …})
   들어오는 길: ① 통화 후 문자 링크 ?t=… → 「○○님 맞으세요?」 ② 휴대폰 인증번호
   인증 → [필수] 동의 → 「시작하기」 누르는 순간 설치 창 → 내 기계 · 수리 이력 */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbzqba8hKPS6CQFwZhgsP9z9tAmQT9g5W6Actuaok_hBUyUeFrdknsGMENH8WPg4E_yY/exec';
  var TEL = '0548559090';
  var S = { step: 0, tab: 'mine', me: null, phone: '', link: null, via: '', known: false, name: '', agreeOpen: false };
  var q = new URLSearchParams(location.search);
  var T = q.get('t') || '';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; }
  }
  var tt;
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 3200); }
  function post(b) {
    b.app = 'cust'; if (!b.key && ls('ayc_key')) b.key = ls('ayc_key');
    return fetch(API, { method: 'POST', body: JSON.stringify(b) }).then(function (r) { return r.json(); }).then(function (r) {
      if (r && r.badKey) { ls('ayc_key', null); S.step = 1; draw(); }
      return r || { ok: false, error: '응답이 없어요.' };
    }).catch(function () { return { ok: false, error: '인터넷이 안 돼요. 잠시 뒤 다시 해 주세요.' }; });
  }

  /* ---------- 설치 (홈 화면에 추가) ---------- */
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua), android = /android/i.test(ua);
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (S.step === 9) draw(); });
  window.addEventListener('appinstalled', function () { deferred = null; ls('ayc_inst', '1'); toast('휴대폰 첫 화면에 「안동얀마」 가 생겼어요.'); if (S.step === 9) draw(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(function () {});
  // 카톡 · 네이버 등 앱 안 브라우저는 설치가 안 됨 → 안드로이드면 크롬으로 다시 열기
  if (android && !standalone && /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(ua)) {
    var u = location.host + location.pathname + location.search;
    location.href = 'intent://' + u + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent('https://' + u) + ';end';
  }
  function install() {   // 꼭 손가락으로 누른 그 순간에 불러야 창이 뜬다
    if (standalone || !deferred) return false;
    try { deferred.prompt(); deferred.userChoice.then(function (c) { if (c && c.outcome === 'accepted') ls('ayc_inst', '1'); }); } catch (e) {}
    deferred = null; return true;
  }
  function insBox() {
    if (standalone || ls('ayc_inst') === '1') return '';
    if (deferred) return '<div class="ins"><b>📲 휴대폰 첫 화면에 「안동얀마」 를 놓아 두세요</b><div class="s">다음부터 아이콘만 누르면 바로 열려요. 창이 뜨면 <b>「설치」</b>를 한 번 더 눌러 주세요.</div><button type="button" class="bt" id="insGo">설치하기</button></div>';
    if (ios) return '<div class="ins"><b>📲 휴대폰 첫 화면에 놓아 두세요 (아이폰)</b><div class="s">사파리 아래쪽 <b>공유 버튼(네모에 위 화살표)</b> → <b>「홈 화면에 추가」</b> → 오른쪽 위 <b>「추가」</b>.</div></div>';
    return '<div class="ins"><b>📲 휴대폰 첫 화면에 놓아 두세요</b><div class="s">오른쪽 위 <b>점 세 개(⋮)</b> → <b>「앱 설치」</b> 또는 <b>「홈 화면에 추가」</b>.</div></div>';
  }

  /* ---------- 처음 열 때 (시안 6-1) ---------- */
  function vLink() {
    var L = S.link;
    if (!L) return '<div class="st"><div class="empty">확인하는 중...</div></div>';
    return '<div class="st"><p class="h">' + (L.name ? esc(L.name) + '님 맞으세요?' : '이 번호 주인이 맞으세요?') + '</p>' +
      '<div class="m">안동얀마농기계에 남은 기록으로 바로 확인해 드려요.<br><b>' + esc(L.phone) + '</b></div>' +
      '<button type="button" class="bt" id="lkYes">네, 맞아요</button><button type="button" class="bt o" id="lkNo">아니요 · 다른 번호로 확인</button>' +
      '<div class="er" id="er"></div></div>';
  }
  function vPhone() {
    return '<div class="st"><p class="h">휴대폰 번호로<br>본인 확인을 해 주세요</p><div class="m">처음 한 번만 하시면 됩니다. 다음부터는 바로 열려요.</div>' +
      '<label class="l" for="ph">휴대폰 번호</label><input class="in" id="ph" inputmode="tel" autocomplete="tel" placeholder="010-1234-5678" value="' + esc(S.phone) + '">' +
      '<button type="button" class="bt" id="sendGo">인증번호 받기</button><div class="er" id="er"></div></div>';
  }
  function vCode() {
    return '<div class="st"><p class="h">문자로 온 인증번호<br>6자리를 넣어 주세요</p>' +
      '<label class="l" for="cd">인증번호</label><input class="in code" id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="6">' +
      '<div class="s">문자가 안 오면 <a href="#" id="reSend">다시 받기</a> · <a href="#" id="chPh">번호 바꾸기</a></div>' +
      '<button type="button" class="bt" id="codeGo">확인</button><div class="er" id="er"></div></div>';
  }
  function vJoin() {
    var h = '<div class="st">';
    if (S.known) h += '<p class="h">' + esc(S.name) + '님, 확인됐습니다.<br>기계 기록을 불러올게요</p>';
    else h += '<p class="h">반갑습니다.<br>세 가지만 알려 주세요</p>' +
      '<input class="in sm" id="jName" aria-label="이름" placeholder="이름" autocomplete="name">' +
      '<input class="in sm" id="jRegion" aria-label="사는 곳" placeholder="사는 곳 (예: 풍산읍)">' +
      '<input class="in sm" id="jMc" aria-label="쓰는 기계" placeholder="쓰는 기계 (예: 대동 트랙터 2015년)">';
    h += '<div class="ag"><label><input type="checkbox" id="agR"><span><b>[필수]</b> 개인정보 수집·이용 동의 <a href="#" id="agV">보기</a></span></label>' +
      (S.agreeOpen ? '<div class="pv">· 모으는 것: 휴대폰 번호, 이름, 사는 곳, 쓰는 기계<br>· 쓰는 곳: 본인 확인, 내 기계 · 수리 기록 보여 드리기, 수리 예약 · 상담 연락<br>· 보관: 앱을 그만 쓰시거나 지워 달라고 하실 때까지 (054-855-9090)<br>· 동의하지 않으시면 고객앱을 쓸 수 없어요. 전화 상담은 그대로 됩니다.</div>' : '') +
      '<label><input type="checkbox" id="agP"><span>[선택] 점검 시기·수리 소식 앱 알림 받기</span></label>' +
      '<label><input type="checkbox" id="agA"><span>[선택] 새 기계·혜택 소식(광고) 받기</span></label></div>' +
      '<button type="button" class="bt" id="joinGo">시작하기</button><div class="er" id="er"></div></div>';
    return h;
  }

  /* ---------- 고객앱 (시안 6) ---------- */
  var IC = {
    mine: '<rect x="3" y="11" width="11" height="6" rx="1"></rect><circle cx="7" cy="18" r="2.5"></circle><circle cx="18" cy="17.5" r="3"></circle><path d="M14 13h4l2 3"></path><path d="M6 11V7h5l2 4"></path>',
    err: '<path d="M12 3l9 16H3z"></path><path d="M12 10v4M12 17h.01"></path>',
    book: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"></path>',
    chat: '<path d="M4 5h16v11H9l-5 4V5z"></path><path d="M8 9h8M8 12h5"></path>',
    home: '<path d="M4 6h16M4 12h16M4 18h10"></path>'
  };
  var TABS = [
    { id: 'mine', label: '내 기계', title: '내 기계' },
    { id: 'err', label: '에러코드', title: '에러코드 확인' },
    { id: 'book', label: '수리 예약', title: '수리 예약' },
    { id: 'chat', label: '문의', title: '물어보기' },
    { id: 'home', label: '소식', title: '안동얀마 소식' }
  ];
  function drawNav() {
    var n = $('nav'); n.classList.remove('hide');
    n.innerHTML = TABS.map(function (t) {
      return '<button type="button" data-tab="' + t.id + '"' + (S.tab === t.id ? ' class="on" aria-current="page"' : '') + '><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[t.id] + '</svg><span>' + t.label + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(n.querySelectorAll('[data-tab]'), function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); window.scrollTo(0, 0); draw(); }; });
  }
  function vMine() {
    var me = S.me;
    if (!me) return '<div class="empty">불러오는 중...</div>';
    var h = insBox() + '<div class="slo">평생 써도 후회 없는 기계, 끝까지 책임지는 서비스</div>';
    var addB = S.mForm === 'add' ? mcForm('mine', null) : '<button type="button" class="bt o" id="mAdd" style="min-height:48px;font-size:15px">＋ 기계 추가</button>';
    if (!me.machines.length) return h + '<div class="card"><div class="mt">' + esc(me.name ? me.name + '님' : '') + ' 기계 기록이 아직 없어요</div><div class="s">안동얀마에서 사시거나 고치신 기계가 여기에 나와요. 쓰시는 기계를 넣어 두시면 수리 예약이 빨라요. 다른 번호로 맡기셨으면 054-855-9090 으로 알려 주시면 합쳐 드려요.</div></div>' + addB;
    me.machines.forEach(function (m) {
      var fid = m.row ? 'r' + m.row : '';
      h += '<div class="card"><div class="row"><div class="mt">' + esc(m.type) + (m.model ? ' ' + esc(m.model) : '') + '</div>' + (m.row ? '<button type="button" class="lnk" data-medit="' + fid + '">고치기</button>' : '') + '</div><div class="s">' + (m.year ? m.year + '년식 · ' : '') + '안동얀마농기계</div></div>' +
        (fid && S.mForm === fid ? mcForm('mine', m) : '');
      if (m.history.length) {
        h += '<div style="font-size:16px;font-weight:700;margin-top:4px">수리 이력</div>' + m.history.map(function (x) {
          return '<div class="hi"><span>' + esc(x.what) + (x.state ? '<span class="tag' + (x.state.indexOf('기사님') >= 0 ? ' ok' : '') + '">' + esc(x.state) + '</span>' : '') + '</span><span>' + esc(x.when.slice(2).replace(/-/g, '.')) + '</span></div>';
        }).join('');
      } else h += '<div class="s">수리 이력이 아직 없어요.</div>';
      if (m.type !== '기계 미지정') h += '<a class="card" href="/?go=trade" style="text-decoration:none;color:inherit"><div class="row" style="font-size:15px"><span>이 기계 지금 보상가는?</span><b style="color:#1d4ed8">확인 ›</b></div></a>';
    });
    return h + addB + '<div class="s" style="margin-top:10px;text-align:center">다른 번호로 맡긴 기록이 안 보이면 <a href="tel:' + TEL + '">054-855-9090</a> 으로 알려 주세요. 합쳐 드려요.</div>';
  }
  function vChat() {
    return '<div class="m">기계 · 수리 · 보조사업, 무엇이든 편하게 물어보세요.</div>' +
      '<a class="bt r" href="tel:' + TEL + '">054-855-9090 전화하기</a><a class="bt o" href="sms:' + TEL + '">문자로 물어보기</a>';
  }
  function vSoon(what) {
    return '<div class="card"><div class="mt">' + what + ' — 곧 열려요</div><div class="s">지금은 전화 주시면 바로 도와드려요.</div></div><a class="bt r" href="tel:' + TEL + '">054-855-9090 전화하기</a>';
  }

  /* ---------- v2: 내 기계 고치기 · 추가 / 에러코드 / 수리 예약 / 소식 ---------- */
  var MTYPES = ['트랙터', '콤바인', '이앙기', '관리기', '기타'];
  function mcForm(id, m) {   // 기계 고치기 · 추가 칸
    m = m || {};
    return '<div class="card" style="background:#f8f9fa;gap:10px"><b>' + (m.row ? '내 기계 고치기' : '기계 추가') + '</b>' +
      '<label class="l" for="mfT">종류</label><select class="in sm" id="mfT">' + MTYPES.map(function (t) { return '<option' + (m.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      '<label class="l" for="mfM">모델 (모르면 비워 두세요)</label><input class="in sm" id="mfM" value="' + esc(m.model || '') + '" placeholder="예: YT357">' +
      '<label class="l" for="mfY">연식</label><input class="in sm" id="mfY" inputmode="numeric" value="' + (m.year || '') + '" placeholder="예: 2018">' +
      '<div class="g2"><button type="button" class="bt o" id="mfX">닫기</button><button type="button" class="bt" id="mfOk" data-row="' + (m.row || '') + '" data-id="' + id + '">저장</button></div></div>';
  }
  function mcName(m) { return (m.type || '') + (m.model ? ' ' + m.model : '') + (m.year ? ' (' + m.year + '년)' : ''); }
  function vErr() {
    var e = S.err || (S.err = { brand: '얀마', q: '', r: null });
    var h = '<div style="display:flex;gap:8px">' + ['얀마', '대동'].map(function (b) {
      return '<button type="button" class="chipb' + (e.brand === b ? ' on' : '') + '" data-brand="' + b + '">' + b + '</button>';
    }).join('') + '</div><label class="l" for="ecQ">계기판에 뜬 코드를 넣어 주세요</label>' +
      '<div style="display:flex;gap:8px"><input class="in sm" id="ecQ" value="' + esc(e.q) + '" placeholder="예: E01" autocomplete="off" style="flex:1"><button type="button" class="bt" id="ecGo" style="width:80px;min-height:50px">찾기</button></div>';
    if (e.r === 0) return h + '<div class="empty">찾는 중...</div>';
    if (!e.r) return h + '<div class="s">코드는 계기판 화면에 뜬 글자 그대로 넣어 주세요.</div>';
    if (!e.r.ok || !e.r.items.length) return h + '<div class="card"><div class="mt">자료에 없는 코드예요</div><div class="s">기사님이 직접 봐 드릴게요.</div><button type="button" class="bt" data-ebook="-1">기사님 출장 예약</button></div>';
    return h + e.r.items.map(function (x, i) {
      return '<div class="card" style="gap:10px"><div style="font-size:18px;font-weight:700">' + esc(x.code) + (x.kind ? ' <span class="s">' + esc(x.kind) + '</span>' : '') + '</div>' +
        (x.cause ? '<div class="m">' + esc(x.cause) + '</div>' : '') + (x.symptom ? '<div class="s">' + esc(x.symptom) + '</div>' : '') +
        '<div class="s" style="border-top:1px solid #e3e5e8;padding-top:10px">고치는 방법은 기계마다 달라서 기사님이 직접 봐 드려요. 무리해서 만지지 마세요.</div>' +
        '<button type="button" class="bt" data-ebook="' + i + '">기사님 출장 예약</button></div>';
    }).join('') + (e.r.related && e.r.related.length ? '<div style="font-size:16px;font-weight:700;margin-top:4px">관련 글 · 영상</div>' + e.r.related.map(newsCard).join('') : '');
  }
  function vBook() {
    var b = S.book || (S.book = { mi: -1, sym: '', when: '빨리', date: '', photos: [], form: '' });
    if (b.done) return '<div class="card" style="gap:10px;border-color:#86efac;background:#ecfdf3"><div class="mt">예약이 들어갔어요 ✔</div><div class="m">기사님 전원에게 알림이 갔어요. 가장 빨리 갈 수 있는 기사님이 정해지면 연락드려요.</div>' +
      (b.done.photos ? '<div class="s">사진 ' + b.done.photos + '장도 같이 보냈어요.</div>' : '') + '</div><button type="button" class="bt o" id="bkNew">새로 예약하기</button><a class="bt r" href="tel:' + TEL + '">급하면 054-855-9090 전화</a>';
    var ms = (S.me && S.me.machines || []).filter(function (m) { return m.type !== '기계 미지정'; });
    var h = '<div class="card" style="background:#ecfdf3;border-color:#86efac;flex-direction:row;gap:10px"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#15803d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><div class="m" style="color:#14532d"><b>예약하시면 안동얀마 기사님 전원에게 바로 알림이 갑니다.</b><br>가장 빨리 갈 수 있는 기사님을 알려 드립니다.</div></div>';
    h += '<div class="l">어느 기계인가요?</div>';
    if (!ms.length && b.form !== 'add') h += '<div class="s">등록된 기계가 없어요. 아래 「기계 추가」로 넣어 주세요.</div>';
    h += ms.map(function (m, i) {
      var on = b.mi === i;
      return '<button type="button" class="mcb' + (on ? ' on' : '') + '" data-mi="' + i + '">' + (on ? '✔ ' : '') + esc(mcName(m)) + '</button>' +
        (on && b.form !== 'edit' ? '<a href="#" class="s" id="mcEdit" style="align-self:flex-start">정보가 달라요 · 고치기</a>' : '') + (on && b.form === 'edit' ? mcForm('book', m) : '');
    }).join('');
    h += b.form === 'add' ? mcForm('book', null) : '<button type="button" class="bt o" id="mcAdd" style="min-height:48px;font-size:15px">＋ 목록에 없어요 · 기계 추가</button>';
    h += '<label class="l" for="bkSym">어떤 증상인가요?</label><textarea class="in sm" id="bkSym" rows="3" style="padding:12px 14px;min-height:90px" placeholder="예: 시동이 안 걸려요, E01 에러가 자꾸 떠요">' + esc(b.sym) + '</textarea>' +
      '<div class="s">사진을 보내 주시면 기사님이 미리 보고 부품을 챙겨 갑니다 (최대 5장)</div>';
    if (b.photos.length < 5) h += '<div class="g2"><label class="bt o" style="min-height:52px;font-size:16px">📷 지금 찍기<input type="file" accept="image/*" capture="environment" id="bkCam" hidden></label><label class="bt o" style="min-height:52px;font-size:16px">🖼 앨범에서 고르기<input type="file" accept="image/*" multiple id="bkAlb" hidden></label></div>';
    if (b.photos.length) h += '<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">' + b.photos.map(function (p, i) {
      return '<div style="position:relative"><img src="' + p + '" alt="보낼 사진 ' + (i + 1) + '" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px"><button type="button" data-phx="' + i + '" aria-label="사진 빼기" style="position:absolute;top:0;right:0;width:28px;height:28px;border:0;border-radius:14px;background:rgba(0,0,0,.6);color:#fff">✕</button></div>';
    }).join('') + '</div>';
    h += '<div class="l">언제가 좋으세요?</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + ['빨리', '이번 주', '날짜'].map(function (w) {
      return '<button type="button" class="chipb' + (b.when === w ? ' on' : '') + '" data-when="' + w + '" style="border-radius:10px">' + (w === '날짜' ? '날짜 고르기' : w) + '</button>';
    }).join('') + '</div>' + (b.when === '날짜' ? '<input class="in sm" type="date" id="bkDate" value="' + esc(b.date) + '">' : '') +
      '<button type="button" class="bt" id="bkGo" style="margin-top:6px">출장 예약 신청</button><div class="er" id="er"></div>';
    return h;
  }
  function newsCard(x) {
      var yt = x.tag === '유튜브';
      return '<a class="card" href="' + esc(x.url) + '" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;gap:8px">' +
        '<div class="row"><span style="font-size:12px;font-weight:700;border-radius:6px;padding:3px 8px;background:' + (yt ? '#fee2e2;color:#991b1b' : '#ecfdf3;color:#14532d') + '">' + (yt ? '유튜브' : '블로그') + '</span><span class="s">' + esc(x.date) + '</span></div>' +
        (x.thumb ? '<img src="' + esc(x.thumb) + '" alt="" style="width:100%;border-radius:10px;aspect-ratio:16/9;object-fit:cover">' : '') +
        '<div style="font-size:16px;font-weight:700;line-height:1.45">' + esc(x.title) + '</div><div style="font-size:14px;color:#1d4ed8;font-weight:700">' + (yt ? '영상 보기' : '블로그에서 보기') + ' ›</div></a>';
  }
  function vNews() {
    var n = S.news, q = S.newsQ || '';
    var h = '<div style="display:flex;gap:8px"><input class="in sm" id="nwQ" type="search" value="' + esc(q) + '" placeholder="소식 검색 (예: YH400 · 시동 · 에러)" aria-label="소식 검색" style="flex:1"><button type="button" class="bt" id="nwGo" style="width:80px;min-height:50px">찾기</button></div>';
    if (!n) return h + '<div class="empty">' + (q ? '찾는 중...' : '불러오는 중...') + '</div>';
    if (!n.ok) return h + '<div class="card"><div class="mt">소식을 못 불러왔어요</div><div class="s">잠시 뒤 다시 열어 주세요.</div></div>';
    if (n.q) h += '<div class="row"><b>「' + esc(n.q) + '」 ' + n.items.length + '개</b><a href="#" id="nwAll" class="s">전체 소식</a></div>';
    else h += '<div style="font-size:18px;font-weight:700">안동얀마 소식</div>';
    if (!n.items.length) h += '<div class="card"><div class="mt">최근 글에서는 못 찾았어요</div><div class="s">아래에서 블로그 · 유튜브 전체를 찾아보세요.</div></div>';
    h += n.items.map(newsCard).join('');
    if (n.blogSearch) h += '<div class="g2"><a class="bt o" style="font-size:15px" target="_blank" rel="noopener" href="' + esc(n.blogSearch) + '">블로그 전체에서 찾기 ›</a><a class="bt o" style="font-size:15px" target="_blank" rel="noopener" href="' + esc(n.ytSearch) + '">유튜브에서 찾기 ›</a></div>';
    return h;
  }
  function shrink(file) {   // 긴 쪽 1024 · JPEG 0.75 (시골 신호에서도 올라가게)
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(); };
      img.src = url;
    });
  }
  function bind2() {
    var g, m = $('main');
    // 내 기계 고치기 · 추가 (내 기계 탭 · 예약 탭 같이)
    Array.prototype.forEach.call(m.querySelectorAll('[data-medit]'), function (b) { b.onclick = function () { S.mForm = b.getAttribute('data-medit'); draw(); }; });
    if ((g = $('mAdd'))) g.onclick = function () { S.mForm = 'add'; draw(); };
    if ((g = $('mfX'))) g.onclick = function () { S.mForm = ''; if (S.book) S.book.form = ''; draw(); };
    if ((g = $('mfOk'))) g.onclick = function () {
      var g = $('mfOk');
      var row = g.getAttribute('data-row'), body = { a: 'mc_save', row: row ? Number(row) : 0, type: $('mfT').value, model: $('mfM').value.trim(), year: $('mfY').value.trim() };
      g.disabled = true; g.textContent = '저장하는 중...';
      post(body).then(function (r) {
        if (!r.ok) { g.disabled = false; g.textContent = '저장'; toast(r.error); return; }
        S.me = r; S.mForm = '';
        if (S.book) {   // 예약 화면: 고친 · 추가한 기계를 골라 둠
          var ms = r.machines.filter(function (x) { return x.type !== '기계 미지정'; });
          var i = -1; ms.forEach(function (x, k) { if ((body.row && x.row === body.row) || (!body.row && x.type === body.type && x.model === body.model)) i = k; });
          S.book.mi = i >= 0 ? i : S.book.mi; S.book.form = '';
        }
        toast('저장했어요.'); draw();
      });
    };
    // 소식 검색
    if ((g = $('nwGo'))) {
      var nf = function () {
        if (S.nwBusy) return;
        S.newsQ = $('nwQ').value.trim(); S.news = null; draw();   // draw 가 불러옴
      };
      g.onclick = nf; $('nwQ').onkeydown = function (e) { if (e.key === 'Enter') nf(); };
    }
    if ((g = $('nwAll'))) g.onclick = function (e) { e.preventDefault(); S.newsQ = ''; S.news = null; draw(); };
    // 에러코드
    Array.prototype.forEach.call(m.querySelectorAll('[data-brand]'), function (b) { b.onclick = function () { S.err.brand = b.getAttribute('data-brand'); S.err.r = null; draw(); }; });
    if ((g = $('ecGo'))) {
      var find = function () {
        var q = $('ecQ').value.trim(); if (!q) { toast('코드를 넣어 주세요.'); return; }
        S.err.q = q; S.err.r = 0; draw();
        post({ a: 'err', brand: S.err.brand, q: q }).then(function (r) { S.err.r = r; if (S.tab === 'err') draw(); });
      };
      g.onclick = find; $('ecQ').onkeydown = function (e) { if (e.key === 'Enter') find(); };
    }
    Array.prototype.forEach.call(m.querySelectorAll('[data-ebook]'), function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-ebook')), x = i >= 0 ? S.err.r.items[i] : null;
        S.book = S.book && !S.book.done ? S.book : { mi: -1, sym: '', when: '빨리', date: '', photos: [], form: '' };
        S.book.sym = S.err.brand + ' ' + (x ? x.code + (x.cause ? ' (' + x.cause.slice(0, 40) + ')' : '') : S.err.q) + ' 에러가 떠요';
        S.tab = 'book'; window.scrollTo(0, 0); draw();
      };
    });
    // 수리 예약
    var bk = S.book;
    if (!bk || S.tab !== 'book') return;
    Array.prototype.forEach.call(m.querySelectorAll('[data-mi]'), function (b) { b.onclick = function () { var i = Number(b.getAttribute('data-mi')); bk.mi = bk.mi === i ? -1 : i; bk.form = ''; draw(); }; });
    if ((g = $('mcEdit'))) g.onclick = function (e) { e.preventDefault(); bk.form = 'edit'; draw(); };
    if ((g = $('mcAdd'))) g.onclick = function () { bk.form = 'add'; bk.mi = -1; draw(); };
    if ((g = $('bkSym'))) g.oninput = function () { bk.sym = this.value; };
    Array.prototype.forEach.call(m.querySelectorAll('[data-when]'), function (b) { b.onclick = function () { bk.when = b.getAttribute('data-when'); draw(); }; });
    if ((g = $('bkDate'))) g.onchange = function () { bk.date = this.value; };
    var addPh = function (inp) {
      var list = Array.prototype.slice.call(inp.files || []), left = 5 - bk.photos.length;
      if (list.length > left) { toast(left + '장만 더 넣을 수 있어요.'); list = list.slice(0, left); }
      var k = 0, nx = function () { if (k >= list.length) { draw(); return; } shrink(list[k]).then(function (d) { bk.photos.push(d); k++; nx(); }).catch(function () { k++; nx(); }); };
      nx();
    };
    if ((g = $('bkCam'))) g.onchange = function () { addPh(this); };
    if ((g = $('bkAlb'))) g.onchange = function () { addPh(this); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-phx]'), function (b) { b.onclick = function () { bk.photos.splice(Number(b.getAttribute('data-phx')), 1); draw(); }; });
    if ((g = $('bkNew'))) g.onclick = function () { S.book = null; draw(); };
    if ((g = $('bkGo'))) g.onclick = function () {
      var g = $('bkGo');
      var ms = (S.me && S.me.machines || []).filter(function (x) { return x.type !== '기계 미지정'; }), mc = ms[bk.mi];
      if (!mc) { err('어느 기계인지 골라 주세요. 없으면 「기계 추가」.'); return; }
      if (!bk.sym.trim()) { err('어떤 증상인지 적어 주세요.'); return; }
      if (bk.when === '날짜' && !bk.date) { err('날짜를 골라 주세요.'); return; }
      g.disabled = true; g.textContent = bk.photos.length ? '사진 보내는 중...' : '신청하는 중...';
      post({ a: 'book', type: mc.type, model: mc.model, symptom: bk.sym.trim(), when: bk.when, date: bk.date, photos: bk.photos }).then(function (r) {
        if (!r.ok) { g.disabled = false; g.textContent = '출장 예약 신청'; err(r.error); return; }
        bk.done = r; window.scrollTo(0, 0); draw();
        post({ a: 'me' }).then(function (x) { if (x.ok) S.me = x; });
      });
    };
  }

  /* ---------- 그리기 ---------- */
  function draw() {
    var m = $('main');
    var t = TABS.filter(function (x) { return x.id === S.tab; })[0];
    if (S.step === 9) {
      $('hdT').textContent = t.title; drawNav(); m.style.padding = '';
      if (S.tab === 'home' && !S.news && !S.nwBusy) { S.nwBusy = 1; post(S.newsQ ? { a: 'news_find', q: S.newsQ } : { a: 'news' }).then(function (r) { S.nwBusy = 0; S.news = r; if (S.tab === 'home') draw(); }); }
      m.innerHTML = S.tab === 'mine' ? vMine() : S.tab === 'chat' ? vChat() : S.tab === 'err' ? vErr() : S.tab === 'book' ? vBook() : vNews();
    } else {
      $('hdT').textContent = '안동얀마농기계'; $('nav').classList.add('hide'); m.style.padding = '0';
      $('hdR').textContent = S.step === 0 ? '' : (S.step === 3 ? '3 / 3' : S.step === 2 ? '2 / 3' : '1 / 3');
      m.innerHTML = S.step === 0 ? vLink() : S.step === 1 ? vPhone() : S.step === 2 ? vCode() : vJoin();
    }
    if (S.step === 9) $('hdR').textContent = '054-855-9090';
    bind(); bind2();
  }
  function err(msg) { var e = $('er'); if (e) e.textContent = msg || ''; }
  function busy(b, on, label) { if (!b) return; b.disabled = on; if (label) b.textContent = label; }
  function afterKey(r, via) {
    ls('ayc_key', r.key); ls('ayc_exp', r.exp || ''); S.via = via; S.known = !!r.known; S.name = r.name || '';
    if (T) history.replaceState(null, '', '/app/');   // 링크 표는 다시 안 씀
    // 이미 가입한 손님(다른 폰 · 다시 설치)이면 바로 내 기계
    post({ a: 'me' }).then(function (m) { if (m.ok && m.joined) { S.me = m; S.step = 9; } else S.step = 3; draw(); });
  }
  function bind() {
    var g;
    if ((g = $('lkYes'))) g.onclick = function () {
      var g = $('lkYes');
      busy(g, true, '확인하는 중...');
      post({ a: 'link_ok', t: T }).then(function (r) { if (!r.ok) { T = ''; S.step = 1; draw(); toast(r.error); return; } afterKey(r, 'link'); });
    };
    if ((g = $('lkNo'))) g.onclick = function () { T = ''; S.step = 1; draw(); };
    if ((g = $('sendGo'))) {
      var send = function () {
        var g = $('sendGo');
        var p = $('ph').value.replace(/[^0-9]/g, '');
        if (!/^01[016789]\d{7,8}$/.test(p)) { err('휴대폰 번호를 다시 확인해 주세요.'); return; }
        S.phone = $('ph').value; busy(g, true, '보내는 중...');
        post({ a: 'send', phone: p }).then(function (r) { busy(g, false, '인증번호 받기'); if (!r.ok) { err(r.error); return; } S.step = 2; draw(); toast('인증번호를 보냈어요.'); });
      };
      g.onclick = send; $('ph').onkeydown = function (e) { if (e.key === 'Enter') send(); };
    }
    if ((g = $('codeGo'))) {
      var cd = $('cd'), check = function () {
        var g = $('codeGo');
        var c = cd.value.replace(/[^0-9]/g, '');
        if (c.length !== 6) { err('인증번호 6자리를 넣어 주세요.'); return; }
        busy(g, true, '확인하는 중...');
        post({ a: 'verify', phone: S.phone.replace(/[^0-9]/g, ''), code: c }).then(function (r) { if (!r.ok) { busy(g, false, '확인'); err(r.error); return; } afterKey(r, 'code'); });
      };
      g.onclick = check; cd.oninput = function () { if (cd.value.replace(/[^0-9]/g, '').length === 6) check(); };
      setTimeout(function () { try { cd.focus(); } catch (e) {} }, 50);
      $('reSend').onclick = function (e) { e.preventDefault(); post({ a: 'send', phone: S.phone.replace(/[^0-9]/g, '') }).then(function (r) { toast(r.ok ? '다시 보냈어요.' : r.error); }); };
      $('chPh').onclick = function (e) { e.preventDefault(); S.step = 1; draw(); };
    }
    if ((g = $('agV'))) g.onclick = function (e) {
      e.preventDefault();
      var keep = { r: $('agR').checked, p: $('agP').checked, a: $('agA').checked, n: $('jName') && $('jName').value, g: $('jRegion') && $('jRegion').value, m: $('jMc') && $('jMc').value };
      S.agreeOpen = !S.agreeOpen; draw();
      $('agR').checked = keep.r; $('agP').checked = keep.p; $('agA').checked = keep.a;
      if ($('jName')) { $('jName').value = keep.n || ''; $('jRegion').value = keep.g || ''; $('jMc').value = keep.m || ''; }
    };
    if ((g = $('joinGo'))) g.onclick = function () {
      var g = $('joinGo');
      if (!$('agR').checked) { err('[필수] 개인정보 수집·이용에 동의해 주세요.'); return; }
      var b = { a: 'start', agree: true, push: $('agP').checked, ad: $('agA').checked, via: S.via };
      if (!S.known) {
        b.name = $('jName').value.trim(); b.region = $('jRegion').value.trim(); b.machine = $('jMc').value.trim();
        if (!b.name) { err('이름을 넣어 주세요.'); return; }
      }
      install();   // 누른 그 순간 설치 창 (안드로이드 크롬)
      busy(g, true, '시작하는 중...');
      post(b).then(function (r) { if (!r.ok) { busy(g, false, '시작하기'); err(r.error); return; } S.me = r; S.step = 9; S.tab = 'mine'; draw(); });
    };
    if ((g = $('insGo'))) g.onclick = function () { install(); draw(); };
  }

  /* ---------- 시작 ---------- */
  if (ls('ayc_key')) {
    S.step = 9; draw();
    post({ a: 'me' }).then(function (r) { if (!r.ok) { if (!r.badKey) toast(r.error); return; } S.me = r; if (!r.joined) { S.known = r.known; S.name = r.name; S.step = 3; } draw(); });
  } else if (T) {
    S.step = 0; draw();
    post({ a: 'link', t: T }).then(function (r) { if (!r.ok) { T = ''; S.step = 1; draw(); toast(r.error); return; } S.link = r; draw(); });
  } else { S.step = 1; draw(); }
})();
