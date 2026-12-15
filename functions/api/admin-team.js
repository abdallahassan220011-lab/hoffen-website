// Cloudflare Pages Function: POST /api/admin-team
// Uses the same SUPABASE_URL and SUPABASE_SERVICE_KEY secrets as /api/clients.
const OWNER_ID = 'ff70b4f0-30c4-4455-810b-014d6c4edea5';
const J = (o, s = 200) => new Response(JSON.stringify(o), { status:s, headers:{'content-type':'application/json','cache-control':'no-store'} });
const genPass = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  return [...crypto.getRandomValues(new Uint8Array(14))].map(x => a[x % a.length]).join('');
};
export async function onRequestPost({request,env}) {
  const S=env.SUPABASE_URL,K=env.SUPABASE_SERVICE_KEY;
  if(!S||!K) return J({error:'server not configured'},500);
  const h={apikey:K,'content-type':'application/json',...(K.startsWith('sb_secret_')?{}:{authorization:'Bearer '+K})};
  const tok=(request.headers.get('authorization')||'').replace(/^Bearer /,'');
  if(!tok) return J({error:'unauthorized'},401);
  const ur=await fetch(S+'/auth/v1/user',{headers:{apikey:K,authorization:'Bearer '+tok}});
  if(!ur.ok) return J({error:'unauthorized'},401);
  const me=await ur.json();
  if(me.id!==OWNER_ID) return J({error:'only the primary administrator can manage the team'},403);
  const b=await request.json().catch(()=>({}));
  if(b.action==='list'){
    const ar=await fetch(S+'/rest/v1/hoffen_admins?select=user_id,is_active,created_at&order=created_at.asc',{headers:h});
    if(!ar.ok) return J({error:'تعذر تحميل فريق الإدارة'},500);
    const admins=await ar.json();
    const users=await Promise.all(admins.map(async a=>{
      const r=await fetch(S+'/auth/v1/admin/users/'+a.user_id,{headers:h});
      if(!r.ok) return {...a,email:'—'};
      const u=await r.json(); return {...a,email:u.email||'—',name:u.user_metadata?.full_name||'—'};
    }));
    return J({admins:users});
  }
  if(b.action==='add'){
    const email=String(b.email||'').trim().toLowerCase();
    const name=String(b.full_name||'').trim().slice(0,120);
    if(!name||!/^\S+@\S+\.\S+$/.test(email)) return J({error:'اكتب الاسم وبريدًا إلكترونيًا صحيحًا'},400);
    const password=genPass();
    const cr=await fetch(S+'/auth/v1/admin/users',{method:'POST',headers:h,body:JSON.stringify({email,password,email_confirm:true,user_metadata:{full_name:name}})});
    if(!cr.ok) return J({error:'تعذر إنشاء الحساب. تأكد أن البريد غير مستخدم.'},409);
    const user=await cr.json();
    const ir=await fetch(S+'/rest/v1/hoffen_admins',{method:'POST',headers:{...h,prefer:'return=minimal'},body:JSON.stringify({user_id:user.id,is_active:true})});
    if(!ir.ok){
      await fetch(S+'/auth/v1/admin/users/'+user.id,{method:'DELETE',headers:h});
      return J({error:'تعذر تسجيل المدير ضمن فريق الإدارة'},500);
    }
    return J({password,email,name});
  }
  if(b.action==='reset'){
    if(!/^[0-9a-f-]{36}$/i.test(b.user_id||'')||b.user_id===OWNER_ID) return J({error:'طلب غير صالح'},400);
    const password=genPass();
    const r=await fetch(S+'/auth/v1/admin/users/'+b.user_id,{method:'PUT',headers:h,body:JSON.stringify({password})});
    return r.ok?J({password}):J({error:'تعذر تغيير كلمة المرور'},500);
  }
  if(b.action==='toggle'){
    if(!/^[0-9a-f-]{36}$/i.test(b.user_id||'')||b.user_id===OWNER_ID||typeof b.is_active!=='boolean') return J({error:'طلب غير صالح'},400);
    const r=await fetch(S+'/rest/v1/hoffen_admins?user_id=eq.'+b.user_id,{method:'PATCH',headers:{...h,prefer:'return=minimal'},body:JSON.stringify({is_active:b.is_active})});
    return r.ok?J({success:true}):J({error:'تعذر تحديث حالة المدير'},500);
  }
  return J({error:'unknown action'},400);
}
