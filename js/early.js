document.documentElement.classList.add('js');
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* remember where the visitor tapped so the next page can open from that spot */
  addEventListener('pointerdown',function(ev){
    var a=ev.target.closest&&ev.target.closest('a[href]');
    if(!a)return;
    try{sessionStorage.setItem('gg-o',Math.round(ev.clientX)+','+Math.round(ev.clientY));}catch(x){}
  },true);
  addEventListener('keydown',function(ev){
    if(ev.key!=='Enter')return;
    var a=document.activeElement;
    if(a&&a.matches&&a.matches('a[href]')){var r=a.getBoundingClientRect();
      try{sessionStorage.setItem('gg-o',Math.round(r.left+r.width/2)+','+Math.round(r.top+r.height/2));}catch(x){}}
  },true);
  addEventListener('pagereveal',function(ev){
    if(reduce||!ev.viewTransition)return;
    var o='50,0';try{o=sessionStorage.getItem('gg-o')||o;sessionStorage.removeItem('gg-o');}catch(x){}
    var p=o.split(','),x=+p[0],y=+p[1];
    var r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    ev.viewTransition.ready.then(function(){
      document.documentElement.animate(
        {clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},
        {duration:340,easing:'cubic-bezier(.2,.7,.2,1)',pseudoElement:'::view-transition-new(root)'});
    });
  });
})();
try{var b=navigator.userAgentData&&navigator.userAgentData.brands;if(b&&b.some(function(x){return /Chromium/.test(x.brand)}))document.documentElement.classList.add('lg')}catch(e){}
