/**
 * 自然科互動模擬器：雲端記錄收件程式（Google Apps Script）
 * 貼到 Google 試算表的「擴充功能 → Apps Script」，部署成「網頁應用程式」。
 * 會自動建立三張工作表：作答紀錄、實驗數據、學習歷程。欄位依網頁送來的資料自動增加。
 * 同一份試算表可以給多個模擬器共用（用「單元」欄位區分）。
 */
const ALLOWED = ['作答紀錄', '實驗數據', '學習歷程'];

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); }
  catch (err) { return out({ ok: false, msg: '資料格式錯誤' }); }
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 100) : [body];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);                       // 全班同時送出時排隊寫入
  try {
    const cache = CacheService.getScriptCache();
    const ids = rows.map(r => r && r.data && r.data['紀錄ID']).filter(Boolean).map(String);
    const seen = ids.length ? cache.getAll(ids) : {};   // 擋掉網路重送的重複資料
    const bySheet = {};
    rows.forEach(r => {
      if (!r || !r.data || ALLOWED.indexOf(r.sheet) < 0) return;
      const id = r.data['紀錄ID'];
      if (id && seen[String(id)]) return;
      (bySheet[r.sheet] = bySheet[r.sheet] || []).push(r.data);
    });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = new Date();
    let n = 0;
    Object.keys(bySheet).forEach(name => {
      const sh = ss.getSheetByName(name) || ss.insertSheet(name);
      let head = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
      if (!head.length || head[0] === '') head = ['伺服器時間'];
      const list = bySheet[name];
      list.forEach(d => Object.keys(d).forEach(k => { if (head.indexOf(k) < 0) head.push(k); }));
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
      sh.setFrozenRows(1);
      const vals = list.map(d => head.map(k => k === '伺服器時間' ? now : clean(d[k])));
      sh.getRange(sh.getLastRow() + 1, 1, vals.length, head.length).setValues(vals);
      n += vals.length;
    });

    if (ids.length) { const put = {}; ids.forEach(id => put[id] = '1'); cache.putAll(put, 21600); }
    return out({ ok: true, n: n });
  } catch (err) {
    return out({ ok: false, msg: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// 打開網址測試用：瀏覽器看到 {"ok":true,...} 就代表部署成功
function doGet() { return out({ ok: true, msg: '雲端記錄運作中' }); }

function clean(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'string') {
    v = v.slice(0, 2000);
    if (/^[=+\-@]/.test(v)) v = "'" + v;      // 避免學生輸入被當成公式
  }
  return v;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
