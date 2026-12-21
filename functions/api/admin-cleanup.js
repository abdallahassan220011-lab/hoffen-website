// Admin-only cleanup API for test data and individual records.
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const uuid=v=>/^[0-9a-f-]{36}$/i.test(String(v||''));

export async function onRequestPost({request,env}){
  const S=env.SUPABASE_URL,K=env.SUPABASE_SERVICE_KEY;
  if(!S||!K)return J({error:'server not configured'},500);
  const token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/,'');
  if(!token)return J({error:'unauthorized'},401);
  const h={apikey:K,'content-type':'application/json',...(K.startsWith('sb_secret_')?{}:{authorization:'Bearer '+K})};
  const ur=await fetch(S+'/auth/v1/user',{headers:{apikey:K,authorization:'Bearer '+token}});
  if(!ur.ok)return J({error:'unauthorized'},401);
  const me=await ur.json();
  const ar=await fetch(S+`/rest/v1/hoffen_admins?user_id=eq.${me.id}&is_active=eq.true&select=user_id`,{headers:h});
  const admins=ar.ok?await ar.json():[];
  if(!Array.isArray(admins)||!admins.length)return J({error:'forbidden'},403);
  const b=await request.json().catch(()=>({})),action=b.action;
  if(action==='delete_request'&&uuid(b.id)){
    const r=await fetch(S+`/rest/v1/customer_requests?id=eq.${b.id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    return r.ok?J({success:true}):J({error:'تعذر حذف الطلب'},500);
  }
  if(action==='delete_partnership'&&uuid(b.id)){
    const r=await fetch(S+`/rest/v1/partnership_requests?id=eq.${b.id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    return r.ok?J({success:true}):J({error:'تعذر حذف طلب الشراكة'},500);
  }
  if(action==='delete_contract'&&uuid(b.id)){
    const r=await fetch(S+`/rest/v1/partnership_contracts?id=eq.${b.id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    return r.ok?J({success:true}):J({error:'تعذر حذف التعاقد'},500);
  }
  if(action==='delete_report'&&uuid(b.id)){
    const rr=await fetch(S+`/rest/v1/reports?id=eq.${b.id}&select=id,file_path`,{headers:h});
    if(!rr.ok)return J({error:'تعذر قراءة التقرير ['+rr.status+'] '+(await rr.text()).slice(0,300)},500);
    const rows=await rr.json(); if(!rows.length)return J({error:'التقرير غير موجود'},404);
    const path=rows[0].file_path;
    const sr=await fetch(S+'/storage/v1/object/reports',{method:'DELETE',headers:h,body:JSON.stringify({prefixes:[path]})});
    if(!sr.ok && sr.status!==404)return J({error:'تعذر حذف ملف PDF ['+sr.status+'] '+(await sr.text()).slice(0,300)},500);
    const dr=await fetch(S+`/rest/v1/reports?id=eq.${b.id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    return dr.ok?J({success:true}):J({error:'تعذر حذف سجل التقرير ['+dr.status+'] '+(await dr.text()).slice(0,300)},500);
  }
  if(action==='delete_customer'&&uuid(b.user_id)){
    const id=b.user_id;
    const cr=await fetch(S+`/rest/v1/reports?customer_id=eq.${id}&select=id,file_path`,{headers:h});
    if(!cr.ok)return J({error:'تعذر قراءة تقارير العميل'},500);
    const reports=await cr.json();
    for(const r of reports){
      const sr=await fetch(S+'/storage/v1/object/reports',{method:'DELETE',headers:h,body:JSON.stringify({prefixes:[r.file_path]})});
      if(!sr.ok && sr.status!==404)return J({error:'تعذر حذف ملفات تقارير العميل'},500);
    }
    await fetch(S+`/rest/v1/customer_requests?customer_id=eq.${id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    await fetch(S+`/rest/v1/reports?customer_id=eq.${id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    await fetch(S+`/rest/v1/customer_profiles?user_id=eq.${id}`,{method:'DELETE',headers:{...h,prefer:'return=minimal'}});
    const au=await fetch(S+'/auth/v1/admin/users/'+id,{method:'DELETE',headers:h});
    return au.ok?J({success:true}):J({error:'تعذر حذف حساب العميل'},500);
  }
  return J({error:'unknown action'},400);
}
