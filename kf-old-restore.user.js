// ==UserScript==
// @name         绯月旧版还原（DOM 重建）
// @namespace    local.kf.oldrestore
// @version      0.3.3
// @description  在 bbs.99gal.com 上停用新版皮肤，并按照旧版模板重建首页右栏、板块列表、阅读页楼层、页头和快速回复、个人资料、收藏夹、短消息列表/阅读/撰写/屏蔽列表、银行、发帖与回复编辑器（含资源区标题辅助）、帮助文档和登录页，使页面结构与旧版一致。
// @match        https://bbs.99gal.com/*
// @run-at       document-end
// @grant        none
// @license      MPL-2.0
// ==/UserScript==

/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

(function () {
  'use strict';

  var OLD_CSS = [
    'https://bbs.99gal.com/ys/style211012_7.css',
    'https://bbs.99gal.com/ys/21ui_003.css',
  ];

  // 新版皮肤脚本还会追加这些装饰节点；旧版没有。
  var OVERRIDES = [
    '.kfw_bar, .kfw_gotop { display: none !important; }',
    '.kfw_fadein, .kfw_in { opacity: 1 !important; transform: none !important;',
    '  animation: none !important; transition: none !important; }',
    '.k_rdfloor { opacity: 1 !important; transform: none !important; }',
  ].join('\n');

  function injectStyle(css, id) {
    if (document.getElementById(id)) return;
    var style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    document.head.appendChild(style);
  }

  // 旧模板把这些表格样式写在页面内联 <style> 里，新版删掉了，这里按需补回。
  function ensurePageStyle(id, css) {
    if (document.getElementById(id)) return;
    injectStyle(css, id);
  }

  function oldLog1Style() {
    ensurePageStyle('kf-old-log1', '.log1 td {border-bottom:1px solid #9999ff;text-align:left;line-height:24px;padding:5px;}');
  }

  function oldThread1Style(border) {
    ensurePageStyle('kf-old-thread1',
      '.thread1 td {height:40px;border-bottom:1px solid ' + border + ';text-align:center;}\n' +
      '.thread2 td {height:40px;border-bottom:1px solid ' + border + ';text-align:left;line-height:24px;}');
  }

  function loadOldCss() {
    OLD_CSS.forEach(function (href) {
      if (document.querySelector('link[data-kf-old-restore="' + href + '"]')) return;
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute('data-kf-old-restore', href);
      document.head.appendChild(link);
    });
    injectStyle(OVERRIDES, 'kf-old-restore-overrides');
  }

  function disableNewSkin() {
    document.querySelectorAll('link[rel="stylesheet"]').forEach(function (link) {
      if (/kfbeautify\.css/i.test(link.href)) {
        try { link.disabled = true; } catch (e) { /* ignore */ }
        link.parentNode && link.parentNode.removeChild(link);
      }
    });
    document.querySelectorAll('.kfw_gotop, .kfw_bar').forEach(function (el) {
      el.parentNode && el.parentNode.removeChild(el);
    });
    // 新版把部分皮肤样式直接内联在页面里（帮助、资料、短消息等），一并移除。
    document.querySelectorAll('style').forEach(function (style) {
      if (style.id && style.id.indexOf('kf-old') === 0) return;
      var css = style.textContent || '';
      if (/\.(kfaq_|k_bank|ped_|k_msg|k_fav|k_prf|k_pm|ind_|k_th|k_flr|k_head|k_rd|k_fast|kf_)/.test(css)) {
        style.parentNode && style.parentNode.removeChild(style);
      }
    });
  }

  function text(el) {
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  function make(tag, attrs, css) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    }
    if (css) el.style.cssText = css;
    return el;
  }

  function appendAll(target, nodes) {
    nodes.forEach(function (n) { target.appendChild(n); });
  }

  function removeAll(selector, root) {
    (root || document).querySelectorAll(selector).forEach(function (el) {
      el.parentNode && el.parentNode.removeChild(el);
    });
  }

  /* ---------------- 页脚 / 友情链接 ---------------- */

  function restoreFooter() {
    document.querySelectorAll('.kf_flink').forEach(function (card) {
      var links = Array.prototype.slice.call(card.querySelectorAll('.kf_flink_b a'));
      if (!links.length) return;
      var table = make('table', {
        width: '1200', height: '60', border: '0', align: 'center',
        cellpadding: '0', cellspacing: '0',
      });
      var tr = table.insertRow();
      links.forEach(function (a) {
        var td = tr.insertCell();
        td.className = 'b_tit2';
        td.setAttribute('width', '16.66%');
        td.style.textAlign = 'center';
        a.removeAttribute('class');
        td.appendChild(a);
      });
      card.parentNode.replaceChild(table, card);
    });

    document.querySelectorAll('.kf_foot').forEach(function (foot) {
      var tip = text(foot.querySelector('.kf_foot_tip'));
      var ver = text(foot.querySelector('.kf_foot_meta'));
      var mail = text(foot.querySelector('.kf_foot_mail'));
      var sub = text(foot.querySelector('.kf_foot_sub'));

      var table = make('table', {
        width: '100%', border: '0', align: 'center',
        cellpadding: '0', cellspacing: '0',
      });
      var td = table.insertRow().insertCell();
      var div = make('div', null, 'text-align:center;line-height:24px;');

      div.appendChild(document.createElement('hr'));
      if (tip) div.appendChild(document.createTextNode(tip));

      div.appendChild(document.createElement('br'));
      var upd = make('a', { href: 'faq.php?id=2', target: '_blank' });
      upd.textContent = '更新日志';
      div.appendChild(upd);
      div.appendChild(document.createTextNode(' ( ' + ver + ' ) '));

      div.appendChild(document.createElement('br'));
      div.appendChild(document.createTextNode('联系方式（邮箱）：'));
      var mailSpan = make('span', null, 'color:#0000ff;');
      mailSpan.textContent = mail;
      div.appendChild(mailSpan);
      if (sub) div.appendChild(document.createTextNode(' ' + sub));

      td.appendChild(div);
      foot.parentNode.replaceChild(table, foot);
    });
  }

  /* ---------------- 首页右栏 ---------------- */

  function restoreHomePanel() {
    document.querySelectorAll('.kf_idx, .kf_ils').forEach(function (el) {
      el.classList.remove('kf_idx');
      el.classList.remove('kf_ils');
    });

    var panel = document.querySelector('.ind_panel');
    if (!panel || panel.dataset.kfOldDone) return;
    panel.dataset.kfOldDone = '1';

    var sm = panel.querySelector('.ind_smcard');
    var myst = sm ? text(sm.querySelector('.ind_sm_badge')) : '';
    var num = sm ? sm.querySelector('.ind_sm_num') : null;
    var coef = num ? text(num).replace(/系数/g, '').trim() : '';
    var rank = sm ? text(sm.querySelector('.ind_sm_rank')) : '';

    var frag = document.createDocumentFragment();

    if (myst || coef) {
      var blue = make('div');
      blue.className = 'k_ale k_ale_blue';

      var line1 = make('div', null, 'border-bottom:1px #FFFFFF solid;');
      line1.className = 'k_lh40';
      var f32 = make('span');
      f32.className = 'k_f32';
      f32.textContent = myst;
      line1.appendChild(f32);
      line1.appendChild(document.createTextNode(' '));
      var q = make('span', { title: '等级公式：神秘系数*((神秘系数*0.5)+(贡献*5)+(KFB*0.001)+(发帖*0.01))' });
      q.textContent = '神秘[?]';
      line1.appendChild(q);

      var line2 = make('div');
      line2.className = 'k_tr k_lh40';
      var f24 = make('span');
      f24.className = 'k_f24';
      f24.textContent = coef;
      line2.appendChild(f24);
      line2.appendChild(document.createTextNode(' 系数 ( ' + rank + ' )'));

      blue.appendChild(line1);
      blue.appendChild(line2);
      frag.appendChild(blue);
    }

    var ops = Array.prototype.slice.call(panel.querySelectorAll('.ind_op'));
    if (ops.length) {
      var box = make('div');
      box.className = 'k_ale';
      ops.forEach(function (op) {
        var a = make('a', { href: op.getAttribute('href') || '#' });
        a.className = 'k_butt k_blk';
        var title = op.getAttribute('title');
        if (title) a.title = title;
        var target = op.getAttribute('target');
        if (target) a.target = target;

        var main = text(op.querySelector('.ind_op_tx b'));
        var sub = text(op.querySelector('.ind_op_tx i'));
        if (/KFB/i.test(main)) {
          main = main.replace(/\s+/g, '');
          var m = sub.match(/贡献\s*([\d.]+)/);
          if (m) main += ' | ' + m[1] + '贡献';
        }
        a.textContent = main;
        box.appendChild(a);
      });
      frag.appendChild(box);
    }

    var prog = panel.querySelector('.ind_prog');
    if (prog) {
      var link = prog.querySelector('.ind_prog_link');
      var val = link ? text(link.querySelector('b')) : '';
      var rewards = Array.prototype.slice.call(prog.querySelectorAll('.ind_reward_item'))
        .map(function (item) { return text(item).replace(/^✓\s*/, ''); })
        .filter(Boolean);

      var green = make('div', null, null);
      green.className = 'k_ale k_ale_green k_ale k_tr';
      var span = make('span', null, 'text-align:right;');
      span.className = 'k_butt_green k_blk k_anbig';

      if (link && val) {
        var p1 = make('p');
        p1.className = 'k_f18';
        var pa = make('a', { href: link.getAttribute('href') || 'kf_lv200.php' });
        pa.style.color = '#009900';
        pa.textContent = '进度分：' + val;
        p1.appendChild(pa);
        span.appendChild(p1);
      }
      rewards.forEach(function (r) {
        var p = make('p');
        p.textContent = r;
        span.appendChild(p);
      });
      green.appendChild(span);
      frag.appendChild(green);
    }

    panel.parentNode.replaceChild(frag, panel);
  }

  /* ---------------- 板块列表 ---------------- */

  function mmdd(dateStr) {
    var m = /^\d{4}-(\d{2})-(\d{2})/.exec(dateStr || '');
    return m ? m[1] + '-' + m[2] : dateStr;
  }

  function rebuildThreadRow(tr, titleLink) {
    var cells = Array.prototype.slice.call(tr.cells);
    if (cells.length < 4) return;
    var titleBox = titleLink.closest('.k_tt_box') || titleLink.parentNode;
    var catLinks = Array.prototype.slice.call(titleBox.querySelectorAll('a'))
      .filter(function (a) { return a !== titleLink; });
    var countCell = cells[1];
    var authorCell = cells[2];
    var timeCell = cells[3];

    var countLink = countCell.querySelector('a[href*="read.php"]') || countCell.querySelector('a');
    var status = countCell.querySelector('.k_statusmark');
    var statusSpan = status ? status.querySelector('span') : null;
    var lock = countCell.querySelector('.k_lockdot');

    var markerText = '新';
    var markerColor = '';
    if (status) {
      markerText = text(statusSpan || status) || '顶';
      markerColor = statusSpan && statusSpan.style ? statusSpan.style.color : '#FF0000';
    } else if (lock) {
      markerText = '锁';
      markerColor = '#000000';
    }

    var href = titleLink.getAttribute('href') || '#';

    var td1 = make('td', null, 'line-height:40px;');
    var marker = make('a', { title: '打开新窗口', href: href, target: '_blank' });
    if (markerColor) {
      var ms = make('span', null, 'color:' + markerColor + ';');
      ms.textContent = markerText;
      marker.appendChild(ms);
    } else {
      marker.textContent = markerText;
    }
    td1.appendChild(marker);

    var td2 = document.createElement('td');
    var tit = make('div');
    tit.className = 'threadtit1';
    catLinks.forEach(function (a) {
      tit.appendChild(a);
      tit.appendChild(document.createTextNode(' '));
    });
    titleLink.classList.remove('k_tt');
    tit.appendChild(titleLink);
    td2.appendChild(tit);

    var td3 = document.createElement('td');
    var ul = make('ul', null, 'list-style-type:none;margin:0;padding:0;');
    ul.className = 'b_tit6';
    var li = document.createElement('li');
    var ca = make('a', { href: countLink ? (countLink.getAttribute('href') || '#') : '#' });
    var counts = countLink ? (countLink.getAttribute('title') || '') : '';
    var m = /回复\s*(\d+)\s*[·・]\s*阅读\s*(\d+)/.exec(counts);
    var replies = m ? m[1] : (countLink ? text(countLink) : '');
    var views = m ? m[2] : '';
    ca.appendChild(document.createTextNode(replies));
    if (views) {
      ca.appendChild(document.createElement('br'));
      var vs = make('span', null, 'color:#CCCCCC;');
      vs.textContent = views;
      ca.appendChild(vs);
    }
    li.appendChild(ca);
    ul.appendChild(li);
    td3.appendChild(ul);

    var td4 = make('td', null, 'text-align:right;padding-right:5px;');
    var author = authorCell.querySelector('a.bl') || authorCell.querySelector('a');
    var pdate = text(authorCell.querySelector('.k_td_pdate'));
    if (author) td4.appendChild(author);
    td4.appendChild(document.createTextNode('\t | ' + mmdd(pdate) + '\n'));
    td4.appendChild(document.createElement('br'));
    td4.appendChild(document.createTextNode(text(timeCell)));

    while (tr.firstChild) tr.removeChild(tr.firstChild);
    appendAll(tr, [td1, td2, td3, td4]);
  }

  function restoreBoard() {
    var list = document.querySelector('table.k_thlist');
    if (!list || list.dataset.kfOldDone) return;
    list.dataset.kfOldDone = '1';

    oldThread1Style('#DDDDFF');
    ensurePageStyle('kf-old-board-tit',
      '.threadtit1 {text-align:left;font-size:12px;width:540px;white-space:nowrap;' +
      'text-overflow:ellipsis;overflow:hidden;}');

    var bodyWrap = list.closest('.k_thbody');
    var head = document.querySelector('.k_thhead');
    var fid = '';
    var fidInput = head ? head.querySelector('input[name="f_fid"]') : null;
    if (!fidInput) fidInput = document.querySelector('.k_thbody input[name="f_fid"]') ||
      document.querySelector('input[name="f_fid"]');
    if (fidInput) fid = fidInput.value;
    if (!fid || fid === 'all') {
      var fm = /[?&]fid=(\d+)/.exec(window.location.search);
      if (fm) fid = fm[1];
    }
    var boardName = text(head && head.querySelector('.k_thhead_name'));

    if (head) {
      var form = head.querySelector('form');
      var desc = head.querySelector('.k_thhead_desc');

      var wrap = make('div', null, 'width:860px;');
      var t = make('table', {
        width: '860', cellspacing: '0', cellpadding: '0', align: 'center',
      });
      var r1 = t.insertRow();
      var c1 = r1.insertCell();
      c1.setAttribute('width', '360');
      var nameUl = make('ul', null, 'list-style-type:none;margin:0;padding:0;');
      nameUl.className = 'b_tit5';
      var nameLi = document.createElement('li');
      var nameA = make('a', { href: 'thread.php?fid=' + fid });
      nameA.textContent = boardName;
      nameLi.appendChild(nameA);
      nameUl.appendChild(nameLi);
      c1.appendChild(nameUl);

      var c2 = r1.insertCell();
      c2.setAttribute('width', '500');
      if (form) c2.appendChild(form);

      var r2 = t.insertRow();
      var c3 = r2.insertCell();
      c3.colSpan = 2;
      c3.style.cssText = 'line-height:25px;padding-left:10px;';
      if (desc) while (desc.firstChild) c3.appendChild(desc.firstChild);

      wrap.appendChild(t);
      head.parentNode.replaceChild(wrap, head);
    }

    list.className = 'thread1';
    list.setAttribute('width', '860');
    list.setAttribute('cellspacing', '0');
    list.setAttribute('cellpadding', '0');
    list.setAttribute('align', 'center');
    var colgroup = list.querySelector('colgroup');
    if (colgroup) colgroup.parentNode.removeChild(colgroup);

    var footPages = null;
    var footName = boardName;
    var rows = Array.prototype.slice.call(list.rows);
    rows.forEach(function (tr) {
      if (tr.querySelector('.k_thfoot')) {
        footPages = tr.querySelector('.k_thfoot_pages > div') ||
          tr.querySelector('.k_thfoot_pages');
        var guide = tr.querySelector('.k_thfoot_guide');
        if (guide) footName = text(guide);
        tr.parentNode.removeChild(tr);
        return;
      }
      var titleLink = tr.querySelector('a.k_tt');
      if (titleLink) {
        rebuildThreadRow(tr, titleLink);
        return;
      }
      var cells = Array.prototype.slice.call(tr.cells);
      if (cells.length === 4) {
        var widths = ['30', '550', '70', '150'];
        cells.forEach(function (cell, i) { cell.setAttribute('width', widths[i]); });
      } else if (cells.length === 2) {
        cells[0].colSpan = 2;
        cells[1].colSpan = 2;
      }
    });

    var container = make('div', null, 'width:860px;border:1px solid #DDDDFF;');
    bodyWrap.parentNode.replaceChild(container, bodyWrap);
    container.appendChild(list);

    var after = container.nextElementSibling;
    if (!after || !after.classList.contains('line')) {
      after = make('div');
      after.className = 'line';
      container.parentNode.insertBefore(after, container.nextSibling);
    }

    var fwrap = make('div', null, 'width:860px;');
    var ft = make('table', {
      cellspacing: '0', cellpadding: '0', width: '860', align: 'center',
    });
    var ftr = ft.insertRow();
    ftr.setAttribute('valign', 'top');
    var ftd1 = ftr.insertCell();
    ftd1.setAttribute('align', 'left');
    if (footPages) {
      ftd1.appendChild(footPages);
    } else {
      var emptyPages = make('div');
      emptyPages.appendChild(make('ul', null, 'list-style-type:none;margin:0;padding:0;'));
      ftd1.appendChild(emptyPages);
    }
    var ftd2 = ftr.insertCell();
    ftd2.setAttribute('align', 'right');
    var ful = make('ul', null, 'list-style-type:none;margin:0;padding:0;');
    ful.className = 'b_tit5';
    var fli = document.createElement('li');
    var fa = make('a', { href: 'thread.php?fid=' + fid });
    fa.textContent = footName;
    fli.appendChild(fa);
    ful.appendChild(fli);
    ftd2.appendChild(ful);
    fwrap.appendChild(ft);
    after.parentNode.insertBefore(fwrap, after.nextSibling);
  }

  /* ---------------- 阅读页页头 ---------------- */

  function restoreReadHeader() {
    var head = document.querySelector('.k_head:not(.k_head--foot)');
    if (!head || head.dataset.kfOldDone) return;
    head.dataset.kfOldDone = '1';

    var crumb = head.querySelector('.k_head_crumb');
    var title = text(head.querySelector('.k_head_title'));
    var metas = Array.prototype.slice.call(head.querySelectorAll('.k_head_m'));
    function meta(label) {
      for (var i = 0; i < metas.length; i++) {
        var em = metas[i].querySelector('em');
        if (em && text(em) === label) {
          return text(metas[i].querySelector('b'));
        }
      }
      return '';
    }
    var acts = Array.prototype.slice.call(head.querySelectorAll('.k_head_acts a'));
    var fav = acts.filter(function (a) { return /收藏/.test(text(a)); })[0] || null;
    var reply = acts.filter(function (a) { return /回复帖子/.test(text(a)); })[0] || null;
    var tui = head.querySelector('#read_tui');

    var wrap = make('div', null, 'width:1200px;');
    var t = make('table', {
      width: '100%', cellspacing: '0', cellpadding: '0', align: 'center',
    });

    var r1 = t.insertRow();
    var c1 = r1.insertCell();
    c1.colSpan = 2;
    c1.style.cssText = 'border-bottom:1px solid #CCCCFF;';
    var titleSpan = make('span', null, 'font-size:18px;line-height:35px;font-weight:bold;');
    titleSpan.textContent = title;
    c1.appendChild(titleSpan);

    var r2 = t.insertRow();
    var c2 = r2.insertCell();
    c2.colSpan = 2;
    c2.style.cssText = 'line-height:25px;padding-left:5px;';
    if (crumb) {
      crumb.className = '';
      c2.appendChild(crumb);
    }
    c2.appendChild(document.createTextNode(' >>  点击：' + meta('点击') +
      '  |  回复数：' + meta('回复') +
      '  |  发表时间：' + meta('发表') + '  |  '));
    if (fav) {
      fav.className = '';
      fav.textContent = '收藏本帖';
      c2.appendChild(fav);
    }

    var r3 = t.insertRow();
    var c3 = r3.insertCell();
    c3.setAttribute('width', '710');
    c3.setAttribute('height', '50');
    var c4 = r3.insertCell();
    c4.setAttribute('width', '250');
    c4.style.textAlign = 'right';
    var ul = make('ul', null, 'list-style-type:none;margin:0;padding:0;');
    ul.className = 'b_tit2';
    if (reply) {
      var li1 = document.createElement('li');
      reply.className = 'b_tit2';
      li1.appendChild(reply);
      ul.appendChild(li1);
    }
    if (tui) {
      var li2 = document.createElement('li');
      tui.className = 'b_tit2';
      tui.style.color = '#ff7777';
      var n = (text(tui).match(/(\d+)/) || [])[1];
      tui.textContent = '推! ' + (n || '0');
      li2.appendChild(tui);
      ul.appendChild(li2);
    }
    c4.appendChild(ul);

    wrap.appendChild(t);
    head.parentNode.replaceChild(wrap, head);
  }

  function restoreReadBottom() {
    var foot = document.querySelector('.k_head--foot');
    if (!foot || foot.dataset.kfOldDone) return;
    foot.dataset.kfOldDone = '1';
    var crumb = foot.querySelector('.k_head_crumb');

    var wrap = make('div', null, 'width:1200px;margin-top:20px;');
    var t = make('table', {
      width: '1200', cellspacing: '0', cellpadding: '0', align: 'center',
    });
    var tr = t.insertRow();
    var td1 = tr.insertCell();
    td1.setAttribute('width', '980');
    td1.setAttribute('height', '50');
    var td2 = tr.insertCell();
    td2.setAttribute('width', '220');
    if (crumb) {
      crumb.className = '';
      td2.appendChild(crumb);
    }
    td2.appendChild(document.createTextNode(' >> '));
    wrap.appendChild(t);
    foot.parentNode.replaceChild(wrap, foot);
  }

  /* ---------------- 阅读页楼层 ---------------- */

  var floorIndex = 0;

  function rebuildFloor(el) {
    var lv = (el.getAttribute('style') || '').match(/--lv\s*:\s*([^;]+)/);
    lv = lv ? lv[1].trim() : '#CCCCCC';

    var rail = el.querySelector('.k_flr_rail');
    var main = el.querySelector('.k_flr_main');
    if (!rail || !main) return;

    var noEl = rail.querySelector('.k_flr_no');
    var no = noEl && noEl.getAttribute('data-no');
    var floorNo = (no !== null && no !== '' && /^\d+$/.test(no)) ? parseInt(no, 10) : floorIndex;
    var label = floorNo === 0 ? '楼主' : floorNo + '楼';

    var faceImg = rail.querySelector('.k_flr_face img');
    var nameA = rail.querySelector('a.k_flr_name');
    var name = text(nameA);

    var lvHtml = '';
    var fightHtml = '';
    Array.prototype.slice.call(rail.querySelectorAll('.k_flr_m')).forEach(function (m) {
      var em = text(m.querySelector('em'));
      var i = m.querySelector('i');
      if (!i) return;
      if (em === 'Lv') lvHtml = i.innerHTML;
      else if (em === 'Fight') fightHtml = i.innerHTML;
    });

    var timeText = text(main.querySelector('.k_flr_time'));
    var acts = Array.prototype.slice.call(main.querySelectorAll('.k_pst_acts > a'));
    var menu = main.querySelector('.k_floormenu');
    var body = main.querySelector('.k_flr_body');

    var extras = [];
    Array.prototype.slice.call(main.children).forEach(function (child) {
      if (child === menu || child === body) return;
      if (child.classList.contains('k_flr_head')) return;
      if (child.classList.contains('k_flr_foot')) return;
      extras.push(child);
    });

    function actOf(pattern) {
      for (var i = 0; i < acts.length; i++) {
        if (pattern.test(text(acts[i])) || pattern.test(acts[i].getAttribute('title') || '')) {
          return acts[i];
        }
      }
      return null;
    }
    var menuBtn = actOf(/菜单/);
    var replyBtn = actOf(/回复/);
    var lookBtn = actOf(/看\s*TA/i);
    var topBtn = actOf(/^TOP$/i);

    var outer = make('div');
    outer.className = 'readtext';
    if (el.id) outer.id = el.id;
    outer.style.boxShadow = '1px 1px 2px 2px ' + lv;

    var table = make('table', { width: '100%', cellspacing: '0', cellpadding: '0' });
    var tr = table.insertRow();

    var td1 = tr.insertCell();
    td1.setAttribute('valign', 'top');
    td1.setAttribute('align', 'left');
    td1.setAttribute('width', '190');
    td1.style.textAlign = 'left';

    var idms = make('div');
    idms.className = 'readidms';
    var idmsTop = make('div');
    idmsTop.className = 'readidmstop';
    if (faceImg) idmsTop.appendChild(faceImg);

    var idBottom = make('div');
    idBottom.className = 'readidmsbottom';
    var idLab = make('span', null, 'float:left;');
    idLab.textContent = 'ID:';
    idBottom.appendChild(idLab);
    if (nameA) {
      nameA.className = '';
      nameA.style.color = lv;
      nameA.setAttribute('target', '_blank');
      idBottom.appendChild(nameA);
    }

    var lvBottom = make('div');
    lvBottom.className = 'readidmsbottom';
    var lvLab = make('span', null, 'float:left;');
    lvLab.textContent = 'Lv:';
    lvBottom.appendChild(lvLab);
    var lvVal = make('span', null, 'color:' + lv + ';');
    lvVal.innerHTML = lvHtml;
    lvBottom.appendChild(lvVal);

    var fightBottom = make('div');
    fightBottom.className = 'readidmsbottom';
    var fightLab = make('span', null, 'float:left;');
    fightLab.textContent = 'Fight:';
    fightBottom.appendChild(fightLab);
    var fightVal = make('span', null, 'color:' + lv + ';');
    fightVal.innerHTML = fightHtml;
    fightBottom.appendChild(fightVal);

    appendAll(idms, [idmsTop, idBottom, lvBottom, fightBottom]);
    td1.appendChild(idms);

    var td2 = tr.insertCell();
    td2.setAttribute('valign', 'top');
    td2.setAttribute('width', '990');

    var box = make('div', null, 'min-height:280px;box-shadow:inset 1px 1px 2px 1px ' +
      lv + ';padding:8px;border-radius:5px;');

    if (menu) {
      menu.className = 'k_floormenu';
      menu.style.cssText = 'height:30px;line-height:30px;border-bottom:1px #DDDDDD solid;' +
        'margin-bottom:10px;display:none;';
      removeAll('.k_menugrp', menu);
      Array.prototype.slice.call(menu.querySelectorAll('a')).forEach(function (a) {
        if (!a.classList.contains('readcza')) a.classList.add('readcza');
      });
      box.appendChild(menu);
    }

    var actionRow = make('div', null, 'line-height:30px;border-bottom:1px #DDDDDD solid;margin-bottom:10px;');
    var labelSpan = make('span', null, 'font-size:16px;font-weight:bold;');
    labelSpan.textContent = label;
    actionRow.appendChild(labelSpan);
    actionRow.appendChild(document.createTextNode(' '));
    var timeSpan = make('span', null, 'color:#999999;');
    timeSpan.textContent = ' ' + timeText + ' ';
    actionRow.appendChild(timeSpan);

    [topBtn, lookBtn, replyBtn, menuBtn].forEach(function (a) {
      if (!a) return;
      a.classList.remove('k_act');
      a.classList.remove('k_act--top');
      a.classList.remove('k_menubtn');
      if (!a.classList.contains('readcza')) a.classList.add('readcza');
      actionRow.appendChild(a);
      actionRow.appendChild(document.createTextNode('\n'));
    });

    if (replyBtn) {
      var safeName = name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      replyBtn.setAttribute('onclick',
        "postreply('回 " + floorNo + "楼(" + safeName + ") 的帖子','" + safeName + "');");
    }
    if (menuBtn) {
      menuBtn.textContent = '菜单';
      if (menu) {
        menuBtn.setAttribute('onclick',
          "cztz('" + menu.id + "','" + menuBtn.id + "');return false;");
      }
    }

    box.appendChild(actionRow);
    extras.forEach(function (node) { box.appendChild(node); });

    if (body) {
      while (body.firstChild) box.appendChild(body.firstChild);
    }

    td2.appendChild(box);
    outer.appendChild(table);

    el.parentNode.replaceChild(outer, el);
    floorIndex++;
  }

  function restoreRead() {
    var floors = document.querySelectorAll('.readtext.k_flr');
    if (!floors.length) return;
    floorIndex = 0;
    floors.forEach(rebuildFloor);
  }

  /* ---------------- 快速回复 ---------------- */

  function restoreQuickReply() {
    var form = document.querySelector('form[name="FORM"]');
    if (!form) return;
    var wrap = form.querySelector('.k_fastpost');
    if (!wrap || wrap.dataset.kfOldDone) return;
    wrap.dataset.kfOldDone = '1';

    var notice = text(wrap.querySelector('.k_fastnotice'));
    var smiles = Array.prototype.slice.call(wrap.querySelectorAll('.k_fastsmile a'));
    var kw = wrap.querySelector('input[name="diy_guanjianci"]');
    var ta = wrap.querySelector('textarea[name="atc_content"]');
    var submit = wrap.querySelector('input[type="submit"][name="Submit"]');
    var kbd = text(wrap.querySelector('.k_fastkbd'));

    var hiddens = Array.prototype.slice.call(wrap.querySelectorAll('input[type="hidden"]'));
    var firstHiddenNames = ['atc_title', 'atc_usesign', 'atc_convert', 'atc_autourl'];
    var firstHiddens = hiddens.filter(function (h) {
      return firstHiddenNames.indexOf(h.name) !== -1;
    });
    var restHiddens = hiddens.filter(function (h) {
      return firstHiddenNames.indexOf(h.name) === -1;
    });

    var outer = make('div', null,
      'width:1200px;box-shadow:0px 0px 3px 1px #999999;border-radius:5px;');
    var table = make('table', {
      width: '100%', cellspacing: '0', cellpadding: '0', align: 'center',
    });

    var r1 = table.insertRow();
    var ntd = r1.insertCell();
    ntd.colSpan = 2;
    ntd.style.cssText = 'text-align:right;padding-top:5px;color:#ff0000;line-height:24px;';
    ntd.textContent = notice;

    var r2 = table.insertRow();
    var smtd = r2.insertCell();
    smtd.setAttribute('width', '400');
    smtd.style.cssText = 'padding:0 10px;line-height:24px;';
    smtd.appendChild(document.createTextNode('插入表情：'));
    smiles.forEach(function (a) {
      a.className = '';
      a.style.cursor = 'pointer';
      smtd.appendChild(a);
      smtd.appendChild(document.createTextNode(' '));
    });

    var kwtd = r2.insertCell();
    kwtd.setAttribute('width', '400');
    kwtd.style.cssText = 'text-align:right;padding:10px;line-height:24px;';
    var kwSpan = make('span', null, 'color:#999999;');
    kwSpan.appendChild(document.createTextNode('关键词：'));
    if (kw) {
      kw.className = 'input';
      kwSpan.appendChild(kw);
    }
    kwtd.appendChild(kwSpan);

    var r3 = table.insertRow();
    var btd = r3.insertCell();
    btd.colSpan = 2;
    btd.style.cssText = 'padding:7px;';
    var hiddenDiv = document.createElement('div');
    appendAll(hiddenDiv, firstHiddens);
    btd.appendChild(hiddenDiv);

    if (ta) {
      ta.className = '';
      ta.setAttribute('rows', '8');
      ta.style.width = '95%';
      btd.appendChild(ta);
    }
    appendAll(btd, restHiddens);

    var actDiv = make('div', null, 'margin:5px 0');
    var hint = make('div', null, 'padding:4px 10px 0 0;float:left;color:#999999;');
    hint.textContent = kbd || '按 Ctrl+Enter 直接提交';
    actDiv.appendChild(hint);
    if (submit) {
      submit.className = '';
      submit.setAttribute('value', '回复帖子');
      actDiv.appendChild(submit);
    }
    btd.appendChild(actDiv);

    outer.appendChild(table);
    wrap.parentNode.replaceChild(outer, wrap);
  }

  /* ---------------- 个人资料 ---------------- */

  function bracketLink(href, label, id) {
    var frag = document.createDocumentFragment();
    frag.appendChild(document.createTextNode('['));
    var a = make('a', { href: href });
    if (id) a.id = id;
    a.textContent = label;
    frag.appendChild(a);
    frag.appendChild(document.createTextNode('] '));
    return frag;
  }

  function restoreProfileShow() {
    var prf = document.querySelector('.k_prf');
    if (!prf || prf.dataset.kfOldDone) return;
    prf.dataset.kfOldDone = '1';
    oldLog1Style();

    var nameNode = prf.querySelector('.k_prf_name');
    var name = '';
    if (nameNode) {
      var clone = nameNode.cloneNode(true);
      var cb = clone.querySelector('.k_prf_badge');
      if (cb) cb.parentNode.removeChild(cb);
      name = text(clone);
    }
    var badge = text(prf.querySelector('.k_prf_badge'));
    var meta = text(prf.querySelector('.k_prf_meta'));
    var uid = (meta.match(/数字序列：\s*(\d+)/) || [])[1] || '';
    var reg = (meta.match(/注册时间：\s*([0-9-]+)/) || [])[1] || '';
    var online = (meta.match(/在线时间：\s*([0-9]+\s*小时)/) || [])[1] || '';

    var items = {};
    Array.prototype.slice.call(prf.querySelectorAll('.k_prf_item')).forEach(function (item) {
      items[text(item.querySelector('span'))] = text(item.querySelector('b'));
    });

    var sign = text(prf.querySelector('.k_prf_sign'));
    var avatar = prf.querySelector('.k_prf_avatar img') || prf.querySelector('img.pic');
    var ops = Array.prototype.slice.call(prf.querySelectorAll('.k_prf_ops a'));
    var sms = null;
    var topics = null;
    ops.forEach(function (a) {
      if (/短信/.test(text(a))) sms = a;
      else if (/用户主题/.test(text(a))) topics = a;
    });

    var wrap = make('div', null, 'width:860px;');
    var t = make('table', { 'class': 'log1', cellspacing: '0', cellpadding: '0', width: '840', align: 'center' });

    var r1 = t.insertRow();
    var h1 = r1.insertCell();
    h1.setAttribute('width', '200');
    h1.style.cssText = 'font-weight:bold;font-size:18px;color:#6666FF;';
    h1.textContent = name + ' 详细信息';
    var h2 = r1.insertCell(); h2.setAttribute('width', '320');
    var h3 = r1.insertCell(); h3.setAttribute('width', '320');

    var r2 = t.insertRow();
    var left = r2.insertCell();
    left.setAttribute('valign', 'top');
    left.style.textAlign = 'center';

    var avDiv = make('div', null, 'padding:10px 0;');
    if (avatar) {
      avatar.className = 'pic';
      avDiv.appendChild(avatar);
    }
    left.appendChild(avDiv);

    if (sms) { sms.className = ''; left.appendChild(bracketLink(sms.getAttribute('href'), '发送短信')); }
    else if (uid) left.appendChild(bracketLink('message.php?action=write&touid=' + uid, '发送短信'));
    if (topics) { topics.className = ''; left.appendChild(bracketLink(topics.getAttribute('href'), '用户主题')); }
    else if (uid) left.appendChild(bracketLink('search.php?authorid=' + uid, '用户主题'));
    left.appendChild(document.createElement('br'));
    if (uid) {
      left.appendChild(bracketLink('show.php?uid=' + uid, '所传附件'));
      left.appendChild(bracketLink('search.php?authorid=' + uid + '&sch_area=2', '用户回复', 'sch_post'));
    }
    left.appendChild(document.createElement('br'));

    var mid = r2.insertCell();
    function line(label, value) {
      mid.appendChild(document.createTextNode(label + '：' + value));
      mid.appendChild(document.createElement('br'));
    }
    line('用户名称', name);
    line('数字序列', uid);
    mid.appendChild(document.createElement('br'));
    line('会员等级', badge);
    mid.appendChild(document.createElement('br'));
    line('发帖数量', items['发帖数量'] || '');
    line('神秘等级', items['神秘等级'] || '');
    line('神秘系数', items['神秘系数'] || '');
    line('论坛货币', items['论坛货币'] || '');
    line('贡献数值', (items['贡献数值'] || '') + ' (见注1)');
    line('注册时间', reg);
    line('在线时间', online);
    line('日均发帖', items['日均发帖'] || '');

    var right = r2.insertCell();
    right.setAttribute('valign', 'top');
    right.appendChild(document.createTextNode('个性签名：' + sign));
    right.appendChild(document.createElement('br'));
    var note = make('span', null, 'color:#ff0000;');
    note.textContent = '注1：原有贡献以10:1的比例继承为新贡献。';
    right.appendChild(note);

    wrap.appendChild(t);
    prf.parentNode.replaceChild(wrap, prf);
  }

  /* ---------------- 修改资料 ---------------- */

  function restoreProfileModify() {
    var form = document.querySelector('form[name="creator"]');
    if (!form || form.dataset.kfOldDone) return;
    var head = form.querySelector('.k_pm_head');
    var body = form.querySelector('.k_pm_body');
    if (!head && !body) return;
    form.dataset.kfOldDone = '1';
    oldLog1Style();

    function q(n) { return form.querySelector('[name="' + n + '"]'); }
    function field(n) {
      var el = q(n);
      if (!el) return null;
      if (el.tagName === 'INPUT') {
        if (el.type === 'hidden') {
          /* hidden 保持原样 */
        } else if (el.type === 'submit' || el.type === 'button') {
          el.className = 'btn';
        } else if (el.type === 'file') {
          el.className = 'input file';
        } else {
          el.className = 'input';
        }
      } else if (el.tagName === 'SELECT') {
        el.className = '';
      }
      return el;
    }

    var wrap = make('div', null, 'width:860px;');
    var t = make('table', { 'class': 'log1', cellspacing: '0', cellpadding: '0', width: '840', align: 'center' });

    var rHead = t.insertRow();
    var hc1 = rHead.insertCell();
    hc1.setAttribute('width', '180');
    hc1.style.cssText = 'font-weight:bold;font-size:18px;color:#6666FF;';
    hc1.textContent = '账号设置';
    var hc2 = rHead.insertCell();
    hc2.setAttribute('width', '600');

    function row(label) {
      var tr = t.insertRow();
      var c1 = tr.insertCell();
      var c2 = tr.insertCell();
      if (label) c1.textContent = label;
      return c2;
    }

    var c = row('原密码');
    if (field('oldpwd')) c.appendChild(field('oldpwd'));
    c.appendChild(document.createTextNode(' 修改 '));
    var blue = make('font', { color: 'blue' }); blue.textContent = '密码';
    c.appendChild(blue);
    c.appendChild(document.createTextNode(' 时需要密码验证'));

    c = row('新密码');
    if (field('propwd')) c.appendChild(field('propwd'));
    c.appendChild(document.createTextNode(' 新密码最大不要超过 '));
    var red = make('font', { color: 'red' }); red.textContent = '16';
    c.appendChild(red);
    c.appendChild(document.createTextNode(' 字节'));

    c = row('确认密码');
    if (field('check_pwd')) c.appendChild(field('check_pwd'));

    c = row('E-MAIL');
    if (field('proemail')) c.appendChild(field('proemail'));
    c.appendChild(document.createTextNode('\n'));
    if (q('propublicemail')) c.appendChild(q('propublicemail'));

    var rAvatar = t.insertRow();
    var al = rAvatar.insertCell();
    al.appendChild(document.createTextNode('论坛头像'));
    al.appendChild(document.createElement('br'));
    var warn = make('span', null, 'color:#ff0000;');
    warn.appendChild(document.createTextNode('禁止使用露点、血腥、恶心的图片，禁止涉及政治图片，禁止攻击其他会员的图片。'));
    warn.appendChild(document.createElement('br'));
    warn.appendChild(document.createTextNode('违规图片封禁7天起。'));
    al.appendChild(warn);
    var ac = rAvatar.insertCell();

    var aDiv = make('div', null, 'float:left;width:100%;margin-top:1%;');
    var face = form.querySelector('img[name="useravatars"]');
    if (face) {
      face.className = '';
      aDiv.appendChild(face);
    }
    aDiv.appendChild(document.createElement('br'));
    if (field('facetype')) aDiv.appendChild(field('facetype'));
    aDiv.appendChild(document.createTextNode('\t\t\t  头像上传 '));
    var reupload = form.querySelector('#reupload');
    if (reupload) {
      reupload.style.marginLeft = '1px';
      var upA = reupload.querySelector('a');
      if (upA) upA.className = 'abtn';
      aDiv.appendChild(reupload);
    }
    aDiv.appendChild(document.createElement('br'));
    aDiv.appendChild(document.createTextNode('\t\t\t  头像宽度 '));
    if (field('uploadurl[1]')) aDiv.appendChild(field('uploadurl[1]'));
    aDiv.appendChild(document.createTextNode(' 必须是 小于等于140 的整数(高度和宽度必填，否则默认最大值)。'));
    aDiv.appendChild(document.createElement('br'));
    aDiv.appendChild(document.createTextNode('\t\t\t  头像高度 '));
    if (field('uploadurl[2]')) aDiv.appendChild(field('uploadurl[2]'));
    aDiv.appendChild(document.createTextNode(' 必须是 小于等于200 的整数。'));
    ac.appendChild(aDiv);

    var rSign = t.insertRow();
    var sl = rSign.insertCell();
    sl.appendChild(document.createTextNode('个性签名'));
    var honorA = make('a', { name: 'honor' });
    sl.appendChild(honorA);
    var sc = rSign.insertCell();
    if (field('prohonor')) sc.appendChild(field('prohonor'));

    var rT = t.insertRow();
    var tl = rT.insertCell();
    if (q('proreceivemail')) tl.appendChild(q('proreceivemail'));
    tl.appendChild(document.createTextNode('主题列表每页个数'));
    var tc = rT.insertCell();
    if (field('t_num')) tc.appendChild(field('t_num'));
    tc.appendChild(document.createTextNode(' (设置为0使用默认)'));

    var rP = t.insertRow();
    var pc = row('文章列表每页个数');
    if (field('p_num')) pc.appendChild(field('p_num'));
    pc.appendChild(document.createTextNode(' (设置为0使用默认)'));

    var rB = t.insertRow();
    var bl = rB.insertCell();
    bl.innerHTML = '&nbsp;';
    var bc = rB.insertCell();
    ['tpskin', 'editor', 'timedf', 'd_type', 'time_f'].forEach(function (n) {
      var el = q(n);
      if (el) { bc.appendChild(el); bc.appendChild(document.createTextNode('\n')); }
    });
    if (field('prosubmit')) bc.appendChild(field('prosubmit'));
    if (q('step')) bc.appendChild(q('step'));

    wrap.appendChild(t);
    var anchor = head || body;
    anchor.parentNode.insertBefore(wrap, anchor);
    if (head) head.parentNode.removeChild(head);
    if (body) body.parentNode.removeChild(body);
  }

  /* ---------------- 收藏夹 ---------------- */

  function restoreFavorites() {
    var fav = document.querySelector('.k_fav');
    if (!fav || fav.dataset.kfOldDone) return;
    fav.dataset.kfOldDone = '1';
    oldLog1Style();

    var forms = Array.prototype.slice.call(fav.querySelectorAll('form'));
    var sideForm = forms[0];
    var mainForm = forms[1];
    if (!sideForm || !mainForm) return;

    var cate = sideForm.querySelector('#cate_tid');
    var typeInput = sideForm.querySelector('input[name="type"]');
    var typeSubmit = sideForm.querySelector('input[type="submit"]');
    var jobInput = sideForm.querySelector('input[name="job"]');
    var table = mainForm.querySelector('.k_fav_tbl');
    var ops = mainForm.querySelector('.k_fav_ops');

    var wrap = make('div', null, 'width:860px;');
    var t = make('table', { 'class': 'log1', cellspacing: '0', cellpadding: '0', width: '860', align: 'center' });
    var tr = t.insertRow();
    var side = tr.insertCell();
    side.setAttribute('width', '23%');
    side.setAttribute('valign', 'top');

    // 左侧目录表单
    var sideTable = make('table', { cellspacing: '0', cellpadding: '0', width: '100%', align: 'center' });
    var sr1 = sideTable.insertRow();
    var sc1 = sr1.insertCell();
    var bold = document.createElement('b'); bold.textContent = '收藏夹目录';
    sc1.appendChild(bold);
    var sr2 = document.createElement('tr');
    var sc2 = document.createElement('th');
    var inner = make('table', { width: '100%', cellspacing: '1', cellpadding: '4', align: 'center' });
    var tbody = document.createElement('tbody');
    tbody.id = 'cate_tid';
    if (cate) {
      Array.prototype.slice.call(cate.querySelectorAll('a')).forEach(function (a) {
        var row = document.createElement('tr');
        var cell = document.createElement('td');
        cell.appendChild(document.createTextNode('   --  '));
        a.className = '';
        cell.appendChild(a);
        row.appendChild(cell);
        tbody.appendChild(row);
      });
    }
    inner.appendChild(tbody);
    sc2.appendChild(inner);
    sr2.appendChild(sc2);
    (sideTable.tBodies[0] || sideTable).appendChild(sr2);
    var sr3 = sideTable.insertRow();
    var sc3 = sr3.insertCell();
    if (jobInput) sc3.appendChild(jobInput);
    if (typeInput) {
      typeInput.className = 'input';
      sc3.appendChild(typeInput);
    }
    sc3.appendChild(document.createTextNode(' '));
    if (typeSubmit) {
      typeSubmit.className = 'btn';
      sc3.appendChild(typeSubmit);
    }
    sideForm.appendChild(sideTable);
    if (cate) cate.parentNode.removeChild(cate);
    var addc = sideForm.querySelector('.k_fav_addc');
    if (addc) addc.parentNode.removeChild(addc);
    side.appendChild(sideForm);

    var main = tr.insertCell();
    main.setAttribute('width', '*');
    main.setAttribute('valign', 'top');

    table.className = '';
    var thead = table.querySelector('thead');
    if (thead) {
      Array.prototype.slice.call(thead.querySelectorAll('th')).forEach(function (th) {
        var td = document.createElement('td');
        if (th.getAttribute('width')) td.setAttribute('width', th.getAttribute('width'));
        while (th.firstChild) td.appendChild(th.firstChild);
        th.parentNode.replaceChild(td, th);
      });
      var htr = thead.querySelector('tr');
      if (htr) thead.parentNode.replaceChild(htr, thead);
    }
    Array.prototype.slice.call(table.querySelectorAll('tr')).forEach(function (row) {
      row.className = '';
    });
    Array.prototype.slice.call(table.querySelectorAll('.k_fav_title, .k_fav_forum, .k_fav_chk')).forEach(function (cell) {
      cell.className = '';
    });
    Array.prototype.slice.call(table.querySelectorAll('.k_fav_author')).forEach(function (cell) {
      cell.className = 'y-style';
    });

    mainForm.appendChild(table);
    if (ops) {
      var opDiv = make('div', null, 'padding:10px;');
      var center = document.createElement('center');
      Array.prototype.slice.call(ops.children).forEach(function (node) {
        if (node.tagName === 'LABEL') {
          var input = node.querySelector('input');
          var clone = node.cloneNode(true);
          var ci = clone.querySelector('input');
          if (ci) ci.parentNode.removeChild(ci);
          var labelText = text(clone);
          if (input) {
            input.className = '';
            center.appendChild(input);
          }
          center.appendChild(document.createTextNode(' ' + labelText));
        } else if (node.tagName === 'SELECT') {
          node.className = '';
          center.appendChild(node);
        } else if (node.tagName === 'INPUT') {
          node.className = '';
          center.appendChild(node);
        }
      });
      opDiv.appendChild(center);
      if (ops.parentNode) ops.parentNode.removeChild(ops);
      mainForm.appendChild(opDiv);
    }
    main.appendChild(mainForm);
    wrap.appendChild(t);
    fav.parentNode.replaceChild(wrap, fav);
  }

  /* ---------------- 短消息 ---------------- */

  function unwrapClass(root, cls) {
    Array.prototype.slice.call(root.querySelectorAll('.' + cls)).forEach(function (el) {
      while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el);
      el.parentNode.removeChild(el);
    });
  }

  // 旧版短信页头部：信箱状态行 + 标签行 + 分隔线。
  function buildMessageStatus(box) {
    var sttxt = box.querySelector('.k_msg_sttxt');
    var nums = sttxt ? Array.prototype.slice.call(sttxt.querySelectorAll('b')).map(text) : [];
    var tabs = Array.prototype.slice.call(box.querySelectorAll('.k_msg_tabs a'));

    var statusWrap = make('div', null, 'width:860px;border:1px solid #9999ff;');
    var st = make('table', { width: '860', cellspacing: '0', cellpadding: '0', align: 'center' });
    var sr1 = st.insertRow();
    var sc1 = sr1.insertCell();
    sc1.style.cssText = 'line-height:30px;text-align:center;';
    sc1.appendChild(document.createTextNode('信箱状态：目前有短消息'));
    var sb1 = document.createElement('b'); sb1.textContent = ' ' + (nums[0] || '') + ' ';
    sc1.appendChild(sb1);
    sc1.appendChild(document.createTextNode('条；最多可存消息 '));
    var sb2 = document.createElement('b'); sb2.textContent = nums[1] || '';
    sc1.appendChild(sb2);
    sc1.appendChild(document.createTextNode(' 条；使用率 '));
    var sb3 = document.createElement('b'); sb3.textContent = nums[2] || '';
    sc1.appendChild(sb3);
    var sr2 = st.insertRow();
    var sc2 = sr2.insertCell();
    sc2.style.cssText = 'line-height:30px;text-align:center;font-size:14px;';
    tabs.forEach(function (a, i) {
      a.className = '';
      a.style.cursor = a.getAttribute('onclick') ? 'pointer' : '';
      if (i) sc2.appendChild(document.createTextNode(' | '));
      sc2.appendChild(a);
    });
    statusWrap.appendChild(st);

    var line = make('div'); line.className = 'line';
    return { status: statusWrap, line: line };
  }

  // 把状态块原位换成旧版头部，返回头部节点。
  function takeMessageHead(box) {
    var head = buildMessageStatus(box);
    box.parentNode.insertBefore(head.status, box);
    box.parentNode.insertBefore(head.line, box);
    box.parentNode.removeChild(box);
    return head;
  }

  function restoreMessages() {
    var box = document.querySelector('.k_msg');
    var form = document.querySelector('form[name="del"]');
    var table = form && form.querySelector('.k_msg_tbl');
    if (!box || !form || !table || box.dataset.kfOldDone) return;
    box.dataset.kfOldDone = '1';
    oldThread1Style('#9999ff');

    takeMessageHead(box);
    var oprow = form.querySelector('.k_msg_oprow');
    var pages = oprow ? oprow.querySelector('.k_msg_pages > div') : null;

    var tableWrap = make('div', null, 'width:860px;border:1px solid #9999ff;');
    table.className = 'thread1';
    table.setAttribute('width', '860');
    table.setAttribute('cellspacing', '0');
    table.setAttribute('cellpadding', '0');
    table.setAttribute('align', 'center');

    var headRow = make('tr');
    var thead = table.querySelector('thead');
    if (thead) {
      Array.prototype.slice.call(thead.querySelectorAll('th')).forEach(function (th) {
        var td = document.createElement('td');
        if (th.getAttribute('width')) td.setAttribute('width', th.getAttribute('width'));
        while (th.firstChild) td.appendChild(th.firstChild);
        headRow.appendChild(td);
      });
      thead.parentNode.removeChild(thead);
    }
    var tbody = table.querySelector('tbody');
    var bodyRows = tbody ? Array.prototype.slice.call(tbody.rows) : [];
    if (tbody) tbody.parentNode.removeChild(tbody);
    table.appendChild(headRow);
    Array.prototype.slice.call(table.querySelectorAll('tr')).forEach(function (row) {
      if (row !== headRow) row.parentNode.removeChild(row);
    });

    bodyRows.forEach(function (row) {
      Array.prototype.slice.call(row.cells).forEach(function (cell) {
        cell.className = '';
        Array.prototype.slice.call(cell.querySelectorAll('.k_msg_old')).forEach(function (span) {
          while (span.firstChild) span.parentNode.insertBefore(span.firstChild, span);
          span.parentNode.removeChild(span);
        });
      });
      table.appendChild(row);
    });

    var foot = make('tr');
    var f1 = document.createElement('td');
    var colCount = headRow.cells.length || 7;
    f1.colSpan = 4;
    f1.style.height = '60px';
    if (pages) {
      var pd = make('div');
      pd.appendChild(pages);
      f1.appendChild(pd);
    }
    foot.appendChild(f1);
    var f2 = document.createElement('td');
    f2.colSpan = Math.max(colCount - 4, 1);
    f2.style.height = '60px';
    if (oprow) {
      Array.prototype.slice.call(oprow.querySelectorAll('input, span.k_msg_rad')).forEach(function (el) {
        if (el.classList.contains('k_msg_rad')) {
          while (el.firstChild) f2.appendChild(el.firstChild);
          return;
        }
        el.className = '';
        f2.appendChild(el);
        f2.appendChild(document.createTextNode('\n'));
      });
    }
    foot.appendChild(f2);
    table.appendChild(foot);

    var subWrap = form.querySelector('.k_msg_sub');
    if (subWrap) subWrap.parentNode.removeChild(subWrap);

    // 旧版表单包住整张表：先清空 form 残留节点，再把表放进去。
    Array.prototype.slice.call(form.childNodes).forEach(function (n) {
      form.removeChild(n);
    });
    tableWrap.appendChild(table);
    form.appendChild(tableWrap);
  }

  /* ---------------- 短消息阅读 / 撰写 ---------------- */

  function messageStatusBox() {
    var boxes = document.querySelectorAll('.k_msg');
    for (var i = 0; i < boxes.length; i++) {
      if (!boxes[i].classList.contains('k_msg_sub')) return boxes[i];
    }
    return null;
  }

  function restoreMessageRead() {
    var read = document.querySelector('.k_msg_read');
    if (!read || read.dataset.kfOldDone) return;
    read.dataset.kfOldDone = '1';
    oldThread1Style('#9999ff');

    var box = messageStatusBox();
    if (!box || !box.querySelector('.k_msg_status')) return;
    takeMessageHead(box);

    var titEl = read.querySelector('.k_msg_read_tit');
    var metaEl = read.querySelector('.k_msg_read_meta');
    var bodyEl = read.querySelector('.k_msg_read_body');
    var opsEl = read.querySelector('.k_msg_read_ops');

    var sender = metaEl ? text(metaEl.querySelector('b')) : '';
    var metaText = text(metaEl);
    var tm = /时间[：:]\s*(.+)$/.exec(metaText);
    var timeStr = tm ? tm[1].trim() : metaText.replace(/^.*?·\s*/, '');
    var links = opsEl ? Array.prototype.slice.call(opsEl.querySelectorAll('a')) : [];

    var wrap = make('div', null, 'width:860px;border:1px solid #9999ff;');
    var table = make('table', {
      'class': 'thread2', width: '600', cellspacing: '0', cellpadding: '0', align: 'center',
    });

    var r0 = table.insertRow();
    var c0 = r0.insertCell();
    c0.colSpan = 2;
    c0.textContent = '查看信息';

    function labelRow(label) {
      var tr = table.insertRow();
      var td1 = tr.insertCell();
      td1.setAttribute('width', '100');
      var font = make('font', { color: '#5A6633' });
      font.textContent = label + ':';
      td1.appendChild(font);
      var td2 = tr.insertCell();
      return td2;
    }

    var senderTd = labelRow('发件人');
    senderTd.setAttribute('width', '500');
    senderTd.style.fontSize = '14px';
    senderTd.textContent = sender;

    labelRow('标题').textContent = text(titEl);

    labelRow('时间').textContent = timeStr;

    var bodyTd = labelRow('内容');
    if (bodyEl) {
      while (bodyEl.firstChild) bodyTd.appendChild(bodyEl.firstChild);
    }

    var opTd = labelRow('选项');
    if (links.length) {
      links.forEach(function (a) {
        a.className = '';
        a.style.cssText = '';
      });
      opTd.appendChild(document.createTextNode('['));
      opTd.appendChild(links[0]);
      opTd.appendChild(document.createTextNode(']'));

      if (links.length > 1) {
        var right = make('div', null, 'float:right;padding-right:20px;');
        links.slice(1).forEach(function (a) {
          right.appendChild(document.createTextNode('['));
          right.appendChild(a);
          right.appendChild(document.createTextNode(']'));
          right.appendChild(document.createTextNode('\n'));
        });
        opTd.appendChild(right);
      }
    }

    wrap.appendChild(table);
    var holder = read.parentNode;
    var sub = holder && holder.classList && holder.classList.contains('k_msg_sub') ? holder : null;
    if (sub) {
      sub.parentNode.insertBefore(wrap, sub);
      sub.parentNode.removeChild(sub);
    } else {
      holder.replaceChild(wrap, read);
    }
  }

  function restoreMessageWrite() {
    var form = document.querySelector('form[name="FORM"]');
    var formBox = form && form.querySelector('.k_msg_form');
    if (!form || !formBox || formBox.dataset.kfOldDone) return;
    formBox.dataset.kfOldDone = '1';
    oldThread1Style('#9999ff');

    var box = messageStatusBox();
    if (box && box.querySelector('.k_msg_status')) takeMessageHead(box);

    var user = form.querySelector('input[name="pwuser"]');
    var title = form.querySelector('input[name="msg_title"]');
    var ta = form.querySelector('textarea[name="atc_content"]');
    var save = form.querySelector('input[name="ifsave"]');
    var submit = form.querySelector('input[name="Submit"]');

    var wrap = make('div', null, 'width:860px;border:1px solid #9999ff;');
    var table = make('table', {
      'class': 'thread2', width: '600', cellspacing: '0', cellpadding: '0', align: 'center',
    });

    var r0 = table.insertRow();
    var c0 = r0.insertCell();
    c0.colSpan = 2;
    c0.textContent = '短消息';

    var r1 = table.insertRow();
    var l1 = r1.insertCell();
    l1.setAttribute('width', '100');
    l1.appendChild(make('b', null, null)).textContent = '用户名';
    var v1 = r1.insertCell();
    v1.setAttribute('width', '500');
    if (user) {
      user.className = 'input';
      user.setAttribute('size', '30');
      v1.appendChild(user);
    }

    var r2 = table.insertRow();
    var l2 = r2.insertCell();
    l2.appendChild(make('b')).textContent = '标题';
    var v2 = r2.insertCell();
    if (title) {
      title.className = 'input';
      title.setAttribute('size', '70');
      v2.appendChild(title);
    }

    var r3 = table.insertRow();
    var l3 = r3.insertCell();
    l3.appendChild(make('b')).textContent = '内容';
    var v3 = r3.insertCell();
    if (ta) {
      ta.className = '';
      ta.setAttribute('cols', '60');
      ta.setAttribute('rows', '15');
      ta.style.cssText = 'overflow:auto;margin-top:5px;';
      ta.setAttribute('tabindex', '2');
      v3.appendChild(ta);
    }
    if (save) {
      var saveDiv = make('div', null, 'margin:4px;');
      saveDiv.appendChild(save);
      saveDiv.appendChild(document.createTextNode('保存到发件箱中'));
      v3.appendChild(saveDiv);
    }

    var r4 = table.insertRow();
    var c4 = r4.insertCell();
    c4.colSpan = 2;
    c4.appendChild(document.createTextNode('按 Ctrl+Enter 直接提交   '));
    if (submit) {
      submit.className = '';
      c4.appendChild(submit);
    }

    wrap.appendChild(table);

    // 移除新版包装，把旧表放进表单，隐藏域留在表单末尾。
    var sub = formBox.parentNode;
    if (sub && sub.parentNode) sub.parentNode.removeChild(sub);

    form.insertBefore(wrap, form.firstChild);
  }

  function restoreMessageBanned() {
    var form = document.querySelector('form[name="FORM"]');
    var ta = form && form.querySelector('textarea[name="banidinfo"]');
    if (!form || !ta || form._kfBannedDone) return;
    form._kfBannedDone = true;
    oldThread1Style('#9999ff');

    var box = messageStatusBox();
    if (box && box.querySelector('.k_msg_status')) takeMessageHead(box);

    var hint = form.querySelector('.k_msg_hint');
    var submit = form.querySelector('input[type="submit"]');

    var wrap = make('div', null, 'width:860px;border:1px solid #9999ff;');
    var table = make('table', {
      'class': 'thread2', width: '860', cellspacing: '0', cellpadding: '0', align: 'center',
    });
    oldThread1Style('#9999ff');

    var r0 = table.insertRow();
    var c0 = r0.insertCell();
    c0.style.cssText = 'padding-left:5px;';
    c0.appendChild(make('b')).textContent = '屏蔽列表';
    c0.appendChild(document.createElement('br'));
    if (hint) {
      c0.appendChild(document.createTextNode(text(hint)));
    } else {
      c0.appendChild(document.createTextNode('屏蔽多个用户时用逗号 "," 隔开(如:张三,李四,王五等)。'));
    }

    var r1 = table.insertRow();
    var c1 = r1.insertCell();
    c1.style.cssText = 'padding:5px;text-align:center;';
    ta.className = '';
    ta.setAttribute('rows', '5');
    ta.setAttribute('cols', '80');
    ta.style.cssText = '';
    c1.appendChild(ta);
    c1.appendChild(document.createElement('br'));
    if (submit) {
      submit.className = '';
      c1.appendChild(submit);
    }

    wrap.appendChild(table);

    // 清掉新版 .k_msg_sub 壳，把隐藏域（action/step）留在表单里。
    var sub = form.querySelector('.k_msg_sub');
    if (sub) sub.parentNode.removeChild(sub);
    form.insertBefore(wrap, form.firstChild);
  }

  /* ---------------- 发帖 / 回复编辑器 ---------------- */

  var EDITOR_SPRITE = 'https://bbs.99gal.com/1795525237/post/c_editor/editor-icon.gif';

  var EDITOR_ICON_POS = {
    image: '0 -600px',
    quote: '0 -240px',
    code: '0 -260px',
    sell: '0 -300px',
    bold: '0 0',
    italic: '0 -20px',
    underline: '0 -40px',
    strike: '0 -60px',
    hr: '0 -320px',
    color: '0 -440px',
    backcolor: '0 -460px',
    link: '0 -560px',
  };

  function oldEditorStyle() {
    ensurePageStyle('kf-old-editor',
      '#editor-content{width:95%;border:1px solid #76BAC2;margin:auto;position:relative;}\n' +
      '#editor-button{width:100%;padding:.6em 0 .5em;float:left;border-bottom:1px solid #D5E5E8;background:#F4FBFF;position:relative;}\n' +
      '.c{clear:both;height:0;font:0/0 A;}\n' +
      '.editor-button a{width:18px;height:18px;border:1px solid #F4FBFF;background-image:url(' + EDITOR_SPRITE + ');margin-left:1px;float:left;overflow:hidden;text-indent:-2000em;cursor:pointer;}\n' +
      '.editor-button a:hover{border-color:#F0F0EE;}\n' +
      '.select{margin:0;cursor:pointer;width:45px;line-height:16px;float:left;}\n' +
      '.textareaie6{width:100%;}\n' +
      '.wysiwyg{padding-right:7px;background:#ffffff;}\n' +
      '.ped_statusbar{display:none;}\n' +
      '#smiliebox{border:1px solid #D5E5E8;background:#ffffff;}\n' +
      '.thread1 td{height:40px;border-bottom:1px solid #9999ff;text-align:left;}');
  }

  // 直接把原工具栏改成旧版扁平一条；保留原节点是因为 ped.js 的调色板挂在它内部，
  // 按钮的监听器也绑定在按钮本身，移动节点不会丢事件。
  function prepareEditorToolbar(toolbar) {
    if (!toolbar) return null;
    var order = ['image', 'quote', 'code', 'sell', 'bold', 'italic', 'underline',
      'strike', 'hr', 'color', 'backcolor', 'link'];

    var byAct = {};
    var extras = [];
    Array.prototype.slice.call(toolbar.querySelectorAll('.ped-btn')).forEach(function (btn) {
      var act = btn.getAttribute('data-act') || '';
      // 保留 ped-btn 类：若 ped.js 在本脚本之后初始化，仍能绑定点击行为；视觉由内联样式决定。
      if (EDITOR_ICON_POS[act]) {
        btn.style.cssText = 'width:18px;height:18px;border:1px solid #F4FBFF;' +
          'background:url(' + EDITOR_SPRITE + ') no-repeat ' + EDITOR_ICON_POS[act] + ';' +
          'margin-left:1px;float:left;overflow:hidden;text-indent:-2000em;cursor:pointer;' +
          'display:block;';
        btn.innerHTML = '';
        byAct[act] = btn;
      } else {
        // 旧版工具栏没有的按钮（列表/居中/表情）保留功能，排在其后。
        btn.style.cssText = 'width:auto;height:18px;line-height:18px;float:left;' +
          'padding:0 4px;margin-left:2px;border:1px solid #D5E5E8;background:#ffffff;' +
          'font-size:12px;color:#333333;cursor:pointer;text-indent:0;display:block;';
        extras.push(btn);
      }
    });

    Array.prototype.slice.call(toolbar.querySelectorAll('.ped_sep')).forEach(function (el) {
      el.parentNode && el.parentNode.removeChild(el);
    });
    var kept = [];
    Array.prototype.slice.call(toolbar.children).forEach(function (el) {
      if (el.classList && el.classList.contains('ped-palette')) kept.push(el);
    });
    while (toolbar.firstChild) toolbar.removeChild(toolbar.firstChild);

    order.forEach(function (act) {
      if (byAct[act]) toolbar.appendChild(byAct[act]);
    });
    if (extras.length) {
      var sep = make('span');
      sep.style.cssText = 'width:14px;height:18px;float:left;margin-left:1px;' +
        'background:url(' + EDITOR_SPRITE + ') no-repeat 0 -720px;';
      toolbar.appendChild(sep);
      extras.forEach(function (btn) { toolbar.appendChild(btn); });
    }
    kept.forEach(function (el) { toolbar.appendChild(el); });
    toolbar.id = 'ped_toolbar';
    toolbar.className = 'editor-button';
    toolbar.style.cssText = 'display:block;position:relative;background:transparent;' +
      'border:0;padding:0;margin:0;';
    return toolbar;
  }

  function restorePostEditor() {
    var form = document.querySelector('form[name="FORM"]');
    var pedWrap = form && form.querySelector('.ped_wrapper');
    if (!form || !pedWrap || form.dataset.kfOldDone) return;
    form.dataset.kfOldDone = '1';
    oldEditorStyle();

    var isReply = (function () {
      var act = form.querySelector('input[name="action"]');
      return act && act.value === 'reply';
    })();

    var table = make('table', {
      'class': 'thread1', width: '860', cellspacing: '0', cellpadding: '0', align: 'center',
    });

    // 抬头行
    var headRow = table.insertRow();
    var headTd = headRow.insertCell();
    headTd.style.cssText = 'line-height:30px;padding-left:10px;font-size:14px;font-weight:bold;';
    headTd.appendChild(document.createTextNode('发表帖子 - '));
    var headMeta = form.querySelector('.k_rdhead_meta');
    var fidInput = form.querySelector('input[name="fid"]');
    var fid = fidInput ? fidInput.value : '';
    if (headMeta) {
      if (isReply) {
        while (headMeta.firstChild) headTd.appendChild(headMeta.firstChild);
      } else {
        var boardLink = make('a', { href: 'thread.php?fid=' + fid });
        boardLink.textContent = text(headMeta);
        headTd.appendChild(boardLink);
      }
    }
    headTd.appendChild(document.createTextNode(' >> '));

    // 分类 / 标题行
    var fieldRow = table.insertRow();
    var fieldTd = fieldRow.insertCell();
    fieldTd.style.cssText = 'line-height:36px;padding:10px 10px;';

    var pType = form.querySelector('select[name="p_type"]');
    if (pType) {
      fieldTd.appendChild(document.createTextNode('帖子分类：'));
      pType.className = '';
      pType.style.cssText = 'width:100px;';
      fieldTd.appendChild(pType);
      fieldTd.appendChild(document.createTextNode(' ('));
      var must = make('span', null, 'color:#FF0000;');
      must.textContent = '必选';
      fieldTd.appendChild(must);
      fieldTd.appendChild(document.createTextNode('，根据帖子内容选择对应的分类)'));
      fieldTd.appendChild(document.createElement('br'));
    }
    var iconid = form.querySelector('input[name="atc_iconid"]');
    if (iconid) fieldTd.appendChild(iconid);
    fieldTd.appendChild(document.createTextNode(' 标题：'));
    var titleInput = form.querySelector('input[name="atc_title"]');
    if (!titleInput) {
      // 个别编辑页变体缺少标题框时，按旧版标记补建，避免标题行空白。
      titleInput = make('input', { type: 'text', name: 'atc_title', tabindex: '1', title: '请输入标题' });
    }
    // 资源区发帖页把 atc_title 做成了 hidden（标题由“资源信息”自动生成），
    // 旧版这一行始终有可见标题框；恢复成 text 后 titleyl() 仍通过 #atc_title 写入。
    if (titleInput.type === 'hidden') {
      titleInput.type = 'text';
      titleInput.setAttribute('tabindex', '1');
      titleInput.setAttribute('title', '请输入标题');
    }
    titleInput.className = '';
    titleInput.removeAttribute('hidden');
    // 显式保证可显示：样式表被站点脚本替换或旧皮肤未加载时也不会塌陷/隐藏。
    titleInput.style.cssText = 'font-size:14px;width:500px;' +
      'display:inline-block;visibility:visible;opacity:1;';
    fieldTd.appendChild(titleInput);

    // 资源区发帖页的“资源信息”标题辅助区（网盘类型/体积/期限/格式/自购/新作/名称）。
    // 新版放在独立卡片里，旧版按表格行排列；这些控件带 onchange=titleyl()，
    // 必须保留原节点，填写后才会自动生成规范标题。
    var titleAid = [
      ['diy_titlewplx', '网盘类型', '140px'],
      ['diy_titlezytj', '资源体积', '140px'],
      ['diy_titleyxqx', '有效期限', '140px'],
      ['diy_titlezygs', '资源格式', '140px'],
      ['diy_titlezigou', '是否自购', ''],
      ['diy_xinzuo', '是否新作', ''],
      ['diy_titlezpmc', '资源名称', '400px'],
    ].filter(function (p) { return document.getElementById(p[0]); });
    if (titleAid.length) {
      var aidRow = table.insertRow();
      var aidTd = aidRow.insertCell();
      aidTd.style.cssText = 'line-height:26px;padding:10px 10px;';
      var aidTitle = make('b');
      aidTitle.textContent = '资源信息';
      aidTd.appendChild(aidTitle);
      aidTd.appendChild(document.createElement('br'));

      titleAid.forEach(function (p) {
        var el = document.getElementById(p[0]);
        if (!el) return;
        var holder = el.closest('.ped_field');
        var lab = holder ? text(holder.querySelector('.ped_label')) : '';
        var hint = holder && holder.querySelector('.ped_hint') ? text(holder.querySelector('.ped_hint')) : '';
        if (holder && !lab) {
          var lb = holder.querySelector('label');
          if (lb) hint = text(lb);
        }
        lab = (lab || p[1]).replace(/\*/g, '').trim();

        var line = make('div');
        line.appendChild(document.createTextNode(lab + '：'));
        if (el.type === 'checkbox') {
          el.className = '';
          el.style.cssText = '';
        } else {
          el.className = 'input';
          el.style.cssText = 'width:' + p[2] + ';';
        }
        line.appendChild(el);
        if (hint) line.appendChild(document.createTextNode(' ' + hint));
        aidTd.appendChild(line);
      });

      // titleyl() 生成的标题预览（#btyl）一并保留。
      var btyl = document.getElementById('btyl');
      if (btyl) {
        var prevLine = make('div', null, 'color:#666;');
        btyl.className = '';
        prevLine.appendChild(document.createTextNode('标题预览：'));
        prevLine.appendChild(btyl);
        aidTd.appendChild(prevLine);
      }
    }

    // 正文行：红字提示 + 旧版编辑器外壳
    var bodyRow = table.insertRow();
    var bodyTd = bodyRow.insertCell();
    bodyTd.style.cssText = 'text-align:center;padding-top:10px;padding-bottom:10px;';

    var notice = form.querySelector('.ped_notice');
    var noticeSpan = make('span', null, 'color:#ff0000;');
    noticeSpan.textContent = notice ? text(notice) : '';
    bodyTd.appendChild(noticeSpan);
    bodyTd.appendChild(document.createElement('br'));

    var editorContent = make('div');
    editorContent.id = 'editor-content';
    var editorButton = make('div');
    editorButton.id = 'editor-button';

    // 旧版右侧的缩小/放大按钮
    var resizeBox = make('div', null, 'position:absolute;right:.2em;bottom:.2em');
    [0, 1].forEach(function (i) {
      var img = make('img', {
        src: 'https://bbs.99gal.com/1795525237/post/c_editor/resize_' + i + '.gif',
      });
      img.setAttribute('align', 'absmiddle');
      img.style.cssText = 'cursor:pointer;padding:5px 0;border:#76BAC2 1px solid;' +
        (i ? 'margin:0 0 0 .2em;' : '');
      img.onclick = function () {
        var ta = document.getElementById('textarea');
        if (!ta) return;
        var h = parseInt(ta.style.height, 10) || 300;
        if (i === 0) { if (h <= 300) return; h -= 100; } else { h += 100; }
        ta.style.height = h + 'px';
      };
      resizeBox.appendChild(img);
    });
    editorButton.appendChild(resizeBox);
    var clear1 = make('div'); clear1.className = 'c';
    editorButton.appendChild(clear1);

    var toolLine = make('div', null, 'padding-left:10px;');
    var sizebox = form.querySelector('.ped_sizebox');
    var sizeSelect = form.querySelector('#ped_size');
    if (sizeSelect) {
      var sizeWrap = make('span');
      sizeWrap.className = 'select';
      sizeSelect.className = '';
      sizeSelect.style.cssText = 'width:45px;height:16px;line-height:16px;font-size:12px;float:left;';
      sizeWrap.appendChild(sizeSelect);
      var arrow = make('img', { src: 'https://bbs.99gal.com/1795525237/wind/menu-down.gif' });
      arrow.style.cssText = 'float:left;margin-left:-14px;margin-top:3px;pointer-events:none;';
      sizeWrap.appendChild(arrow);
      toolLine.appendChild(sizeWrap);
      if (sizebox && sizebox.parentNode) sizebox.parentNode.removeChild(sizebox);
    }
    var iconBox = prepareEditorToolbar(form.querySelector('#ped_toolbar'));
    if (iconBox) toolLine.appendChild(iconBox);
    editorButton.appendChild(toolLine);
    var clear2 = make('div'); clear2.className = 'c';
    editorButton.appendChild(clear2);

    var wysiwyg = make('div');
    wysiwyg.className = 'wysiwyg';
    editorContent.appendChild(editorButton);
    var clear3 = make('div'); clear3.className = 'c';
    editorContent.appendChild(clear3);

    var ta = form.querySelector('#textarea');
    if (ta) {
      ta.className = 'textareaie6';
      ta.style.cssText = 'margin:0;border:none;height:300px;display:block;';
      wysiwyg.appendChild(ta);
    }
    var statusbar = form.querySelector('.ped_statusbar');
    if (statusbar) wysiwyg.appendChild(statusbar);
    editorContent.appendChild(wysiwyg);
    bodyTd.appendChild(editorContent);

    // 表情行（#menu_face 是“[更多]”弹层，必须一起保留）
    var faceRow = table.insertRow();
    var faceTd = faceRow.insertCell();
    faceTd.style.textAlign = 'center';
    var smilie = form.querySelector('#smiliebox') || document.getElementById('smiliebox');
    if (smilie) {
      smilie.style.cssText = 'border:1px solid #D5E5E8;background:#ffffff;';
      faceTd.appendChild(smilie);
    }
    var menuFace = document.getElementById('menu_face');
    if (menuFace) {
      faceTd.appendChild(menuFace);
    }

    // 关键词行
    var kwRow = table.insertRow();
    var kwTd = kwRow.insertCell();
    kwTd.style.cssText = 'line-height:26px;padding-left:15px;';
    kwTd.appendChild(document.createTextNode('关键词：'));
    var kw = form.querySelector('input[name="diy_guanjianci"]');
    if (kw) {
      kw.className = 'input';
      kw.setAttribute('size', '50');
      kw.setAttribute('maxlength', '75');
      kw.style.cssText = '';
      kwTd.appendChild(kw);
    }
    kwTd.appendChild(document.createElement('br'));
    kwTd.appendChild(document.createTextNode('最多5个关键词，每个关键词允许16字节长度，每个关键词之间请用英语逗号,隔开，不要包含英文单引号、双引号。'));
    kwTd.appendChild(document.createElement('br'));
    kwTd.appendChild(document.createTextNode('如果关键词是别人的ID名，系统就会@提示此人查看本帖子。'));

    // 附件行
    var attachRow = table.insertRow();
    var attachTd = attachRow.insertCell();
    attachTd.style.cssText = 'line-height:24px;';
    var attachBox = make('div');
    attachBox.className = 'editor-mwidth';
    var kattTip = form.querySelector('.katt_tip');
    if (kattTip) kattTip.style.display = 'none';
    var attachList = form.querySelector('#attach');
    if (attachList) {
      attachList.style.marginTop = '10px';
      attachBox.appendChild(attachList);
    }
    var viewimg = form.querySelector('#viewimg');
    if (viewimg) {
      viewimg.className = 'menu';
      attachBox.appendChild(viewimg);
    }
    var kattMeta = form.querySelector('.katt_meta');
    if (kattMeta) {
      kattMeta.className = 'gray';
      kattMeta.style.cssText = 'margin-top:10px;';
      attachBox.appendChild(kattMeta);
    }
    attachTd.appendChild(attachBox);

    // 红包行（新版功能，保留）
    var packet = form.querySelector('.k_packetbox');
    if (packet) {
      var packetRow = table.insertRow();
      var packetTd = packetRow.insertCell();
      packetTd.appendChild(packet);
    }

    // 提交行 + 隐藏域
    var submitRow = table.insertRow();
    var submitTd = submitRow.insertCell();
    Array.prototype.slice.call(form.querySelectorAll('input[type="hidden"]')).forEach(function (el) {
      if (el.name === 'atc_iconid') return;
      submitTd.appendChild(el);
    });
    var submitDiv = make('div', null, 'margin:15px 0 15px 0;text-align:center;');
    var submit = form.querySelector('input[type="submit"][name="Submit"]');
    if (submit) {
      submit.className = 'btn';
      submitTd.appendChild(submitDiv);
      submitDiv.appendChild(submit);
    }

    // 组装：旧表放进表单，表单放进 860px 外框，再原位替换新版容器。
    // #att_mode 是 upload.js 后续 newAttach() 的克隆模板，必须留在文档里。
    var newRoot = form.closest('.k_rdhead');
    var attMode = document.getElementById('att_mode');
    var wrapper = make('div', null, 'width:860px;border:1px solid #9999ff;');
    while (form.firstChild) form.removeChild(form.firstChild);
    form.appendChild(table);
    wrapper.appendChild(form);
    if (attMode) {
      attMode.style.display = 'none';
      wrapper.appendChild(attMode);
    }
    if (newRoot && newRoot.parentNode) {
      newRoot.parentNode.replaceChild(wrapper, newRoot);
    } else if (form.parentNode) {
      form.parentNode.insertBefore(wrapper, form);
    }
  }

  /* ---------------- 登录页 ---------------- */

  function restoreLogin() {
    var box = document.querySelector('.kf_auth_box');
    var form = document.querySelector('form[name="login"]');
    if (!form || form._kfOldDone) return;
    form._kfOldDone = true;
    ensurePageStyle('kf-old-login', '.log1 td {text-align:left;padding:5px;}');

    Array.prototype.slice.call(document.querySelectorAll('.kf_auth_title')).forEach(function (el) {
      el.className = 'k_f24 k_lh60';
    });
    document.querySelectorAll('.kf_auth_row').forEach(function (el) { el.classList.remove('kf_auth_row'); });

    // 旧版左栏顺序为“注册新用户”“会员登录”，新版把“会员登录”放到了前面；
    // 新站的“找回密码”入口保留，排在旧版两项之后。
    var side = form.closest('.drow');
    if (side) {
      var order = { 'register.php': 0, 'login.php': 1, 'findme.php': 2 };
      var boxes = Array.prototype.slice.call(side.querySelectorAll('.rightdiv'));
      boxes.sort(function (a, b) {
        var ka = a.querySelector('a') ? a.querySelector('a').getAttribute('href') : '';
        var kb = b.querySelector('a') ? b.querySelector('a').getAttribute('href') : '';
        return (order[ka] == null ? 9 : order[ka]) - (order[kb] == null ? 9 : order[kb]);
      });
      var sideRow = boxes.length ? boxes[0].parentNode : null;
      boxes.forEach(function (b) { sideRow.appendChild(b); });
    }

    if (box) {
      var wrap = make('div', null, 'width:860px;');
      box.removeAttribute('class');
      box.removeAttribute('style');
      box.parentNode.insertBefore(wrap, box);
      wrap.appendChild(box);
    }
    restoreGenericOldPage();
  }

  /* ---------------- 银行 ---------------- */

  function oldBankStyle() {
    ensurePageStyle('kf-old-bank', '.bank1 td {border-bottom:1px solid #9999ff;text-align:left;line-height:24px;padding:5px;}');
  }

  function bankNavRow(table, links) {
    var tr = table.insertRow();
    var td = tr.insertCell();
    td.colSpan = 5;
    links.forEach(function (a, i) {
      a.className = '';
      if (i) td.appendChild(document.createTextNode(' | '));
      td.appendChild(a);
    });
    td.appendChild(document.createTextNode(' '));
    return tr;
  }

  function restoreBankLog() {
    var tableEl = document.querySelector('.k_bank_table');
    if (!tableEl || tableEl.dataset.kfOldDone) return;
    tableEl.dataset.kfOldDone = '1';
    oldBankStyle();

    var root = tableEl.closest('.k_bank');
    var navLinks = root ? Array.prototype.slice.call(root.querySelectorAll('.k_bank_nav a')) : [];

    var table = make('table', {
      'class': 'bank1', cellspacing: '0', cellpadding: '0', width: '840', align: 'center',
    });

    if (navLinks.length) bankNavRow(table, navLinks);

    var head = table.insertRow();
    var ths = Array.prototype.slice.call(tableEl.querySelectorAll('thead th'));
    ths.forEach(function (th, i) {
      var td = document.createElement('td');
      var width = ['5%', '6%', '*', '16%', '15%'][i] || '';
      if (width) td.setAttribute('width', width);
      td.textContent = text(th);
      td.className = '';
      head.appendChild(td);
    });
    if (!ths.length) {
      ['ID', '类型', '描述', '操作日期', 'IP'].forEach(function (label, i) {
        var td = document.createElement('td');
        var width = ['5%', '6%', '*', '16%', '15%'][i];
        if (width) td.setAttribute('width', width);
        td.textContent = label;
        head.appendChild(td);
      });
    }

    var bodyRows = Array.prototype.slice.call(tableEl.querySelectorAll('tbody tr'));
    bodyRows.forEach(function (row) {
      var tr = table.insertRow();
      Array.prototype.slice.call(row.cells).forEach(function (cell, i) {
        var td = tr.insertCell();
        if (i === 2) {
          var div = make('div', null, 'TABLE-LAYOUT: fixed;WORD-WRAP: break-word');
          div.setAttribute('align', 'left');
          while (cell.firstChild) div.appendChild(cell.firstChild);
          td.appendChild(div);
        } else {
          while (cell.firstChild) td.appendChild(cell.firstChild);
        }
      });
    });

    var tail = table.insertRow();
    var tailTd = tail.insertCell();
    tailTd.colSpan = 5;
    var pad = make('div', null, 'margin-left:12px;margin-bottom:15px');
    tailTd.appendChild(pad);

    var wrap = make('div', null, 'width:860px;');
    wrap.appendChild(table);

    var rootEl = root || tableEl.closest('.dcol') || tableEl.parentNode;
    rootEl.parentNode.replaceChild(wrap, rootEl);
  }

  function restoreBankHome() {
    var root = document.querySelector('.k_bank');
    if (!root || root.dataset.kfOldDone) return;
    root.dataset.kfOldDone = '1';
    oldBankStyle();

    var cards = Array.prototype.slice.call(root.querySelectorAll('.k_bank_card'));
    var tipText = text(root.querySelector('.k_bank_tip'));

    var wrap = make('div', null, 'width:860px;');
    var table = make('table', {
      'class': 'bank1', cellspacing: '0', cellpadding: '0', width: '840', align: 'center',
    });

    var titleRow = table.insertRow();
    var titleTd = titleRow.insertCell();
    titleTd.colSpan = 2;
    titleTd.style.cssText = 'font-weight:bold;font-size:18px;color:#6666FF;';
    titleTd.textContent = '转账(贡献)取款(KFB)';

    var transferCard = cards[0];
    var drawCard = cards[1];

    if (transferCard) {
      var tr = table.insertRow();
      var lab = tr.insertCell();
      lab.setAttribute('width', '130');
      lab.appendChild(document.createTextNode('转账贡献'));
      lab.appendChild(document.createElement('br'));
      lab.appendChild(document.createTextNode('(手续费0%)'));
      lab.appendChild(document.createElement('br'));
      var logLink = transferCard.querySelector('.k_bank_links a');
      if (logLink) {
        logLink.className = '';
        var font = make('font', { color: 'blue' });
        font.textContent = '查看日志';
        var logA = make('a', { href: logLink.getAttribute('href') || 'hack.php?H_name=bank&action=log' });
        logA.appendChild(font);
        lab.appendChild(logA);
      }
      if (tipText) {
        var tipDiv = make('div', null, 'font-size:12px;color:#666666;line-height:18px;margin-top:4px;');
        tipDiv.textContent = tipText;
        lab.appendChild(tipDiv);
      }

      var val = tr.insertCell();
      var form3 = transferCard.querySelector('form');
      if (form3) {
        var mine = transferCard.querySelector('.k_bank_mine');
        var mineText = mine ? text(mine) : '';
        var red = make('span', null, 'color:#ff0000;');
        red.textContent = mineText.replace(/^你当前拥有贡献/, '你当前拥有的贡献');
        form3.insertBefore(red, form3.firstChild);
        form3.insertBefore(document.createElement('br'), red.nextSibling);

        // 新版行容器去掉，但控件必须留在 form3 内，否则提交时字段会丢失。
        Array.prototype.slice.call(form3.querySelectorAll('.k_bank_row')).forEach(function (row) {
          var label = row.querySelector('label');
          var labelText = text(label);
          if (label) row.removeChild(label);
          Array.prototype.slice.call(row.querySelectorAll('input, textarea')).forEach(function (el) {
            el.className = 'input';
            if (el.tagName === 'TEXTAREA') {
              el.setAttribute('rows', '3');
              el.setAttribute('cols', '48');
            } else {
              el.setAttribute('size', '35');
            }
          });
          // 旧版：标签单独一行，控件紧随其后并换行。
          if (labelText) {
            row.insertBefore(document.createTextNode(labelText + '：'), row.firstChild);
            row.insertBefore(document.createElement('br'), row.firstChild.nextSibling);
          }
          row.className = '';
          var br = document.createElement('br');
          row.parentNode.insertBefore(br, row.nextSibling);
        });
        // 文本标签顺序：按钮前插入换行，保持旧版紧凑排版。
        var submit = form3.querySelector('input[type="submit"]');
        if (submit) {
          submit.className = '';
          submit.setAttribute('value', '提 交');
          form3.insertBefore(document.createElement('br'), submit);
        }
        val.appendChild(form3);
        val.appendChild(document.createElement('br'));
      }
    }

    if (drawCard) {
      var dr = table.insertRow();
      var dlab = dr.insertCell();
      dlab.appendChild(document.createTextNode('取KFB'));
      var dval = dr.insertCell();
      var stats = Array.prototype.slice.call(drawCard.querySelectorAll('.k_bank_stats li'));
      var statMap = {
        '当前所持': '当前所持',
        '活期存款': '活期存款',
        '活期可获利息': '可获利息',
        '定期存款': '定期存款',
        '定期可获利息': '定期利息',
      };
      stats.forEach(function (li) {
        var label = text(li.querySelector('span'));
        if (!statMap[label]) return;
        var val = text(li.querySelector('b')).replace(/\s*KFB$/, '');
        var line = document.createElement('span');
        line.textContent = statMap[label] + '：' + val + 'KFB';
        dval.appendChild(line);
        dval.appendChild(document.createElement('br'));
      });
      var note = drawCard.querySelector('.k_bank_note');
      if (note) {
        var noteDiv = make('div', null, 'font-size:12px;color:#666666;line-height:18px;');
        noteDiv.textContent = text(note);
        dval.appendChild(noteDiv);
        dval.appendChild(document.createElement('br'));
      }
      var form2 = drawCard.querySelector('form');
      if (form2) {
        var label2 = document.createElement('font');
        label2.setAttribute('color', '5A6633');
        label2.textContent = '取款：';
        form2.insertBefore(label2, form2.firstChild);

        // 旧版是一行文字：活期/定期单选，然后 “ | 取款金额(点)：” + 输入框。
        Array.prototype.slice.call(form2.querySelectorAll('label')).forEach(function (el) {
          el.parentNode.removeChild(el);
        });
        var money = form2.querySelector('input[name="drawmoney"]');
        if (money) {
          money.className = 'input';
          money.parentNode.insertBefore(document.createTextNode(' | 取款金额(点)：'), money);
        }
        Array.prototype.slice.call(form2.querySelectorAll('.k_bank_row, .k_bank_radio')).forEach(function (el) {
          el.className = '';
        });
        // 去掉新版行容器，保留其中的控件与文字。
        Array.prototype.slice.call(form2.querySelectorAll('div')).forEach(function (div) {
          while (div.firstChild) div.parentNode.insertBefore(div.firstChild, div);
          div.parentNode.removeChild(div);
        });
        var submit2 = form2.querySelector('input[type="submit"]');
        if (submit2) {
          submit2.className = '';
          submit2.setAttribute('value', '提 交');
        }
        dval.appendChild(form2);
        dval.appendChild(document.createElement('br'));
      }
    }

    wrap.appendChild(table);
    var line = make('div'); line.className = 'line';

    var parent = root.parentNode;
    parent.insertBefore(wrap, root);
    parent.insertBefore(line, root);
    parent.removeChild(root);
  }

  function restoreBank() {
    if (document.querySelector('.k_bank_table')) restoreBankLog();
    else if (document.querySelector('.k_bank')) restoreBankHome();
  }

  /* ---------------- 帮助文档 ---------------- */

  function restoreFaq() {
    var wrapEl = document.querySelector('.kfaq_wrap');
    if (!wrapEl || wrapEl.dataset.kfOldDone) return;
    wrapEl.dataset.kfOldDone = '1';
    ensurePageStyle('kf-old-gd',
      '.kf_gdr {font-weight:bold;color:#ff3333;}\n' +
      '.kf_gdbr {background-color:#ffEEEE;}\n' +
      '.kf_gdbb {background-color:#EEEEff;}\n' +
      '.kf_gd1 td {text-align:center;line-height:32px;padding:2px;}\n' +
      '.kf_gd2 td {text-align:left;line-height:32px;padding:2px;}');

    var nav = wrapEl.querySelector('.kfaq_nav');
    var bodyEl = wrapEl.querySelector('.kfaq_body');
    var headEl = wrapEl.querySelector('.kfaq_head h1');
    var frag = document.createDocumentFragment();

    var t = make('table', { cellspacing: '1', border: '1', 'class': 'kf_gd1', cellpadding: '0', width: '860' });
    var r1 = t.insertRow();
    var c1 = r1.insertCell();
    c1.colSpan = 5;
    c1.style.cssText = 'font-weight:bold;font-size:18px;text-align:center;';
    c1.textContent = text(headEl) || '说明文档';
    var r2 = t.insertRow();
    var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a')) : [];
    navLinks.forEach(function (a) {
      var td = document.createElement('td');
      td.setAttribute('width', '20%');
      td.style.cssText = 'font-weight:bold;font-size:14px;';
      a.className = '';
      td.appendChild(a);
      r2.appendChild(td);
    });
    while (r2.cells.length < 5) {
      var blank = document.createElement('td');
      blank.setAttribute('width', '20%');
      blank.style.cssText = 'font-weight:bold;font-size:14px;';
      blank.innerHTML = '&nbsp;';
      r2.appendChild(blank);
    }
    frag.appendChild(t);
    var line1 = make('div'); line1.className = 'line';
    frag.appendChild(line1);

    var content = make('div');
    if (bodyEl) {
      while (bodyEl.firstChild) content.appendChild(bodyEl.firstChild);
    }
    frag.appendChild(content);
    var line2 = make('div'); line2.className = 'line';
    frag.appendChild(line2);

    wrapEl.parentNode.replaceChild(frag, wrapEl);
  }

  function restoreGenericOldPage() {
    document.querySelectorAll('.kf_idx, .kf_ils').forEach(function (el) {
      el.classList.remove('kf_idx');
      el.classList.remove('kf_ils');
    });
    restoreHomePanel();
    restoreFooter();
  }

  /* ---------------- 入口 ---------------- */

  var path = window.location.pathname;
  var hasRead = !!document.querySelector('.readtext.k_flr');
  var hasBoard = !!document.querySelector('table.k_thlist');
  var hasHome = !!document.querySelector('.ind_panel, .indexlbtc');
  var hasProfileShow = !!document.querySelector('.k_prf');
  var hasProfileModify = !!document.querySelector('.k_pm_body');
  var hasFavorites = !!document.querySelector('.k_fav');
  var hasMessages = !!document.querySelector('.k_msg_tbl');
  var hasMessageRead = !!document.querySelector('.k_msg_read');
  var hasMessageBanned = !!document.querySelector('form[name="FORM"] textarea[name="banidinfo"]');
  var hasMessageWrite = !hasMessageBanned && !!document.querySelector('.k_msg_form');
  var hasFaq = !!document.querySelector('.kfaq_wrap');
  var hasBank = !!document.querySelector('.k_bank');
  var hasPostEditor = !!document.querySelector('form[name="FORM"] .ped_wrapper');
  var hasLogin = !!document.querySelector('form[name="login"]');
  var hasGeneric = /\/kf_growup\.php/.test(path) || !!document.querySelector('.gro_divhui');
  var handled = hasRead || hasBoard || hasHome || hasProfileShow ||
    hasProfileModify || hasFavorites || hasMessages || hasMessageRead ||
    hasMessageWrite || hasMessageBanned || hasFaq || hasBank || hasPostEditor ||
    hasLogin || hasGeneric;

  if (!handled) return;

  disableNewSkin();
  loadOldCss();

  function run() {
    if (hasBoard) restoreBoard();
    if (hasRead) {
      restoreReadHeader();
      restoreRead();
      restoreReadBottom();
      restoreQuickReply();
    }
    if (hasProfileShow) restoreProfileShow();
    if (hasProfileModify) restoreProfileModify();
    if (hasFavorites) restoreFavorites();
    if (hasMessages) restoreMessages();
    if (hasMessageRead) restoreMessageRead();
    if (hasMessageBanned) restoreMessageBanned();
    if (hasMessageWrite) restoreMessageWrite();
    if (hasFaq) restoreFaq();
    if (hasBank) restoreBank();
    if (hasPostEditor) restorePostEditor();
    if (hasLogin) restoreLogin();
    if (hasHome) restoreHomePanel();
    document.querySelectorAll('.kf_idx, .kf_ils').forEach(function (el) {
      el.classList.remove('kf_idx');
      el.classList.remove('kf_ils');
    });
    // 新版皮肤脚本在文档末尾才会插入“返回顶部”等装饰节点，运行后清掉。
    document.querySelectorAll('.kfw_gotop, .kfw_bar').forEach(function (el) {
      el.parentNode && el.parentNode.removeChild(el);
    });
    restoreFooter();
  }

  run();
  // 站点脚本可能在 document-end 之后继续装饰页面，稍后再检查一次（重建函数自身有幂等保护）。
  setTimeout(run, 1200);
})();
