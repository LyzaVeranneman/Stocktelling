// Controle op dubbele producten binnen één categorie (stocktelling).
// - Typ je een productnaam die al bestaat in dezelfde categorie, dan wordt het veld rood
//   en wordt die naam NIET bewaard. Verlaat je het veld, dan komt de vorige naam terug.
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

function naam(c,it){
if(it&&String(it.p==null?"":it.p).trim())return it.p;
if(typeof src==="function"){var o=src(c,it);return o&&o.p}
return "";
}
// Bestaat deze naam al bij een ander product in dezelfde categorie (deze maand)?
function dubbel(c,i,waarde){
var m=S.months[cm],a=m&&m.cats&&m.cats[c];if(!a)return -1;
var n=norm(waarde);if(!n)return -1;
for(var j=0;j<a.length;j++){if(j!==i&&norm(naam(c,a[j]))===n)return j}
return -1;
}
function bericht(inp,tekst){
var td=inp.closest("td");if(!td)return;
var b=td.querySelector(".dupmsg");
if(!tekst){if(b)b.remove();inp.classList.remove("dup");inp.removeAttribute("aria-invalid");return}
if(!b){b=document.createElement("span");b.className="dupmsg";b.setAttribute("role","alert");td.appendChild(b)}
b.textContent=tekst;inp.classList.add("dup");inp.setAttribute("aria-invalid","true");
}

// Typen in een productnaam: dubbele naam wordt tegengehouden voor ze bewaard wordt.
document.addEventListener("input",function(e){
var inp=e.target;if(!inp||inp.getAttribute("data-f")!=="p"||!inp.closest("#view"))return;
var tr=inp.closest("tr[data-i]");if(!tr||typeof cur==="undefined"||cur==="Overview")return;
var i=+tr.getAttribute("data-i"),j=dubbel(cur,i,inp.value);
if(j>=0){
e.stopImmediatePropagation();   // niet bewaren
bericht(inp,"⚠ “"+String(naam(cur,S.months[cm].cats[cur][j])).trim()+"” bestaat al in "+cur+". Kies een andere naam.");
}else bericht(inp,"");
},true);

// Naam onthouden op het moment dat je in het veld klikt.
document.addEventListener("focusin",function(e){var inp=e.target;if(inp&&inp.getAttribute&&inp.getAttribute("data-f")==="p")inp.setAttribute("data-orig",inp.value)},true);
// Veld verlaten met een dubbele naam: de naam van voor het typen terugzetten (en bewaren).
document.addEventListener("blur",function(e){
var inp=e.target;if(!inp||!inp.getAttribute||inp.getAttribute("data-f")!=="p"||!inp.classList.contains("dup"))return;
var tr=inp.closest("tr[data-i]"),it=tr&&S.months[cm]&&S.months[cm].cats[cur][+tr.getAttribute("data-i")];
var orig=inp.getAttribute("data-orig");if(orig===null)orig=it?String(it.p==null?"":it.p):"";
if(dubbel(cur,tr?+tr.getAttribute("data-i"):-1,orig)>=0)orig="";
inp.value=orig;bericht(inp,"");
if(it&&String(it.p==null?"":it.p)!==orig&&canWrite&&!lockedFor(cm)){it.p=orig;scheduleSave(cm)}
var st=$("st");if(st){st.className="fout";st.textContent="⚠ Dubbele productnaam niet bewaard"}
},true);

// Waarschuwing bij producten die al dubbel in de gegevens staan.
function markeer(){
if(typeof cur==="undefined"||cur==="Overview")return;
var m=S.months[cm],a=m&&m.cats&&m.cats[cur];if(!a)return;
var tel={};a.forEach(function(it){var n=norm(naam(cur,it));if(n)tel[n]=(tel[n]||0)+1});
[].forEach.call(document.querySelectorAll("#view table.cat tbody tr[data-i]"),function(tr){
var it=a[+tr.getAttribute("data-i")],td=tr.cells[0];if(!it||!td||td.querySelector(".dupold-tag"))return;
if(tel[norm(naam(cur,it))]>1){
td.classList.add("dupold");var t=document.createElement("span");t.className="dupold-tag";t.textContent="Dubbel";
t.title="Dit product staat meer dan eens in deze categorie. Verwijder of hernoem één van de twee.";td.appendChild(t);
}
});
}
var oldShow=window.show;window.show=function(){var r=oldShow.apply(this,arguments);markeer();return r};
var v=$("view");if(v&&window.MutationObserver)new MutationObserver(function(){markeer()}).observe(v,{childList:true});
markeer();
})();
