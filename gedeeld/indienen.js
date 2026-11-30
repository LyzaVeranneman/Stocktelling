// Indienen per maand + duidelijke melding "Automatisch opgeslagen".
// Gebruikt door stocktelling/ en kassa/. Zet vóór dit script: window.INDIENEN_DEEL = "stock" of "kassa".
// - stock: tijdstip in de maandgegevens (data.ingediend)
// - kassa: tijdstip in het kassadeel (data.kassa.ingediend)
// Het hotel dient in. Daarna kan het hotel die maand niet meer wijzigen (ook afgedwongen in de
// database, zie database/indienen.sql). Enkel een beheerder kan een indiening heropenen.
(function(){
var DEEL=window.INDIENEN_DEEL==="kassa"?"kassa":"stock";
function $(i){return document.getElementById(i)}
function fdt(s){var d=new Date(s);return !s||isNaN(d)?"":d.toLocaleString("nl-BE",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
function tijd(){return new Date().toLocaleTimeString("nl-BE",{hour:"2-digit",minute:"2-digit"})}
function deel(m,maak){if(!m)return null;if(DEEL==="stock")return m;if(!m.kassa||typeof m.kassa!=="object"){if(!maak)return null;m.kassa={}}return m.kassa}
function inView(){return (typeof allView!=="undefined"&&allView)||(typeof impView!=="undefined"&&impView)||(typeof catView!=="undefined"&&catView)}

// ---- Melding "Automatisch opgeslagen" ----
var css=document.createElement("style");
css.textContent="#st.ok{color:var(--pos,#15803d);font-weight:600}#st.bezig{color:var(--mut)}#st.fout{color:var(--bad,#b91c1c);font-weight:600}"+
"#subinfo.ok{color:var(--pos,#15803d)}#subinfo.warn{color:#b45309}#subinfo.neg{color:var(--bad,#b91c1c)}";
document.head.appendChild(css);
window.status=function(){
var d=Object.keys(dirty).some(function(k){return dirty[k]}),e=$("st");if(!e)return;
e.className=d?"bezig":"ok";
if(!d&&!isAdmin&&typeof cm!=="undefined"&&ingediend(cm)){e.textContent="✓ Ingediend · enkel lezen";return}
e.textContent=d?"Opslaan…":"✓ Automatisch opgeslagen ("+tijd()+")";
};
var oldErr=window.showErr;
window.showErr=function(x){if(oldErr)oldErr(x);var e=$("st");if(e){e.className="fout";e.textContent="⚠ Opslaan mislukt"+(x&&x.code?" ("+x.code+")":"")+". Controleer je verbinding."}};

// ---- Knop en status ----
var meta=document.querySelector(".card.meta");
if(meta){var w=document.createElement("div");w.innerHTML='<label>Indienen</label><button id="indbtn" class="p" hidden>Indienen</button> <span id="subinfo" class="hint"></span>';meta.appendChild(w)}

function ingediend(k){var m=k&&S.months[k],p=deel(m,false);return !!(p&&p.ingediend)}
// Een ingediende maand is voor het hotel alleen-lezen: geen invoer en geen automatische opslag.
var oldLockedFor=window.lockedFor;
window.lockedFor=function(k){return oldLockedFor(k)||(!isAdmin&&ingediend(k))};
function subUi(){
var b=$("indbtn"),i=$("subinfo");if(!b||!i)return;
var m=(typeof cm!=="undefined"&&cm&&S.months[cm])?S.months[cm]:null;
if(!m||!hid||inView()){b.hidden=true;i.textContent="";i.className="hint";return}
var p=deel(m,false)||{},vast=typeof isLocked==="function"&&isLocked(hid,cm);
b.disabled=false;b.removeAttribute("data-sure");
if(p.ingediend){
i.className="hint ok";
i.textContent="✓ Ingediend op "+fdt(p.ingediend)+(isAdmin?"":" · niet meer aan te passen. Moet er toch iets veranderen? Vraag de beheerder om de indiening te heropenen.");
b.hidden=!isAdmin||!canWrite;b.textContent="Indiening heropenen";
if(!isAdmin){[].forEach.call(document.querySelectorAll("#view input,#view select,#view textarea,#view button:not(#oexp):not(#aexp):not(#kexp),#datum"),function(e){e.disabled=true});
var st=$("st");if(st&&!Object.keys(dirty).some(function(k){return dirty[k]})){st.className="ok";st.textContent="✓ Ingediend · enkel lezen"}}
return}
i.className="hint";i.textContent=isAdmin?"Nog niet ingediend door het hotel":"Nog niet ingediend";
b.hidden=isAdmin||!canWrite||vast;b.textContent="Indienen";
}
window.indienenUi=subUi;

function check(m){
if(DEEL==="kassa")return (typeof hasVal==="function"&&!hasVal(Object.assign({},m.kassa||{},{ingediend:"",gewijzigd:""})))?{stop:"Er is voor deze maand nog niets ingevuld in de kassa."}:{};
if(typeof warnCount==="function"&&typeof curCats==="function"){
var W=curCats().reduce(function(a,c){return a+warnCount(c)},0);
if(W)return{stop:"Bevestig eerst de "+W+" rode product"+(W>1?"en":"")+" (waarde eind te hoog)."};
var E=0;curCats().forEach(function(c){((m.cats||{})[c]||[]).forEach(function(it){if(String(it.e==null?"":it.e).trim()==="")E++})});
if(E)return{warn:E+" product"+(E>1?"en hebben":" heeft")+" nog geen eindvoorraad."};
}
return{};
}
function submit(){
var b=$("indbtn"),i=$("subinfo"),m=S.months[cm];
if(isAdmin&&m&&ingediend(cm)){
if(!b.getAttribute("data-sure")){b.setAttribute("data-sure","1");b.textContent="Zeker heropenen?";i.className="hint";i.textContent="Klik nogmaals: het hotel kan "+label(cm)+" dan weer aanpassen en opnieuw indienen.";return}
var q=deel(m,false);delete q.ingediend;delete q.gewijzigd;scheduleSave(cm);show();return}
if(isAdmin||!m||!canWrite||lockedFor(cm))return;
var c=check(m);
if(c.stop){i.className="hint neg";i.textContent=c.stop;return}
if(!b.getAttribute("data-sure")){
b.setAttribute("data-sure","1");b.textContent="Zeker indienen?";
i.className="hint "+(c.warn?"neg":"");
i.textContent=(c.warn?c.warn+" ":"")+"Klik nogmaals om "+(DEEL==="kassa"?"de kassa":"de telling")+" van "+label(cm)+" in te dienen. Daarna kan je niets meer wijzigen.";
return}
var p=deel(m,true);p.ingediend=new Date().toISOString();delete p.gewijzigd;
// Rechtstreeks bewaren: de maand is vanaf nu alleen-lezen voor het hotel.
var k=cm;clearTimeout(timers[k]);dirty[k]=true;status();flush(k);show();
}
document.addEventListener("click",function(e){if(e.target&&e.target.id==="indbtn")submit()});

var oldShow=window.show;
window.show=function(){var r=oldShow.apply(this,arguments);subUi();return r};
// Was de pagina al geladen voor dit script startte? Dan nu meteen bijwerken,
// en ook telkens wanneer de inhoud opnieuw getekend wordt.
subUi();try{if(typeof cm!=="undefined"&&cm)window.status()}catch(e){}
var v=$("view");if(v&&window.MutationObserver)new MutationObserver(function(){subUi()}).observe(v,{childList:true});
})();
