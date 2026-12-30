/* =========================================================
   龍洞報名元件（測試版）longdongBookingTest.js
   - 讀 Apps Script 場次 → 場次卡
   - 彈出式三步驟報名（欄位對齊 Fillout 龍洞範本表單）
   - 回頭客 Email 驗證碼帶入資料
   - ?pay=報名編號 → 回報付款
   設定在頁面上的 window.TPF_BOOKING
   ========================================================= */
(function () {
  'use strict';
  var CFG = Object.assign({
    API_URL: '',
    ACTIVITY: '龍洞新手攀岩體驗',
    LINE_ID: '@254yakyj',
    LINE_URL: 'https://lin.ee/D1jlWHsF',
    REFUND_ANCHOR: '#ldTabs',
    LANG: 'zh',
    DURATION: '約 5–6 小時',
    HERO_NOTE: null, // 沒給就依 BASE_PRICE 產生（龍洞預設文案只在沒有 BASE_PRICE 時使用）
    BASE_PRICE: null, // 該活動原價：底部固定列在場次載入前／沒有可報名場次時顯示
    CODE: '', // 活動代碼（例：DPY）；有給就用代碼取場次，不只靠中文名稱
    HIDE_PRICE: false, // true＝頁面不顯示任何價格（場次卡片、底部列、接駁加價）
    ALL_NOT_YET: false, // true＝這頁所有站內場次都顯示「報名尚未開始」（官網先上線、還沒接正式後端時用）
    NO_CLIMBING_GEAR: false, // true＝健行等不需要攀岩裝備的活動：不顯示「裝備」區塊、不檢查鞋號／身高／體重，送出時一律留空
    NO_HEALTH_INFO: false, // true＝社群日等不收集健康與飲食資訊的活動：不顯示這 4 欄、不檢查、送出時留空（名稱或代碼是社群日、免費場次也會自動排除）
    COUNT_NOTE: '', // 人數選擇旁的提示小字；有填就取代「超過 5 位詢問包團」那句
    MEET: null // 單一集合點的活動：{ time: '09:00', place: '大砲岩場路邊停車集合點', note: '…' }；null = 龍洞（龍洞集合／南港接駁）
  }, window.TPF_BOOKING || {});
  if (CFG.HERO_NOTE == null) CFG.HERO_NOTE = CFG.BASE_PRICE ? '原價 NT$' + Number(CFG.BASE_PRICE).toLocaleString('en-US') + '／人' : '原價 NT$5,000／人・早鳥與多人同行自動優惠';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var FROM_PRE = '', FROM_POST = ' 起'; // 「NT$x 起」
  var nt = function (n) { return 'NT$' + Number(n || 0).toLocaleString('en-US'); };
  var WD = ['日', '一', '二', '三', '四', '五', '六'];
  var params = new URLSearchParams(window.TPF_PARAMS || location.search);
  var LATE = params.get('late') || '';

  /* 2027 早鳥優惠碼：頁面有設 EARLY_PROMO_PRICE、且在 2026/12/31 23:59（台北）前才顯示。2027 年 1 月可整段移除 */
  var EARLY_CODE = 'EARLY1231';
  function earlyPromoOn() {
    return !!CFG.EARLY_PROMO_PRICE && Date.now() <= Date.parse('2026-12-31T23:59:59+08:00');
  }
  function earlyPromoFor(s) { return earlyPromoOn() && !!s && s.basePrice > CFG.EARLY_PROMO_PRICE; } // 免費或原價不高於優惠價的場次不顯示
  function earlyTip(s) {
    return !earlyPromoFor(s) ? '' : '<div id="tpfEarlyTip" style="background:#fff4e5;color:#7a3a00;border-left:4px solid #e0761f;border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:14px;line-height:1.6">' +
      '<b>12/31 前限定｜2027 早鳥最低價</b>　在最後一步「優惠碼」輸入 <b>' + EARLY_CODE + '</b>，每人只要 <b>' + nt(CFG.EARLY_PROMO_PRICE) + '</b>（不與其他優惠併用）。' + '</div>';
  }
  function earlyBtn(s) {
    return !earlyPromoFor(s) ? '' : '<button class="tpfBtn ghost" type="button" id="tpfEarlyUse" style="margin-top:10px;border-color:#e0761f;color:#b3390c' + (F.code === EARLY_CODE ? ';display:none' : '') + '">' +
      '使用 ' + EARLY_CODE + '（每人 ' + nt(CFG.EARLY_PROMO_PRICE) + '）' + '</button>';
  }
  function syncEarlyBtn() { var b = $('#tpfEarlyUse'); if (b) b.style.display = F.code === EARLY_CODE ? 'none' : ''; } // 已套用就隱藏
  var PAY_ID = params.get('pay') || '';

  /* 頁內錨點捲動：Apps Script 頁面在 iframe 裡、又有 <base target="_top">，#錨點會跳成空白頁或沒反應。
     攔下點擊、找出真正在捲動的元素再捲過去（官網頁面沒有 TPF_PARAMS，不攔截，沿用頁面原本的錨點處理）。 */
  function scrollBox(el) {
    for (var n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      var oy = getComputedStyle(n).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 2) return n;
    }
    return null;
  }
  function tpfScrollTo(el, offset) {
    if (offset == null) offset = (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) + 12; // 頁面有固定導覽列時，沿用它設定的 scroll-margin-top
    var box = scrollBox(el);
    if (box) { box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - offset; return; }
    var y = el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0) - offset;
    try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
    [700, 1500].forEach(function (ms) { // 平滑捲動沒作用、或捲動途中版面高度改變（圖片、展開區塊）時，再校正
      setTimeout(function () {
        var d = el.getBoundingClientRect().top - offset;
        if (Math.abs(d) <= 40) return;
        var ny = (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0) + d;
        window.scrollTo(0, ny);
        var se = document.scrollingElement || document.documentElement; if (Math.abs(el.getBoundingClientRect().top - offset) > 40) { se.scrollTop = ny; document.body.scrollTop = ny; }
      }, ms);
    });
  }
  window.tpfScrollTo = tpfScrollTo;
  if (window.TPF_PARAMS) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-tpf-refund') || a.hasAttribute('data-tpf-noscroll')) return;
      var id = a.getAttribute('href').slice(1), t = id && document.getElementById(id);
      if (!t) return;
      e.preventDefault();
      if (t.tagName === 'DETAILS') t.open = true;
      tpfScrollTo(t);
    }, true);
  }

  var CC = ['+886', '+852', '+853', '+86', '+81', '+82', '+65', '+60', '+66', '+63', '+84', '+62', '+1', '+44', '+61', '+64', '+49', '+33', '其他'];
  var SHOES = ['22 (EU34 / US5)', '22.5 (EU35 / US5.5)', '23 (EU36 / US6)', '23.5 (EU37 / US6.5)', '24 (EU38 / US7)', '24.5 (EU39 / US7.5)', '25 (EU40 / US8)', '25.5 (EU41 / US8.5)', '26 (EU42 / US9)', '26.5 (EU43 / US9.5)', '27 (EU44 / US10)', '27.5 (EU45 / US10.5)', '28 (EU46 / US11)'];
  var ID_TYPES = [
    ['TW', '中華民國（台灣）國民身分證（台灣公民適用）'],
    ['ARC', '外僑居留證／外僑永久居留證（ARC / APRC）'],
    ['NONE', '無（外籍旅客，使用護照）']
  ];

  var api = {
    get: function (q, retried) {
      var u = new URL(CFG.API_URL);
      Object.keys(q).forEach(function (k) { u.searchParams.set(k, q[k]); });
      // 查價最多等 10 秒：Google 偶爾會卡住，逾時就中斷並走下面的自動重試；其他動作不設限
      var ac = q.action === 'quote' && window.AbortController ? new AbortController() : null;
      var tm = ac && setTimeout(function () { ac.abort(); }, 10000);
      return fetch(u, ac ? { signal: ac.signal } : {}).then(function (r) { return r.json(); }).then(function (r) { clearTimeout(tm); return r; }, function (e) { clearTimeout(tm); throw e; }).catch(function (err) {
        if (retried) throw err; // Apps Script 偶爾回應失敗：1.5 秒後自動重試一次
        return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return api.get(q, true); });
      });
    },
    post: function (body) {
      // 以 text/plain 送出，避免 CORS 預檢（Apps Script 不支援 OPTIONS）
      return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); });
    }
  };

  /* ---------------- 場次卡 ---------------- */
  var SESSIONS = [], REFUND_HTML = '', qSeq = 0;
  // 包團價：龍洞模式預設 NT$20,000；頁面可用 TPF_BOOKING.PRIVATE_PRICE 覆寫（0＝不顯示）
  var SHOE = CFG.SHOE || '攀岩鞋'; // 鞋子名稱：溪降活動用「溯溪鞋」
  var PRIVATE_PRICE = CFG.PRIVATE_PRICE != null ? Number(CFG.PRIVATE_PRICE) : (CFG.MEET ? 0 : 20000);
  function dp(s) {
    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)));
    return { md: (+s.slice(5, 7)) + '/' + (+s.slice(8)), wd: '週' + WD[d.getUTCDay()], wd1: WD[d.getUTCDay()], yr: s.slice(0, 4) };
  }
  function md(s) { return (+s.slice(5, 7)) + '/' + (+s.slice(8)); }
  function multi(s) { return s.endDate && s.endDate !== s.date; } // 多天活動
  function rangeMd(s) { // 12/18–19、11/30–12/1
    if (!multi(s)) return dp(s.date).md;
    return dp(s.date).md + '–' + (s.endDate.slice(5, 7) === s.date.slice(5, 7) ? (+s.endDate.slice(8)) : md(s.endDate));
  }
  function lineBtn(text) { return '<a class="tpfBtn ghost" href="' + esc(CFG.LINE_URL) + '" target="_blank" rel="noopener">' + text + '</a>'; }

  function meetLine(s, withFee) {
    if (CFG.HIDE_PRICE) withFee = false;
    if (CFG.MEET) {
      var a = s.meetDirect || ((s.meetTime || CFG.MEET.time || '') + ' ' + (s.meetPlace || CFG.MEET.place || '')).trim();
      if (hasShuttle(s)) a += ' ／ ' + s.meetShuttle + (withFee ? '（+' + nt(s.shuttle) + '）' : '');
      return a;
    }
    return s.meetLongdong + ' 龍洞集合・' + s.meetNangang + ' 南港接駁' + (withFee ? '（+' + nt(s.shuttle) + '）' : '');
  }
  function hasShuttle(s) { return !!(CFG.MEET && s.shuttle > 0 && s.meetShuttle); }
  /* 每筆最多 2 人的活動（groupN＝2）專用價格說明；其他活動回傳 null，沿用原本文字 */
  function pairPrice(s) {
    if (s.groupN !== 2 || !s.p2) return null;
    if (s.nowPrice < s.p2) { // 超早鳥已比雙人價便宜：1 人、2 人同價
      var same = '1–2 人同享，已優於雙人價 ' + nt(s.p2);
      return { note: (s.earlyUntil ? esc(s.earlyLabel) + '價至 <b>' + md(s.earlyUntil) + '</b>・' : '') + same,
        hint: (s.nowLabel || '優惠價') + '每人 ' + nt(s.nowPrice) + '，' + same + '。' };
    }
    var pair = '雙人同行每人 ' + nt(s.p2), early = s.earlyUntil && s.nowPrice < s.basePrice;
    return { note: (early ? esc(s.earlyLabel) + '價至 <b>' + md(s.earlyUntil) + '</b>・' : '') + pair + '（每筆最多 2 人）',
      hint: '1 人報名每人 ' + nt(s.nowPrice) + (early ? '（' + s.earlyLabel + '價至 ' + md(s.earlyUntil) + '，原價 ' + nt(s.basePrice) + '）' : '（原價）') + '；' + pair + '。' };
  }

  function card(s) {
    var d = dp(s.date);
    var head = '<div class="tpfDate"><span class="md">' + rangeMd(s) + '</span><span class="wd">' + (multi(s) ? d.wd + ' 起・多日' : d.wd) + '</span><span class="yr">' + d.yr + '</span></div>';
    if (s.notYet) { // v0.3.19：列出場次但尚未開放報名
      return '<div class="tpfCard isOff">' + head +
        '<div class="tpfMeet">' + esc(meetLine(s, s.method !== 'fillout')) + '</div>' +
        '<div class="tpfTags"><span class="tpfTag muted">報名尚未開始</span></div>' +
        (s.basePrice && !CFG.HIDE_PRICE ? '<div class="tpfPrice"><div class="now">' + nt(s.basePrice) + ' <small>／人</small></div></div>' : '') +
        '<button type="button" class="tpfBtn cta" data-tpf-notyet>報名這場</button>' +
        '<div class="tpfNote" data-tpf-notyet-msg hidden style="margin-top:10px;font-size:14px;line-height:1.6;color:#7a4a00">報名尚未開始，敬請期待！有問題歡迎 <a href="' + esc(CFG.LINE_URL) + '" target="_blank" rel="noopener">LINE 詢問</a>。</div></div>';
    }
    if (s.method === 'fillout') {
      return '<div class="tpfCard' + (s.closed ? ' isOff' : '') + '">' + head +
        '<div class="tpfMeet">' + esc(meetLine(s, false)) + '</div>' +
        '<div class="tpfTags">' + (s.closed ? '<span class="tpfTag muted">線上報名已截止</span>' : s.grouped ? '<span class="tpfTag ok">✓ 已成團</span>' : '<span class="tpfTag">報名中</span>') + '</div>' +
        (CFG.HIDE_PRICE ? '' : '<div class="tpfPrice"><div class="now">' + nt(s.basePrice) + ' <small>／人</small></div><div class="note">折扣碼請於報名表單填寫</div></div>') +
        (s.closed ? lineBtn('LINE 詢問能否加報') : '<a class="tpfBtn cta" href="' + esc(s.link) + '" target="_blank" rel="noopener">立即報名 ↗</a>') + '</div>';
    }
    var full = s.left <= 0, closed = s.closed && !full, tags = [];
    if (s.late) tags.push('<span class="tpfTag warn">加報連結</span>');
    if (full) { if (s.grouped) tags.push('<span class="tpfTag ok">✓ 已成團</span>'); tags.push('<span class="tpfTag muted">已額滿</span>'); } // 額滿也顯示已成團
    else if (closed) tags.push('<span class="tpfTag muted">線上報名已截止</span>');
    else {
      tags.push(s.grouped ? '<span class="tpfTag ok">✓ 已成團</span>' : '<span class="tpfTag">報名中</span>');
      if (s.left <= 3) tags.push('<span class="tpfTag warn">即將額滿・剩 ' + s.left + ' 位</span>');
      else if (s.left <= 6) tags.push('<span class="tpfTag">剩 ' + s.left + ' 位</span>'); // 剩 6 位以下才顯示名額
    }
    var grpTxt = s.groupPrice < s.basePrice ? s.groupN + ' 人以上每人 ' + nt(s.groupPrice) : '';
    var note = s.earlyUntil ? (s.earlyLabel === '超早鳥' ? '超早鳥價至 <b>' : '早鳥價至 <b>') + md(s.earlyUntil) + '</b>' + (grpTxt ? '・' + grpTxt : '')
      : (s.p2 ? '2 人以上同行另有優惠' + (grpTxt ? '・' + grpTxt : '') : grpTxt);
    var pp = pairPrice(s); if (pp) note = pp.note;
    var btn = '<button type="button" class="tpfBtn cta" data-tpf-book="' + esc(s.id) + '">報名這場</button>';
    if (full) btn = lineBtn('LINE 登記候補');
    else if (closed) btn = lineBtn('LINE 詢問能否加報');
    return '<div class="tpfCard' + (full || closed ? ' isOff' : '') + '">' + head +
      '<div class="tpfMeet">' + esc(meetLine(s, true)) + '</div>' +
      '<div class="tpfTags">' + tags.join('') + '</div>' +
      '<div class="tpfPrice"><div class="now">' + nt(s.nowPrice) + ' <small>／人' + (s.nowLabel ? '・' + esc(s.nowLabel) : '') + '</small> ' +
      (s.nowPrice < s.basePrice ? '<span class="was">' + nt(s.basePrice) + '</span>' : '') + '</div><div class="note">' + note + '</div></div>' + btn + '</div>';
  }

  function loadSessions() {
    var grid = $('#tpfGrid');
    grid.innerHTML = '<div class="tpfLoading">⏳ 正在載入最新場次與名額…</div><div class="tpfSkel"></div><div class="tpfSkel"></div><div class="tpfSkel"></div>';
    var q = CFG.CODE ? { action: 'sessions', code: CFG.CODE, lang: CFG.LANG } : { action: 'sessions', activity: CFG.ACTIVITY, lang: CFG.LANG };
    if (LATE) q.late = LATE;
    return api.get(q).then(function (r) {
      if (!r.ok) throw new Error(r.error);
      SESSIONS = r.sessions; REFUND_HTML = r.refundHtml || '';
      if (CFG.ALL_NOT_YET) SESSIONS.forEach(function (s) { if (s.method === 'native') s.notYet = true; });
      $('#tpfLead').textContent = CFG.ALL_NOT_YET ? '以下場次報名尚未開始，開放後即可在這裡線上報名。' : '價格依報名時間與人數自動計算。線上報名至活動前 ' + r.cutoffDays + ' 天截止；送出後保留名額 ' + r.holdDays + ' 天，完成付款並收到「報名確認 Email」才算正式完成報名。';
      if (!SESSIONS.length) throw new Error('no sessions');
      var FIRST = 6;
      grid.innerHTML = SESSIONS.map(function (s, i) { return card(s).replace('<div class="tpfCard', '<div' + (i >= FIRST ? ' hidden' : '') + ' class="tpfCard'); }).join('') +
        (SESSIONS.length > FIRST ? '<div class="tpfMoreWrap"><button type="button" class="tpfBtn ghost" id="tpfShowAll">顯示全部 ' + SESSIONS.length + ' 個場次 ▾</button></div>' : '');
      var more = $('#tpfShowAll');
      if (more) more.addEventListener('click', function () { grid.querySelectorAll('.tpfCard[hidden]').forEach(function (c) { c.hidden = false; }); more.parentNode.remove(); });
      var prices = SESSIONS.filter(function (s) { return s.method === 'native' && !s.notYet && !s.closed && s.left > 0; }).map(function (s) { return pairPrice(s) ? Math.min(s.nowPrice, s.p2) : s.nowPrice; }); // 頁首價格＝可報名場次中最低的「1 人現價」（含早鳥），多人優惠另見說明
      if (prices.length && !CFG.HIDE_PRICE) {
        var min = Math.min.apply(null, prices);
        var minTxt = FROM_PRE + nt(min) + FROM_POST;
        var hp = $('#tpfHeroPrice'); if (hp) hp.textContent = minTxt;
        var hn = $('#tpfHeroPriceNote'); if (hn) hn.textContent = CFG.HERO_NOTE;
        $('#tpfStickyPrice').textContent = minTxt;
      }
      $('#tpfSticky').classList.add('show');
      document.body.classList.add('tpfHasSticky');
    }).catch(function (e) {
      console.error(e);
      grid.innerHTML = '<div class="tpfFallback">' + (e && e.message === 'no sessions' ? '目前沒有開放報名的場次。想知道下一場的時間，歡迎 ' : '請洽詢客服查詢最新場次，') + '<a href="' + esc(CFG.LINE_URL) + '" target="_blank" rel="noopener">LINE 客服 →</a>' + (CFG.MEET ? '' : '<br>或選擇<a href="#private-group">包團，日期由你決定</a>') + '</div>';
    });
  }

  /* 健康與飲食資訊：所有活動必填，社群日除外（與 Code.gs 的 needsHealth_ 相同規則） */
  var HEALTH_KEYS = ['medical', 'medAllergy', 'otherAllergy', 'dietary'];
  var HEALTH_LABEL = { medical: '用藥簡史', medAllergy: '藥物過敏', otherAllergy: '其他過敏／食物過敏', dietary: '飲食偏好' };
  function needsHealth() {
    var s = F.s || {};
    return !(CFG.NO_HEALTH_INFO === true || s.free || CFG.CODE === 'CD' || /社群(攀岩)?日|Community Climb/i.test([CFG.ACTIVITY, CFG.TITLE, s.name, s.nameEn].join('|')));
  }

  /* ---------------- 報名狀態 ---------------- */
  var F = {};
  function blankPerson() {
    return { customerId: '', known: null, changeIns: false,
      name: '', gender: '', birthday: '', idType: '', idNo: '', nationality: '', passport: null, passportName: '',
      phoneCc: '+886', phone: '', address: '', emergencyName: '', emergencyRelation: '', emergencyCc: '+886', emergencyPhone: '',
      height: '', weight: '', shoeSize: '', ownShoes: false, ownHarness: false, ownHelmet: false,
      photoConsent: '', photoReason: '',
      dietary: '', medical: '', medAllergy: '', otherAllergy: '', exerciseType: '', exerciseFreq: '', experience: '' };
  }
  var modal, body;

  function openBooking(id) {
    var s = SESSIONS.filter(function (x) { return x.id === id; })[0];
    if (!s || s.notYet) return; // v0.3.19：尚未開放不開報名表
    F = { mode: 'book', s: s, step: 1, count: 1, meet: 'longdong', code: '', quote: null, token: '', people: [], persons: [blankPerson()],
      email: '', payMethod: '', message: '', agree: false, save: false, done: null, busy: false }; // 記住資料預設不勾（隱私）
    var d = dp(s.date);
    $('#tpfTitle').textContent = '報名：' + rangeMd(s) + '（' + d.wd1 + (multi(s) ? '起' : '') + '）' + (CFG.TITLE || CFG.ACTIVITY);
    $('#tpfSub').textContent = s.date.replace(/-/g, '/') + (multi(s) ? '～' + s.endDate.replace(/-/g, '/') : '') + (CFG.DURATION ? '・' + CFG.DURATION : '') + (s.late ? '・加報' : '');
    show(); render(); requote();
  }
  function openPayReport(id) {
    F = { mode: 'pay', bookingId: id, email: '', method: '匯款', last5: '', payDate: '', payName: '', done: null, busy: false };
    $('#tpfTitle').textContent = '回報付款';
    $('#tpfSub').textContent = '報名編號 ' + id;
    // 先確認付款狀態，再決定顯示表單、已確認收款或已取消（不先露出空白表單）
    var pre = window.TPF_PARAMS && window.TPF_PARAMS.pay === id ? window.TPF_PARAMS.payStatus : null;
    function apply(r) {
      F.checking = false;
      if (r && r.ok && r.status === 'paid') F.done = { alreadyPaid: true, message: r.message };
      else if (r && r.ok && r.status === 'cancelled') F.done = { cancelled: true, message: r.message };
      else if (r && r.ok && r.status === 'not_found') F.done = { notFound: true, message: r.message };
      else if (r && r.ok && r.status === 'reported') F.done = { reported: true, report: r.report }; // v0.3.23：已回報、等待對帳
      render();
    }
    if (pre) { apply(pre); show(); return; }
    F.checking = true; show(); render();
    var t = setTimeout(function () { if (F.checking && F.bookingId === id) apply(null); }, 15000); // 15 秒查不到就顯示表單
    api.get({ action: 'paystatus', id: id, lang: CFG.LANG }).then(function (r) {
      clearTimeout(t); if (F.mode === 'pay' && F.bookingId === id && F.checking) apply(r);
    }).catch(function () { clearTimeout(t); if (F.mode === 'pay' && F.bookingId === id && F.checking) apply(null); });
  }
  function show() { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; payPill(''); }
  function hide() {
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    if (F.mode === 'book' && F.done) loadSessions();
    if (F.mode === 'pay' && (!F.done || F.done.reported)) payPill(F.bookingId); // v0.3.23：關掉回報視窗後可以再打開
  }
  function payPill(id) {
    var el = $('#tpfPayPill');
    if (!id) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = document.createElement('button'); el.id = 'tpfPayPill'; el.type = 'button';
      el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:9998;background:#b3390c;color:#fff;border:0;border-radius:999px;padding:11px 20px;font-weight:bold;font-size:15px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;white-space:nowrap';
      document.body.appendChild(el);
    }
    el.setAttribute('data-tpf-paynow', id);
    el.textContent = '回報付款' + '（' + id + '）';
    el.style.display = '';
  }

  var qTimer;
  /* 沒有優惠碼時，用場次附帶的金額表（後端同一套計價）立即算出，不用等網路 */
  function localQuote() {
    var t = F.s && F.s.priceTable && F.s.priceTable[F.count - 1];
    if (!t || F.code) return null;
    if (t.payOnly && F.payMethod && t.payOnly !== F.payMethod) return null; // 這個價格限另一種付款方式：交給後端重算
    var sh = F.meet === 'shuttle' ? (F.s.shuttle || 0) : 0;
    return { ok: true, base: F.s.basePrice, perPerson: t.perPerson, autoLabel: t.autoLabel, code: '', codeOk: null, codeMsg: '', floorApplied: !!t.floorApplied,
      shuttlePer: sh, count: F.count, total: (t.perPerson + sh) * F.count, local: true };
  }
  /* 試算中：按鈕停用並顯示「計算中」，避免重複按 */
  function quoting(on) {
    var b = $('#tpfCodeApply'), m = $('#tpfCodeMsg');
    if (b) { b.disabled = on; b.textContent = on ? '計算中…' : '套用'; }
    if (on && m && F.code) { m.className = 'tpfHint'; m.innerHTML = '<span class="tpfSpin" aria-hidden="true"></span>計算中…'; }
  }
  /* wait：人數、集合方式可能連續點，等 250ms 再送；套用優惠碼、換付款方式立刻送 */
  function requote(wait) {
    clearTimeout(qTimer);
    var lq = localQuote();
    if (lq) { ++qSeq; F.quote = lq; quoting(false); renderSum(); if (F.step === 3) renderPriceBox(); return; }
    quoting(true);
    var seq = ++qSeq, want = F.count; // 只採用最後一次試算的結果，避免舊回應蓋掉新金額
    var send = function () {
      api.get({ action: 'quote', lang: CFG.LANG, session: F.s.id, count: F.count, meet: F.meet, code: F.code, payMethod: F.payMethod }).then(function (r) {
        if (seq !== qSeq || want !== F.count) return;
        quoting(false);
        if (r.ok) { F.quote = r; renderSum(); if (F.step === 3) renderPriceBox(); }
        else quoteFail(r.error);
      }).catch(function () { if (seq === qSeq) { quoting(false); quoteFail(''); } });
    };
    if (wait) qTimer = setTimeout(send, 250); else send();
  }
  function quoteFail(msg) { var m = F.step === 3 && F.code && $('#tpfCodeMsg'); if (m) { m.textContent = msg || '價格計算失敗，請按「套用」再試一次'; m.className = 'tpfHint err'; } }
  function renderSum() {
    var q = F.quote;
    if (F.mode === 'book' && q && !F.done && q.count != null && Number(q.count) !== F.count) { $('#tpfSum').innerHTML = '<small>計算中…</small>'; return; }
    $('#tpfSum').innerHTML = (F.mode === 'book' && q && !F.done) ? '<b>' + nt(q.total) + '</b><small>' + F.count + ' 人' + (q.autoLabel ? '・' + esc(q.autoLabel) : '') + (q.code ? '・' + esc(q.code) : '') + (q.shuttlePer ? '・含接駁' : '') + '</small>' : '';
  }

  function render() {
    var steps = $('#tpfSteps'), names = $('#tpfStepNames');
    var isBook = F.mode === 'book';
    steps.style.display = names.style.display = (isBook && !F.done) ? '' : 'none';
    if (isBook) {
      [].forEach.call(steps.children, function (el, i) { el.classList.toggle('on', i < F.step); });
      [].forEach.call(names.children, function (el, i) { el.classList.toggle('on', i === F.step - 1); });
    }
    $('#tpfBack').style.visibility = (isBook && F.step > 1 && !F.done) ? 'visible' : 'hidden';
    var next = $('#tpfNext');
    next.style.display = (F.done || F.checking) ? 'none' : '';
    next.disabled = false;
    next.textContent = !isBook ? '送出回報' : (F.step === 3 ? '送出報名' : '下一步');
    if (F.done) body.innerHTML = isBook ? doneView() : payDoneView();
    else if (!isBook) body.innerHTML = payView();
    else body.innerHTML = F.step === 1 ? step1() : F.step === 2 ? step2() : step3();
    if (isBook && F.step === 3 && !F.done) renderPriceBox();
    renderSum();
    body.scrollTop = 0;
  }

  function opt(name, val, t, d, cur) {
    var on = cur === val;
    return '<label class="tpfOpt' + (on ? ' sel' : '') + '"><input type="radio" name="' + name + '" value="' + esc(val) + '"' + (on ? ' checked' : '') + '><span><span class="t">' + t + '</span>' + (d ? '<span class="d">' + d + '</span>' : '') + '</span></label>';
  }
  function sel(attrs, options, cur, placeholder) {
    return '<select class="tpfI" ' + attrs + '>' + (placeholder ? '<option value="">' + placeholder + '</option>' : '') +
      options.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
  }
  /* 文字欄位不用 maxlength（貼上時會被瀏覽器默默截斷），改成超過上限即時提示、不能送出；上限與後端一致。
     證件號碼、電話、末五碼等有格式檢查的欄位維持 maxlength。 */
  var HARD_MAX = /data-f="(idNo|phone|emergencyPhone)"|data-tpf-pay="last5"/;
  function inp(attrs, val, extra) {
    var m = attrs.match(/ ?maxlength="(\d+)"/), max = m ? m[1] : '300';
    var a = HARD_MAX.test(attrs) ? (m ? attrs : attrs + ' maxlength="300"') : attrs.replace(/ ?maxlength="\d+"/, '') + ' data-max="' + max + '"';
    return '<input class="tpfI' + (extra || '') + '" ' + a + ' value="' + esc(val) + '">';
  }
  function lenMsg(t) { var n = t.value.length, max = Number(t.getAttribute('data-max')); return n > max ? '最多 ' + max + ' 個字元（目前 ' + n + ' 個），請縮短一些' : ''; }
  function lenCheck(t) { // 輸入時即時提示
    var msg = lenMsg(t), next = t.nextElementSibling, has = next && next.classList.contains('tpfFieldErr') && (next.hasAttribute('data-len') || /字元|characters/.test(next.textContent));
    t.classList.toggle('bad', !!msg);
    if (msg && !has) { var fe = document.createElement('div'); fe.className = 'tpfFieldErr'; fe.setAttribute('data-len', ''); fe.textContent = msg; t.insertAdjacentElement('afterend', fe); }
    else if (msg) next.textContent = msg;
    else if (has) next.remove();
  }
  function lenAll() { // 換頁／送出前檢查
    var over = [].filter.call(body.querySelectorAll('[data-max]'), function (t) { return lenMsg(t); })[0];
    if (!over) return true;
    over.setAttribute('data-tpf-over', ''); bad('[data-tpf-over]', lenMsg(over)); over.removeAttribute('data-tpf-over');
    return false;
  }

  /* ---- 步驟 1：集合、人數、回頭客 ---- */
  function step1() {
    var s = F.s, max = s.maxPerBooking;
    var tiers = [];
    if (s.p2) tiers.push('2 人同行每人 ' + nt(s.p2));
    if (s.p3) tiers.push('3 人 ' + nt(s.p3));
    if (s.groupPrice < s.basePrice) tiers.push(s.groupN + ' 人以上 ' + nt(s.groupPrice));
    var meetHtml = hasShuttle(s)
      ? '<div class="tpfH">集合方式</div>' +
        opt('tpfMeet', 'longdong', '自行前往：' + s.meetDirect, CFG.MEET.note || '', F.meet) +
        opt('tpfMeet', 'shuttle', '台北接駁：' + s.meetShuttle, '每人另加 ' + nt(s.shuttle) + '，接駁費不參與任何折扣', F.meet)
      : CFG.MEET
      ? '<div class="tpfH">集合</div><p class="tpfHint" style="margin-top:0"><b>' + esc(meetLine(s)) + '</b>' + (CFG.MEET.note ? '<br>' + esc(CFG.MEET.note) : '') + '</p>'
      : '<div class="tpfH">集合方式</div>' +
        opt('tpfMeet', 'longdong', s.meetLongdong + ' 直接在龍洞集合', '和美國小或其他龍洞停車場，實際位置於活動前三天通知', F.meet) +
        opt('tpfMeet', 'shuttle', s.meetNangang + ' 南港車站集合（台北往返接駁）', '每人另加 ' + nt(s.shuttle) + '，接駁費不參與任何折扣', F.meet);
    return earlyTip(s) + meetHtml +
      '<div class="tpfH">報名人數</div>' +
      '<div class="tpfStepper"><button type="button" data-tpf-cnt="-1"' + (F.count <= 1 ? ' disabled' : '') + ' aria-label="減少">−</button><output>' + F.count + '</output><button type="button" data-tpf-cnt="1"' + (F.count >= max ? ' disabled' : '') + ' aria-label="增加">＋</button></div>' +
      '<p class="tpfHint">這個場次還有 ' + s.left + ' 個名額。' + (pairPrice(s) ? esc(pairPrice(s).hint) : tiers.length ? tiers.join('、') + (s.earlyUntil ? '（與早鳥擇優）' : '') + '。' : '') + (PRIVATE_PRICE ? '另有包團價 ' + nt(PRIVATE_PRICE) + '（6 人內），歡迎私訊詢問。' : (s.left > 5 && !CFG.COUNT_NOTE ? '超過 5 位歡迎私訊我們詢問包團。' : '')) + '</p>' +
      (CFG.COUNT_NOTE ? '<p class="tpfHint" id="tpfCountNote">' + esc(CFG.COUNT_NOTE) + '</p>' : '') +
      '<div class="tpfH">曾經參加過我們的活動嗎？ <small>（選填）</small></div>' +
      (F.people.length ? '<p class="tpfHint ok">✓ 已帶入 ' + F.people.length + ' 位的資料，下一步可直接選用。</p>' :
      '<div class="tpfBox"><div style="font-size:14px;line-height:1.6;margin-bottom:8px">輸入上次報名的 Email，我們會寄 6 位數驗證碼給你，驗證後自動帶入保險資料，不用重填。</div>' +
      '<div class="tpfRow"><input class="tpfI" type="email" id="tpfOtpEmail" placeholder="you@example.com" value="' + esc(F.email) + '" autocomplete="email"><button class="tpfBtn ghost" type="button" id="tpfOtpSend">寄驗證碼</button></div>' +
      '<div class="tpfRow" id="tpfOtpRow" style="margin-top:8px;display:none"><input class="tpfI" inputmode="numeric" id="tpfOtpCode" placeholder="6 位數驗證碼" maxlength="6"><button class="tpfBtn main" type="button" id="tpfOtpVerify">驗證</button></div>' +
      '<p class="tpfHint" id="tpfOtpMsg">只參加過免費社群活動的朋友沒有保險資料紀錄，請直接按「下一步」填寫完整資料。</p></div>');
  }

  /* ---- 步驟 2：每位參加者 ---- */
  function step2() {
    while (F.persons.length < F.count) F.persons.push(blankPerson());
    F.persons.length = F.count;
    var used = {};
    F.persons.forEach(function (p) { if (p.customerId) used[p.customerId] = 1; });
    var html = '<p class="tpfHint" style="margin-top:0">標 <b style="color:#c0392b">*</b> 為必填。身分證／護照號、生日、地址僅用於辦理活動保險，只有承辦同仁看得到。</p>';
    html += F.persons.map(function (p, i) { return personHtml(p, i, used); }).join('');
    return html + '<div class="tpfErr" id="tpfErr"></div>';
  }
  function A(i, f) { return 'data-i="' + i + '" data-f="' + f + '"'; }
  function personHtml(p, i, used) {
    var h = '<div class="tpfPerson" id="tpfP' + i + '"><div class="ph"><b>參加者 ' + (i + 1) + '</b>' + (i === 0 ? '<span class="tpfBadge">主要聯絡人</span>' : '') + '</div>';
    if (F.people.length) {
      h += sel('data-tpf-pick="' + i + '" style="margin:8px 0 4px"', F.people.map(function (x) {
        return [x.customerId, x.name + (x.self ? '（本人）' : '') + (used[x.customerId] && p.customerId !== x.customerId ? '・已選' : '')];
      }), p.customerId, p.customerId ? '改為填寫新的參加者' : '— 從上次的資料帶入 —');
    }
    var k = p.known, showIns = !p.customerId || p.changeIns;

    /* 基本資料（保險用） */
    h += '<div class="tpfSec">基本資料（保險用）</div>';
    if (p.customerId) {
      h += '<div class="tpfKnown">' + esc(k.name) + '・' + esc(k.gender || '') + '・' + esc(k.idTypeLabel) + ' ' + esc(k.idMasked) + '・生日 ' + esc(k.birthMasked) +
        '<br>緊急聯絡人：' + esc(k.emergencyName) + '（' + esc(k.emergencyRelation || '') + '）' + esc(k.emergencyPhoneMasked) + '</div>' +
        '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'changeIns') + (p.changeIns ? ' checked' : '') + '> 保險資料有變更（證件、地址、緊急聯絡人等），我要重新填寫</label>';
    }
    if (showIns) {
      h += '<label class="tpfL">姓名（同護照） <em>*</em></label>' + inp(A(i, 'name') + ' maxlength="60" autocomplete="' + (i === 0 ? 'name' : 'off') + '"', p.name) +
        '<div class="tpfRow wrapS"><div><label class="tpfL">性別 <em>*</em></label>' + sel(A(i, 'gender'), [['男', '男 Male'], ['女', '女 Female']], p.gender, '請選擇') + '</div>' +
        '<div><label class="tpfL">生日 <em>*</em></label><input class="tpfI" type="date" ' + A(i, 'birthday') + ' value="' + esc(p.birthday) + '" max="' + new Date().toISOString().slice(0, 10) + '"></div></div>' +
        '<label class="tpfL">您目前持有哪一種台灣身分證件？ <em>*</em></label>' + sel(A(i, 'idType'), ID_TYPES, p.idType, '請選擇');
      if (p.idType === 'TW') {
        h += '<label class="tpfL">身分證字號 <em>*</em> <small>僅供投保使用</small></label>' + inp(A(i, 'idNo') + ' maxlength="10" placeholder="A123456789"', p.idNo, ' tpfUpper');
      } else if (p.idType === 'ARC' || p.idType === 'NONE') {
        h += '<label class="tpfL">' + (p.idType === 'ARC' ? '居留證號碼（ARC / APRC）' : '護照號碼') + ' <em>*</em> <small>僅供投保使用</small></label>' + inp(A(i, 'idNo') + ' maxlength="30"', p.idNo, ' tpfUpper') +
          '<p class="tpfHint">外籍參加者請優先填寫居留證號碼；沒有居留證者請填護照號碼。</p>' +
          '<label class="tpfL">國籍 <em>*</em></label>' + inp(A(i, 'nationality') + ' maxlength="60" placeholder="例：United States"', p.nationality) +
          '<label class="tpfL">護照影本上傳 <em>*</em></label>' +
          '<input class="tpfI" type="file" accept="image/*,application/pdf" ' + A(i, 'passport') + '>' +
          (p.passportName ? '<p class="tpfHint ok">✓ 已選擇：' + esc(p.passportName) + '</p>' : '') +
          '<p class="tpfHint">本活動需投保特殊活動保險；依台灣最新規定，外籍參加者須上傳清楚的護照影本以辦理保險。支援圖片或 PDF，5MB 以內。</p>';
      }
    }

    /* 聯絡資料 */
    h += '<div class="tpfSec">聯絡資料</div>';
    h += '<label class="tpfL">手機號碼 ' + (i === 0 ? '<em>*</em>' : '<small>（選填）</small>') + '</label><div class="tpfRow"><div class="tpfCc">' + sel(A(i, 'phoneCc'), CC, p.phoneCc) + '</div>' + inp(A(i, 'phone') + ' type="tel" maxlength="20" autocomplete="' + (i === 0 ? 'tel-national' : 'off') + '"', p.phone) + '</div>';
    if (i === 0) h += '<label class="tpfL">Email <em>*</em> <small>報名確認信、付款通知會寄到這裡</small></label>' + inp('data-tpf-email type="email" autocomplete="email"', F.email);
    if (showIns) {
      h += '<label class="tpfL">聯絡地址 <em>*</em> <small>投保用，請寫縣市＋鄉鎮市區，有郵遞區號更好</small></label>' + inp(A(i, 'address') + ' maxlength="150" placeholder="例：106 台北市大安區羅斯福路四段 1 號" autocomplete="' + (i === 0 ? 'street-address' : 'off') + '"', p.address) +
        '<div class="tpfRow wrapS"><div><label class="tpfL">緊急聯絡人姓名 <em>*</em></label>' + inp(A(i, 'emergencyName') + ' maxlength="60"', p.emergencyName) + '</div>' +
        '<div><label class="tpfL">關係 <em>*</em></label>' + inp(A(i, 'emergencyRelation') + ' maxlength="30" placeholder="例：母親、配偶、朋友"', p.emergencyRelation) + '</div></div>' +
        '<label class="tpfL">緊急聯絡人電話 <em>*</em></label><div class="tpfRow"><div class="tpfCc">' + sel(A(i, 'emergencyCc'), CC, p.emergencyCc) + '</div>' + inp(A(i, 'emergencyPhone') + ' type="tel" maxlength="20"', p.emergencyPhone) + '</div>' +
        '<p class="tpfHint">緊急聯絡人請填寫不會一同參加活動的人。</p>';
    }

    /* 裝備尺寸 */
    if (!CFG.NO_CLIMBING_GEAR) {
    h += '<div class="tpfSec">裝備</div>' +
      '<div class="tpfChecks">' +
      '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'ownShoes') + (p.ownShoes ? ' checked' : '') + '> 我會帶自己的' + SHOE + '</label>' +
      '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'ownHarness') + (p.ownHarness ? ' checked' : '') + '> 我會帶自己的吊帶</label>' +
      '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'ownHelmet') + (p.ownHelmet ? ' checked' : '') + '> 我會帶自己的岩盔</label></div>';
    if (!p.ownShoes) h += '<label class="tpfL">鞋子尺寸 <em>*</em> <small>租借' + SHOE + '用</small></label>' + sel(A(i, 'shoeSize'), SHOES, p.shoeSize, '請選擇（腳長 cm）');
    if (!p.ownHarness) {
      h += '<div class="tpfRow"><div><label class="tpfL">身高 <em>*</em> <small>cm 或 inch</small></label>' + inp(A(i, 'height') + ' inputmode="decimal" placeholder="例：165cm"', p.height) + '</div>' +
        '<div><label class="tpfL">體重 <em>*</em> <small>kg 或 lb</small></label>' + inp(A(i, 'weight') + ' inputmode="decimal" placeholder="例：55kg"', p.weight) + '</div></div>' +
        '<p class="tpfHint">身高體重僅用於準備合適的吊帶與裝備。</p>';
    }
    }

    /* 照片 */
    h += '<div class="tpfSec">活動照片</div><label class="tpfL">是否同意我們將活動中拍攝的照片與影片用於未來宣傳用途？ <em>*</em></label>' +
      sel(A(i, 'photoConsent'), [['同意', '同意 Yes, I agree.'], ['不同意', '不同意（請於下方說明）No, I do not agree.']], p.photoConsent, '請選擇');
    if (p.photoConsent === '不同意') h += '<label class="tpfL">不同意的原因與可接受的範圍 <em>*</em> <small>我們會請教練多加留意</small></label>' + inp(A(i, 'photoReason') + ' placeholder="例：可以拍背影，不要正臉"', p.photoReason);

    /* 健康與飲食資訊（必填，社群日除外） */
    if (needsHealth()) {
      h += '<div class="tpfSec">健康與飲食資訊</div><p class="tpfHint">每一欄都要填，沒有的話請填「無」。</p>' +
        '<div class="tpfRow wrapS"><div><label class="tpfL">用藥簡史 <em>*</em></label>' + inp(A(i, 'medical') + ' placeholder="無請填「無」；例：氣喘、高血壓用藥"', p.medical) + '</div>' +
        '<div><label class="tpfL">藥物過敏 <em>*</em></label>' + inp(A(i, 'medAllergy') + ' placeholder="無請填「無」；例：盤尼西林、NSAID"', p.medAllergy) + '</div></div>' +
        '<div class="tpfRow wrapS"><div><label class="tpfL">其他過敏／食物過敏 <em>*</em></label>' + inp(A(i, 'otherAllergy') + ' placeholder="無請填「無」；例：堅果、海鮮、蜂螫"', p.otherAllergy) + '</div>' +
        '<div><label class="tpfL">飲食偏好 <em>*</em></label>' + inp(A(i, 'dietary') + ' placeholder="無請填「無」；例：全素、蛋奶素、不吃牛"', p.dietary) + '</div></div>';
    }

    /* 運動與戶外經驗（選填） */
    var hasHealth = p.exerciseType || p.exerciseFreq || p.experience;
    h += '<details class="tpfMore"' + (hasHealth ? ' open' : '') + '><summary>運動與戶外經驗（選填）</summary>' +
      '<div class="tpfRow wrapS"><div><label class="tpfL">平常從事哪些運動</label>' + inp(A(i, 'exerciseType'), p.exerciseType) + '</div>' +
      '<div><label class="tpfL">運動習慣</label>' + inp(A(i, 'exerciseFreq') + ' placeholder="例：每週 2 次"', p.exerciseFreq) + '</div></div>' +
      '<label class="tpfL">登山／攀岩經驗</label>' + inp(A(i, 'experience') + ' placeholder="例：完全沒有、岩館抱石數次"', p.experience) +
      '</details>';
    return h + '</div>';
  }

  /* ---- 步驟 3：付款與確認 ---- */
  function step3() {
    return '<div class="tpfH">付款方式 <em style="color:#c0392b;font-style:normal">*</em></div>' +
      opt('tpfPayM', '匯款', '銀行匯款（需台灣銀行帳戶）', '送出後提供匯款帳號；匯款後回報帳號末五碼即可', F.payMethod) +
      opt('tpfPayM', 'PayPal', 'PayPal（無台灣帳戶者適用）', '送出後提供 PayPal 付款連結；付款後回報付款人姓名與 Email', F.payMethod) +
      '<div class="tpfH">優惠碼 <small>（選填）</small></div>' +
      '<div class="tpfRow"><input class="tpfI tpfUpper" id="tpfCodeIn" value="' + esc(F.code) + '"><button class="tpfBtn ghost" type="button" id="tpfCodeApply">套用</button></div>' +
      earlyBtn(F.s) +
      '<p class="tpfHint" id="tpfCodeMsg">請確認折扣碼大小寫與拼字正確。</p>' +
      '<div class="tpfH">費用明細</div><div id="tpfPriceBox"></div>' +
      '<div class="tpfH">其他備註 <small>（選填）</small></div><textarea class="tpfI" id="tpfMsg" rows="2" data-max="300">' + esc(F.message) + '</textarea>' +
      '<label class="tpfCheck" style="margin-top:16px"><input type="checkbox" id="tpfAgree"' + (F.agree ? ' checked' : '') + '> <span>我已閱讀並同意<a href="' + esc(CFG.REFUND_ANCHOR) + '" data-tpf-refund>退費政策與注意事項</a>，所有參加者皆已知悉。 <em style="color:#c0392b;font-style:normal">*</em></span></label>' +
      (REFUND_HTML ? '<div class="tpfRefundBox" id="tpfRefundBox" hidden>' + REFUND_HTML + '<p style="margin:8px 0 0"><a href="#" data-tpf-refund>收合 ▲</a></p></div>' : '') +
      '<label class="tpfCheck"><input type="checkbox" id="tpfSave"' + (F.save ? ' checked' : '') + '> <span>記住我們的資料，下次報名用 Email 驗證即可帶入。未勾選時，證件號碼、生日、地址等資料會在活動結束 30 天後刪除。</span></label>' +
      '<div class="tpfHp" aria-hidden="true"><input id="tpfWebsite" tabindex="-1" autocomplete="off"></div>' +
      '<div class="tpfErr" id="tpfErr"></div>';
  }

  function renderPriceBox() {
    var q = F.quote, box = $('#tpfPriceBox');
    if (!q || !box) return;
    syncEarlyBtn();
    var disc = q.base - q.perPerson;
    box.innerHTML = '<table class="tpfLines">' +
      '<tr><td>活動費 ' + nt(q.base) + ' × ' + q.count + '</td><td>' + nt(q.base * q.count) + '</td></tr>' +
      (disc > 0 ? '<tr><td>' + esc([q.autoLabel, q.code].filter(Boolean).join(' + ') || '優惠') + (q.floorApplied ? '（已達最低價）' : '') + '：每人 −' + nt(disc) + '</td><td style="color:#2e7d4f">−' + nt(disc * q.count) + '</td></tr>' : '') +
      (q.shuttlePer ? '<tr><td>台北往返接駁 ' + nt(q.shuttlePer) + ' × ' + q.count + '</td><td>' + nt(q.shuttlePer * q.count) + '</td></tr>' : '') +
      '<tr class="total"><td>應付總額</td><td>' + nt(q.total) + '</td></tr></table>';
    var m = $('#tpfCodeMsg');
    if (m && F.code) { m.textContent = q.codeMsg || ''; m.className = 'tpfHint ' + (q.codeOk === false ? 'err' : q.codeOk ? 'ok' : ''); }
  }

  function payInstr(r) {
    if (r.payMethod === 'PayPal') {
      return '<b>付款方式：PayPal</b>（可直接刷卡，不需 PayPal 帳號）<br>付款金額：<b>' + nt(r.total) + '</b>' +
        (r.paypalQty ? '<br><b style="color:#b3390c">請在 PayPal 頁面把「數量」改成 ' + r.paypalQty + '（' + nt(r.paypalUnit) + ' × ' + r.paypalQty + '）</b>' : '') +
        '<br>' + (r.paypal ? '<a href="' + esc(r.paypal) + '" target="_blank" rel="noopener" style="color:#b3390c;font-weight:bold">前往 PayPal 付款 ↗</a>' : 'PayPal 付款連結會另外提供給你');
    }
    return '<b>付款方式：銀行匯款</b><br>' + esc(r.bank.name) + '<br>帳號：' + esc(r.bank.account) + '<br>戶名：' + esc(r.bank.holder) + '<br>匯款金額：<b>' + nt(r.total) + '</b>';
  }
  function doneView() {
    var r = F.done;
    return '<div class="tpfDone"><div class="ic">✓</div><h3>已收到報名，名額保留中</h3>' +
      '<p class="tpfHint">報名編號 <b>' + esc(r.bookingId) + '</b>。這封「已收到報名」通知已寄到 ' + esc(F.email) + '（找不到請看垃圾郵件匣）。</p>' +
      (r.minor ? '<p class="tpfHint" style="background:#fff4e5;padding:10px 12px;border-radius:8px;color:#7a4a00">' + '參加者中有未滿 15 歲的朋友，需要家長或監護人簽署同意書，我們會再與您聯繫。' + '</p>' : '') +
      '<table class="tpfLines"><tr><td>參加人數</td><td>' + r.count + ' 人</td></tr><tr><td>每人活動費</td><td>' + nt(r.perPerson) + '</td></tr>' +
      (r.shuttlePer ? '<tr><td>每人接駁費</td><td>' + nt(r.shuttlePer) + '</td></tr>' : '') + '<tr class="total"><td>應付總額</td><td>' + nt(r.total) + '</td></tr></table>' +
      '<div class="tpfPay">請於 <b class="dl">' + esc(r.deadline) + '</b> 前完成付款<br>' + payInstr(r) + '</div>' +
      '<ol class="tpfSteps3"><li>完成付款後，按下方「回報付款」（或回覆通知信、LINE ' + esc(r.line || CFG.LINE_ID) + '）告訴我們' + (r.payMethod === 'PayPal' ? '付款人姓名與 Email' : '匯款日期與帳號末五碼') + '。</li>' +
      '<li>我們人工核對款項後，會寄出「報名確認 Email」，收到後才算正式完成報名。</li>' +
      '<li>活動前三天會再寄出行前通知（實際集合位置、天氣建議）。</li></ol>' +
      '<p class="tpfHint">期限前一天會寄提醒信；已回報付款的報名不會被自動取消。</p>' +
      '<div class="tpfRow" style="margin-top:14px"><button class="tpfBtn ghost" type="button" data-tpf-close>稍後再付</button><button class="tpfBtn main" type="button" data-tpf-paynow="' + esc(r.bookingId) + '">我已付款，回報付款</button></div></div>';
  }

  /* ---- 回報付款 ---- */
  function payView() {
    if (F.checking) return '<div class="tpfLoading" style="padding:30px 0">⏳ 正在確認付款狀態…</div>';
    return '<p class="tpfHint" style="margin-top:0">完成付款後填寫這份回報，我們核對款項後會寄出「報名確認 Email」。</p>' +
      '<label class="tpfL">報名時填寫的 Email <em>*</em></label>' + inp('data-tpf-pay="email" type="email" autocomplete="email"', F.email) +
      '<div class="tpfH">付款方式</div>' + opt('tpfPayR', '匯款', '銀行匯款', '', F.method) + opt('tpfPayR', 'PayPal', 'PayPal', '', F.method) +
      (F.method === 'PayPal'
        ? '<label class="tpfL">PayPal 付款人姓名 <em>*</em></label>' + inp('data-tpf-pay="payName"', F.payName) + '<p class="tpfHint">若付款的 PayPal 帳號 Email 與上方不同，請一併寫在姓名後面。</p>'
        : '<div class="tpfRow"><div><label class="tpfL">匯款日期 <em>*</em></label><input class="tpfI" type="date" data-tpf-pay="payDate" value="' + esc(F.payDate) + '"></div>' +
          '<div><label class="tpfL">帳號末五碼 <em>*</em></label>' + inp('data-tpf-pay="last5" inputmode="numeric" maxlength="5"', F.last5) + '</div></div>' +
          '<label class="tpfL">匯款人姓名 <small>（與報名人不同時填寫）</small></label>' + inp('data-tpf-pay="payName"', F.payName)) +
      '<div class="tpfErr" id="tpfErr"></div>';
  }
  function payDoneView() {
    if (F.done.alreadyPaid) return '<div class="tpfDone"><div class="ic">✓</div><h3>已確認收款</h3><p class="tpfHint">' + esc(F.done.message) + '</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>完成</button></div>';
    if (F.done.reported) return '<div class="tpfDone"><div class="ic">✓</div><h3>' + '已收到你的付款回報' + '</h3><p class="tpfHint">' + '回報內容：' + esc(F.done.report) + '</p>' +
      '<p class="tpfHint">' + '我們核對款項後會寄出「報名確認 Email」，通常 1–2 個工作天。' + '</p>' +
      '<div class="tpfRow" style="margin-top:14px"><button class="tpfBtn ghost" type="button" data-tpf-payedit>' + '更正回報內容' + '</button><button class="tpfBtn main" type="button" data-tpf-close>' + '關閉' + '</button></div></div>';
    if (F.done.notFound) return '<div class="tpfDone"><h3>查無此報名</h3><p class="tpfHint">' + esc(F.done.message || '請確認報名編號是否正確，或 LINE ' + CFG.LINE_ID + ' 與我們聯絡。') + '</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>關閉</button></div>';
    if (F.done.cancelled) return '<div class="tpfDone"><h3>這筆報名已取消</h3><p class="tpfHint">' + esc(F.done.message) + '</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>關閉</button></div>';
    return '<div class="tpfDone"><div class="ic">✓</div><h3>已收到付款回報</h3><p class="tpfHint">' + esc(F.done.message || '我們確認款項後會寄出「報名確認 Email」。') + '</p>' +
      '<p class="tpfHint">通常 1–2 個工作天內完成核對。如有急事請 LINE ' + esc(CFG.LINE_ID) + '。</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>完成</button></div>';
  }

  /* ---------------- 驗證 ---------------- */
  function showErr(msg, noScroll) { var e = $('#tpfErr'); if (!e) { window.console && console.warn(msg); return; } e.textContent = msg; e.style.display = 'block'; if (!noScroll) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  function bad(sel, msg) {
    body.querySelectorAll('.bad').forEach(function (x) { x.classList.remove('bad'); });
    body.querySelectorAll('.tpfFieldErr').forEach(function (x) { x.remove(); });
    var el = body.querySelector(sel);
    if (el) {
      el.classList.add('bad');
      var fe = document.createElement('div'); fe.className = 'tpfFieldErr'; fe.textContent = msg; // 錯誤訊息直接顯示在欄位下方（手機也看得到）
      var at = el.parentNode && el.parentNode.classList.contains('tpfRow') ? el.parentNode : el; // 國碼＋號碼這類並排欄位：放在整排下方
      at.insertAdjacentElement('afterend', fe);
      el.scrollIntoView({ block: 'center', behavior: 'smooth' }); try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    }
    showErr(msg, !!el); return false;
  }
  /* 格式檢查（與後端 Code.gs 相同規則） */
  var TWID_L = 'ABCDEFGHJKLMNPQRSTUVXYWZIO'; // 依序對應 10–35
  function twIdOk(v) {
    v = String(v || '').trim().toUpperCase();
    if (!/^[A-Z][12]\d{8}$/.test(v)) return false;
    var n = TWID_L.indexOf(v[0]) + 10, sum = Math.floor(n / 10) + (n % 10) * 9;
    for (var k = 1; k < 9; k++) sum += (+v[k]) * (9 - k);
    return (sum + (+v[9])) % 10 === 0;
  }
  /* v0.3.24：台灣地址要有縣市＋鄉鎮市區（台灣身分證、居留證才檢查；中文或英文地址都可以） */
  var ADDR_ZH = /^\s*[0-9０-９]{0,6}\s*(?:[台臺]灣\s*)?(?:[台臺]北市|新北市|桃園市|[台臺]中市|[台臺]南市|高雄市|基隆市|新竹市|嘉義市|新竹縣|苗栗縣|彰化縣|南投縣|雲林縣|嘉義縣|屏東縣|宜蘭縣|花蓮縣|[台臺]東縣|澎湖縣|金門縣|連江縣)\s*[一-鿿]{1,3}?[區鄉鎮市]\s*\S[\s\S]{2,}$/, ADDR_EN_CITY = /(?:Taipei|Taoyuan|Taichung|Tainan|Kaohsiung|Keelung|Hsinchu|Chiayi|Miaoli|Changhua|Nantou|Yunlin|Pingtung|Yilan|Hualien|Taitung|Penghu|Kinmen|Lienchiang|Matsu)/i, ADDR_EN_DIST = /\b(?:Dist|District|Township|Twp|Town|Village|Vil)\b|\bCity\b[\s\S]*\bCounty\b/i;
  function twAddrOk(a) {
    a = String(a || '').trim();
    if (/[\u4e00-\u9fff]/.test(a)) return ADDR_ZH.test(a);
    return ADDR_EN_CITY.test(a) && ADDR_EN_DIST.test(a) && /\d/.test(a);
  }
  function phoneOk(cc, n, mobile) { // mobile=true：本人手機；false：緊急聯絡人（可市話）
    n = String(n || '').trim();
    if (!/^[\d\s\-()+]+$/.test(n)) return false;
    var d = n.replace(/\D/g, '');
    if (cc === '+886') return mobile ? /^0?9\d{8}$/.test(d) : /^0?\d{8,9}$/.test(d);
    return d.length >= 6 && d.length <= 15;
  }
  var MAIL_TYPO = { 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.com.tw': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'yahoo.con': 'yahoo.com', 'yahoo.com.t': 'yahoo.com.tw', 'outlook.con': 'outlook.com', 'icloud.con': 'icloud.com' };
  function emailErr(v) { // 回傳錯誤訊息；空字串＝正確
    v = String(v || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)*\.[a-z]{2,}$/.test(v) || /\.\./.test(v)) return '請填寫正確的 Email';
    var dom = v.split('@')[1];
    if (MAIL_TYPO[dom]) return 'Email 好像打錯了：是不是 @' + MAIL_TYPO[dom] + '？';
    return '';
  }

  function validateStep2() {
    for (var i = 0; i < F.persons.length; i++) {
      var p = F.persons[i], who = '參加者 ' + (i + 1) + '：', f = function (n) { return '[data-i="' + i + '"][data-f="' + n + '"]'; };
      var ins = !p.customerId || p.changeIns;
      if (ins) {
        if (!p.name.trim()) return bad(f('name'), who + '請填寫姓名（同護照）');
        if (!p.gender) return bad(f('gender'), who + '請選擇性別');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(p.birthday)) return bad(f('birthday'), who + '請填寫生日');
        if (!p.idType) return bad(f('idType'), who + '請選擇身分證件類型');
        if (!p.idNo.trim()) return bad(f('idNo'), who + '請填寫證件號碼（投保用）');
        if (p.idType === 'TW' && !/^[A-Z][12]\d{8}$/.test(p.idNo.trim().toUpperCase())) return bad(f('idNo'), who + '身分證字號格式不正確（1 個英文字母＋9 個數字，第 1 個數字是 1 或 2）');
        if (p.idType === 'TW' && !twIdOk(p.idNo)) return bad(f('idNo'), who + '身分證字號好像打錯了，請再確認一次');
        if (p.idType !== 'TW') {
          if (!p.nationality.trim()) return bad(f('nationality'), who + '請填寫國籍');
          if (!p.passport) return bad(f('passport'), who + '請上傳護照影本（投保用）');
        }
      }
      if (i === 0 && !p.phone.trim()) return bad(f('phone'), who + '請填寫手機號碼');
      if (p.phone.trim() && !phoneOk(p.phoneCc, p.phone, true)) return bad(f('phone'), who + (p.phoneCc === '+886' ? '手機號碼格式不正確（09 開頭共 10 碼）' : '手機號碼格式不正確'));
      if (i === 0 && emailErr(F.email)) return bad('[data-tpf-email]', emailErr(F.email));
      if (ins) {
        if (!p.address.trim()) return bad(f('address'), who + '請填寫聯絡地址（投保用）');
        if ((p.idType === 'TW' || p.idType === 'ARC') && !twAddrOk(p.address)) return bad(f('address'), who + '地址請寫出縣市和鄉鎮市區，例如「106 台北市大安區羅斯福路四段 1 號」');
        if (!p.emergencyName.trim()) return bad(f('emergencyName'), who + '請填寫緊急聯絡人姓名');
        if (!p.emergencyRelation.trim()) return bad(f('emergencyRelation'), who + '請填寫與緊急聯絡人的關係');
        if (!p.emergencyPhone.trim()) return bad(f('emergencyPhone'), who + '請填寫緊急聯絡人電話');
        if (!phoneOk(p.emergencyCc, p.emergencyPhone, false)) return bad(f('emergencyPhone'), who + '緊急聯絡人電話格式不正確');
      }
      if (!CFG.NO_CLIMBING_GEAR && !p.ownShoes && !p.shoeSize) return bad(f('shoeSize'), who + '請選擇鞋子尺寸（或勾選自備' + SHOE + '）');
      if (!CFG.NO_CLIMBING_GEAR && !p.ownHarness && !String(p.height).trim()) return bad(f('height'), who + '請填寫身高（準備吊帶用）');
      if (!CFG.NO_CLIMBING_GEAR && !p.ownHarness && !String(p.weight).trim()) return bad(f('weight'), who + '請填寫體重（準備吊帶用）');
      if (!p.photoConsent) return bad(f('photoConsent'), who + '請選擇是否同意照片用於宣傳');
      if (p.photoConsent === '不同意' && !p.photoReason.trim()) return bad(f('photoReason'), who + '請簡單說明不同意的原因或可接受的範圍');
      if (needsHealth()) { // 回頭客帶入的舊資料若是空的，也要補填
        for (var h = 0; h < HEALTH_KEYS.length; h++) {
          var k = HEALTH_KEYS[h];
          if (!String(p[k] || '').trim()) return bad(f(k), who + '請填寫' + HEALTH_LABEL[k] + '（無請填「無」）');
        }
      }
    }
    return true;
  }

  /* 護照影本：圖片壓縮到長邊 2000px JPEG；PDF 直接讀取 */
  function readPassport(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > 8 * 1024 * 1024) return reject(new Error('檔案太大，請選擇 8MB 以內的檔案'));
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('檔案讀取失敗')); };
      fr.onload = function () {
        var url = fr.result;
        if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) {
          if (file.size > 5 * 1024 * 1024) return reject(new Error('PDF 請在 5MB 以內'));
          return resolve({ name: file.name, type: file.type || 'application/pdf', data: url.split(',')[1] });
        }
        var img = new Image();
        img.onload = function () {
          var s = Math.min(1, 2000 / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var out = c.toDataURL('image/jpeg', 0.85);
          resolve({ name: file.name.replace(/\.\w+$/, '') + '.jpg', type: 'image/jpeg', data: out.split(',')[1] });
        };
        img.onerror = function () { reject(new Error('圖片無法讀取，請改用 JPG／PNG 或 PDF')); };
        img.src = url;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------------- 送出 ---------------- */
  function payload(p) {
    var phone = function (cc, n) { n = String(n || '').trim(); return n ? (cc === '其他' ? n : cc + ' ' + n.replace(/^0(?=9)/, cc === '+886' ? '' : '0')) : ''; };
    var o = { customerId: p.customerId, changeIns: !!p.changeIns,
      phone: phone(p.phoneCc, p.phone),
      height: p.ownHarness ? '' : String(p.height).trim(), weight: p.ownHarness ? '' : String(p.weight).trim(), shoeSize: p.ownShoes ? '' : p.shoeSize,
      ownShoes: p.ownShoes, ownHarness: p.ownHarness, ownHelmet: p.ownHelmet,
      photoConsent: p.photoConsent, photoReason: p.photoConsent === '不同意' ? p.photoReason : '',
      dietary: p.dietary, medical: p.medical, medAllergy: p.medAllergy, otherAllergy: p.otherAllergy, exerciseType: p.exerciseType, exerciseFreq: p.exerciseFreq, experience: p.experience };
    if (CFG.NO_CLIMBING_GEAR) Object.assign(o, { height: '', weight: '', shoeSize: '', ownShoes: false, ownHarness: false, ownHelmet: false }); // 回頭客帶入的舊尺寸也不送出
    HEALTH_KEYS.forEach(function (k) { o[k] = needsHealth() ? String(o[k] || '').trim() : ''; }); // 社群日不收集，回頭客帶入的舊資料也不送出
    if (!p.customerId || p.changeIns) {
      Object.assign(o, { name: p.name.trim(), gender: p.gender, birthday: p.birthday, idType: p.idType, idNo: p.idNo.trim().toUpperCase(),
        nationality: p.idType === 'TW' ? '中華民國（台灣）' : p.nationality.trim(), passport: p.idType === 'TW' ? null : p.passport,
        address: p.address.trim(), emergencyName: p.emergencyName.trim(), emergencyRelation: p.emergencyRelation.trim(), emergencyPhone: phone(p.emergencyCc, p.emergencyPhone) });
    } else {
      o.name = p.known.name;
    }
    return o;
  }
  function submit() {
    var ci = $('#tpfCodeIn'); if (ci) F.code = ci.value.trim().toUpperCase(); // 以欄位目前內容為準
    if (!F.payMethod) return showErr('請選擇付款方式');
    if (!lenAll()) return;
    if (!$('#tpfAgree').checked) return showErr('請勾選「已閱讀並同意退費政策與注意事項」');
    F.busy = true; var nb = $('#tpfNext'); nb.disabled = true; nb.textContent = '送出中…';
    api.post({ action: 'book', lang: CFG.LANG, sessionId: F.s.id, late: LATE, meet: F.meet, code: F.code, verifyToken: F.token,
      contact: { email: F.email.trim(), phone: payload(F.persons[0]).phone }, payMethod: F.payMethod,
      agreePolicy: true, saveProfile: $('#tpfSave').checked, message: $('#tpfMsg').value, website: $('#tpfWebsite').value,
      participants: F.persons.map(payload) })
      .catch(function () { return { ok: false, error: '網路連線失敗，請再試一次' }; })
      .then(function (r) {
        F.busy = false; nb.disabled = false;
        if (!r.ok) { nb.textContent = '送出報名'; showErr(r.error); return; }
        r.payMethod = r.payMethod || F.payMethod;
        F.done = r; render();
      });
  }
  function submitPay() {
    if (!lenAll()) return;
    var em = F.email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return bad('[data-tpf-pay="email"]', '請填寫報名時的 Email');
    if (F.method === 'PayPal' && !F.payName.trim()) return bad('[data-tpf-pay="payName"]', '請填寫 PayPal 付款人姓名');
    if (F.method === '匯款') {
      if (!F.payDate) return bad('[data-tpf-pay="payDate"]', '請填寫匯款日期');
      if (!/^\d{5}$/.test(F.last5)) return bad('[data-tpf-pay="last5"]', '請填寫 5 位數的帳號末五碼');
    }
    F.busy = true; var nb = $('#tpfNext'); nb.disabled = true; nb.textContent = '送出中…';
    api.post({ action: 'report_payment', lang: CFG.LANG, bookingId: F.bookingId, email: em, method: F.method, last5: F.last5, payDate: F.payDate, payName: F.payName.trim() })
      .catch(function () { return { ok: false, error: '網路連線失敗，請再試一次' }; })
      .then(function (r) {
        F.busy = false; nb.disabled = false;
        if (!r.ok) { nb.textContent = '送出回報'; showErr(r.error); return; }
        F.done = r; render();
      });
  }

  /* ---------------- 事件 ---------------- */
  function onClick(e) {
    var t = e.target.closest('[data-tpf-notyet],[data-tpf-book],[data-tpf-close],[data-tpf-cnt],[data-tpf-paynow],[data-tpf-payedit],[data-tpf-refund],#tpfNext,#tpfBack,#tpfOtpSend,#tpfOtpVerify,#tpfCodeApply,#tpfEarlyUse');
    if (!t) return;
    if (t.hasAttribute('data-tpf-notyet')) { // v0.3.19：尚未開放的場次
      t.textContent = '報名尚未開始'; t.disabled = true;
      var nm = t.parentNode.querySelector('[data-tpf-notyet-msg]'); if (nm) nm.hidden = false;
      return;
    }
    if (t.hasAttribute('data-tpf-book')) return openBooking(t.getAttribute('data-tpf-book'));
    if (t.hasAttribute('data-tpf-close')) return hide();
    if (t.hasAttribute('data-tpf-refund')) {
      e.preventDefault();
      var rb = $('#tpfRefundBox');
      if (rb) { rb.hidden = !rb.hidden; if (!rb.hidden) rb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; } // 彈窗內展開，不清除已填資料
      hide(); if (window.openRefundTab) window.openRefundTab(e); return;
    }
    if (t.hasAttribute('data-tpf-payedit')) { F.done = null; render(); return; } // v0.3.23：更正回報內容
    if (t.hasAttribute('data-tpf-paynow')) {
      var em = F.email, pm = (F.done && F.done.payMethod === 'PayPal') ? 'PayPal' : '匯款';
      openPayReport(t.getAttribute('data-tpf-paynow')); F.email = em; F.method = pm; render(); return;
    }
    if (t.hasAttribute('data-tpf-cnt')) { F.count = Math.max(1, Math.min(F.s.maxPerBooking, F.count + Number(t.getAttribute('data-tpf-cnt')))); render(); requote(true); return; }
    if (t.id === 'tpfBack') { F.step--; render(); return; }
    if (t.id === 'tpfNext') {
      if (F.busy) return;
      if (F.mode === 'pay') return submitPay();
      if (F.step === 1) { F.step = 2; render(); return; }
      if (F.step === 2) { if (lenAll() && validateStep2()) { F.step = 3; render(); requote(); } return; }
      if (F.step === 3) return submit();
    }
    if (t.id === 'tpfOtpSend') {
      var email = $('#tpfOtpEmail').value.trim(); F.email = email;
      t.disabled = true;
      api.post({ action: 'otp_request', email: email, lang: CFG.LANG }).then(function (r) {
        t.disabled = false;
        var m = $('#tpfOtpMsg'); m.textContent = r.ok ? r.message : r.error; m.className = 'tpfHint' + (r.ok ? '' : ' err');
        if (r.ok) { $('#tpfOtpRow').style.display = 'flex'; $('#tpfOtpCode').focus(); }
      });
    }
    if (t.id === 'tpfOtpVerify') {
      t.disabled = true;
      api.post({ action: 'otp_verify', email: F.email, code: $('#tpfOtpCode').value.trim() }).then(function (r) {
        t.disabled = false;
        if (!r.ok) { var m = $('#tpfOtpMsg'); m.textContent = r.error; m.className = 'tpfHint err'; return; }
        F.token = r.verifyToken; F.people = r.people;
        var me = r.people.filter(function (p) { return p.self; })[0];
        if (me) applyKnown(0, me);
        render();
      });
    }
    if (t.id === 'tpfCodeApply') { F.code = $('#tpfCodeIn').value.trim().toUpperCase(); requote(); }
    if (t.id === 'tpfEarlyUse') { $('#tpfCodeIn').value = EARLY_CODE; F.code = EARLY_CODE; syncEarlyBtn(); requote(); }
  }
  function applyKnown(i, k) {
    var p = blankPerson();
    p.customerId = k.customerId; p.known = k; p.name = k.name; p.gender = k.gender || '';
    var ph = String(k.phone || ''), m = ph.match(/^(\+\d+)\s*(.*)$/);
    if (m && CC.indexOf(m[1]) >= 0) { p.phoneCc = m[1]; p.phone = m[2]; } else p.phone = ph;
    p.height = k.height || ''; p.weight = k.weight || ''; p.shoeSize = k.shoeSize || '';
    p.photoConsent = k.photoConsent || ''; p.photoReason = k.photoReason || '';
    Object.assign(p, k.health || {});
    F.persons[i] = p;
  }
  function onChange(e) {
    var t = e.target;
    if (t.name === 'tpfMeet') { F.meet = t.value; render(); requote(true); return; }
    if (t.name === 'tpfPayM') { F.payMethod = t.value; F.code = $('#tpfCodeIn').value.trim().toUpperCase(); F.message = $('#tpfMsg').value; F.agree = $('#tpfAgree').checked; F.save = $('#tpfSave').checked; render(); requote(); return; } // 付款方式會影響優惠碼：重新試算
    if (t.name === 'tpfPayR') { F.method = t.value; render(); return; }
    if (t.id === 'tpfAgree') { F.agree = t.checked; return; }
    if (t.id === 'tpfSave') { F.save = t.checked; return; }
    if (t.hasAttribute('data-tpf-pick')) {
      var i = Number(t.getAttribute('data-tpf-pick')), k = F.people.filter(function (x) { return x.customerId === t.value; })[0];
      var dup = k && F.persons.some(function (p, j) { return j !== i && p.customerId === k.customerId; });
      if (dup) { t.value = F.persons[i].customerId; return showErr(k.name + ' 已經在其他欄位選過了'); }
      if (k) applyKnown(i, k); else F.persons[i] = blankPerson();
      render(); var el = $('#tpfP' + i); if (el) el.scrollIntoView({ block: 'start' });
      return;
    }
    var f = t.getAttribute('data-f');
    if (f) {
      var p = F.persons[Number(t.getAttribute('data-i'))];
      if (t.type === 'checkbox') p[f] = t.checked;
      else if (t.type === 'file') {
        var file = t.files && t.files[0];
        if (!file) return;
        readPassport(file).then(function (r) { p.passport = r; p.passportName = file.name; keepScroll(); })
          .catch(function (err) { t.value = ''; p.passport = null; p.passportName = ''; showErr(err.message); });
        return;
      } else p[f] = t.value;
      if (/^(idType|ownShoes|ownHarness|photoConsent|changeIns)$/.test(f)) keepScroll();
    }
  }
  function keepScroll() { var y = body.scrollTop; render(); body.scrollTop = y; }
  function onInput(e) {
    var t = e.target, f = t.getAttribute('data-f');
    if (f && t.type !== 'checkbox' && t.type !== 'file' && t.tagName !== 'SELECT') F.persons[Number(t.getAttribute('data-i'))][f] = t.value;
    if (t.hasAttribute('data-tpf-email')) F.email = t.value;
    if (t.hasAttribute('data-tpf-pay')) F[t.getAttribute('data-tpf-pay')] = t.value;
    if (t.id === 'tpfMsg') F.message = t.value;
    if (t.id === 'tpfCodeIn') { // 修改優惠碼就清掉舊的錯誤；清空等於取消優惠碼
      var cm = $('#tpfCodeMsg'); if (cm) { cm.textContent = '請確認折扣碼大小寫與拼字正確。'; cm.className = 'tpfHint'; }
      t.classList.remove('bad'); var ce = $('#tpfErr'); if (ce) ce.style.display = 'none';
      if (!t.value.trim() && F.code) { F.code = ''; requote(); }
    }
    if (t.hasAttribute('data-max')) lenCheck(t);
  }

  /* ---------------- 啟動 ---------------- */
  function mountModal() {
    var div = document.createElement('div');
    div.innerHTML =
      '<div class="tpfModal" id="tpfModal" aria-hidden="true"><div class="tpfBackdrop" data-tpf-close></div>' +
      '<div class="tpfPanel" role="dialog" aria-modal="true" aria-labelledby="tpfTitle">' +
      '<div class="tpfHead"><div><h3 id="tpfTitle">報名</h3><div class="s" id="tpfSub"></div></div><button class="tpfX" type="button" data-tpf-close aria-label="關閉">×</button></div>' +
      '<div class="tpfSteps" id="tpfSteps"><span></span><span></span><span></span></div>' +
      '<div class="tpfStepNames" id="tpfStepNames"><span>1 場次與人數</span><span>2 參加者資料</span><span>3 付款與確認</span></div>' +
      '<div class="tpfBody" id="tpfBody"></div>' +
      '<div class="tpfFoot"><button class="tpfBtn ghost" type="button" id="tpfBack">上一步</button><div class="sum" id="tpfSum"></div><button class="tpfBtn main" type="button" id="tpfNext">下一步</button></div>' +
      '</div></div>' +
      '<div class="tpfSticky" id="tpfSticky"><div class="p"><span id="tpfStickyPrice">' + (CFG.HIDE_PRICE ? (CFG.ALL_NOT_YET ? '報名尚未開始' : '') : CFG.BASE_PRICE ? nt(CFG.BASE_PRICE) : '') + '</span>' + (CFG.HIDE_PRICE ? '<small>先看看場次日期</small>' : '<small>' + (CFG.NO_CLIMBING_GEAR ? '每人・含保險' : '每人・含裝備與保險') + '</small>') + '</div><a class="tpfBtn cta" href="#booking-form">選擇日期</a></div>';
    while (div.firstChild) document.body.appendChild(div.firstChild);
    modal = $('#tpfModal'); body = $('#tpfBody');
  }

  document.addEventListener('DOMContentLoaded', function () {
    mountModal();
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) hide(); });
    var mt = $('#tpfModeText');
    if (mt) mt.textContent = '已連接測試試算表（測試模式下信件只寄到管理員信箱）。';
    if (PAY_ID) openPayReport(PAY_ID); // 從信件「回報付款」進來：立刻打開回報畫面，不等場次載入
    loadSessions();
  });
})();
