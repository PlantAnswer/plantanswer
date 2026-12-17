/* 全站「回首頁」：回到訪客原本所在的首頁（植物有解首頁、真元草本頁或侘寂版）。
   三個首頁各自把自己記在 sessionStorage 的 pa-home。
   1. 標了 data-home 的連結：一律指向記住的首頁；沒有記錄時用 data-home 寫的預設值。
      在子資料夾的頁面用 data-root="../" 補上路徑。
   2. 共用內容頁（二十四節氣、本草有情、速查表）裡寫死連到 index.html 的連結：
      訪客若是從真元草本或侘寂版進來，就改連回那一頁。 */
(function(){
  var home=null;
  try{home=sessionStorage.getItem('pa-home')}catch(e){}
  if(!home){
    var r=document.referrer||'',m=r.indexOf(location.origin)===0&&r.match(/\/(zhenyuan|wabi|index)\.html/);
    if(m)home=m[1]+'.html';
  }
  var names={'index.html':'植物有解','zhenyuan.html':'真元草本','wabi.html':'植物有解'};
  function setHome(a){
    var h=home||a.getAttribute('data-home')||'index.html';
    a.setAttribute('href',(a.getAttribute('data-root')||'')+h);
    var label=a.querySelector('[data-home-name]');
    if(label)label.textContent=names[h]||'首頁';
  }
  var base=location.pathname.replace(/[^\/]*$/,'');
  function isShopHome(a){
    var same=a.origin===location.origin||a.hostname==='plantanswer.github.io';
    var root=a.hostname==='plantanswer.github.io'?'/plantanswer/':base;
    return same&&(a.pathname===root||a.pathname===root+'index.html');
  }
  function fixOne(a){
    if(!a||!a.href)return;
    if(a.hasAttribute('data-home')){setHome(a);return}
    if(home&&home!=='index.html'&&isShopHome(a))a.setAttribute('href',home+a.search+a.hash);
  }
  function fixAll(){document.querySelectorAll('a[href]').forEach(fixOne)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fixAll);else fixAll();
  // 頁面之後才畫出來的連結，在點下去的那一刻再改
  document.addEventListener('click',function(e){fixOne(e.target.closest&&e.target.closest('a[href]'))},true);
})();
