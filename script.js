var GakuAcct = (function () {
  var win = null, n = 0, wait = {}, hooks = [], me = null, proof = '';
  // 「この埋め込み画面から届いた信号か」を調べる（ほかのサイトからの偽の信号は無視する）
  // GAS のページは外の枠の中にもう一つ枠がある二重の作りなので、枠の中の窓まで調べる
  function inTree(w, src, depth) {
    if (depth > 3) return false;
    var n = 0; try { n = w.frames.length; } catch (x) { }
    for (var i = 0; i < n; i++) {
      var c = null; try { c = w.frames[i]; } catch (x) { }
      if (c && (c === src || inTree(c, src, depth + 1))) return true;
    }
    return false;
  }
  function mine(src) {
    var fs = document.querySelectorAll('iframe');
    for (var i = 0; i < fs.length; i++) {
      var w = fs[i].contentWindow;
      if (w && (w === src || inTree(w, src, 0))) return true;
    }
    return false;
  }
  function fire(d) { hooks.forEach(function (f) { try { f(d); } catch (x) { console.error(x); } }); }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d !== 'object' || !mine(e.source)) return;
    if (d.type === 'gakuacct') {
      win = e.source;
      if (d.event === 'login') { me = d; proof = ''; }
      else if (d.event === 'update' && me) { for (var k in d) { if (k !== 'type' && k !== 'event') me[k] = d[k]; } }
      else if (d.event === 'proof') { proof = d.code || ''; if (me) me.code = proof; }
      else if (d.event === 'logout') { me = null; proof = ''; }
      fire(d);
    } else if (d.type === 'gakuacct-result' && wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; }
  });
  // 読み込まれたあとに、いまの状態（ログイン中か）を、埋め込み画面に聞く（信号を取りこぼさないため）
  function each(w, depth) {
    if (!w || depth > 3) return;
    try { w.postMessage({ type: 'gakuacct-hello' }, '*'); } catch (x) { }
    var n = 0; try { n = w.frames.length; } catch (x) { }
    for (var i = 0; i < n; i++) { try { each(w.frames[i], depth + 1); } catch (x) { } }
  }
  function hello() {
    var fs = document.querySelectorAll('iframe');
    for (var i = 0; i < fs.length; i++) { each(fs[i].contentWindow, 0); }
  }
  [800, 2500, 6000].forEach(function (t) { setTimeout(function () { if (!win) hello(); }, t); });
  window.addEventListener('load', hello);
  return {
    // すべての信号を受け取る。d.event：ready / login / proof / update / logout
    on: function (f) { hooks.push(f); },
    // ログインした瞬間に呼ばれる（すでにログイン中なら、すぐに呼ばれる）。d.via：'password'（パスワード）/ 'saved'（保存された情報）/ 'resume'
    onLogin: function (f) {
      hooks.push(function (d) { if (d.event === 'login') f(d); });
      if (me) f(me);
    },
    // ログアウトしたときに呼ばれる
    onLogout: function (f) { hooks.push(function (d) { if (d.event === 'logout') f(d); }); },
    // いまログインしている人の情報（いなければ null）
    user: function () { return me; },
    // 本人確認用の確認コード（届いていなければ ''）
    code: function () { return proof; },
    // 機能を、見た目なしで呼び出す
    call: function (fn, args) {
      return new Promise(function (ok) {
        if (!win) { ok({ ok: false, code: 'wait', message: 'GAKU acct がまだ読み込まれていません。' }); return; }
        var id = ++n, t = setTimeout(function () { delete wait[id]; ok({ ok: false, code: 'timeout', message: '時間切れです。' }); }, 90000);
        wait[id] = function (r) { clearTimeout(t); ok(r); };
        win.postMessage({ type: 'gakuacct-call', id: id, fn: fn, args: args || [] }, '*');
      });
    }
  };
})();
const btnHome = document.getElementById("btn-home");
const btnKazutbank = document.getElementById("btn-kazutbank");
const btnSites = document.getElementById("btn-sites");
const gakuPay = document.getElementById("gaku-pay");
const home = document.querySelector('.home');
const sites = document.querySelector('.sites');
const gaku = document.querySelector('.gakupay');
const clock = document.getElementById("clock");
const gakuLogin = document.getElementById("login")
gakuLogin.textContent = "ログインしていません";
home.classList.remove('hidden');
sites.classList.add('hidden');
gaku.classList.add('hidden');
btnKazutbank.addEventListener('click', () => {
  home.classList.remove('hidden');
  sites.classList.add('hidden');
  gaku.classList.add('hidden');
});
btnHome.addEventListener('click', () => {
  home.classList.remove('hidden');
  sites.classList.add('hidden');
  gaku.classList.add('hidden');
});
btnSites.addEventListener('click', () => {
  home.classList.add('hidden');
  sites.classList.remove('hidden');
  gaku.classList.add('hidden');
});
gakuPay.addEventListener('click', () => {
  home.classList.add('hidden');
  sites.classList.add('hidden');
  gaku.classList.remove('hidden');
});
function nowTime() {
  const now = new Date();
  const hour = now.getHours();
  const minut = now.getMinutes();
  clock.textContent = `${hour}:${minut}`;
};
nowTime();
setInterval(nowTime, 1000);
GakuAcct.onLogin(function () {
  gakuLogin.textContent = "ログインしたで！";
});
GakuAcct.onLogout(function () {
  gakuLogin.textContent = "ログインしていません";
});