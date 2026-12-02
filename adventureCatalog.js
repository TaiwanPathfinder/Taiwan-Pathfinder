/*----------------------------------------------------
  「全部活動」目錄頁（adventure / adventureZN）共用腳本
  卡片資料在 adventureCatalogData.js；語言相關文字由頁面上的 window.CATALOG_CONFIG 提供。
  中文頁讀場次 CSV「活動類型」，英文頁讀「活動類型 EN」（用欄位名稱比對）。
----------------------------------------------------*/
(function(){
    var CFG = window.CATALOG_CONFIG;
    var T = CFG.text;
    var L = CFG.lang;
    var DATA = window.ADVENTURE_CATALOG || [];
    var CSV_URL = 'https://docs.google.com/spreadsheets/d/1VvRRgURxwP4ka_it5MCn96JD6XzbjKS6CGEnWYE_afU/export?format=csv&gid=0';
    var CATS = ['climbing', 'hiking', 'canyoning', 'technical', 'custom'];

    var state = { cat: 'all', onlyOpen: false };
    var cards = [];   // { item, el, next, price }

    var CAMERA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';

    function el(tag, cls, text){
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function placeholder(){
        var p = el('div', 'acPlaceholder');
        p.innerHTML = CAMERA_SVG;
        p.appendChild(el('span', null, T.noPhoto));
        return p;
    }

    /* -------- 卡片 -------- */

    function buildCard(item){
        var t = item[L];
        var card = el('article', 'acCard');

        var media = el('div', 'acMedia');
        if (item.img){
            var img = document.createElement('img');
            img.loading = 'lazy';
            img.decoding = 'async';
            img.width = 540; img.height = 540;
            img.src = '/adventurepics/' + item.img;
            img.alt = t.name;
            // 圖片載入失敗 → 換成中性佔位，不拿其他活動的照片頂替
            img.addEventListener('error', function(){ media.replaceChildren(placeholder()); });
            media.appendChild(img);
        } else {
            media.appendChild(placeholder());
        }
        card.appendChild(media);

        var body = el('div', 'acBody');
        body.appendChild(el('h3', 'acName', t.name));
        if (item.level){
            var tags = el('div', 'acTags');
            tags.appendChild(el('span', 'acLvl acLvl-' + item.level, T.levels[item.level]));
            body.appendChild(tags);
        }
        var meta = el('p', 'acMeta');
        if (t.dur) meta.appendChild(el('span', 'acDur', t.dur));
        var price = el('span', 'acPrice');
        // 先放活動頁上寫的價格（如果有）；CSV 有原價時再覆蓋
        var pagePrice = t.price || item.price;
        price.textContent = pagePrice || '';
        price.hidden = !pagePrice;
        meta.appendChild(price);
        body.appendChild(meta);
        body.appendChild(el('p', 'acLine', t.line));
        var next = null;
        if (!item.noSessions){
            next = el('p', 'acNext acNextNone', T.askDates);
            body.appendChild(next);
        }
        // 整張卡可點：按鈕連結的 ::after 蓋住整張卡；連結文字含活動名稱（螢幕閱讀器可讀到）
        var a = el('a', 'acBtn');
        a.href = t.url;
        if (item.external){ a.target = '_blank'; a.rel = 'noopener'; }
        a.appendChild(document.createTextNode(t.cta || T.learnMore));
        var sr = el('span', 'visually-hidden', '：' + t.name);
        if (L === 'en') sr.textContent = ': ' + t.name;
        a.appendChild(sr);
        body.appendChild(a);
        card.appendChild(body);

        return { item: item, el: card, nextEl: next, priceEl: price, meta: meta, next: null };
    }

    /* -------- 分類區塊 -------- */

    var main = document.getElementById('acSections');
    var sections = {};
    CATS.forEach(function(cat, i){
        var sec = el('section', 'acSection');
        sec.id = 'section' + (i + 1);
        sec.setAttribute('aria-labelledby', sec.id + '-title');
        var h = el('h2', 'acSectionTitle', T.cats[cat]);
        h.id = sec.id + '-title';
        sec.appendChild(h);
        var groups = {};
        DATA.filter(function(d){ return d.cat === cat; }).forEach(function(item){
            var key = item.sub || '_';
            if (!groups[key]){
                var g = el('div', 'acGroup');
                if (item.sub) g.appendChild(el('h3', 'acSubTitle', T.subs[item.sub]));
                var grid = el('div', 'acGrid');
                g.appendChild(grid);
                sec.appendChild(g);
                groups[key] = { box: g, grid: grid, cards: [] };
            }
            var c = buildCard(item);
            c.group = groups[key];
            groups[key].grid.appendChild(c.el);
            groups[key].cards.push(c);
            cards.push(c);
        });
        sections[cat] = { el: sec, groups: groups };
        main.appendChild(sec);
    });
    var emptyBox = document.getElementById('acEmpty');

    /* -------- 篩選 -------- */

    function visible(c){
        var it = c.item;
        if (state.cat !== 'all' && it.cat !== state.cat) return false;
        if (state.onlyOpen && !c.next) return false;
        return true;
    }

    function apply(){
        var total = 0;
        cards.forEach(function(c){ var v = visible(c); c.el.hidden = !v; if (v) total++; });
        CATS.forEach(function(cat){
            var s = sections[cat], any = false;
            Object.keys(s.groups).forEach(function(k){
                var g = s.groups[k];
                var n = g.cards.filter(function(c){ return !c.el.hidden; }).length;
                g.box.hidden = n === 0;
                if (n) any = true;
            });
            s.el.hidden = !any;
            var link = document.querySelector('.acNav a[href="#' + s.el.id + '"]');
            if (link) link.hidden = !any;
        });
        emptyBox.hidden = total !== 0;
        document.querySelector('.acNav').hidden = total === 0;
        document.getElementById('acCount').textContent = T.count.replace('{n}', total);
        updateActiveNav();
    }

    function bindGroup(selector, key){
        document.querySelectorAll(selector).forEach(function(btn){
            btn.addEventListener('click', function(){
                state[key] = btn.getAttribute('data-value');
                document.querySelectorAll(selector).forEach(function(b){
                    var on = b === btn;
                    b.classList.toggle('is-active', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                apply();
            });
        });
    }
    bindGroup('.acCatBtn', 'cat');
    var openBtn = document.getElementById('acOnlyOpen');
    openBtn.addEventListener('click', function(){
        state.onlyOpen = !state.onlyOpen;
        openBtn.setAttribute('aria-pressed', state.onlyOpen ? 'true' : 'false');
        openBtn.classList.toggle('is-active', state.onlyOpen);
        apply();
    });
    document.getElementById('acReset').addEventListener('click', function(){
        document.querySelector('.acCatBtn[data-value="all"]').click();
        if (state.onlyOpen) openBtn.click();
    });

    /* -------- 側欄：捲動時高亮目前所在分類 -------- */

    var navLinks = [].slice.call(document.querySelectorAll('.acNav a'));
    function updateActiveNav(){
        var offset = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--acStickyTop')) || 120) + 80;
        var current = null;
        CATS.forEach(function(cat){
            var s = sections[cat].el;
            if (!s.hidden && s.getBoundingClientRect().top - offset <= 0) current = s.id;
        });
        if (!current){ var first = CATS.map(function(c){ return sections[c].el; }).filter(function(s){ return !s.hidden; })[0]; if (first) current = first.id; }
        navLinks.forEach(function(a){
            var on = a.getAttribute('href') === '#' + current;
            a.classList.toggle('is-active', on);
            if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        // 手機橫向標籤列：讓目前的標籤保持在可視範圍
        var act = document.querySelector('.acNav a.is-active');
        var nav = document.querySelector('.acNav');
        if (act && nav.scrollWidth > nav.clientWidth){
            var l = act.offsetLeft - nav.clientWidth / 2 + act.offsetWidth / 2;
            nav.scrollTo({ left: Math.max(0, l), behavior: 'auto' });
        }
    }
    var ticking = false;
    window.addEventListener('scroll', function(){
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function(){ ticking = false; updateActiveNav(); });
    }, { passive: true });

    // sticky 位置：依導覽列＋跑馬燈實際高度。
    // 頁首的 inline script 只用跑馬燈高度當 body 上方留白，導覽列本身的高度要另外補給內容區，標題才不會被蓋住
    function syncStickyTop(){
        var top = document.querySelector('.StickyTop');
        var bar = document.getElementById('marqueeBar');
        if (!top) return;
        document.documentElement.style.setProperty('--acStickyTop', top.offsetHeight + 'px');
        document.querySelector('.acPage').style.marginTop = (top.offsetHeight - (bar ? bar.offsetHeight : 0) + 20) + 'px';
    }
    syncStickyTop();
    window.addEventListener('load', syncStickyTop);
    window.addEventListener('resize', syncStickyTop);

    /* -------- 場次 CSV：下一場次（MM/DD）與原價 -------- */

    function parseCSV(text){
        var rows = [], row = [], field = '', inQuotes = false;
        for (var i = 0; i < text.length; i++){
            var c = text[i];
            if (inQuotes){
                if (c === '"'){ if (text[i+1] === '"'){ field += '"'; i++; } else { inQuotes = false; } }
                else field += c;
            } else {
                if (c === '"') inQuotes = true;
                else if (c === ',') { row.push(field); field = ''; }
                else if (c === '\r') { /* skip */ }
                else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
                else field += c;
            }
        }
        if (field.length || row.length){ row.push(field); rows.push(row); }
        return rows;
    }
    function pad2(n){ return n < 10 ? '0' + n : '' + n; }

    fetch(CSV_URL)
        .then(function(res){ if (!res.ok) throw new Error('CSV ' + res.status); return res.text(); })
        .then(function(text){
            var rows = parseCSV(text);
            var h = rows[0] || [];
            var iType = h.indexOf(L === 'zh' ? '活動類型' : '活動類型 EN');
            var iDate = h.indexOf('場次日期');
            var iStatus = h.indexOf('最終狀態（自動）');
            var iPrice = h.indexOf('原價');
            if (iType < 0 || iDate < 0 || iStatus < 0 || iPrice < 0) throw new Error('CSV columns');
            var today = new Date(); today.setHours(0, 0, 0, 0);
            cards.forEach(function(c){
                var key = L === 'zh' ? c.item.csvZh : c.item.csvEn;
                var pre = L === 'zh' ? c.item.csvPrefixZh : c.item.csvPrefixEn; // 名稱會變的活動（社群日）用開頭比對
                if (!key && !pre) return;
                var mine = rows.slice(1).filter(function(r){ return key ? r[iType] === key : String(r[iType] || '').indexOf(pre) === 0; });
                var open = mine.filter(function(r){
                    var d = new Date(r[iDate] + 'T00:00:00');
                    return r[iStatus] === '開放中' && !isNaN(d.getTime()) && d.getTime() > today.getTime();
                }).sort(function(a, b){ return a[iDate] < b[iDate] ? -1 : 1; });
                if (open.length) c.next = open[0];
                // 原價：最近一場開放場次；沒有的話用該活動最後一列；都沒有就不顯示
                var price = ((open[0] || mine[mine.length - 1] || [])[iPrice] || '').trim();
                if (price && /\d/.test(price) && !c.item.priceFixed){ c.priceEl.textContent = price; c.priceEl.hidden = false; } // priceFixed：用卡片資料寫的價格
                if (c.next && c.nextEl){
                    var d = new Date(c.next[iDate] + 'T00:00:00');
                    c.nextEl.textContent = T.nextPrefix + pad2(d.getMonth() + 1) + '/' + pad2(d.getDate());
                    c.nextEl.classList.remove('acNextNone');
                }
            });
            apply();
        })
        .catch(function(){ apply(); });

    apply();
})();
