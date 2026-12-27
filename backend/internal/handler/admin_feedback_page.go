package handler

import (
	"net/http"
)

// GET /admin/feedbacks — 内置零构建 Snow White 风格开发者回信工作台
func (a *API) AdminFeedbackPage(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(adminFeedbackHTML))
}

const adminFeedbackHTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OAKTREE CLUB · 开发者许愿回信台</title>
  <style>
    :root {
      --bg: #ece7db;
      --card: #fdfcf8;
      --ink: #1a1c1e;
      --muted: #666a6e;
      --navy: #224c80;
      --red: #c9362b;
      --green: #2d7a40;
      --line: rgba(26, 28, 30, 0.14);
      --mono: "IBM Plex Mono", "SF Mono", ui-monospace, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--sans);
      padding: 24px 16px 60px;
    }
    .wrap { max-width: 780px; margin: 0 auto; }
    .head {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 12px; padding-bottom: 14px; border-bottom: 2px solid var(--ink); margin-bottom: 18px;
    }
    .title { font-size: 20px; font-weight: 800; letter-spacing: -0.01em; }
    .sub { font-family: var(--mono); font-size: 11px; color: var(--muted); margin-top: 2px; }
    .bar {
      display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 16px;
    }
    .token-input {
      flex: 1; min-width: 200px; padding: 8px 10px; border-radius: 6px;
      border: 1px solid rgba(26,28,30,0.28); background: var(--card);
      font-family: var(--mono); font-size: 12px;
    }
    .btn {
      padding: 8px 14px; border-radius: 6px; border: 1px solid rgba(26,28,30,0.3);
      background: linear-gradient(180deg, #fcfaf5 0%, #ede8db 100%);
      font-size: 12px; font-weight: 700; cursor: pointer; color: var(--ink);
    }
    .btn:active, .btn.active { background: #1d2123; color: #f5f2ea; border-color: #1d2123; }
    .btn.primary { background: #1d2123; color: #f5f2ea; border-color: #1d2123; }
    .tabs { display: flex; gap: 6px; }
    .status-bar { font-family: var(--mono); font-size: 12px; color: var(--navy); margin-bottom: 12px; min-height: 18px; }
    .status-bar.err { color: var(--red); }
    .card {
      background: var(--card); border: 1px solid var(--line); border-radius: 10px;
      padding: 14px 16px; margin-bottom: 12px;
      box-shadow: 0 2px 8px rgba(26,28,30,0.05);
    }
    .meta {
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px;
      font-family: var(--mono); font-size: 11px; color: var(--muted); margin-bottom: 8px;
    }
    .badge {
      display: inline-block; padding: 1px 6px; border-radius: 3px; font-weight: 700;
      border: 1px solid rgba(26,28,30,0.25); color: var(--ink);
    }
    .badge.replied { background: rgba(45,122,64,0.12); color: var(--green); border-color: rgba(45,122,64,0.35); }
    .badge.pending { background: rgba(201,54,43,0.1); color: var(--red); border-color: rgba(201,54,43,0.3); }
    .content { font-size: 14px; line-height: 1.6; font-weight: 600; margin-bottom: 10px; white-space: pre-wrap; }
    .reply-area {
      width: 100%; min-height: 68px; padding: 8px 10px; border-radius: 6px;
      border: 1px solid rgba(26,28,30,0.22); background: #f8f5ed;
      font-family: var(--sans); font-size: 13px; resize: vertical;
    }
    .card-foot {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 8px; margin-top: 8px;
    }
    select {
      padding: 6px 8px; border-radius: 5px; border: 1px solid rgba(26,28,30,0.25);
      background: var(--card); font-size: 12px; font-weight: 600;
    }
    .empty {
      text-align: center; padding: 36px 16px; font-family: var(--mono);
      font-size: 12px; color: var(--muted); background: var(--card);
      border: 1px dashed var(--line); border-radius: 10px;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="head">
      <div>
        <div class="title">OAKTREE CLUB · 开发者许愿回信台</div>
        <div class="sub">ADMIN CONSOLE // GET /api/v1/admin/feedbacks &amp; POST /api/v1/admin/feedbacks/reply</div>
      </div>
      <div class="tabs">
        <button class="btn active" data-filter="pending">待回复</button>
        <button class="btn" data-filter="replied">已回复</button>
        <button class="btn" data-filter="all">全部</button>
      </div>
    </div>

    <div class="bar">
      <input id="token" class="token-input" type="password" placeholder="输入 ADMIN_TOKEN（本地默认 dev-admin-token）" />
      <button id="reloadBtn" class="btn primary">刷新列表</button>
    </div>

    <div id="statusBar" class="status-bar"></div>
    <div id="list"></div>
  </div>

  <script>
    const tokenEl = document.getElementById('token');
    const statusEl = document.getElementById('statusBar');
    const listEl = document.getElementById('list');
    let currentFilter = 'pending';

    tokenEl.value = sessionStorage.getItem('cc_admin_token') || 'dev-admin-token';

    function setStatus(msg, isErr) {
      statusEl.textContent = msg || '';
      statusEl.className = 'status-bar' + (isErr ? ' err' : '');
    }

    const CAT_LABELS = { wishlist: '许愿公司', suggestion: '功能建议', bug: '问题反馈' };
    const STATUS_LABELS = { pending: '待处理', accepted: '已采纳', resolved: '已处理', closed: '已关闭' };

    function escapeHtml(s) {
      return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }

    async function loadList() {
      const token = tokenEl.value.trim();
      sessionStorage.setItem('cc_admin_token', token);
      setStatus('加载中...');
      try {
        const res = await fetch('/api/v1/admin/feedbacks?status=' + encodeURIComponent(currentFilter), {
          headers: { 'X-Admin-Token': token }
        });
        const data = await res.json();
        if (!res.ok) {
          setStatus('错误 (' + res.status + '): ' + (data.error || '鉴权失败'), true);
          listEl.innerHTML = '';
          return;
        }
        const items = data.feedbacks || [];
        setStatus('共 ' + items.length + ' 条记录（筛选：' + currentFilter + '）');
        if (!items.length) {
          listEl.innerHTML = '<div class="empty">暂无符合条件的反馈</div>';
          return;
        }
        listEl.innerHTML = items.map(fb => {
          const replied = !!fb.replyContent;
          const badgeCls = replied ? 'replied' : 'pending';
          const badgeTxt = replied ? ('已回信 · ' + (STATUS_LABELS[fb.status] || fb.status)) : '待回复';
          const defaultStatus = fb.status && fb.status !== 'pending' ? fb.status : 'accepted';
          return '<div class="card" data-id="' + fb.id + '">' +
            '<div class="meta">' +
              '<span>#' + fb.id + ' · ' + escapeHtml(fb.feedbackDate) + ' · ' + escapeHtml(CAT_LABELS[fb.category] || fb.category) + ' · ' + escapeHtml(fb.maskedOpenId || ('user#' + fb.userId)) + '</span>' +
              '<span class="badge ' + badgeCls + '">' + escapeHtml(badgeTxt) + '</span>' +
            '</div>' +
            '<div class="content">' + escapeHtml(fb.content) + '</div>' +
            '<textarea class="reply-area" placeholder="写下给小股东的回信（≤ 500 字）...">' + escapeHtml(fb.replyContent || '') + '</textarea>' +
            '<div class="card-foot">' +
              '<select class="status-sel">' +
                '<option value="accepted"' + (defaultStatus === 'accepted' ? ' selected' : '') + '>状态：已采纳 (accepted)</option>' +
                '<option value="resolved"' + (defaultStatus === 'resolved' ? ' selected' : '') + '>状态：已处理 (resolved)</option>' +
                '<option value="closed"' + (defaultStatus === 'closed' ? ' selected' : '') + '>状态：已关闭 (closed)</option>' +
              '</select>' +
              '<button class="btn primary send-btn">' + (replied ? '更新回信' : '发送回信') + '</button>' +
            '</div>' +
          '</div>';
        }).join('');

        listEl.querySelectorAll('.send-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const card = btn.closest('.card');
            const id = Number(card.dataset.id);
            const replyContent = card.querySelector('.reply-area').value.trim();
            const status = card.querySelector('.status-sel').value;
            if (!replyContent) {
              setStatus('回信内容不能为空', true);
              return;
            }
            btn.disabled = true;
            btn.textContent = '发送中...';
            try {
              const r = await fetch('/api/v1/admin/feedbacks/reply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Admin-Token': tokenEl.value.trim() },
                body: JSON.stringify({ id, replyContent, status })
              });
              const d = await r.json();
              if (!r.ok) {
                setStatus('发送失败 (' + r.status + '): ' + (d.error || '未知错误'), true);
              } else {
                setStatus('#' + id + ' 回信已送达用户！');
                await loadList();
              }
            } catch (e) {
              setStatus('网络异常：' + e.message, true);
            } finally {
              btn.disabled = false;
            }
          });
        });
      } catch (e) {
        setStatus('请求失败：' + e.message, true);
      }
    }

    document.querySelectorAll('.tabs .btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.tabs .btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        currentFilter = b.dataset.filter;
        loadList();
      });
    });
    document.getElementById('reloadBtn').addEventListener('click', loadList);
    loadList();
  </script>
</body>
</html>`
