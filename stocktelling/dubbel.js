// Controle op dubbele producten binnen één categorie (stocktelling).
// - Een product is dubbel bij dezelfde naam ÉN dezelfde eenheid in dezelfde categorie
//   ("Bru bruis 25cl" en "Bru bruis 50cl" mogen allebei).
// - Typ je een naam of eenheid die een dubbel product zou maken, dan wordt het veld rood
//   en wordt dat NIET bewaard. Verlaat je het veld, dan komt de vorige waarde terug.
// - Hoofdletters, spaties en accenten tellen niet mee: "Cola", "cola " en "Colá" zijn hetzelfde.
// - Producten die vroeger al dubbel ingevoerd werden, krijgen een waarschuwing (niet geblokkeerd),
//   zodat een beheerder ze kan opruimen.
(function(){
function $(i){return document.getElementById(i)}
function norm(s){return String(s==null?"":s).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/\s+/g," ").trim()}
var css=document.createElement("style");
css.textContent="input.dup{border-color:var(--bad,#b91c1c)!important;background:color-mix(in srgb,var(--bad,#b91c1c) 8%,var(--card,#fff))!important}"+
".dupmsg{display:block;color:var(--bad,#b91c1c);font-size:12px;margin-top:3px;white-space:normal}"+
"td.dupold{box-shadow:inset 3px 0 0 #b45309}.dupold-tag{display:inline-block;margin-left:6px;font-size:11px;padding:1px 6px;border-radius:999px;background:#fdf3e7;color:#b45309;white-space:nowrap}";
document.head.appendChild(css);

// Naam en eenheid van een product (bij producten uit de vorige maand: uit die maand).
function naam(c,it){
if(it&&String(it.p==null?"":it.p).trim())return it.p;
if(typeof src==="function"){var o=src(c,it);return o&&o.p}
return "";
}
function eenheid(c,it){
if(it&&String(it.u==null?"":it.u).trim())return it.u;
if(typeof src==="function"){var o=src(c,it);return o&&o.u}
return "";
}
function sleutel(n,u){return norm(n)+"|"+norm(u)}
function veld(f){return f==="p"||f==="u"}
// Bestaat deze naam + eenheid al bij een ander product in dezelfde categorie (deze maand)?
function dubbel(c,i,n,u){
var m=S.months[cm],a=m&&m.cats&&m.cats[c];if(!a||!norm(n))return -1;
var k=sleutel(n,u);
for(var j=0;j<a.length;j++){if(j!==i&&sleutel(naam(c,a[j]),eenheid(c,a[j]))===k)return j}
return -1;
}
// Naam en eenheid zoals ze nu in de rij staan (ingetypt of overgenomen).
function rij(tr,c,it){
var pi=tr.querySelector('input[data-f="p"]'),ui=tr.querySelector('input[data-f="u"]');
return{n:pi?pi.value:naam(c,it),u:ui?ui.value:eenheid(c,it)};
}
function bericht(inp,tekst){
var td=inp.closest("td");if(!td)return;
var b=td.querySelector(".dupmsg");
if(!tekst){if(b)b.remove();inp.classList.remove("dup");inp.removeAttribute("aria-invalid");return}
if(!b){b=document.createElement("span");b.className="dupmsg";b.setAttribute("role","alert");td.appendChild(b)}
b.textContent=tekst;inp.classList.add("dup");inp.setAttribute("aria-invalid","true");
}

// Typen in naam of eenheid: een dubbel product wordt tegengehouden voor het bewaard wordt.
document.addEventListener("input",function(e){
var inp=e.target;if(!inp||!inp.getAttribute||!veld(inp.getAttribute("data-f"))||!inp.closest("#view"))return;
var tr=inp.closest("tr[data-i]");if(!tr||typeof cur==="undefined"||cur==="Overview")return;
var i=+tr.getAttribute("data-i"),it=S.months[cm].cats[cur][i],r=rij(tr,cur,it),j=dubbel(cur,i,r.n,r.u);
[].forEach.call(tr.querySelectorAll('input[data-f="p"],input[data-f="u"]'),function(x){if(x!==inp)bericht(x,"")});
if(j>=0){
e.stopImmediatePropagation();   // niet bewaren
var o=S.months[cm].cats[cur][j],eh=String(eenheid(cur,o)||"").trim();
bericht(inp,"⚠ “"+String(naam(cur,o)).trim()+"”"+(eh?" ("+eh+")":"")+" bestaat al in "+cur+". Kies een andere naam of eenheid.");
}else{
bericht(inp,"");
// Werd de rij uniek door dit veld, dan alsnog het andere (eerder tegengehouden) veld bewaren.
var g=false;
[].forEach.call(tr.querySelectorAll('input[data-f="p"],input[data-f="u"]'),function(x){
var f=x.getAttribute("data-f");if(x===inp||!it)return;
if(String(it[f]==null?"":it[f])!==x.value){it[f]=x.value;g=true}
});
if(g&&canWrite&&!lockedFor(cm))scheduleSave(cm);
}
},true);

// Waarde onthouden op het moment dat je in het veld klikt.
document.addEventListener("focusin",function(e){var inp=e.target;if(inp&&inp.getAttribute&&veld(inp.getAttribute("data-f")))inp.setAttribute("data-orig",inp.value)},true);
// Veld verlaten terwijl het nog dubbel is: de waarde van voor het typen terugzetten (en bewaren).
document.addEventListener("blur",function(e){
var inp=e.target;if(!inp||!inp.getAttribute||!veld(inp.getAttribute("data-f"))||!inp.classList.contains("dup"))return;
var f=inp.getAttribute("data-f"),tr=inp.closest("tr[data-i]"),i=tr?+tr.getAttribute("data-i"):-1,it=tr&&S.months[cm]&&S.months[cm].cats[cur][i];
// Naar het andere veld (naam/eenheid) van dezelfde rij: nog niets terugzetten, je past het daar misschien aan.
var naar=e.relatedTarget;if(tr&&naar&&naar!==inp&&tr.contains(naar)&&naar.getAttribute&&veld(naar.getAttribute("data-f")))return;
var orig=inp.getAttribute("data-orig");if(orig===null)orig=it?String(it[f]==null?"":it[f]):"";
// Eerst de waarde van voor het typen; is die (nu) ook dubbel, dan de laatst bewaarde; anders leeg.
var kandidaten=[orig,it?String(it[f]==null?"":it[f]):"",""];
for(var q=0;q<kandidaten.length;q++){inp.value=kandidaten[q];var r=tr?rij(tr,cur,it):null;if(!r||q===kandidaten.length-1||dubbel(cur,i,r.n,r.u)<0)break}
orig=inp.value;
bericht(inp,"");
if(it&&String(it[f]==null?"":it[f])!==orig&&canWrite&&!lockedFor(cm)){it[f]=orig;scheduleSave(cm)}
var st=$("st");if(st){st.className="fout";st.textContent="⚠ Dubbel product niet bewaard"}
},true);

// Waarschuwing bij producten die al dubbel in de gegevens staan (zelfde naam en eenheid).
function markeer(){
if(typeof cur==="undefined"||cur==="Overview")return;
var m=S.months[cm],a=m&&m.cats&&m.cats[cur];if(!a)return;
var tel={};a.forEach(function(it){if(!norm(naam(cur,it)))return;var k=sleutel(naam(cur,it),eenheid(cur,it));tel[k]=(tel[k]||0)+1});
[].forEach.call(document.querySelectorAll("#view table.cat tbody tr[data-i]"),function(tr){
var it=a[+tr.getAttribute("data-i")],td=tr.cells[0];if(!it||!td||td.querySelector(".dupold-tag"))return;
if(norm(naam(cur,it))&&tel[sleutel(naam(cur,it),eenheid(cur,it))]>1){
td.classList.add("dupold");var t=document.createElement("span");t.className="dupold-tag";t.textContent="Dubbel";
t.title="Dit product staat meer dan eens in deze categorie met dezelfde eenheid. Verwijder of hernoem één van de twee.";td.appendChild(t);
}
});
}
var oldShow=window.show;window.show=function(){var r=oldShow.apply(this,arguments);markeer();return r};
var v=$("view");if(v&&window.MutationObserver)new MutationObserver(function(){markeer()}).observe(v,{childList:true});
markeer();
})();
