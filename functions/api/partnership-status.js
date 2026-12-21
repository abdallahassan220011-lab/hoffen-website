// Public status lookup for a partnership request.
// The caller must provide the request id returned after submission and the same phone number.
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const normPhone=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('0020'))d=d.slice(2);if(d.startsWith('0'))d='20'+d.slice(1);return d;};

export async function onRequestPost({request,env}){
  const S=env.SUPABASE_URL,K=env.SUPABASE_SERVICE_KEY;
  if(!S||!K)return J({error:'server not configured'},500);
  const b=await request.json().catch(()=>({}));
  const id=String(b.id||'').trim(),phone=normPhone(b.phone);
  if(!/^[0-9a-f-]{36}$/i.test(id)||phone.length<5)return J({error:'بيانات التحقق غير صحيحة'},400);
  const h={apikey:K,'content-type':'application/json',...(K.startsWith('sb_secret_')?{}:{authorization:'Bearer '+K})};
  const r=await fetch(S+`/rest/v1/partnership_requests?id=eq.${encodeURIComponent(id)}&select=id,organization_name,contact_person,phone,status,admin_reply,created_at`,{headers:h});
  if(!r.ok)return J({error:'تعذر التحقق من حالة الطلب'},500);
  const rows=await r.json();
  if(!Array.isArray(rows)||!rows.length)return J({error:'لم نجد طلبًا بهذه البيانات'},404);
  const row=rows[0];
  if(normPhone(row.phone)!==phone)return J({error:'لم نجد طلبًا بهذه البيانات'},404);
  let contract=null;
  if(row.status==='approved'){
    const cr=await fetch(S+`/rest/v1/partnership_contracts?request_id=eq.${row.id}&select=organization_name,organization_type,status,contracted_at`,{headers:h});
    if(cr.ok){const cs=await cr.json();contract=cs[0]||null;}
  }
  return J({request:{id:row.id,organization_name:row.organization_name,contact_person:row.contact_person,status:row.status,admin_reply:row.admin_reply,created_at:row.created_at},contract});
}
