// Cloudflare Pages Function: POST /api/clients
// Env vars (secrets): SUPABASE_URL, SUPABASE_SERVICE_KEY
const DOMAIN = 'clients.example.com'; // لازم يطابق الثابت في portal.html
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const norm = p => {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('0020')) d = d.slice(2);
  if (d.startsWith('0')) d = '20' + d.slice(1);
  return /^20(10|11|12|15)\d{8}$/.test(d) ? d : null;
};
const genPass = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(12))].map(x => a[x % a.length]).join('');
};

export async function onRequestPost({ request, env }) {
  const S = env.SUPABASE_URL, K = env.SUPABASE_SERVICE_KEY;
  if (!S || !K) return J({ error: 'server not configured' }, 500);
  // المفاتيح الجديدة (sb_secret_...) مش JWT فبتتبعت في apikey بس
  const h = { apikey: K, 'content-type': 'application/json', ...(K.startsWith('sb_secret_') ? {} : { authorization: 'Bearer ' + K }) };

  // 1) تحقق إن المتصل أدمن فعّال
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  const u = await fetch(S + '/auth/v1/user', { headers: { apikey: K, authorization: 'Bearer ' + tok } });
  if (!u.ok) return J({ error: 'unauthorized' }, 401);
  const me = await u.json();
  const adm = await (await fetch(`${S}/rest/v1/hoffen_admins?user_id=eq.${me.id}&is_active=eq.true&select=user_id`, { headers: h })).json();
  if (!Array.isArray(adm) || !adm.length) return J({ error: 'forbidden' }, 403);

  const b = await request.json().catch(() => ({}));
  const pass = genPass();

  // 2) إعادة تعيين كلمة مرور عميل
  if (b.action === 'reset') {
    if (!/^[0-9a-f-]{36}$/i.test(b.user_id || '')) return J({ error: 'bad id' }, 400);
        // مسموح بإعادة التعيين لحسابات العملاء فقط، مش حسابات الإدارة
    const isIn = async table => {
      const r = await fetch(`${S}/rest/v1/${table}?user_id=eq.${b.user_id}&select=user_id`, { headers: h });
      const rows = r.ok ? await r.json() : null;
      return Array.isArray(rows) ? rows.length > 0 : null;
    };
    const client = await isIn('customer_profiles'), admin = await isIn('hoffen_admins');
    if (client !== true || admin !== false) return J({ error: 'forbidden' }, 403);
    const r = await fetch(`${S}/auth/v1/admin/users/${b.user_id}`, { method: 'PUT', headers: h, body: JSON.stringify({ password: pass }) });
    return r.ok ? J({ password: pass }) : J({ error: 'reset failed' }, 500);
  }

  // 3) إضافة عميل جديد
  const phone = norm(b.phone), name = String(b.full_name || '').trim().slice(0, 120);
  if (!phone || !name) return J({ error: 'اكتب الاسم ورقم موبايل مصري صحيح' }, 400);
  const c = await fetch(S + '/auth/v1/admin/users', { method: 'POST', headers: h,
    body: JSON.stringify({ email: `${phone}@${DOMAIN}`, password: pass, email_confirm: true }) });
  if (!c.ok) return J({ error: 'الرقم ده مسجل قبل كده' }, 409);
  const user = await c.json();
  const p = await fetch(S + '/rest/v1/customer_profiles', { method: 'POST', headers: { ...h, prefer: 'return=minimal' },
    body: JSON.stringify({ user_id: user.id, full_name: name, phone_e164: '+' + phone }) });
  if (!p.ok) {
    await fetch(`${S}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: h });
    return J({ error: 'تعذر حفظ العميل' }, 500);
  }
  return J({ password: pass, phone: '+' + phone, user_id: user.id });
}
