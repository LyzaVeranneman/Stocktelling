// Knop "Kassa wissen" (vervangt "Maand verwijderen" op de kassapagina).
// Wist ENKEL de kassagegevens van de gekozen maand (via kassa_save met een leeg kassadeel).
// De stocktelling van die maand (producten, aantallen, prijzen, datum, indiening) blijft onaangeroerd.
// Enkel voor beheerders, niet in een afgesloten maand.
(function(){
function $(i){return document.getElementById(i)}
function heeftKassa(m){
var k=m&&m.kassa;if(!k||typeof k!=="object")return false;
var x=Object.assign({},k);delete x.ingediend;delete x.gewijzigd;
if(typeof hasVal==="function")return !!hasVal(x);
return JSON.stringify(x).replace(/"[^"]*":/g,"").replace(/[{}\[\],"\s]/g,"")!=="";
}
function knop(){
var b=$("delmbtn");if(!b)return;
var m=cm&&S.months[cm],vast=hid&&cm&&isLocked(hid,cm),ingediend=!!(m&&m.kassa&&m.kassa.ingediend);
b.hidden=!isAdmin;b.removeAttribute("data-sure");b.textContent="Kassa wissen";
b.disabled=!m||vast||!(heeftKassa(m)||ingediend);
b.title=vast?"Heropen de maand eerst":b.disabled?"Er zijn voor deze maand geen kassagegevens":"Wist enkel de kassagegevens van deze maand; de stocktelling blijft staan";
}
function wis(){
var k=cm,h=hid,b=$("delmbtn"),st=$("st"),m=S.months[k];
if(!isAdmin||!k||!h||!m)return;
if(isLocked(h,k)){st.textContent="Heropen de maand eerst";return}
if(!b.getAttribute("data-sure")){b.setAttribute("data-sure","1");b.textContent="Zeker kassa wissen?";st.textContent="Klik nogmaals: enkel de kassa van "+label(k)+" wordt gewist, de stocktelling blijft.";return}
clearTimeout(timers[k]);dirty[k]=false;b.disabled=true;st.textContent="Kassa wissen…";
window.sbClient.rpc("kassa_save",{p_hotel:h,p_month:k,p_kassa:{}}).then(function(r){
if(r.error)throw r.error;
if(S.months[k])S.months[k].kassa={};
st.className="ok";st.textContent="✓ Kassa van "+label(k)+" gewist";show();
}).catch(function(e){b.disabled=false;st.className="fout";st.textContent="⚠ Wissen mislukt"+(e&&(e.message||e.code)?": "+(e.message||e.code):"")});
}
var b=$("delmbtn");if(b)b.onclick=wis;
var oldShow=window.show;window.show=function(){var r=oldShow.apply(this,arguments);knop();return r};
knop();
})();
