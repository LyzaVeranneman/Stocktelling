// Producten verslepen om de volgorde aan te passen (stocktelling).
// - Sleepgreep vooraan elk product: muis, vinger (gsm) of toetsenbord (pijltjes omhoog/omlaag).
// - De nieuwe volgorde geldt voor de huidige maand en de volgende maanden die nog open zijn.
// - Niet in afgesloten of ingediende maanden (voor het hotel), niet in het overzicht.
// Raakt de berekeningen niet: enkel de volgorde van de producten in de lijst verandert.
(function(){
function $(i){return document.getElementById(i)}
var css=document.createElement("style");
css.textContent=
".drag{display:inline-flex;align-items:center;justify-content:center;width:22px;height:28px;margin-right:4px;cursor:grab;color:var(--mut);"+
"border-radius:6px;touch-action:none;user-select:none;-webkit-user-select:none;font-size:15px;line-height:1;vertical-align:middle;flex:none}"+
".drag:hover,.drag:focus-visible{background:var(--bg);color:var(--tx);outline:none}"+
"td.hasdrag{white-space:nowrap}td.hasdrag>input{width:calc(100% - 28px)!important;display:inline-block}"+
"tr.dragging td{background:color-mix(in srgb,var(--ac) 12%,transparent)!important}tr.dragging{opacity:.9}"+
"body.sorting,body.sorting *{cursor:grabbing!important;user-select:none!important}"+
"@media (max-width:640px){.drag{width:36px;height:36px;font-size:18px}}";
document.head.appendChild(css);

function cat(){return typeof cur!=="undefined"&&cur!=="Overview"?cur:null}
function mag(){
var c=cat();
return !!(c&&hid&&canWrite&&cm&&S.months[cm]&&!lockedFor(cm)&&
!(typeof allView!=="undefined"&&allView)&&!(typeof impView!=="undefined"&&impView)&&!(typeof catView!=="undefined"&&catView));
}
// Grepen toevoegen na elke weergave.
function greep(){
var t=document.querySelector("#view table.cat");if(!t||!mag())return;
[].forEach.call(t.querySelectorAll("tbody tr[data-i]"),function(tr){
var td=tr.cells[0];if(!td||td.querySelector(".drag"))return;
var g=document.createElement("span");g.className="drag";g.textContent="⋮⋮";g.tabIndex=0;
g.setAttribute("role","button");g.setAttribute("aria-label","Verslepen om de volgorde te wijzigen (of pijltjes omhoog/omlaag)");g.title="Verslepen om de volgorde te wijzigen";
td.insertBefore(g,td.firstChild);td.classList.add("hasdrag");
});
}

// Volgorde toepassen op deze maand en de volgende open maanden.
function toepassen(c,ids){
var gewijzigd=false;
keys().forEach(function(k){
if(k<cm||!S.months[k]||lockedFor(k))return;
var a=(S.months[k].cats||{})[c];if(!a||a.length<2)return;
var pos={};ids.forEach(function(id,i){pos[id]=i});
var oud=a.map(function(x){return x.id}).join("|");
var b=a.map(function(x,i){return{x:x,i:i}}).sort(function(p,q){
var pp=pos[p.x.id],pq=pos[q.x.id];
if(pp==null&&pq==null)return p.i-q.i;if(pp==null)return 1;if(pq==null)return -1;return pp-pq;
}).map(function(o){return o.x});
if(b.map(function(x){return x.id}).join("|")!==oud){S.months[k].cats[c]=b;scheduleSave(k);gewijzigd=true}
});
return gewijzigd;
}
function verplaats(van,naar){
var c=cat(),a=S.months[cm].cats[c];if(!a||van===naar||naar<0||naar>=a.length)return;
var ids=a.map(function(x){return x.id}),id=ids.splice(van,1)[0];ids.splice(naar,0,id);
if(toepassen(c,ids)){show();
var g=document.querySelector('#view tr[data-i="'+naar+'"] .drag');if(g)g.focus();}
}

// Slepen met muis of vinger (Pointer Events).
var sleep=null;
document.addEventListener("pointerdown",function(e){
var g=e.target.closest&&e.target.closest("#view .drag");if(!g||!mag()||e.button>0)return;
var tr=g.closest("tr[data-i]");if(!tr)return;
e.preventDefault();
var tb=tr.parentNode;
[].forEach.call(tb.querySelectorAll("tr.wr"),function(w){w.style.display="none"});
sleep={tr:tr,tb:tb,van:+tr.getAttribute("data-i"),id:e.pointerId};
tr.classList.add("dragging");document.body.classList.add("sorting");
try{g.setPointerCapture(e.pointerId)}catch(_){}
});
document.addEventListener("pointermove",function(e){
if(!sleep||e.pointerId!==sleep.id)return;
e.preventDefault();
var y=e.clientY;
if(y<70)window.scrollBy(0,-12);else if(y>window.innerHeight-70)window.scrollBy(0,12);
var rows=[].slice.call(sleep.tb.querySelectorAll("tr[data-i]"));
for(var i=0;i<rows.length;i++){
var r=rows[i];if(r===sleep.tr)continue;
var b=r.getBoundingClientRect();
if(y>b.top&&y<b.bottom){
if(y<b.top+b.height/2)sleep.tb.insertBefore(sleep.tr,r);else sleep.tb.insertBefore(sleep.tr,r.nextSibling);
break;
}
}
},{passive:false});
function stop(e){
if(!sleep||(e&&e.pointerId!==sleep.id))return;
var s=sleep;sleep=null;
s.tr.classList.remove("dragging");document.body.classList.remove("sorting");
var naar=[].slice.call(s.tb.querySelectorAll("tr[data-i]")).indexOf(s.tr);
if(naar===s.van||naar<0){show();return}
verplaats(s.van,naar);
}
document.addEventListener("pointerup",stop);
document.addEventListener("pointercancel",function(e){if(sleep&&e.pointerId===sleep.id){sleep=null;document.body.classList.remove("sorting");show()}});

// Toetsenbord: pijltjes op een gefocuste greep.
document.addEventListener("keydown",function(e){
var g=e.target.closest&&e.target.closest("#view .drag");if(!g||!mag())return;
if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;
e.preventDefault();
var i=+g.closest("tr[data-i]").getAttribute("data-i");
verplaats(i,e.key==="ArrowUp"?i-1:i+1);
});

var oldShow=window.show;
window.show=function(){var r=oldShow.apply(this,arguments);greep();return r};
var v=$("view");if(v&&window.MutationObserver)new MutationObserver(function(){if(!sleep)greep()}).observe(v,{childList:true});
greep();
})();
