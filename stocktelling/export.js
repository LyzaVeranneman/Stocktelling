// Export van alle ingevulde stocktelling-gegevens naar Excel (.xlsx).
// - Enkel de maand die je in de stocktelling bekijkt.
// - Tabblad "Overzicht": per hotel en categorie de waardes en de indienstatus.
// - Eén tabblad per categorie (rubriek) met alle productregels van die maand.
// - Enkel voor beheerders: kiest "dit hotel" of "alle hotels". Hotels zien de export niet.
// Het Excel-bestand wordt in de browser gemaakt (geen externe bibliotheek nodig).
(function(){
function $(i){return document.getElementById(i)}
function nr(v){v=parseFloat(String(v==null?"":v).replace(",","."));return isNaN(v)?0:v}
function leeg(v){return String(v==null?"":v).trim()===""}
function vorige(k){var p=k.split("-"),d=new Date(+p[0],+p[1]-2,1);return d.getFullYear()+"-"+(d.getMonth()<9?"0":"")+(d.getMonth()+1)}
function maandNaam(k){var p=k.split("-");return new Date(+p[0],+p[1]-1,1).toLocaleDateString("nl-BE",{month:"long",year:"numeric"})}
function datumTekst(s){if(!s)return"";var d=new Date(s);return isNaN(d)?String(s):d.toLocaleDateString("nl-BE")}
function tijdTekst(s){var d=new Date(s);return !s||isNaN(d)?"":d.toLocaleString("nl-BE",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}

// ---- Gegevens verzamelen (zelfde berekening als het scherm) ----
function regels(naam,id,M,L,maand){
var uit={overzicht:[],cats:{}},ks=M[maand]?[maand]:[];   // vorige maand blijft nodig voor de beginwaardes
ks.forEach(function(k){
var m=M[k]||{},pv=M[vorige(k)],cats=m.cats||{},af=L&&L[id+"_"+k]?"ja":"";
Object.keys(cats).forEach(function(c){
var T={wb:0,we:0,wm:0},n=0;
(cats[c]||[]).forEach(function(it){
var pi=pv&&pv.cats&&(pv.cats[c]||[]).filter(function(x){return x.id===it.id})[0];
var b=pi?nr(pi.e):nr(it.b),e=nr(it.e),pr=nr(it.pr),wb=pi?nr(pi.pr)*nr(pi.e):pr*b,we=pr*e;
if(leeg(it.e)&&leeg(it.b)&&b===0)return;   // niets ingevuld
T.wb+=wb;T.we+=we;T.wm+=we-wb;n++;
(uit.cats[c]=uit.cats[c]||[]).push([naam,k,maandNaam(k),datumTekst(m.datum),String(it.p||""),String(it.u||""),pr,b,leeg(it.e)?null:e,leeg(it.e)?null:e-b,wb,we,we-wb]);
});
if(n)uit.overzicht.push([naam,k,maandNaam(k),datumTekst(m.datum),c,n,T.wb,T.we,T.wm,tijdTekst(m.ingediend),af]);
});
});
return uit;
}
function verzamel(alle,maand){
if(!alle)return Promise.resolve([regels(H[hid]||"",hid,S.months,L,maand)]);
var ids=Object.keys(H).sort(function(a,b){return String(H[a]).localeCompare(String(H[b]))});
return Promise.all(ids.map(function(id){
return db.collection("hotels/"+id+"/months").get().then(function(s){var M={};s.docs.forEach(function(d){M[d.id]=d.data()});return regels(H[id],id,M,L,maand)});
}));
}

// ---- Minimale .xlsx-schrijver ----
function x(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]}).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"")}
function kol(i){var s="";i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
// stijlen: 0 normaal, 1 kop (vet, grijs), 2 bedrag (€), 3 aantal, 4 totaal-bedrag (vet)
function blad(kop,rijen,soort,breed){
var r=[],w=breed.map(function(b,i){return'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+b+'" customWidth="1"/>'}).join("");
r.push('<row r="1">'+kop.map(function(h,i){return'<c r="'+kol(i)+'1" t="inlineStr" s="1"><is><t>'+x(h)+'</t></is></c>'}).join("")+'</row>');
rijen.forEach(function(row,j){
var n=j+2;
r.push('<row r="'+n+'">'+row.map(function(v,i){
var ref=kol(i)+n,s=soort[i]||0;
if(v===null||v===undefined||v==="")return"";
if(typeof v==="number")return'<c r="'+ref+'" s="'+s+'"><v>'+(Math.round(v*1e6)/1e6)+'</v></c>';
var t=String(v);   // als tekst opgeslagen: Excel leest dit nooit als formule
return'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+x(t)+'</t></is></c>';
}).join("")+'</row>');
});
var eind=kol(kop.length-1)+(rijen.length+1);
return'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+
'<cols>'+w+'</cols><sheetData>'+r.join("")+'</sheetData>'+(rijen.length?'<autoFilter ref="A1:'+eind+'"/>':'')+'</worksheet>';
}
function naamBlad(n,gebruikt){
var s=String(n).replace(/[\[\]:*?\/\\]/g," ").trim().slice(0,31)||"Blad",b=s,i=2;
while(gebruikt[s.toLowerCase()]){var t=" ("+i+++")";s=b.slice(0,31-t.length)+t}
gebruikt[s.toLowerCase()]=1;return s;
}
function werkboek(bladen){
var f={},ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
f["[Content_Types].xml"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+
bladen.map(function(b,i){return'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'}).join("")+'</Types>';
f["_rels/.rels"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
f["xl/workbook.xml"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook '+ns+' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+
bladen.map(function(b,i){return'<sheet name="'+x(b.naam)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'}).join("")+'</sheets>'+
'<definedNames>'+bladen.map(function(b,i){return b.filter?'<definedName name="_xlnm._FilterDatabase" localSheetId="'+i+'" hidden="1">\''+x(b.naam).replace(/'/g,"''")+'\'!$A$1:$'+b.filter+'</definedName>':''}).join("")+'</definedNames></workbook>';
f["xl/_rels/workbook.xml.rels"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
bladen.map(function(b,i){return'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'}).join("")+
'<Relationship Id="rId'+(bladen.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
f["xl/styles.xml"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet '+ns+'><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;€&quot;\\ #,##0.00;[Red]&quot;€&quot;\\ \\-#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0.##"/></numFmts>'+
'<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'+
'<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EBF0"/><bgColor indexed="64"/></patternFill></fill></fills>'+
'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
'<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'+
'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
bladen.forEach(function(b,i){f["xl/worksheets/sheet"+(i+1)+".xml"]=b.xml});
return zip(f);
}
// ZIP zonder compressie (STORE), met CRC32.
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){
var enc=new TextEncoder(),delen=[],cd=[],off=0,nm=Object.keys(files);
function u16(v){return[v&255,(v>>>8)&255]}function u32(v){return[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255]}
nm.forEach(function(n){
var naam=enc.encode(n),d=enc.encode(files[n]),c=crc32(d);
var kop=[].concat(u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0x21),u32(c),u32(d.length),u32(d.length),u16(naam.length),u16(0));
delen.push(new Uint8Array(kop),naam,d);
cd.push(new Uint8Array([].concat(u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0x21),u32(c),u32(d.length),u32(d.length),u16(naam.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off))),naam);
off+=kop.length+naam.length+d.length;
});
var cdl=cd.reduce(function(a,b){return a+b.length},0);
var eind=new Uint8Array([].concat(u32(0x06054b50),u16(0),u16(0),u16(nm.length),u16(nm.length),u32(cdl),u32(off),u16(0)));
return new Blob(delen.concat(cd,[eind]),{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}

// ---- Export maken ----
function maak(alle){
if(!isAdmin)return Promise.resolve();
var st=$("xst"),maand=cm;if(!maand)return Promise.resolve();
st.textContent="Bezig…";
return verzamel(alle,maand).then(function(lijst){
var ov=[],cats={},volg=[];
lijst.forEach(function(u){ov=ov.concat(u.overzicht);Object.keys(u.cats).forEach(function(c){if(!cats[c]){cats[c]=[];volg.push(c)}cats[c]=cats[c].concat(u.cats[c])})});
var basis=(typeof CATS!=="undefined"?CATS:[]);
volg.sort(function(a,b){var ia=basis.indexOf(a),ib=basis.indexOf(b);if(ia<0)ia=99;if(ib<0)ib=99;return ia-ib||a.localeCompare(b)});
ov.sort(function(a,b){return String(a[0]).localeCompare(String(b[0]))||(a[1]<b[1]?-1:a[1]>b[1]?1:0)||volg.indexOf(a[4])-volg.indexOf(b[4])});
if(!ov.length){st.textContent="Geen ingevulde gegevens voor "+maandNaam(maand)+(alle?"":" bij dit hotel")+".";return}
var g={},bladen=[];
var kopO=["Hotel","Maand","Maandnaam","Datum telling","Categorie","Aantal producten","Waarde begin","Waarde eind","Waarde beweging","Ingediend op","Maand afgesloten"];
bladen.push({naam:naamBlad("Overzicht",g),xml:blad(kopO,ov,[0,0,0,0,0,3,2,2,2,0,0],[24,10,16,13,22,10,15,15,16,18,10]),filter:kol(kopO.length-1)+(ov.length+1)});
var kopC=["Hotel","Maand","Maandnaam","Datum telling","Product","Eenheid","Prijs excl. BTW","Begin","Eind","Beweging","Waarde begin","Waarde eind","Waarde beweging"];
volg.forEach(function(c){
bladen.push({naam:naamBlad(c,g),xml:blad(kopC,cats[c],[0,0,0,0,0,0,2,3,3,3,2,2,2],[24,10,16,13,30,10,13,9,9,10,14,14,15]),filter:kol(kopC.length-1)+(cats[c].length+1)});
});
var bestand="stocktelling-"+(alle?"alle-hotels":String(H[hid]||"hotel").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""))+"-"+maand+".xlsx";
var blob=werkboek(bladen);
var klaar=function(){st.textContent="\u2713 Excel van "+maandNaam(maand)+" gemaakt: "+(bladen.length-1)+" categorie"+(bladen.length-1===1?"":"ën")+"."};
if(typeof dl!=="undefined"&&dl&&dl.save)return dl.save({filename:bestand,data:blob}).then(klaar);
var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=bestand;document.body.appendChild(a);a.click();a.remove();klaar();
}).catch(function(e){st.textContent="Exporteren mislukt"+(e&&(e.message||e.code)?": "+(e.message||e.code):"")});
}
window.exportExcel=maak;

// ---- Knop(pen) ----
var meta=document.querySelector(".card.meta");
if(meta){var w=document.createElement("div");w.id="xbox";w.hidden=true;
w.innerHTML='<label id="xlab">Exporteren naar Excel</label><button id="xhotel">Dit hotel</button> <button id="xalle" hidden>Alle hotels</button> <span id="xst" class="hint"></span>';
meta.appendChild(w)}
function knoppen(){var x=$("xbox"),a=$("xalle"),h=$("xhotel");if(!x||!a||!h)return;x.hidden=!isAdmin;a.hidden=!isAdmin;h.disabled=!hid;var l=$("xlab");if(l)l.textContent="Exporteren naar Excel"+(cm?" ("+maandNaam(cm)+")":"")}
document.addEventListener("click",function(e){var t=e.target&&e.target.id;if(!isAdmin)return;if(t==="xhotel"&&hid)maak(false);else if(t==="xalle"&&isAdmin)maak(true)});
var oldShow=window.show;window.show=function(){var r=oldShow.apply(this,arguments);knoppen();return r};
knoppen();
})();
