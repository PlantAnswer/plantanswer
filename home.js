/* 共用內容頁（二十四節氣、本草有情、速查表）的「回首頁」：回到訪客原本所在的首頁。
   植物有解首頁、真元草本頁、侘寂版各自記下自己；沒有記錄時維持原本的 index.html。 */
(function(){
  var home=null;
  try{home=sessionStorage.getItem('pa-home')}catch(e){}
  if(!home){
    var r=document.referrer||'',m=r.indexOf(location.origin)===0&&r.match(/\/(zhenyuan|wabi|index)\.html/);
    if(m)home=m[1]+'.html';
  }
  if(!home||home==='index.html')return;
  var fix=function(){document.querySelectorAll('a[href^="index.html"]').forEach(function(a){a.setAttribute('href',home+a.getAttribute('href').slice(10))})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix);else fix();
})();
