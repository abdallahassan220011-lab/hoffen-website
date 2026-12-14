(function(){
var ar=function(){return(document.documentElement.lang||"ar").slice(0,2)==="ar"},tx=function(a,e){return ar()?a:e};
var sc=document.currentScript,ui=!(sc&&sc.hasAttribute("data-noinstall"));
if("serviceWorker"in navigator)addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
if(!ui)return;
var standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;if(standalone)return;
var KEY="hoffen-pwa-dismiss",DAYS=14;function dismissed(){try{var t=+localStorage.getItem(KEY);return t&&Date.now()-t<DAYS*864e5}catch(e){return false}}function dismiss(){try{localStorage.setItem(KEY,Date.now())}catch(e){}}
var box=document.createElement("div");box.setAttribute("style","position:fixed;left:50%;transform:translateX(-50%);bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:9999;background:#101f3a;color:#fff;border-radius:16px;padding:12px 14px;box-shadow:0 12px 36px rgba(0,0,0,.35);font:600 14px Cairo,Tahoma,system-ui,sans-serif;display:none;max-width:min(92vw,380px);align-items:center;gap:12px");
function show(html){box.innerHTML=html+'<button aria-label="close" style="background:none;border:0;color:#cfd8e8;font-size:20px;padding:4px 8px;min-width:32px">\u00d7</button>';box.lastChild.onclick=function(){dismiss();box.style.display="none"};box.style.display="flex";if(!box.parentNode)document.body.appendChild(box)}
var dp=null;
addEventListener("beforeinstallprompt",function(e){e.preventDefault();dp=e;if(dismissed())return;show('<span>'+tx("ثبّت تطبيق HOFFEN على هاتفك","Install the HOFFEN app")+'</span><button id="pwaGo" style="background:#c6a15a;color:#101f3a;border:0;border-radius:10px;padding:9px 16px;font:700 14px inherit;font-family:inherit;min-height:40px">'+tx("تثبيت","Install")+'</button>');document.getElementById("pwaGo").onclick=function(){if(!dp)return;dp.prompt();dp.userChoice.then(function(){dp=null;box.style.display="none"})}});
addEventListener("appinstalled",function(){box.style.display="none";dp=null});
var ua=navigator.userAgent,ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),safari=/Safari/.test(ua)&&!/CriOS|FxiOS|EdgiOS/.test(ua);
if(ios&&safari&&!dismissed())setTimeout(function(){show('<span style="line-height:1.6">'+tx("لتثبيت التطبيق: اضغط زر المشاركة","To install: tap the Share button")+' \u2191 '+tx("ثم «إضافة إلى الشاشة الرئيسية»","then “Add to Home Screen”")+'</span>')},2500);
})();
