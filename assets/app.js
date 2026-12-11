/* CM NO.1 2030 — 리스트 조회 (정적) */
(function () {
  'use strict';
  var D = window.CM_DATA || {};
  var CUST = D.customers || [], ASSETS = D.assets || [], REF = D.reference || [], DC = D.dc || [];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = document.getElementById('view');
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var num = function (n) { return (n == null || n === '') ? '' : Number(n).toLocaleString('ko-KR'); };

  var TABS = [
    { id: 'customers', label: '기업 고객 (FI·SI)', n: CUST.length },
    { id: 'assets', label: '물건 프로덕트 (2027)', n: ASSETS.length },
    { id: 'dc', label: '지역 거점 (DC)', n: DC.length }
  ];

  var S = {
    customers: { type: 'ALL', cat: 'ALL', region: 'ALL', q: '', key: 'cnt', dir: -1, limit: 200 },
    assets: { sec: 'ALL', status: 'ALL', q: '', key: 'mat', dir: 1, limit: 200 },
    dc: { region: 'ALL', type: 'ALL', q: '', key: 'region', dir: 1, limit: 200 }
  };

  /* ── 공통 ─────────────────────────────── */
  function tabsHTML(active) {
    return TABS.map(function (t) {
      return '<a href="#' + t.id + '" class="' + (t.id === active ? 'on' : '') + '">' + esc(t.label) +
        '<span class="cnt">' + t.n + '</span></a>';
    }).join('');
  }
  function kpi(k, v, d, cls) {
    return '<div class="kpi ' + (cls || '') + '"><div class="k">' + esc(k) + '</div>' +
      '<div class="v">' + esc(v) + '</div><div class="d">' + esc(d || '') + '</div></div>';
  }
  function chips(list, cur, key, attr) {
    return list.map(function (c) {
      return '<button class="chip ' + (cur === c.v ? 'on' : '') + '" data-' + attr + '="' + esc(c.v) + '">' +
        esc(c.label) + (c.n != null ? '<span class="n">' + c.n + '</span>' : '') + '</button>';
    }).join('');
  }
  function pass(q, arr) {
    if (!q) return true;
    var s = q.toLowerCase();
    return arr.some(function (v) { return String(v || '').toLowerCase().indexOf(s) >= 0; });
  }
  function sortBy(arr, key, dir, numeric) {
    return arr.slice().sort(function (a, b) {
      var x = a[key], y = b[key];
      if (numeric) { x = x == null || x === '' ? -1 : Number(x); y = y == null || y === '' ? -1 : Number(y); }
      else { x = String(x == null ? '' : x); y = String(y == null ? '' : y); }
      if (x < y) return -1 * dir;
      if (x > y) return 1 * dir;
      return 0;
    });
  }
  function arrow(key, st) { return key === st.key ? '<span class="ar">' + (st.dir > 0 ? '▲' : '▼') + '</span>' : ''; }
  function th(key, label, cls) {
    var st = S[currentTab()];
    return '<th data-sort="' + key + '" class="' + (st.key === key ? 'sorted ' : '') + (cls || '') + '">' +
      esc(label) + arrow(key, st) + '</th>';
  }
  function currentTab() {
    var h = (location.hash || '#customers').replace('#', '');
    return TABS.some(function (t) { return t.id === h; }) ? h : 'customers';
  }
  function drawList(list, renderRow, renderCard, st) {
    if (!list.length) return '<div class="empty">조건에 맞는 항목이 없습니다.</div>';
    var shown = list.slice(0, st.limit);
    return '<div class="tablewrap"><table>' + renderRow(shown, true) + '</table></div>' +
      '<div class="cards">' + shown.map(renderCard).join('') + '</div>' +
      (list.length > shown.length
        ? '<div class="more"><button class="btn primary" id="moreBtn">더 보기 (' + (list.length - shown.length) + ')</button></div>' : '');
  }

  /* ── 1. 기업 고객 ─────────────────────────────── */
  var CATS = ['SI/대기업', '물류 화주/임차', '자산운용사/AMC', '사모펀드/PE', '증권사(IB·리서치)', '리츠/부동산신탁', '연금/보험/LP'];
  var TYPE_LABEL = { 'SI/대기업': 'SI·대기업', '물류 화주/임차': '물류 화주·임차' };

  function customersView() {
    var st = S.customers;
    var fiN = CUST.filter(function (c) { return c.t === 'FI'; }).length;
    var siN = CUST.length - fiN;
    var touch = CUST.reduce(function (a, c) { return a + (c.cnt || 0); }, 0);
    var regions = [];
    CUST.forEach(function (c) { if (c.r && regions.indexOf(c.r) < 0) regions.push(c.r); });
    regions.sort();

    var list = CUST.filter(function (c) {
      if (st.type !== 'ALL' && c.t !== st.type) return false;
      if (st.cat !== 'ALL' && c.c !== st.cat) return false;
      if (st.region !== 'ALL' && c.r !== st.region) return false;
      return pass(st.q, [c.n, c.i, c.r, c.m, c.c]);
    });
    list = sortBy(list, st.key, st.dir, ['cnt'].indexOf(st.key) >= 0);

    var typeChips = [{ v: 'ALL', label: '전체', n: CUST.length }, { v: 'FI', label: 'FI', n: fiN }, { v: 'SI', label: 'SI·화주', n: siN }];

    var h = '<div class="pagehead"><div><h1>기업 고객 (FI·SI)</h1>' +
      '<p class="desc">FI ' + fiN.toLocaleString() + '개사 · SI·화주 ' + siN.toLocaleString() + '개사 — 기본 기업 고객을 넓히는 풀</p>' +
      '<p class="sub">금융투자·자산운용·리츠·연금과 SI·물류 화주를 회사 단위로 정리했습니다. 담당자 이름·연락처는 넣지 않았습니다.</p></div>' +
      '<div class="sp"></div><div class="asof">기준 2026-12-11 · 통합 물건 DB</div></div>';
    h += '<div class="kpis">' + kpi('FI 고객', fiN.toLocaleString() + '개사', '자산운용·PE·증권·리츠·연금', 'blue') +
      kpi('SI·화주', siN.toLocaleString() + '개사', 'SI·대기업 · 물류 화주', 'green') +
      kpi('접점 기록', touch.toLocaleString() + '건', '명함·활동 기록 합산', 'gold') +
      kpi('세부 분류', '7개', '회사 단위 중복 정리', '') + '</div>';

    h += '<div class="panel"><header><h2>기업 고객 목록</h2><span class="sp"></span>' +
      '<span class="muted" id="listCount">' + list.length.toLocaleString() + '개사</span></header><div class="body">';
    h += '<div class="tools">' + chips(typeChips, st.type, 'type', 'type') +
      '<select id="catSel"><option value="ALL">세부 분류 전체</option>' + CATS.map(function (c) {
        return '<option value="' + esc(c) + '"' + (st.cat === c ? ' selected' : '') + '>' + esc(TYPE_LABEL[c] || c) + '</option>';
      }).join('') + '</select>' +
      '<select id="regSel"><option value="ALL">권역 전체</option>' + regions.map(function (r) {
        return '<option value="' + esc(r) + '"' + (st.region === r ? ' selected' : '') + '>' + esc(r) + '</option>';
      }).join('') + '</select>' +
      '<input type="search" id="q" placeholder="회사명·업종·권역·메모 검색" value="' + esc(st.q) + '"></div>';

    h += drawList(list,
      function (rows, head) {
        return '<thead><tr>' + th('t', '유형') + th('c', '세부 분류') + th('n', '회사명') + th('i', '업종') +
          th('r', '권역') + th('a', '투자 규모(소스 기재)') + th('cnt', '접점', 'num') + th('u', '최근 갱신') + '</tr></thead><tbody>' +
          rows.map(function (c) {
            return '<tr data-kind="cust" data-i="' + CUST.indexOf(c) + '">' +
              '<td><span class="tag ' + (c.t === 'FI' ? 'fi' : 'si') + '">' + (c.t === 'FI' ? 'FI' : 'SI·화주') + '</span></td>' +
              '<td>' + esc(TYPE_LABEL[c.c] || c.c) + '</td>' +
              '<td class="c-name">' + esc(c.n) + (c.m ? '<span class="sub">' + esc(String(c.m).slice(0, 60)) + '</span>' : '') + '</td>' +
              '<td>' + esc(c.i || '-') + '</td><td>' + esc(c.r || '-') + '</td><td>' + esc(c.a || '-') + '</td>' +
              '<td class="num">' + (c.cnt || 0) + '</td><td>' + esc(c.u || '-') + '</td></tr>';
          }).join('') + '</tbody>';
      },
      function (c) {
        return '<div class="card" data-kind="cust" data-i="' + CUST.indexOf(c) + '">' +
          '<div class="h"><div class="nm">' + esc(c.n) + '</div><span class="tag ' + (c.t === 'FI' ? 'fi' : 'si') + '">' + (c.t === 'FI' ? 'FI' : 'SI·화주') + '</span></div>' +
          '<div class="mt">' + esc(TYPE_LABEL[c.c] || c.c) + (c.i ? ' · ' + esc(c.i) : '') + '</div>' +
          '<div class="kv"><span class="k">권역</span><span class="v">' + esc(c.r || '-') + '</span>' +
          '<span class="k">투자 규모</span><span class="v">' + esc(c.a || '-') + '</span>' +
          '<span class="k">접점</span><span class="v">' + (c.cnt || 0) + '건</span></div>' +
          (c.m ? '<div class="note">' + esc(c.m) + '</div>' : '') + '</div>';
      }, st);
    h += '</div></div>';
    el.innerHTML = h;
    bindCustomers();
  }

  function bindCustomers() {
    var st = S.customers;
    document.querySelectorAll('.chip[data-type]').forEach(function (b) {
      b.onclick = function () { st.type = b.getAttribute('data-type'); st.limit = 200; customersView(); };
    });
    var cs = $('#catSel'); if (cs) cs.onchange = function () { st.cat = cs.value; st.limit = 200; customersView(); };
    var rs = $('#regSel'); if (rs) rs.onchange = function () { st.region = rs.value; st.limit = 200; customersView(); };
    var q = $('#q');
    if (q) {
      var t;
      q.oninput = function () {
        clearTimeout(t);
        t = setTimeout(function () { st.q = q.value.trim(); st.limit = 200; customersView(); var n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220);
      };
    }
    document.querySelectorAll('th[data-sort]').forEach(function (t) {
      t.onclick = function () {
        var k = t.getAttribute('data-sort');
        if (st.key === k) st.dir = -st.dir; else { st.key = k; st.dir = 1; }
        customersView();
      };
    });
    var mb = $('#moreBtn');
    if (mb) mb.onclick = function () { st.limit += 200; var y = window.scrollY; customersView(); window.scrollTo(0, y); };
  }

  /* ── 2. 물건 프로덕트 ─────────────────────────────── */
  function assetsView() {
    var st = S.assets;
    var off = ASSETS.filter(function (a) { return a.sec === '오피스'; }).length;
    var log = ASSETS.filter(function (a) { return a.sec === '물류'; }).length;
    var hot = ASSETS.filter(function (a) { return a.sec === '호텔'; }).length;
    var keep = ASSETS.filter(function (a) { return a.grp === '만기·매각예정'; }).length;
    var cancel = ASSETS.filter(function (a) { return a.grp === '매각철회'; }).length;
    var live = ASSETS.filter(function (a) { return a.grp === '거래진행중'; }).length;
    var refHot = REF.filter(function (a) { return a.sec === '호텔'; }).length;

    var list = ASSETS.filter(function (a) {
      if (st.sec !== 'ALL' && a.sec !== st.sec) return false;
      if (st.status !== 'ALL' && a.grp !== st.status) return false;
      return pass(st.q, [a.name, a.region, a.note, a.owner, a.scale]);
    });
    list = sortBy(list, st.key, st.dir, ['area'].indexOf(st.key) >= 0);

    var secChips = [{ v: 'ALL', label: '전체', n: ASSETS.length }, { v: '오피스', label: '오피스', n: off },
      { v: '물류', label: '물류', n: log }, { v: '호텔', label: '호텔', n: hot }];
    var statChips = [{ v: 'ALL', label: '상태 전체', n: ASSETS.length }, { v: '만기·매각예정', label: '만기·매각예정', n: keep },
      { v: '매각철회', label: '매각철회', n: ASSETS.filter(function (a) { return a.grp === '매각철회'; }).length },
      { v: '거래진행중', label: '거래 진행', n: ASSETS.filter(function (a) { return a.grp === '거래진행중'; }).length }];

    var h = '<div class="pagehead"><div><h1>물건 프로덕트 — 2027 만기 도래</h1>' +
      '<p class="desc">2027년 만기 도래 오피스 ' + off + '건 · 물류 ' + log + '건 — 매각 철회 ' + cancel + '건 포함</p>' +
      '<p class="sub">통합 물건 DB의 만기 스케줄에서 2027년이 잡힌 건만 추렸습니다. 호텔은 2027 만기 건이 없어 준공·개관 일정만 참고로 붙였습니다.</p></div>' +
      '<div class="sp"></div><div class="asof">기준 2026-12-11 · 통합 물건 DB</div></div>';
    h += '<div class="kpis">' + kpi('만기·매각예정', keep + '건', '오피스 14 · 물류 1', 'gold') +
      kpi('매각 철회', cancel + '건', '만기 2027 · 재착수 예상', 'blue') +
      kpi('거래 진행', live + '건', 'INNO88타워 입찰', 'green') +
      kpi('2027 준공·개관', REF.length + '건', '호텔 ' + refHot + ' 포함 참고', 'amber') + '</div>';

    h += '<div class="panel"><header><h2>2027 만기 도래 목록</h2><span class="sp"></span>' +
      '<span class="muted">' + list.length + '건</span></header><div class="body">';
    h += '<div class="tools">' + chips(secChips, st.sec, 'sec', 'sec') + chips(statChips, st.status, 'status', 'status') +
      '<input type="search" id="q" placeholder="자산명·권역·비고 검색" value="' + esc(st.q) + '"></div>';
    h += drawList(list,
      function (rows) {
        return '<thead><tr>' + th('sec', '용도') + th('name', '자산명') + th('region', '권역') + th('area', '면적(평)', 'num') +
          th('mat', '만기') + th('status', '상태') + th('note', '비고') + '</tr></thead><tbody>' +
          rows.map(function (a) {
            return '<tr data-kind="asset" data-id="' + esc(a.id) + '">' +
              '<td><span class="tag ' + (a.sec === '오피스' ? 'off' : a.sec === '물류' ? 'log' : 'hot') + '">' + esc(a.sec) + '</span></td>' +
              '<td class="c-name">' + esc(a.name) + (a.owner ? '<span class="sub">' + esc(a.owner) + '</span>' : '') + '</td>' +
              '<td>' + esc(a.region || '-') + '</td><td class="num">' + (a.area ? num(a.area) : '-') + '</td>' +
              '<td>' + esc(a.mat || '미기재') + '</td><td>' + esc(a.status || '-') + '</td>' +
              '<td class="c-note">' + esc(String(a.note || '').slice(0, 110)) + '</td></tr>';
          }).join('') + '</tbody>';
      },
      function (a) {
        return '<div class="card" data-kind="asset" data-id="' + esc(a.id) + '">' +
          '<div class="h"><div class="nm">' + esc(a.name) + '</div><span class="tag ' + (a.sec === '오피스' ? 'off' : a.sec === '물류' ? 'log' : 'hot') + '">' + esc(a.sec) + '</span></div>' +
          '<div class="mt">' + esc(a.region || '-') + (a.owner ? ' · ' + esc(a.owner) : '') + '</div>' +
          '<div class="kv"><span class="k">만기</span><span class="v">' + esc(a.mat || '미기재') + '</span>' +
          '<span class="k">상태</span><span class="v">' + esc(a.status || '-') + '</span>' +
          '<span class="k">면적</span><span class="v">' + (a.area ? num(a.area) + '평' : '-') + '</span></div>' +
          (a.note ? '<div class="note">' + esc(a.note) + '</div>' : '') + '</div>';
      }, st);
    h += '</div></div>';

    h += '<div class="panel"><header><h2>참고 — 2027 준공·개관 예정</h2><span class="sp"></span><span class="muted">만기 도래 아님</span></header><div class="body">' +
      '<div class="tablewrap" style="max-height:none"><table><thead><tr><th>구분</th><th>자산명</th><th>권역</th><th>일정</th><th>규모·메모</th></tr></thead><tbody>' +
      REF.map(function (a) {
        return '<tr data-kind="asset" data-id="' + esc(a.id) + '"><td><span class="tag ' + (a.sec === '호텔' ? 'hot' : a.sec === '오피스' ? 'off' : 'log') + '">' + esc(a.sec) + '</span></td>' +
          '<td class="c-name">' + esc(a.name) + '</td><td>' + esc(a.region || '-') + '</td><td>' + esc(a.ref) + '</td>' +
          '<td class="c-note">' + esc(a.desc || String(a.note || '').slice(0, 90)) + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>';

    h += '<p class="foot-note">면적은 소스의 매각면적·연면적 표기를 그대로 쓴 값입니다. 비어 있는 칸은 소스에 값이 없는 항목입니다.</p>';
    el.innerHTML = h;
    bindAssets();
  }

  function bindAssets() {
    var st = S.assets;
    document.querySelectorAll('.chip[data-sec]').forEach(function (b) {
      b.onclick = function () { st.sec = b.getAttribute('data-sec'); st.limit = 200; assetsView(); };
    });
    document.querySelectorAll('.chip[data-status]').forEach(function (b) {
      b.onclick = function () { st.status = b.getAttribute('data-status'); st.limit = 200; assetsView(); };
    });
    var q = $('#q');
    if (q) {
      var t;
      q.oninput = function () {
        clearTimeout(t);
        t = setTimeout(function () { st.q = q.value.trim(); st.limit = 200; assetsView(); var n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220);
      };
    }
    document.querySelectorAll('th[data-sort]').forEach(function (t) {
      t.onclick = function () {
        var k = t.getAttribute('data-sort');
        if (st.key === k) st.dir = -st.dir; else { st.key = k; st.dir = 1; }
        assetsView();
      };
    });
    var mb = $('#moreBtn');
    if (mb) mb.onclick = function () { st.limit += 200; var y = window.scrollY; assetsView(); window.scrollTo(0, y); };
  }

  /* ── 3. 지역 거점 (DC) ─────────────────────────────── */
  var REGIONS = ['서울', '수도권', '충청', '호남', '영남', '강원·제주'];
  function dcView() {
    var st = S.dc;
    var cnt = {};
    REGIONS.forEach(function (r) { cnt[r] = DC.filter(function (x) { return x.region === r; }).length; });
    var prov = cnt['충청'] + cnt['호남'] + cnt['영남'] + cnt['강원·제주'];

    var list = DC.filter(function (x) {
      if (st.region !== 'ALL' && x.region !== st.region) return false;
      if (st.type !== 'ALL' && x.type !== st.type) return false;
      return pass(st.q, [x.name, x.sgg, x.sido, x.stage, x.op, x.deal]);
    });
    list = sortBy(list, st.key, st.dir, ['mw', 'gfa'].indexOf(st.key) >= 0);
    if (st.key === 'region') {
      var rank = { '서울': 1, '수도권': 2, '충청': 3, '호남': 4, '영남': 5, '강원·제주': 6 };
      list.sort(function (a, b) { return ((rank[a.region] || 9) - (rank[b.region] || 9)) * (st.dir > 0 ? 1 : -1); });
    }

    var regChips = [{ v: 'ALL', label: '전체', n: DC.length }].concat(REGIONS.map(function (r) { return { v: r, label: r, n: cnt[r] }; }));
    var types = ['인허가', '기존DC', '거래', '국공유지·공공후보지', '민간공매·유휴부지'];

    var h = '<div class="pagehead"><div><h1>지역 거점 — 데이터센터</h1>' +
      '<p class="desc">서울 ' + cnt['서울'] + ' · 수도권 ' + cnt['수도권'] + ' · 지방 ' + prov + ' — 데이터센터·후보지 ' + DC.length + '건을 권역별로</p>' +
      '<p class="sub">인허가·기존DC·거래·후보지를 한 목록에 담았습니다. 736개 변전소는 목록에서 제외했습니다.</p></div>' +
      '<div class="sp"></div><div class="asof">기준 2026-11-23 · DC 스크리닝</div></div>';
    h += '<div class="kpis">' + kpi('전체', DC.length + '건', 'DC·후보지', 'gold') +
      kpi('수도권', cnt['수도권'] + '건', '경기·인천', 'blue') +
      kpi('서울', cnt['서울'] + '건', '서울', 'green') +
      kpi('지방', prov + '건', '충청·호남·영남·강원·제주', 'amber') + '</div>';

    h += '<div class="panel"><header><h2>데이터센터·후보지 목록</h2><span class="sp"></span><span class="muted">' + list.length + '건</span></header><div class="body">';
    h += '<div class="tools">' + chips(regChips, st.region, 'region', 'region') +
      '<select id="dcType"><option value="ALL">유형 전체</option>' + types.map(function (t) {
        return '<option value="' + esc(t) + '"' + (st.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('') + '</select>' +
      '<input type="search" id="q" placeholder="자산명·시군구·사업주체 검색" value="' + esc(st.q) + '"></div>';
    h += drawList(list,
      function (rows) {
        return '<thead><tr>' + th('region', '권역') + th('type', '유형') + th('name', '자산명') + th('stage', '단계') +
          th('mw', '수전(MW)', 'num') + th('gfa', 'DC 연면적(㎡)', 'num') + th('permit', '허가일') + th('deal', '거래 상태') + '</tr></thead><tbody>' +
          rows.map(function (x) {
            return '<tr data-kind="dc" data-id="' + esc(x.id) + '">' +
              '<td>' + esc(x.region) + '</td><td><span class="tag ' + (x.type === '인허가' ? 'dev' : x.type === '기존DC' ? 'off' : x.type === '거래' ? 'warn' : 'plan') + '">' + esc(x.type) + '</span></td>' +
              '<td class="c-name">' + esc(x.name) + (x.sgg || x.sido ? '<span class="sub">' + esc((x.sido + ' ' + x.sgg).trim()) + '</span>' : '') + '</td>' +
              '<td>' + esc(x.stage || '-') + '</td><td class="num">' + (x.mw ? num(x.mw) : '-') + '</td>' +
              '<td class="num">' + (x.gfa ? num(Math.round(x.gfa)) : '-') + '</td><td>' + esc(x.permit || '-') + '</td><td>' + esc(x.deal || '-') + '</td></tr>';
          }).join('') + '</tbody>';
      },
      function (x) {
        return '<div class="card" data-kind="dc" data-id="' + esc(x.id) + '">' +
          '<div class="h"><div class="nm">' + esc(x.name) + '</div><span class="tag ' + (x.type === '인허가' ? 'dev' : x.type === '기존DC' ? 'off' : x.type === '거래' ? 'warn' : 'plan') + '">' + esc(x.type) + '</span></div>' +
          '<div class="mt">' + esc(x.region) + ' · ' + esc((x.sido + ' ' + x.sgg).trim()) + '</div>' +
          '<div class="kv"><span class="k">단계</span><span class="v">' + esc(x.stage || '-') + '</span>' +
          '<span class="k">수전</span><span class="v">' + (x.mw ? num(x.mw) + 'MW' : '-') + '</span>' +
          '<span class="k">연면적</span><span class="v">' + (x.gfa ? num(Math.round(x.gfa)) + '㎡' : '-') + '</span>' +
          '<span class="k">거래 상태</span><span class="v">' + esc(x.deal || '-') + '</span></div></div>';
      }, st);
    h += '</div></div>';
    h += '<p class="foot-note">수전(MW)은 소스에 값이 있는 건만 표시했습니다. 빈칸은 소스 미기재입니다.</p>';
    el.innerHTML = h;
    bindDC();
  }

  function bindDC() {
    var st = S.dc;
    document.querySelectorAll('.chip[data-region]').forEach(function (b) {
      b.onclick = function () { st.region = b.getAttribute('data-region'); st.limit = 200; dcView(); };
    });
    var ts = $('#dcType'); if (ts) ts.onchange = function () { st.type = ts.value; st.limit = 200; dcView(); };
    var q = $('#q');
    if (q) {
      var t;
      q.oninput = function () {
        clearTimeout(t);
        t = setTimeout(function () { st.q = q.value.trim(); st.limit = 200; dcView(); var n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220);
      };
    }
    document.querySelectorAll('th[data-sort]').forEach(function (t) {
      t.onclick = function () {
        var k = t.getAttribute('data-sort');
        if (st.key === k) st.dir = -st.dir; else { st.key = k; st.dir = 1; }
        dcView();
      };
    });
    var mb = $('#moreBtn');
    if (mb) mb.onclick = function () { st.limit += 200; var y = window.scrollY; dcView(); window.scrollTo(0, y); };
  }

  /* ── 서랍 ─────────────────────────────── */
  function openDrawer(kind, id) {
    var title = '', rows = [];
    if (kind === 'cust') {
      var c = CUST[Number(id)]; if (!c) return;
      title = c.n;
      rows = [['유형', c.t === 'FI' ? 'FI (금융투자)' : 'SI·화주'], ['세부 분류', TYPE_LABEL[c.c] || c.c], ['업종', c.i || '-'],
        ['권역', c.r || '-'], ['투자 규모', c.a || '-'], ['접점 기록', (c.cnt || 0) + '건'], ['최근 갱신', c.u || '-'], ['메모', c.m || '-']];
    } else if (kind === 'asset') {
      var a = ASSETS.concat(REF).filter(function (x) { return x.id === id; })[0]; if (!a) return;
      title = a.name;
      rows = [['용도', a.sec], ['권역', a.region || '-'], ['보유·운용', a.owner || '-'], ['규모', a.scale || '-'],
        ['면적', a.area ? num(a.area) + '평' : '-'], ['만기', a.mat || '미기재'], ['상태', a.status || '-'],
        ['구분', a.ref || a.grp || '-'], ['비고', a.note || '-']];
    } else {
      var x = DC.filter(function (d) { return d.id === id; })[0]; if (!x) return;
      title = x.name;
      rows = [['유형', x.type], ['권역', x.region + ' · ' + (x.sido + ' ' + x.sgg).trim()], ['단계', x.stage || '-'],
        ['수전 용량', x.mw ? num(x.mw) + 'MW' : '-'], ['DC 연면적', x.gfa ? num(Math.round(x.gfa)) + '㎡' : '-'],
        ['허가일', x.permit || '-'], ['거래 상태', x.deal || '-'], ['사업주체·운영', x.op || '-']];
    }
    $('#drawerTitle').textContent = title;
    $('#drawerBody').innerHTML = '<dl>' + rows.map(function (r) {
      return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>';
    }).join('') + '</dl>';
    $('#drawer').classList.add('open');
    $('#mask').classList.add('on');
  }
  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#mask').classList.remove('on');
  }

  /* ── 라우팅 ─────────────────────────────── */
  function render() {
    var tab = currentTab();
    document.querySelectorAll('#tabs a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('href') === '#' + tab);
    });
    document.title = 'CM NO.1 2030 — ' + TABS.filter(function (t) { return t.id === tab; })[0].label;
    if (tab === 'customers') customersView();
    else if (tab === 'assets') assetsView();
    else dcView();
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('#tabs').innerHTML = tabsHTML(currentTab());
    $('#tabs').addEventListener('click', function () { setTimeout(render, 0); });
    window.addEventListener('hashchange', render);
    document.body.addEventListener('click', function (e) {
      var r = e.target.closest('[data-kind]');
      if (r) openDrawer(r.getAttribute('data-kind'), r.getAttribute('data-i') || r.getAttribute('data-id'));
      if (e.target.closest('[data-close]')) closeDrawer();
    });
    $('#mask').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    render();
  });
})();
