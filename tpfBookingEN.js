/* =========================================================
   Booking widget (English, test) longdongBookingTestEN.js — generated from longdongBookingTest.js; do not edit by hand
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
    ACTIVITY: 'Longdong Beginner Rock Climbing',
    LINE_ID: '@254yakyj',
    LINE_URL: 'https://lin.ee/D1jlWHsF',
    REFUND_ANCHOR: '#ldTabs',
    LANG: 'en',
    DURATION: 'About 5–6 hours',
    HERO_NOTE: null, // 沒給就依 BASE_PRICE 產生（龍洞預設文案只在沒有 BASE_PRICE 時使用）
    BASE_PRICE: null, // 該活動原價：底部固定列在場次載入前／沒有可報名場次時顯示
    CODE: '', // 活動代碼（例：DPY）；有給就用代碼取場次，不只靠中文名稱
    HIDE_PRICE: false, // true＝頁面不顯示任何價格（場次卡片、底部列、接駁加價）
    ALL_NOT_YET: false, // true＝這頁所有站內場次都顯示「報名尚未開始」（官網先上線、還沒接正式後端時用）
    NO_CLIMBING_GEAR: false, // true＝健行等不需要攀岩裝備的活動：不顯示「裝備」區塊、不檢查鞋號／身高／體重，送出時一律留空
    NO_HEALTH_INFO: false, // true＝社群日等不收集健康與飲食資訊的活動：不顯示這 4 欄、不檢查、送出時留空（名稱或代碼是社群日、免費場次也會自動排除）
    COUNT_NOTE: '', // 人數選擇旁的提示小字；有填就取代「超過 5 位詢問包團」那句
    MEET: null // 單一集合點的活動：{ time: '09:00', place: 'Roadside parking area at DaPao Climbing Area', note: '…' }；null = 龍洞（龍洞集合／南港接駁）
  }, window.TPF_BOOKING || {});
  if (CFG.HERO_NOTE == null) CFG.HERO_NOTE = CFG.BASE_PRICE ? 'Regular NT$' + Number(CFG.BASE_PRICE).toLocaleString('en-US') + ' / person' : 'Regular NT$5,000 / person · Early-bird and group discounts applied automatically';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var FROM_PRE = 'From ', FROM_POST = ''; // 「NT$x 起」
  var nt = function (n) { return 'NT$' + Number(n || 0).toLocaleString('en-US'); };
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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
      '<b>Until Dec 31 only — 2027 early-bird lowest price.</b> Enter code <b>' + EARLY_CODE + '</b> in the “Discount code” field on the last step to pay just <b>' + nt(CFG.EARLY_PROMO_PRICE) + '</b>/person (cannot be combined with other discounts).' + '</div>';
  }
  function earlyBtn(s) {
    return !earlyPromoFor(s) ? '' : '<button class="tpfBtn ghost" type="button" id="tpfEarlyUse" style="margin-top:10px;border-color:#e0761f;color:#b3390c' + (F.code === EARLY_CODE ? ';display:none' : '') + '">' +
      'Use ' + EARLY_CODE + ' (' + nt(CFG.EARLY_PROMO_PRICE) + '/person)' + '</button>';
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

  var CC = ['+886', '+852', '+853', '+86', '+81', '+82', '+65', '+60', '+66', '+63', '+84', '+62', '+1', '+44', '+61', '+64', '+49', '+33', 'Other'];
  var SHOES = ['22 (EU34 / US5)', '22.5 (EU35 / US5.5)', '23 (EU36 / US6)', '23.5 (EU37 / US6.5)', '24 (EU38 / US7)', '24.5 (EU39 / US7.5)', '25 (EU40 / US8)', '25.5 (EU41 / US8.5)', '26 (EU42 / US9)', '26.5 (EU43 / US9.5)', '27 (EU44 / US10)', '27.5 (EU45 / US10.5)', '28 (EU46 / US11)'];
  var ID_TYPES = [
    ['TW', 'Taiwan National ID Card (for Taiwan citizens)'],
    ['ARC', 'ARC / APRC (Alien Resident Certificate / Alien Permanent Resident Certificate)'],
    ['NONE', 'None (foreign visitor, using passport)']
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
  var SHOE = CFG.SHOE || 'climbing shoes'; // 鞋子名稱：溪降活動用「溯溪鞋」
  var PRIVATE_PRICE = CFG.PRIVATE_PRICE != null ? Number(CFG.PRIVATE_PRICE) : (CFG.MEET ? 0 : 20000);
  function dp(s) {
    var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)));
    return { md: (+s.slice(5, 7)) + '/' + (+s.slice(8)), wd: '' + WD[d.getUTCDay()], wd1: WD[d.getUTCDay()], yr: s.slice(0, 4) };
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
      if (hasShuttle(s)) a += ' / ' + s.meetShuttle + (withFee ? ' (+' + nt(s.shuttle) + ') ' : '');
      return a;
    }
    return s.meetLongdong + ' meet at Longdong · ' + s.meetNangang + ' Transport by car from Nangang' + (withFee ? ' (+' + nt(s.shuttle) + ') ' : '');
  }
  function hasShuttle(s) { return !!(CFG.MEET && s.shuttle > 0 && s.meetShuttle); }
  /* 每筆最多 2 人的活動（groupN＝2）專用價格說明；其他活動回傳 null，沿用原本文字 */
  function pairPrice(s) {
    if (s.groupN !== 2 || !s.p2) return null;
    var name = s.earlyLabel === '超早鳥' ? 'Super early bird' : 'Early bird';
    if (s.nowPrice < s.p2) { // 超早鳥已比雙人價便宜：1 人、2 人同價
      var same = 'same price for 1 or 2 people, already lower than the ' + nt(s.p2) + ' pair rate';
      return { note: (s.earlyUntil ? name + ' until <b>' + md(s.earlyUntil) + '</b> · ' : '') + same,
        hint: (s.earlyUntil ? name : 'Current price') + ': ' + nt(s.nowPrice) + ' per person (' + same + ').' };
    }
    var pair = 'Two people together: ' + nt(s.p2) + ' per person', early = s.earlyUntil && s.nowPrice < s.basePrice;
    return { note: (early ? name + ' until <b>' + md(s.earlyUntil) + '</b> · ' : '') + pair + ' (max 2 per booking)',
      hint: 'One person: ' + nt(s.nowPrice) + (early ? ' (' + name.toLowerCase() + ' until ' + md(s.earlyUntil) + '; regular ' + nt(s.basePrice) + ')' : ' (regular price)') + '. ' + pair + '.' };
  }

  function card(s) {
    var d = dp(s.date);
    var head = '<div class="tpfDate"><span class="md">' + rangeMd(s) + '</span><span class="wd">' + (multi(s) ? d.wd + ' start · multi-day' : d.wd) + '</span><span class="yr">' + d.yr + '</span></div>';
    if (s.notYet) { // v0.3.19：列出場次但尚未開放報名
      return '<div class="tpfCard isOff">' + head +
        '<div class="tpfMeet">' + esc(meetLine(s, s.method !== 'fillout')) + '</div>' +
        '<div class="tpfTags"><span class="tpfTag muted">Registration not open yet</span></div>' +
        (s.basePrice && !CFG.HIDE_PRICE ? '<div class="tpfPrice"><div class="now">' + nt(s.basePrice) + ' <small>/ person</small></div></div>' : '') +
        '<button type="button" class="tpfBtn cta" data-tpf-notyet>Book this date</button>' +
        '<div class="tpfNote" data-tpf-notyet-msg hidden style="margin-top:10px;font-size:14px;line-height:1.6;color:#7a4a00">Registration has not opened yet — stay tuned! Questions? <a href="' + esc(CFG.LINE_URL) + '" target="_blank" rel="noopener">Message us on LINE</a>.</div></div>';
    }
    if (s.method === 'fillout') {
      return '<div class="tpfCard' + (s.closed ? ' isOff' : '') + '">' + head +
        '<div class="tpfMeet">' + esc(meetLine(s, false)) + '</div>' +
        '<div class="tpfTags">' + (s.closed ? '<span class="tpfTag muted">Online booking closed</span>' : s.grouped ? '<span class="tpfTag ok">✓ Confirmed to run</span>' : '<span class="tpfTag">Open</span>') + '</div>' +
        (CFG.HIDE_PRICE ? '' : '<div class="tpfPrice"><div class="now">' + nt(s.basePrice) + ' <small>/ person</small></div><div class="note">Enter discount codes in the booking form</div></div>') +
        (s.closed ? lineBtn('Ask on LINE about a late booking') : '<a class="tpfBtn cta" href="' + esc(s.link) + '" target="_blank" rel="noopener">Book now ↗</a>') + '</div>';
    }
    var full = s.left <= 0, closed = s.closed && !full, tags = [];
    if (s.late) tags.push('<span class="tpfTag warn">Late-booking link</span>');
    if (full) { if (s.grouped) tags.push('<span class="tpfTag ok">✓ Confirmed to run</span>'); tags.push('<span class="tpfTag muted">Full</span>'); } // 額滿也顯示已成團
    else if (closed) tags.push('<span class="tpfTag muted">Online booking closed</span>');
    else {
      tags.push(s.grouped ? '<span class="tpfTag ok">✓ Confirmed to run</span>' : '<span class="tpfTag">Open</span>');
      if (s.left <= 3) tags.push('<span class="tpfTag warn">Almost full · ' + s.left + ' left</span>');
      else if (s.left <= 6) tags.push('<span class="tpfTag">' + s.left + ' left</span>'); // 剩 6 位以下才顯示名額
    }
    var grpTxt = s.groupPrice < s.basePrice ? s.groupN + '+ people: ' + nt(s.groupPrice) : '';
    var note = s.earlyUntil ? (s.earlyLabel === '超早鳥' ? 'Super early bird until <b>' : 'Early-bird price until <b>') + md(s.earlyUntil) + '</b>' + (grpTxt ? ' · ' + grpTxt : '')
      : (s.p2 ? 'Group discounts from 2 people' + (grpTxt ? ' · ' + grpTxt : '') : grpTxt);
    var pp = pairPrice(s); if (pp) note = pp.note;
    var btn = '<button type="button" class="tpfBtn cta" data-tpf-book="' + esc(s.id) + '">Book this date</button>';
    if (full) btn = lineBtn('Join the waitlist on LINE');
    else if (closed) btn = lineBtn('Ask on LINE about a late booking');
    return '<div class="tpfCard' + (full || closed ? ' isOff' : '') + '">' + head +
      '<div class="tpfMeet">' + esc(meetLine(s, true)) + '</div>' +
      '<div class="tpfTags">' + tags.join('') + '</div>' +
      '<div class="tpfPrice"><div class="now">' + nt(s.nowPrice) + ' <small>/ person' + (s.nowLabel ? ' · ' + esc(s.nowLabel) : '') + '</small> ' +
      (s.nowPrice < s.basePrice ? '<span class="was">' + nt(s.basePrice) + '</span>' : '') + '</div><div class="note">' + note + '</div></div>' + btn + '</div>';
  }

  function loadSessions() {
    var grid = $('#tpfGrid');
    grid.innerHTML = '<div class="tpfLoading">⏳ Loading the latest dates and availability…</div><div class="tpfSkel"></div><div class="tpfSkel"></div><div class="tpfSkel"></div>';
    var q = CFG.CODE ? { action: 'sessions', code: CFG.CODE, lang: CFG.LANG } : { action: 'sessions', activity: CFG.ACTIVITY, lang: CFG.LANG };
    if (LATE) q.late = LATE;
    return api.get(q).then(function (r) {
      if (!r.ok) throw new Error(r.error);
      SESSIONS = r.sessions; REFUND_HTML = r.refundHtml || '';
      if (CFG.ALL_NOT_YET) SESSIONS.forEach(function (s) { if (s.method === 'native') s.notYet = true; });
      $('#tpfLead').textContent = CFG.ALL_NOT_YET ? 'Registration for these dates has not opened yet. Once it opens, you can book online right here.' : 'Prices are calculated automatically by booking date and group size. Online booking closes ' + r.cutoffDays + ' days before the activity. Your spots are held for ' + r.holdDays + ' days after you submit; your booking is confirmed once you pay and receive our booking confirmation email.';
      if (!SESSIONS.length) throw new Error('no sessions');
      var FIRST = 6;
      grid.innerHTML = SESSIONS.map(function (s, i) { return card(s).replace('<div class="tpfCard', '<div' + (i >= FIRST ? ' hidden' : '') + ' class="tpfCard'); }).join('') +
        (SESSIONS.length > FIRST ? '<div class="tpfMoreWrap"><button type="button" class="tpfBtn ghost" id="tpfShowAll">Show all ' + SESSIONS.length + ' dates ▾</button></div>' : '');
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
      grid.innerHTML = '<div class="tpfFallback">' + (e && e.message === 'no sessions' ? 'No dates are open for booking right now. To hear about the next one, message us on ' : 'Contact us for upcoming dates: ') + '<a href="' + esc(CFG.LINE_URL) + '" target="_blank" rel="noopener">LINE →</a>' + (CFG.MEET ? '' : '<br>or book a <a href="#private-group">private trip on your own date</a>') + '</div>';
    });
  }

  /* 健康與飲食資訊：所有活動必填，社群日除外（與 Code.gs 的 needsHealth_ 相同規則） */
  var HEALTH_KEYS = ['medical', 'medAllergy', 'otherAllergy', 'dietary'];
  var HEALTH_LABEL = { medical: 'medical history', medAllergy: 'medication allergies', otherAllergy: 'other / food allergies', dietary: 'dietary preferences' };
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
    $('#tpfTitle').textContent = 'Book: ' + rangeMd(s) + ' (' + d.wd1 + (multi(s) ? ' start' : '') + ') ' + (CFG.TITLE || CFG.ACTIVITY);
    $('#tpfSub').textContent = s.date.replace(/-/g, '/') + (multi(s) ? '–' + s.endDate.replace(/-/g, '/') : '') + (CFG.DURATION ? ' · ' + CFG.DURATION : '') + (s.late ? ' · late booking' : '');
    show(); render(); requote();
  }
  function openPayReport(id) {
    F = { mode: 'pay', bookingId: id, email: '', method: 'Bank transfer', last5: '', payDate: '', payName: '', done: null, busy: false };
    $('#tpfTitle').textContent = 'Report payment';
    $('#tpfSub').textContent = 'Booking ID ' + id;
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
    el.textContent = 'Report payment' + ' (' + id + ') ';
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
    if (b) { b.disabled = on; b.textContent = on ? 'Checking…' : 'Apply'; }
    if (on && m && F.code) { m.className = 'tpfHint'; m.innerHTML = '<span class="tpfSpin" aria-hidden="true"></span>Checking…'; }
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
  function quoteFail(msg) { var m = F.step === 3 && F.code && $('#tpfCodeMsg'); if (m) { m.textContent = msg || 'Could not update the price — please tap “Apply” to try again'; m.className = 'tpfHint err'; } }
  function renderSum() {
    var q = F.quote;
    if (F.mode === 'book' && q && !F.done && q.count != null && Number(q.count) !== F.count) { $('#tpfSum').innerHTML = '<small>Calculating…</small>'; return; }
    $('#tpfSum').innerHTML = (F.mode === 'book' && q && !F.done) ? '<b>' + nt(q.total) + '</b><small>' + F.count + (F.count === 1 ? ' person' : ' people') + (q.autoLabel ? ' · ' + esc(q.autoLabel) : '') + (q.code ? ' · ' + esc(q.code) : '') + (q.shuttlePer ? ' · incl. transport by car' : '') + '</small>' : '';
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
    next.textContent = !isBook ? 'Submit report' : (F.step === 3 ? 'Submit booking' : 'Next');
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
  function lenMsg(t) { var n = t.value.length, max = Number(t.getAttribute('data-max')); return n > max ? 'Max ' + max + ' characters (currently ' + n + '). Please shorten it.' : ''; }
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
    if (s.p2) tiers.push('2 people: ' + nt(s.p2));
    if (s.p3) tiers.push('3 people: ' + nt(s.p3));
    if (s.groupPrice < s.basePrice) tiers.push(s.groupN + '+ people: ' + nt(s.groupPrice));
    var meetHtml = hasShuttle(s)
      ? '<div class="tpfH">How to get there</div>' +
        opt('tpfMeet', 'longdong', 'On your own: ' + s.meetDirect, CFG.MEET.note || '', F.meet) +
        opt('tpfMeet', 'shuttle', 'Transport by car from Taipei: ' + s.meetShuttle, 'Extra ' + nt(s.shuttle) + ' per person; the transport fee is never discounted', F.meet)
      : CFG.MEET
      ? '<div class="tpfH">Meeting point</div><p class="tpfHint" style="margin-top:0"><b>' + esc(meetLine(s)) + '</b>' + (CFG.MEET.note ? '<br>' + esc(CFG.MEET.note) : '') + '</p>'
      : '<div class="tpfH">How to get there</div>' +
        opt('tpfMeet', 'longdong', s.meetLongdong + ' Meet at Longdong', 'Hemei Elementary School or another Longdong parking lot; the exact spot is emailed 3 days before', F.meet) +
        opt('tpfMeet', 'shuttle', s.meetNangang + ' Meet at Nangang Station (round-trip transport by car from Taipei)', 'Extra ' + nt(s.shuttle) + ' per person; the transport fee is never discounted', F.meet);
    return earlyTip(s) + meetHtml +
      '<div class="tpfH">Number of people</div>' +
      '<div class="tpfStepper"><button type="button" data-tpf-cnt="-1"' + (F.count <= 1 ? ' disabled' : '') + ' aria-label="Fewer">−</button><output>' + F.count + '</output><button type="button" data-tpf-cnt="1"' + (F.count >= max ? ' disabled' : '') + ' aria-label="More">＋</button></div>' +
      '<p class="tpfHint">' + s.left + (s.left === 1 ? ' spot' : ' spots') + ' left on this date. ' + (pairPrice(s) ? esc(pairPrice(s).hint) + ' ' : tiers.length ? tiers.join(', ') + (s.earlyUntil ? ' (whichever is lower vs. early bird)' : '') + '. ' : '') + (PRIVATE_PRICE ? 'Private groups are also available at ' + nt(PRIVATE_PRICE) + ' (up to 6 people) — message us to ask.' : (s.left > 5 && !CFG.COUNT_NOTE ? 'More than 5 people? Message us about a private group.' : '')) + '</p>' +
      (CFG.COUNT_NOTE ? '<p class="tpfHint" id="tpfCountNote">' + esc(CFG.COUNT_NOTE) + '</p>' : '') +
      '<div class="tpfH">Joined us before? <small>(optional)</small></div>' +
      (F.people.length ? '<p class="tpfHint ok">✓ Loaded details for ' + F.people.length + (F.people.length === 1 ? ' person' : ' people') + ' — you can pick them in the next step.</p>' :
      '<div class="tpfBox"><div style="font-size:14px;line-height:1.6;margin-bottom:8px">Enter the email you used last time. We\'ll send a 6-digit code, then fill in your insurance details automatically.</div>' +
      '<div class="tpfRow"><input class="tpfI" type="email" id="tpfOtpEmail" placeholder="you@example.com" value="' + esc(F.email) + '" autocomplete="email"><button class="tpfBtn ghost" type="button" id="tpfOtpSend">Send code</button></div>' +
      '<div class="tpfRow" id="tpfOtpRow" style="margin-top:8px;display:none"><input class="tpfI" inputmode="numeric" id="tpfOtpCode" placeholder="6-digit code" maxlength="6"><button class="tpfBtn main" type="button" id="tpfOtpVerify">Verify</button></div>' +
      '<p class="tpfHint" id="tpfOtpMsg">If you\'ve only joined our free community events, we don\'t have your insurance details — just tap "Next" and fill them in.</p></div>');
  }

  /* ---- 步驟 2：每位參加者 ---- */
  function step2() {
    while (F.persons.length < F.count) F.persons.push(blankPerson());
    F.persons.length = F.count;
    var used = {};
    F.persons.forEach(function (p) { if (p.customerId) used[p.customerId] = 1; });
    var html = '<p class="tpfHint" style="margin-top:0">Fields marked <b style="color:#c0392b">*</b> are required. ID/passport number, date of birth and address are used only for activity insurance and are visible only to the staff handling it.</p>';
    html += F.persons.map(function (p, i) { return personHtml(p, i, used); }).join('');
    return html + '<div class="tpfErr" id="tpfErr"></div>';
  }
  function A(i, f) { return 'data-i="' + i + '" data-f="' + f + '"'; }
  function personHtml(p, i, used) {
    var h = '<div class="tpfPerson" id="tpfP' + i + '"><div class="ph"><b>Participant ' + (i + 1) + '</b>' + (i === 0 ? '<span class="tpfBadge">Main contact</span>' : '') + '</div>';
    if (F.people.length) {
      h += sel('data-tpf-pick="' + i + '" style="margin:8px 0 4px"', F.people.map(function (x) {
        return [x.customerId, x.name + (x.self ? ' (me)' : '') + (used[x.customerId] && p.customerId !== x.customerId ? ' · selected' : '')];
      }), p.customerId, p.customerId ? 'Enter a new participant instead' : '— Use saved details —');
    }
    var k = p.known, showIns = !p.customerId || p.changeIns;

    /* 基本資料（保險用） */
    h += '<div class="tpfSec">Basic details (for insurance)</div>';
    if (p.customerId) {
      h += '<div class="tpfKnown">' + esc(k.name) + ' · ' + esc(k.gender || '') + ' · ' + esc(k.idTypeLabel) + ' ' + esc(k.idMasked) + ' · Born ' + esc(k.birthMasked) +
        '<br>Emergency contact: ' + esc(k.emergencyName) + ' (' + esc(k.emergencyRelation || '') + ') ' + esc(k.emergencyPhoneMasked) + '</div>' +
        '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'changeIns') + (p.changeIns ? ' checked' : '') + '> My insurance details changed (ID, address, emergency contact, etc.) — let me re-enter them</label>';
    }
    if (showIns) {
      h += '<label class="tpfL">Full name (as in passport) <em>*</em></label>' + inp(A(i, 'name') + ' maxlength="60" autocomplete="' + (i === 0 ? 'name' : 'off') + '"', p.name) +
        '<div class="tpfRow wrapS"><div><label class="tpfL">Gender <em>*</em></label>' + sel(A(i, 'gender'), [['男', 'Male'], ['女', 'Female']], p.gender, 'Please select') + '</div>' +
        '<div><label class="tpfL">Date of birth <em>*</em></label><input class="tpfI" type="date" ' + A(i, 'birthday') + ' value="' + esc(p.birthday) + '" max="' + new Date().toISOString().slice(0, 10) + '"></div></div>' +
        '<label class="tpfL">Which type of Taiwan identification do you hold? <em>*</em></label>' + sel(A(i, 'idType'), ID_TYPES, p.idType, 'Please select');
      if (p.idType === 'TW') {
        h += '<label class="tpfL">Taiwan National ID number <em>*</em> <small>for insurance only</small></label>' + inp(A(i, 'idNo') + ' maxlength="10" placeholder="A123456789"', p.idNo, ' tpfUpper');
      } else if (p.idType === 'ARC' || p.idType === 'NONE') {
        h += '<label class="tpfL">' + (p.idType === 'ARC' ? 'ARC / APRC number' : 'Passport number') + ' <em>*</em> <small>for insurance only</small></label>' + inp(A(i, 'idNo') + ' maxlength="30"', p.idNo, ' tpfUpper') +
          '<p class="tpfHint">Foreign participants: please use your ARC number if you have one; otherwise your passport number.</p>' +
          '<label class="tpfL">Nationality <em>*</em></label>' + inp(A(i, 'nationality') + ' maxlength="60" placeholder="e.g. United States"', p.nationality) +
          '<label class="tpfL">Passport copy upload <em>*</em></label>' +
          '<input class="tpfI" type="file" accept="image/*,application/pdf" ' + A(i, 'passport') + '>' +
          (p.passportName ? '<p class="tpfHint ok">✓ Selected: ' + esc(p.passportName) + '</p>' : '') +
          '<p class="tpfHint">This activity requires special activity insurance. Under current Taiwan rules, foreign participants must upload a clear passport copy for the insurance. Images or PDF, up to 5MB.</p>';
      }
    }

    /* 聯絡資料 */
    h += '<div class="tpfSec">Contact details</div>';
    h += '<label class="tpfL">Mobile number ' + (i === 0 ? '<em>*</em>' : '<small>(optional)</small>') + '</label><div class="tpfRow"><div class="tpfCc">' + sel(A(i, 'phoneCc'), CC, p.phoneCc) + '</div>' + inp(A(i, 'phone') + ' type="tel" maxlength="20" autocomplete="' + (i === 0 ? 'tel-national' : 'off') + '"', p.phone) + '</div>';
    if (i === 0) h += '<label class="tpfL">Email <em>*</em> <small>booking and payment emails are sent here</small></label>' + inp('data-tpf-email type="email" autocomplete="email"', F.email);
    if (showIns) {
      h += '<label class="tpfL">Address <em>*</em> <small>for insurance — please include the district and city; a postal code helps</small></label>' + inp(A(i, 'address') + ' maxlength="150" placeholder="e.g. No. 1, Sec. 4, Roosevelt Rd., Da&#39;an Dist., Taipei City 106" autocomplete="' + (i === 0 ? 'street-address' : 'off') + '"', p.address) +
        '<div class="tpfRow wrapS"><div><label class="tpfL">Emergency contact name <em>*</em></label>' + inp(A(i, 'emergencyName') + ' maxlength="60"', p.emergencyName) + '</div>' +
        '<div><label class="tpfL">Relationship <em>*</em></label>' + inp(A(i, 'emergencyRelation') + ' maxlength="30" placeholder="e.g. mother, spouse, friend"', p.emergencyRelation) + '</div></div>' +
        '<label class="tpfL">Emergency contact phone <em>*</em></label><div class="tpfRow"><div class="tpfCc">' + sel(A(i, 'emergencyCc'), CC, p.emergencyCc) + '</div>' + inp(A(i, 'emergencyPhone') + ' type="tel" maxlength="20"', p.emergencyPhone) + '</div>' +
        '<p class="tpfHint">Please choose someone who is not joining the activity.</p>';
    }

    /* 裝備尺寸 */
    if (!CFG.NO_CLIMBING_GEAR) {
    h += '<div class="tpfSec">Gear</div>' +
      '<div class="tpfChecks">' +
      '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'ownShoes') + (p.ownShoes ? ' checked' : '') + '> I will bring my own ' + SHOE + '</label>' +
      '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'ownHarness') + (p.ownHarness ? ' checked' : '') + '> I will bring my own harness</label>' +
      '<label class="tpfCheck"><input type="checkbox" ' + A(i, 'ownHelmet') + (p.ownHelmet ? ' checked' : '') + '> I will bring my own helmet</label></div>';
    if (!p.ownShoes) h += '<label class="tpfL">Foot length <em>*</em> <small>for ' + SHOE + '</small></label>' + sel(A(i, 'shoeSize'), SHOES, p.shoeSize, 'Please select (foot length in cm)');
    if (!p.ownHarness) {
      h += '<div class="tpfRow"><div><label class="tpfL">Height <em>*</em> <small>cm or inches</small></label>' + inp(A(i, 'height') + ' inputmode="decimal" placeholder="e.g. 165cm"', p.height) + '</div>' +
        '<div><label class="tpfL">Weight <em>*</em> <small>kg or lb</small></label>' + inp(A(i, 'weight') + ' inputmode="decimal" placeholder="e.g. 55kg"', p.weight) + '</div></div>' +
        '<p class="tpfHint">Height and weight are only used to prepare the right harness and gear.</p>';
    }
    }

    /* 照片 */
    h += '<div class="tpfSec">Photos</div><label class="tpfL">Do you agree to allow photos and videos taken during the event to be used for promotional purposes? <em>*</em></label>' +
      sel(A(i, 'photoConsent'), [['同意', 'Yes, I agree.'], ['不同意', 'No, I do not agree (please explain below).']], p.photoConsent, 'Please select');
    if (p.photoConsent === '不同意') h += '<label class="tpfL">Reason & acceptable conditions <em>*</em> <small>we will remind instructors</small></label>' + inp(A(i, 'photoReason') + ' placeholder="e.g. photos from behind are OK, no face"', p.photoReason);

    /* 健康與飲食資訊（必填，社群日除外） */
    if (needsHealth()) {
      h += '<div class="tpfSec">Health &amp; Dietary Information</div><p class="tpfHint">Please fill in every field. Enter "None" if it does not apply.</p>' +
        '<div class="tpfRow wrapS"><div><label class="tpfL">Medical history <em>*</em></label>' + inp(A(i, 'medical') + ' placeholder="Enter &quot;None&quot; if none; e.g. asthma, blood pressure meds"', p.medical) + '</div>' +
        '<div><label class="tpfL">Medication allergies <em>*</em></label>' + inp(A(i, 'medAllergy') + ' placeholder="Enter &quot;None&quot; if none; e.g. penicillin, NSAIDs"', p.medAllergy) + '</div></div>' +
        '<div class="tpfRow wrapS"><div><label class="tpfL">Other / food allergies <em>*</em></label>' + inp(A(i, 'otherAllergy') + ' placeholder="Enter &quot;None&quot; if none; e.g. nuts, seafood, bee stings"', p.otherAllergy) + '</div>' +
        '<div><label class="tpfL">Dietary preferences <em>*</em></label>' + inp(A(i, 'dietary') + ' placeholder="Enter &quot;None&quot; if none; e.g. vegetarian, no beef"', p.dietary) + '</div></div>';
    }

    /* 運動與戶外經驗（選填） */
    var hasHealth = p.exerciseType || p.exerciseFreq || p.experience;
    h += '<details class="tpfMore"' + (hasHealth ? ' open' : '') + '><summary>Exercise &amp; outdoor experience (optional)</summary>' +
      '<div class="tpfRow wrapS"><div><label class="tpfL">Type of exercise</label>' + inp(A(i, 'exerciseType'), p.exerciseType) + '</div>' +
      '<div><label class="tpfL">Exercise frequency</label>' + inp(A(i, 'exerciseFreq') + ' placeholder="e.g. twice a week"', p.exerciseFreq) + '</div></div>' +
      '<label class="tpfL">Hiking / climbing experience</label>' + inp(A(i, 'experience') + ' placeholder="e.g. none, a few gym bouldering sessions"', p.experience) +
      '</details>';
    return h + '</div>';
  }

  /* ---- 步驟 3：付款與確認 ---- */
  function step3() {
    return '<div class="tpfH">Payment method <em style="color:#c0392b;font-style:normal">*</em></div>' +
      opt('tpfPayM', 'Bank transfer', 'Bank transfer (Taiwan bank account required)', 'We\'ll show the account details after you submit; report the last 5 digits of your account after transferring', F.payMethod) +
      opt('tpfPayM', 'PayPal', 'PayPal (for those without a Taiwan bank account)', 'We\'ll show a PayPal link after you submit; report the payer name and email after paying', F.payMethod) +
      '<div class="tpfH">Discount code <small>(optional)</small></div>' +
      '<div class="tpfRow"><input class="tpfI tpfUpper" id="tpfCodeIn" value="' + esc(F.code) + '"><button class="tpfBtn ghost" type="button" id="tpfCodeApply">Apply</button></div>' +
      earlyBtn(F.s) +
      '<p class="tpfHint" id="tpfCodeMsg">Please check the capitalization and spelling of your code.</p>' +
      '<div class="tpfH">Price breakdown</div><div id="tpfPriceBox"></div>' +
      '<div class="tpfH">Additional notes <small>(optional)</small></div><textarea class="tpfI" id="tpfMsg" rows="2" data-max="300">' + esc(F.message) + '</textarea>' +
      '<label class="tpfCheck" style="margin-top:16px"><input type="checkbox" id="tpfAgree"' + (F.agree ? ' checked' : '') + '> <span>I have read and agree to the <a href="' + esc(CFG.REFUND_ANCHOR) + '" data-tpf-refund>cancellation policy and notes</a>, and all participants are aware of them. <em style="color:#c0392b;font-style:normal">*</em></span></label>' +
      (REFUND_HTML ? '<div class="tpfRefundBox" id="tpfRefundBox" hidden>' + REFUND_HTML + '<p style="margin:8px 0 0"><a href="#" data-tpf-refund>Hide ▲</a></p></div>' : '') +
      '<label class="tpfCheck"><input type="checkbox" id="tpfSave"' + (F.save ? ' checked' : '') + '> <span>Remember our details so next time we can load them with an email code. If unchecked, ID number, date of birth and address are deleted 30 days after the activity.</span></label>' +
      '<div class="tpfHp" aria-hidden="true"><input id="tpfWebsite" tabindex="-1" autocomplete="off"></div>' +
      '<div class="tpfErr" id="tpfErr"></div>';
  }

  function renderPriceBox() {
    var q = F.quote, box = $('#tpfPriceBox');
    if (!q || !box) return;
    syncEarlyBtn();
    var disc = q.base - q.perPerson;
    box.innerHTML = '<table class="tpfLines">' +
      '<tr><td>Activity fee ' + nt(q.base) + ' × ' + q.count + '</td><td>' + nt(q.base * q.count) + '</td></tr>' +
      (disc > 0 ? '<tr><td>' + esc([q.autoLabel, q.code].filter(Boolean).join(' + ') || 'Discount') + (q.floorApplied ? ' (lowest price reached)' : '') + ': −' + nt(disc) + '</td><td style="color:#2e7d4f">−' + nt(disc * q.count) + '</td></tr>' : '') +
      (q.shuttlePer ? '<tr><td>Round-trip transport by car from Taipei ' + nt(q.shuttlePer) + ' × ' + q.count + '</td><td>' + nt(q.shuttlePer * q.count) + '</td></tr>' : '') +
      '<tr class="total"><td>Total due</td><td>' + nt(q.total) + '</td></tr></table>';
    var m = $('#tpfCodeMsg');
    if (m && F.code) { m.textContent = q.codeMsg || ''; m.className = 'tpfHint ' + (q.codeOk === false ? 'err' : q.codeOk ? 'ok' : ''); }
  }

  function payInstr(r) {
    if (r.payMethod === 'PayPal') {
      return '<b>Payment: PayPal</b> (card accepted, no PayPal account needed)<br>Amount: <b>' + nt(r.total) + '</b>' +
        (r.paypalQty ? '<br><b style="color:#b3390c">On the PayPal page, set "Quantity" to ' + r.paypalQty + ' (' + nt(r.paypalUnit) + ' × ' + r.paypalQty + ')</b>' : '') +
        '<br>' + (r.paypal ? '<a href="' + esc(r.paypal) + '" target="_blank" rel="noopener" style="color:#b3390c;font-weight:bold">Pay with PayPal ↗</a>' : 'We will send you the PayPal payment link separately');
    }
    return '<b>Payment: bank transfer</b><br>' + esc(r.bank.name) + '<br>Account: ' + esc(r.bank.account) + '<br>Account name: ' + esc(r.bank.holder) + '<br>Amount: <b>' + nt(r.total) + '</b>';
  }
  function doneView() {
    var r = F.done;
    return '<div class="tpfDone"><div class="ic">✓</div><h3>Booking received — your spots are held</h3>' +
      '<p class="tpfHint">Booking ID <b>' + esc(r.bookingId) + '</b>. A "booking received" email has been sent to ' + esc(F.email) + ' (check your spam folder if you can\'t find it).</p>' +
      (r.minor ? '<p class="tpfHint" style="background:#fff4e5;padding:10px 12px;border-radius:8px;color:#7a4a00">' + 'Participants under 15 need a parent or guardian to sign the consent form. We will contact you about this.' + '</p>' : '') +
      '<table class="tpfLines"><tr><td>Participants</td><td>' + r.count + '</td></tr><tr><td>Activity fee per person</td><td>' + nt(r.perPerson) + '</td></tr>' +
      (r.shuttlePer ? '<tr><td>Transport (by car) per person</td><td>' + nt(r.shuttlePer) + '</td></tr>' : '') + '<tr class="total"><td>Total due</td><td>' + nt(r.total) + '</td></tr></table>' +
      '<div class="tpfPay">Please pay by <b class="dl">' + esc(r.deadline) + '</b><br>' + payInstr(r) + '</div>' +
      '<ol class="tpfSteps3"><li>After paying, tap "Report payment" below (or reply to our email, or LINE ' + esc(r.line || CFG.LINE_ID) + ') and tell us the ' + (r.payMethod === 'PayPal' ? 'payer name and email' : 'transfer date and the last 5 digits of your account') + '.</li>' +
      '<li>We check payments manually and then send your booking confirmation email — your booking is complete once you receive it.</li>' +
      '<li>3 days before the activity we email trip details (exact meeting spot, weather advice).</li></ol>' +
      '<p class="tpfHint">We send a reminder one day before the deadline. Bookings with a payment report are never cancelled automatically.</p>' +
      '<div class="tpfRow" style="margin-top:14px"><button class="tpfBtn ghost" type="button" data-tpf-close>Pay later</button><button class="tpfBtn main" type="button" data-tpf-paynow="' + esc(r.bookingId) + '">I\'ve paid — report payment</button></div></div>';
  }

  /* ---- 回報付款 ---- */
  function payView() {
    if (F.checking) return '<div class="tpfLoading" style="padding:30px 0">⏳ Checking payment status…</div>';
    return '<p class="tpfHint" style="margin-top:0">Fill this in after paying. We\'ll send your booking confirmation email once we\'ve checked the payment.</p>' +
      '<label class="tpfL">Email used for booking <em>*</em></label>' + inp('data-tpf-pay="email" type="email" autocomplete="email"', F.email) +
      '<div class="tpfH">Payment method</div>' + opt('tpfPayR', 'Bank transfer', 'Bank transfer', '', F.method) + opt('tpfPayR', 'PayPal', 'PayPal', '', F.method) +
      (F.method === 'PayPal'
        ? '<label class="tpfL">PayPal payer name <em>*</em></label>' + inp('data-tpf-pay="payName"', F.payName) + '<p class="tpfHint">If the PayPal account email differs from the one above, add it after the name.</p>'
        : '<div class="tpfRow"><div><label class="tpfL">Transfer date <em>*</em></label><input class="tpfI" type="date" data-tpf-pay="payDate" value="' + esc(F.payDate) + '"></div>' +
          '<div><label class="tpfL">Last 5 digits of account <em>*</em></label>' + inp('data-tpf-pay="last5" inputmode="numeric" maxlength="5"', F.last5) + '</div></div>' +
          '<label class="tpfL">Sender name <small>(if different from the booker)</small></label>' + inp('data-tpf-pay="payName"', F.payName)) +
      '<div class="tpfErr" id="tpfErr"></div>';
  }
  function payDoneView() {
    if (F.done.alreadyPaid) return '<div class="tpfDone"><div class="ic">✓</div><h3>Payment confirmed</h3><p class="tpfHint">' + esc(F.done.message) + '</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>Done</button></div>';
    if (F.done.reported) return '<div class="tpfDone"><div class="ic">✓</div><h3>' + 'Payment report received' + '</h3><p class="tpfHint">' + 'Your report: ' + esc(F.done.report) + '</p>' +
      '<p class="tpfHint">' + 'We will send your booking confirmation email once we have checked the payment, usually within 1–2 working days.' + '</p>' +
      '<div class="tpfRow" style="margin-top:14px"><button class="tpfBtn ghost" type="button" data-tpf-payedit>' + 'Correct my report' + '</button><button class="tpfBtn main" type="button" data-tpf-close>' + 'Close' + '</button></div></div>';
    if (F.done.notFound) return '<div class="tpfDone"><h3>Booking not found</h3><p class="tpfHint">' + esc(F.done.message || 'Please check the booking number, or message us on LINE ' + CFG.LINE_ID + '.') + '</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>Close</button></div>';
    if (F.done.cancelled) return '<div class="tpfDone"><h3>This booking has been cancelled</h3><p class="tpfHint">' + esc(F.done.message) + '</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>Close</button></div>';
    return '<div class="tpfDone"><div class="ic">✓</div><h3>Payment report received</h3><p class="tpfHint">' + esc(F.done.message || 'We\'ll send your booking confirmation email once we\'ve checked the payment.') + '</p>' +
      '<p class="tpfHint">This usually takes 1–2 working days. For anything urgent, LINE ' + esc(CFG.LINE_ID) + '.</p>' +
      '<button class="tpfBtn main" style="margin-top:14px" type="button" data-tpf-close>Done</button></div>';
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
    if (!/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)*\.[a-z]{2,}$/.test(v) || /\.\./.test(v)) return 'Please enter a valid email';
    var dom = v.split('@')[1];
    if (MAIL_TYPO[dom]) return 'Your email looks mistyped — did you mean @' + MAIL_TYPO[dom] + '?';
    return '';
  }

  function validateStep2() {
    for (var i = 0; i < F.persons.length; i++) {
      var p = F.persons[i], who = 'Participant ' + (i + 1) + ': ', f = function (n) { return '[data-i="' + i + '"][data-f="' + n + '"]'; };
      var ins = !p.customerId || p.changeIns;
      if (ins) {
        if (!p.name.trim()) return bad(f('name'), who + 'Please enter the full name (as in passport)');
        if (!p.gender) return bad(f('gender'), who + 'Please select gender');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(p.birthday)) return bad(f('birthday'), who + 'Please enter date of birth');
        if (!p.idType) return bad(f('idType'), who + 'Please select the ID type');
        if (!p.idNo.trim()) return bad(f('idNo'), who + 'Please enter the ID number (for insurance)');
        if (p.idType === 'TW' && !/^[A-Z][12]\d{8}$/.test(p.idNo.trim().toUpperCase())) return bad(f('idNo'), who + 'Invalid Taiwan ID format (1 letter + 9 digits; the first digit is 1 or 2)');
        if (p.idType === 'TW' && !twIdOk(p.idNo)) return bad(f('idNo'), who + 'This Taiwan ID number looks mistyped — please check it');
        if (p.idType !== 'TW') {
          if (!p.nationality.trim()) return bad(f('nationality'), who + 'Please enter nationality');
          if (!p.passport) return bad(f('passport'), who + 'Please upload a passport copy (for insurance)');
        }
      }
      if (i === 0 && !p.phone.trim()) return bad(f('phone'), who + 'Please enter a mobile number');
      if (p.phone.trim() && !phoneOk(p.phoneCc, p.phone, true)) return bad(f('phone'), who + (p.phoneCc === '+886' ? 'Invalid mobile number (Taiwan mobiles start with 09, 10 digits)' : 'Invalid mobile number'));
      if (i === 0 && emailErr(F.email)) return bad('[data-tpf-email]', emailErr(F.email));
      if (ins) {
        if (!p.address.trim()) return bad(f('address'), who + 'Please enter an address (for insurance)');
        if ((p.idType === 'TW' || p.idType === 'ARC') && !twAddrOk(p.address)) return bad(f('address'), who + 'please include the district and city in the address (e.g. No. 1, Sec. 4, Roosevelt Rd., Da\'an Dist., Taipei City 106)');
        if (!p.emergencyName.trim()) return bad(f('emergencyName'), who + 'Please enter the emergency contact name');
        if (!p.emergencyRelation.trim()) return bad(f('emergencyRelation'), who + 'Please enter the relationship with the emergency contact');
        if (!p.emergencyPhone.trim()) return bad(f('emergencyPhone'), who + 'Please enter the emergency contact phone');
        if (!phoneOk(p.emergencyCc, p.emergencyPhone, false)) return bad(f('emergencyPhone'), who + 'Invalid emergency contact phone number');
      }
      if (!CFG.NO_CLIMBING_GEAR && !p.ownShoes && !p.shoeSize) return bad(f('shoeSize'), who + 'Please select your foot length (or tick that you will bring your own ' + SHOE + ') ');
      if (!CFG.NO_CLIMBING_GEAR && !p.ownHarness && !String(p.height).trim()) return bad(f('height'), who + 'Please enter height (for the harness)');
      if (!CFG.NO_CLIMBING_GEAR && !p.ownHarness && !String(p.weight).trim()) return bad(f('weight'), who + 'Please enter weight (for the harness)');
      if (!p.photoConsent) return bad(f('photoConsent'), who + 'Please answer the photo consent question');
      if (p.photoConsent === '不同意' && !p.photoReason.trim()) return bad(f('photoReason'), who + 'Please briefly explain the reason or what you are comfortable with');
      if (needsHealth()) { // 回頭客帶入的舊資料若是空的，也要補填
        for (var h = 0; h < HEALTH_KEYS.length; h++) {
          var k = HEALTH_KEYS[h];
          if (!String(p[k] || '').trim()) return bad(f(k), who + 'Please enter ' + HEALTH_LABEL[k] + ' (enter "None" if none)');
        }
      }
    }
    return true;
  }

  /* 護照影本：圖片壓縮到長邊 2000px JPEG；PDF 直接讀取 */
  function readPassport(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > 8 * 1024 * 1024) return reject(new Error('File too large — please choose a file under 8MB'));
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('Could not read the file')); };
      fr.onload = function () {
        var url = fr.result;
        if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) {
          if (file.size > 5 * 1024 * 1024) return reject(new Error('PDF must be under 5MB'));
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
        img.onerror = function () { reject(new Error('Could not read the image — please use JPG/PNG or PDF')); };
        img.src = url;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------------- 送出 ---------------- */
  function payload(p) {
    var phone = function (cc, n) { n = String(n || '').trim(); return n ? (cc === 'Other' ? n : cc + ' ' + n.replace(/^0(?=9)/, cc === '+886' ? '' : '0')) : ''; };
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
        nationality: p.idType === 'TW' ? 'Taiwan' : p.nationality.trim(), passport: p.idType === 'TW' ? null : p.passport,
        address: p.address.trim(), emergencyName: p.emergencyName.trim(), emergencyRelation: p.emergencyRelation.trim(), emergencyPhone: phone(p.emergencyCc, p.emergencyPhone) });
    } else {
      o.name = p.known.name;
    }
    return o;
  }
  function submit() {
    var ci = $('#tpfCodeIn'); if (ci) F.code = ci.value.trim().toUpperCase(); // 以欄位目前內容為準
    if (!F.payMethod) return showErr('Please choose a payment method');
    if (!lenAll()) return;
    if (!$('#tpfAgree').checked) return showErr('Please confirm you have read and agree to the cancellation policy');
    F.busy = true; var nb = $('#tpfNext'); nb.disabled = true; nb.textContent = 'Sending…';
    api.post({ action: 'book', lang: CFG.LANG, sessionId: F.s.id, late: LATE, meet: F.meet, code: F.code, verifyToken: F.token,
      contact: { email: F.email.trim(), phone: payload(F.persons[0]).phone }, payMethod: F.payMethod,
      agreePolicy: true, saveProfile: $('#tpfSave').checked, message: $('#tpfMsg').value, website: $('#tpfWebsite').value,
      participants: F.persons.map(payload) })
      .catch(function () { return { ok: false, error: 'Network error — please try again' }; })
      .then(function (r) {
        F.busy = false; nb.disabled = false;
        if (!r.ok) { nb.textContent = 'Submit booking'; showErr(r.error); return; }
        r.payMethod = r.payMethod || F.payMethod;
        F.done = r; render();
      });
  }
  function submitPay() {
    if (!lenAll()) return;
    var em = F.email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return bad('[data-tpf-pay="email"]', 'Please enter the email used for booking');
    if (F.method === 'PayPal' && !F.payName.trim()) return bad('[data-tpf-pay="payName"]', 'Please enter the PayPal payer name');
    if (F.method === 'Bank transfer') {
      if (!F.payDate) return bad('[data-tpf-pay="payDate"]', 'Please enter the transfer date');
      if (!/^\d{5}$/.test(F.last5)) return bad('[data-tpf-pay="last5"]', 'Please enter the last 5 digits of your account');
    }
    F.busy = true; var nb = $('#tpfNext'); nb.disabled = true; nb.textContent = 'Sending…';
    api.post({ action: 'report_payment', lang: CFG.LANG, bookingId: F.bookingId, email: em, method: F.method, last5: F.last5, payDate: F.payDate, payName: F.payName.trim() })
      .catch(function () { return { ok: false, error: 'Network error — please try again' }; })
      .then(function (r) {
        F.busy = false; nb.disabled = false;
        if (!r.ok) { nb.textContent = 'Submit report'; showErr(r.error); return; }
        F.done = r; render();
      });
  }

  /* ---------------- 事件 ---------------- */
  function onClick(e) {
    var t = e.target.closest('[data-tpf-notyet],[data-tpf-book],[data-tpf-close],[data-tpf-cnt],[data-tpf-paynow],[data-tpf-payedit],[data-tpf-refund],#tpfNext,#tpfBack,#tpfOtpSend,#tpfOtpVerify,#tpfCodeApply,#tpfEarlyUse');
    if (!t) return;
    if (t.hasAttribute('data-tpf-notyet')) { // v0.3.19：尚未開放的場次
      t.textContent = 'Registration not open yet'; t.disabled = true;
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
      var em = F.email, pm = (F.done && F.done.payMethod === 'PayPal') ? 'PayPal' : 'Bank transfer';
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
      if (dup) { t.value = F.persons[i].customerId; return showErr(k.name + ' is already selected for another participant'); }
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
      var cm = $('#tpfCodeMsg'); if (cm) { cm.textContent = 'Please check the capitalization and spelling of your code.'; cm.className = 'tpfHint'; }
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
      '<div class="tpfHead"><div><h3 id="tpfTitle">Book</h3><div class="s" id="tpfSub"></div></div><button class="tpfX" type="button" data-tpf-close aria-label="Close">×</button></div>' +
      '<div class="tpfSteps" id="tpfSteps"><span></span><span></span><span></span></div>' +
      '<div class="tpfStepNames" id="tpfStepNames"><span>1 Date & group</span><span>2 Participants</span><span>3 Payment</span></div>' +
      '<div class="tpfBody" id="tpfBody"></div>' +
      '<div class="tpfFoot"><button class="tpfBtn ghost" type="button" id="tpfBack">Back</button><div class="sum" id="tpfSum"></div><button class="tpfBtn main" type="button" id="tpfNext">Next</button></div>' +
      '</div></div>' +
      '<div class="tpfSticky" id="tpfSticky"><div class="p"><span id="tpfStickyPrice">' + (CFG.HIDE_PRICE ? (CFG.ALL_NOT_YET ? 'Registration not open yet' : '') : CFG.BASE_PRICE ? nt(CFG.BASE_PRICE) : '') + '</span>' + (CFG.HIDE_PRICE ? '<small>See the upcoming dates</small>' : '<small>' + (CFG.NO_CLIMBING_GEAR ? 'per person · insurance included' : 'per person · gear & insurance included') + '</small>') + '</div><a class="tpfBtn cta" href="#booking-form">Choose a date</a></div>';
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
    if (mt) mt.textContent = 'Connected to the test spreadsheet (in test mode, emails go only to the admin).';
    if (PAY_ID) openPayReport(PAY_ID); // 從信件「回報付款」進來：立刻打開回報畫面，不等場次載入
    loadSessions();
  });
})();
