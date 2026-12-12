(function () {
  const API = 'https://yasif-kopken-api.yasif1sa123.workers.dev/';
  const SITE_KEY = '0x4AAAAAAGsIhvL8rjmoAWqH';
  const read = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } };
  const save = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let session = read('ys_session'), pending = null;

  const script = document.createElement('script');
  const ready = new Promise((ok, fail) => { script.onload = ok; script.onerror = fail; });
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  document.head.appendChild(script);

  async function verify() {
    await ready;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)';
    box.innerHTML = '<div style="background:#fff;color:#222;padding:24px;border-radius:20px;text-align:center"><p style="margin:0 0 14px;font-weight:700">Verifikasi singkat</p><div></div></div>';
    document.body.appendChild(box);
    try {
      const proof = await new Promise((ok, fail) => window.turnstile.render(box.querySelector('div div'), {
        sitekey: SITE_KEY, callback: ok, 'error-callback': fail
      }));
      const res = await fetch(API + 'session', { method: 'POST', body: proof });
      if (!res.ok) throw new Error('Verifikasi gagal');
      session = await res.json();
      save('ys_session', session);
    } finally { box.remove(); }
  }

  window.yasifSession = function () {
    if (session && session.exp > Date.now() + 30000) return Promise.resolve();
    return pending || (pending = verify().finally(() => { pending = null; }));
  };

  window.yasifFetch = async function (url, options) {
    const code = new URL(url).searchParams.get('storeCode');
    const old = read('ys_menu_' + code);
    if (old && Date.now() - old.at < 60000) return new Response(old.body);
    const res = await fetch(API + '?storeCode=' + encodeURIComponent(code), {
      method: 'POST', signal: options.signal, body: session ? session.token : ''
    });
    if (res.status === 401) { session = null; save('ys_session', null); }
    if (res.ok) save('ys_menu_' + code, { at: Date.now(), body: await res.clone().text() });
    return res;
  };

  window.yasifOptions = async function (code, id) {
    await window.yasifSession();
    const res = await fetch(API + 'options?storeCode=' + encodeURIComponent(code) + '&id=' + id, { method: 'POST', body: session.token });
    if (res.status === 401) { session = null; save('ys_session', null); }
    if (!res.ok) throw new Error('E-HTTP-' + res.status);
    return res.json();
  };
})();