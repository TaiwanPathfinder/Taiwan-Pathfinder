/* Shared "upcoming sessions" marquee, used by every page except the home
   pages (index.html / homeZN/index.html), which keep their own inline copy
   because they also drive the "Upcoming Sessions" card row from the same
   CSV fetch. Language is picked from the URL path (pages with "ZN" in the
   path are Chinese) rather than <html lang>, because a handful of ZN pages
   have that attribute set incorrectly to "en". */
(function(){
    var marqueeBar = document.getElementById('marqueeBar');
    var marqueeTrack = document.getElementById('marqueeTrack');
    if (!marqueeBar || !marqueeTrack) return;

    var isZH = window.location.pathname.indexOf('ZN') >= 0;
    var MARQUEE_FALLBACK = isZH
        ? '零基礎友善・專業嚮導全程陪同・1:6 小團制・保險保障'
        : 'Beginner Friendly · Professional Guides Throughout · Small Groups (Max 1:6) · Fully Insured';
    var CSV_URL = 'https://docs.google.com/spreadsheets/d/1VvRRgURxwP4ka_it5MCn96JD6XzbjKS6CGEnWYE_afU/export?format=csv&gid=0';
    var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    // The sheet only has a Chinese "報名狀態標籤" column so far (no English
    // one yet), so English pages translate it via this table.
    var STATUS_TAG_EN = { '報名中': 'Open', '已成團': 'Confirmed to Run', '即將額滿': 'Almost Full' };
    var STATUS_TAG_CLASS = { '報名中': 'statusTag-open', '已成團': 'statusTag-confirmed', '即將額滿': 'statusTag-almost-full' };
    var STATUS_TAG_ICON = { '已成團': '✓ ' };

    function esc(s){
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    // Simple but correct CSV parser that handles quoted commas/newlines
    function parseCSV(text){
        var rows = [], row = [], field = '', inQuotes = false;
        for (var i = 0; i < text.length; i++){
            var c = text[i];
            if (inQuotes){
                if (c === '"'){
                    if (text[i+1] === '"'){ field += '"'; i++; }
                    else { inQuotes = false; }
                } else {
                    field += c;
                }
            } else {
                if (c === '"'){ inQuotes = true; }
                else if (c === ','){ row.push(field); field = ''; }
                else if (c === '\r'){ /* skip */ }
                else if (c === '\n'){ row.push(field); rows.push(row); row = []; field = ''; }
                else { field += c; }
            }
        }
        if (field.length || row.length){ row.push(field); rows.push(row); }
        return rows;
    }

    function fmtDateShort(dstr){
        var d = new Date(dstr + 'T00:00:00');
        if (isNaN(d.getTime())) return dstr;
        return isZH ? (d.getMonth() + 1) + '/' + d.getDate() : MONTHS[d.getMonth()] + ' ' + d.getDate();
    }

    function toMMDDYYYY(dstr){
        var parts = (dstr || '').split('-');
        if (parts.length !== 3) return '';
        return parts[1] + '/' + parts[2] + '/' + parts[0];
    }

    // 英文頁：活動總表的報名連結是中文頁，換成英文頁（站內 -ZN/ → /；報名系統頁加 lang=en）
    function enLink(url){
        if (!url) return url;
        url = url.replace(/(taiwanpathfinder\.com\/[^?#]*?)-ZN\//i, '$1/');
        if (/script\.google\.com\/macros\//.test(url) && /[?&]page=/.test(url) && !/[?&]lang=/.test(url)) url += '&lang=en';
        return url;
    }
    function withSessionDateParam(url, dstr){
        if (!url) return '';
        if (!isZH) url = enLink(url);
        var sep = url.indexOf('?') >= 0 ? '&' : '?';
        return url + sep + 'session_date_param=' + toMMDDYYYY(dstr);
    }

    function marqueePriceHtml(r){
        var cur = (r.currentPrice || '').trim(), now = (r.nowPrice || '').trim();
        if (cur === '免費') return isZH ? '免費參加' : 'Free';
        if (now && Number(now.replace(/\D/g, '')) < Number(cur.replace(/\D/g, ''))) return esc(now) + (isZH ? '（早鳥）' : ' (early bird)'); // 早鳥期間顯示系統現價
        return esc(cur);
    }

    function statusTagHtml(tag){
        if (!tag) return '';
        var cls = STATUS_TAG_CLASS[tag] || 'statusTag-open';
        var label = isZH ? tag : (STATUS_TAG_EN[tag] || tag);
        var icon = STATUS_TAG_ICON[tag] || '';
        return '<span class="statusTag ' + cls + '">' + icon + esc(label) + '</span>';
    }

    function marqueeItemHtml(r){
        var label = esc(fmtDateShort(r.date)) + ' ' + esc(r.type) + '・';
        var href = r.formLink ? esc(withSessionDateParam(r.formLink, r.date)) : '#';
        return '<a class="marqueeItem" href="' + href + '" target="_blank" rel="noopener">' +
            label + marqueePriceHtml(r) + statusTagHtml(r.statusTag) + '</a>';
    }

    function renderMarqueeStatic(html){
        marqueeBar.classList.add('marqueeStatic');
        marqueeTrack.innerHTML = html;
    }

    // 2027 早鳥優惠碼 EARLY1231：跑馬燈第一則，2026/12/31 23:59（台北）後自動不顯示
    var PROMO_END = Date.parse('2026-12-31T23:59:59+08:00');
    function promoItemHtml(zh, sep){
        if (Date.now() > PROMO_END) return '';
        return '<a class="marqueeItem" href="' + (zh ? '/openForBookingZN/' : '/openForBooking/') + '" style="font-weight:700;color:#fff;background:#b3390c;border-radius:999px;padding:2px 12px;text-decoration:none">' +
            (zh ? '🎉 12/31 前報名 2027 指定活動，輸入優惠碼 EARLY1231 享最低價' : '🎉 Book selected 2027 activities by Dec 31 with code EARLY1231 for our lowest price') + '</a>' + sep;
    }

    function renderMarquee(list){
        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var sep = '<span class="marqueeSep" aria-hidden="true">◆</span>';
        var htmlOnce = list.slice(0, 5).map(function(r){
            return marqueeItemHtml(r) + sep;
        }).join('');
        htmlOnce = promoItemHtml(isZH, sep) + htmlOnce;
        if (reduceMotion){
            renderMarqueeStatic(htmlOnce);
        } else {
            marqueeTrack.innerHTML = htmlOnce + htmlOnce;
        }
    }

    function showMarqueeFallback(){
        renderMarqueeStatic('<span class="marqueeItem">' + esc(MARQUEE_FALLBACK) + '</span>');
    }

    // .StickyTop is fixed, so it takes page content up to it; each page's
    // own CSS already clears the header's height, this only adds however
    // tall the marquee bar itself renders (measured, not hard-coded, so it
    // stays correct across every page template and viewport width).
    function syncBodyPadding(){
        document.body.style.paddingTop = marqueeBar.offsetHeight + 'px';
    }

    syncBodyPadding();
    window.addEventListener('resize', syncBodyPadding);

    fetch(CSV_URL)
        .then(function(res){
            if (!res.ok) throw new Error('CSV fetch failed: ' + res.status);
            return res.text();
        })
        .then(function(text){
            var rows = parseCSV(text);
            if (!rows.length) throw new Error('Empty CSV');

            var header = rows[0];
            var iType = header.indexOf(isZH ? '活動類型' : '活動類型 EN');
            var iDate = header.indexOf('場次日期');
            var iStatus = header.indexOf('最終狀態（自動）');
            var iForm = header.indexOf('報名表單連結');
            var iPrice = header.indexOf('原價');
            var iNow = header.indexOf('目前顯示價格（自動）');
            var iStatusTag = header.indexOf('報名狀態標籤');
            if (iType < 0 || iDate < 0 || iStatus < 0 || iPrice < 0){
                throw new Error('CSV missing expected columns');
            }

            var today = new Date();
            today.setHours(0, 0, 0, 0);

            var upcoming = rows.slice(1)
                .filter(function(r){ return r.length > iStatus && r[iStatus] === '開放中'; })
                .map(function(r){
                    var d = new Date(r[iDate] + 'T00:00:00');
                    return {
                        type: r[iType],
                        date: r[iDate],
                        dateObj: d,
                        currentPrice: r[iPrice],
                        nowPrice: iNow >= 0 ? r[iNow] : '',
                        formLink: iForm >= 0 ? r[iForm] : '',
                        statusTag: iStatusTag >= 0 ? r[iStatusTag] : ''
                    };
                })
                .filter(function(r){ return !isNaN(r.dateObj.getTime()) && r.dateObj.getTime() > today.getTime(); })
                .sort(function(a, b){ return a.dateObj - b.dateObj; });

            if (!upcoming.length) throw new Error('No upcoming open sessions');

            renderMarquee(upcoming);
            syncBodyPadding();
        })
        .catch(function(){
            showMarqueeFallback();
            syncBodyPadding();
        });
})();
