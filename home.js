/* 共用內容頁（二十四節氣、本草有情、速查表）的「回首頁」與精油連結：回到訪客原本所在的首頁。
   植物有解首頁、真元草本頁、侘寂版各自記下自己；沒有記錄時維持原本的 index.html。 */
(function(){
  var home=null;
  try{home=sessionStorage.getItem('pa-home')}catch(e){}
  if(!home){
    var r=document.referrer||'',m=r.indexOf(location.origin)===0&&r.match(/\/(zhenyuan|wabi|index)\.html/);
    if(m)home=m[1]+'.html';
  }
  if(!home||home==='index.html')return;
  var base=location.pathname.replace(/[^\/]*$/,'');
  function isShopHome(a){
    var same=a.origin===location.origin||a.hostname==='plantanswer.github.io';
    var root=a.hostname==='plantanswer.github.io'?'/plantanswer/':base;
    return same&&(a.pathname===root||a.pathname===root+'index.html');
  }
  function fixOne(a){if(a&&a.href&&isShopHome(a))a.setAttribute('href',home+a.search+a.hash)}
  function fixAll(){document.querySelectorAll('a[href]').forEach(fixOne)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fixAll);else fixAll();
  // 頁面之後才畫出來的連結，在點下去的那一刻再改
  document.addEventListener('click',function(e){fixOne(e.target.closest&&e.target.closest('a[href]'))},true);
})();
