#!/usr/bin/env python3
"""Zet Krabbel (van github.com/martijnroel294-cmd/Krabbel) om naar het derde spel van Wie van ons?.

Gebruik:  python3 krabbel-patch.py <origineel index.html> <uit: krabbel/index.html>

Wat er verandert:
- In de app ontgrendel je heel Krabbel (alle woordpakketten) met één aankoop via window.WVO_STORE. Alleen de host heeft die nodig.
- Op de website kun je meedoen met een kamercode, maar geen spel starten (net als Op Volgorde).
- Een knop terug naar alle spellen, gedeelde links naar de website van Wie van ons?,
  en automatisch starten of meedoen vanaf de startpagina (?go=new, ?go=local, ?join=CODE of #CODE).
Elke vervanging moet precies één keer passen; anders stopt het script, zodat een nieuwe versie van Krabbel opvalt."""
import sys

src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf-8").read()


def sub(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f"Verwacht {count}x, gevonden {n}x:\n{old[:200]}")
    s = s.replace(old, new)


# Kop: geen eigen app-manifest (Krabbel hoort bij Wie van ons?), wel een terugknop.
sub('<link rel="manifest" href="manifest.webmanifest">\n', '')
sub('/* Logo */', '''/* Terug naar alle spellen van Wie van ons? */
.wvo-back{display:inline-block;margin:4px 0 2px;background:#fff;border:2px solid var(--ink);border-radius:10px;padding:5px 11px;font:800 14px var(--body);color:var(--ink);text-decoration:none;box-shadow:0 2px 0 var(--ink)}
.wvo-back:active{transform:translateY(2px);box-shadow:none}
body.ingame .wvo-back{display:none}
/* Logo */''')
sub('<main>\n  <header class="brand">', '<main>\n  <a class="wvo-back" href="../index.html">‹ Alle spellen</a>\n  <header class="brand">')

# Aankopen: één aankoop voor heel Krabbel, via Wie van ons?.
sub("const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};\n",
    """const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
// Wie van ons?: in de app ontgrendel je heel Krabbel met één aankoop; alleen de host heeft die nodig.
// Op de website doe je mee met een kamercode, maar start je geen spel.
const WVO_APP=!!window.WVO_APP,KB='kb',KB_ID=CFG.product||'';
const wvoOwned=()=>{try{const a=JSON.parse(ls.get('wvo-owned')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};
const canHost=()=>WVO_APP&&wvoOwned().includes(KB);
""")

start = s.index('// ---------- In-app-aankopen ----------')
end = s.index('// ---------- Opslag en verbinding (peer-to-peer) ----------')
s = s[:start] + """// ---------- In-app-aankopen (Wie van ons?: één aankoop voor heel Krabbel) ----------
const PRODUCTS={};
let kbPrice=null,busy=false;
function packUnlocked(k){const p=PACKS[k];if(!p||!p.premium)return true;return canHost()}
const price=()=>kbPrice;
function setKbOwned(on){const a=wvoOwned().filter(x=>x!==KB);if(on)a.push(KB);ls.set('wvo-owned',JSON.stringify(a))}
const redrawStart=()=>{if(!room&&!ed)joinView()};
async function initStore(){
  const st=window.WVO_STORE;if(!WVO_APP||!st||!KB_ID)return;
  try{const l=await st.products([KB_ID]),p=(l||[]).find(x=>x.id===KB_ID);if(p&&p.price)kbPrice=p.price}catch(e){}
  try{const o=await st.owned();setKbOwned((o||[]).includes(KB_ID))}catch(e){}
  redrawStart();
}
addEventListener('wvo-store',()=>{initStore()});
async function buy(){
  const st=window.WVO_STORE;
  if(!WVO_APP||!st){say('Krabbel ontgrendel je in de iPhone-app Wie van ons?.');return}
  if(busy)return;busy=true;say('Even geduld…');redrawStart();
  try{if(await st.buy(KB_ID)){setKbOwned(true);say('Krabbel is van jou. Veel plezier!')}else say('')}
  catch(e){const m=String((e&&(e.message||e.errorMessage))||e||'');
    say(/pending/i.test(m)?'De aankoop wacht nog op goedkeuring. Zodra hij binnen is, kun je starten.':/cancel/i.test(m)?'':'Kopen lukte niet. Check je internet en probeer het nog eens.')}
  busy=false;redrawStart();
}
async function restore(){
  const st=window.WVO_STORE;if(!st||busy)return;
  busy=true;redrawStart();
  try{const o=await st.restore();setKbOwned((o||[]).includes(KB_ID));say(canHost()?'Je aankoop is hersteld.':'Geen eerdere aankoop van Krabbel gevonden op dit Apple-account.')}
  catch(e){say('Herstellen lukte niet. Check je internet en probeer het nog eens.')}
  busy=false;redrawStart();
}

""" + s[end:]

# Delen: altijd de link naar de website van Wie van ons?, zodat vrienden zonder app ook meedoen.
sub("const text='Doe mee met Krabbel! Kamercode: '+code+(location.protocol.startsWith('http')?'\\n'+location.origin+location.pathname:'');",
    "const text='Doe mee met Krabbel! Kamercode: '+code+'\\n'+(CFG.webUrl||'https://puria1998.github.io/wie-van-ons/krabbel/')+'#'+code;")

# Startscherm: naam overnemen uit Wie van ons?, en zonder aankoop alleen meedoen.
sub("name.value=ls.get('krabbel_name')||'';", "name.value=ls.get('krabbel_name')||ls.get('wvo-name')||'';")
sub("""    tcard('sky',h('h2','Of begin zelf'),h('p','Jij wordt de host. De rest doet mee met jouw kamercode op hun eigen telefoon.','mut'),btn('Nieuw spel starten',()=>enter(name.value,'',true),'sun')),
    tcard('mint',h('h2','Op één telefoon'),h('p','Geen internet nodig. Geef de telefoon door aan wie tekent, de rest roept hun gok.','mut'),btn('Speel op deze telefoon',startLocal,'alt')),
    footer());""",
    """    ...(canHost()?[
    tcard('sky',h('h2','Of begin zelf'),h('p','Jij wordt de host. De rest doet mee met jouw kamercode op hun eigen telefoon.','mut'),btn('Nieuw spel starten',()=>enter(name.value,'',true),'sun')),
    tcard('mint',h('h2','Op één telefoon'),h('p','Geen internet nodig. Geef de telefoon door aan wie tekent, de rest roept hun gok.','mut'),btn('Speel op deze telefoon',startLocal,'alt'))
    ]:[tcard('sky',h('h2','Zelf een spel starten?'),
      h('p',WVO_APP?'Ontgrendel Krabbel één keer, met alle woordpakketten: Normaal, Pittig en 18+. Alleen jij als host hebt het nodig, je vrienden doen gratis mee. Daarna kun je ook op één telefoon spelen.':'Een spel starten doe je in de iPhone-app Wie van ons?. Meedoen met een kamercode kan hier gratis.','mut'),
      ...(WVO_APP?[btn(busy?'Even geduld…':'Ontgrendel voor '+(kbPrice||CFG.price||'€ 1,99'),buy,'sun',busy),btn('Aankopen herstellen',restore,'alt',busy)]:[]))]),
    footer());""")
sub("  f.append(mini('Over en privacy',infoView));", "  f.append(mini('Alle spellen',()=>{location.href='../index.html'}),mini('Over en privacy',infoView));")

# Starten kan alleen met de aankoop (ook als iets de knoppen omzeilt).
sub("async function enter(name,c,create){\n  say('');name=name.trim();",
    "async function enter(name,c,create){\n  if(create&&!canHost()){joinView();return}\n  say('');name=name.trim();")
sub("function startLocal(){\n  say('');", "function startLocal(){\n  if(!canHost()){joinView();return}\n  say('');")

# Geen eigen service worker: die van Wie van ons? bewaart de website al.
sub("if(!NATIVE&&'serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});\n", "")

# Automatisch starten of meedoen vanaf de startpagina van Wie van ons? of een gedeelde link.
sub("joinView();\ninitStore();\n})();", """joinView();
initStore();
function autoStart(){
  const q=new URLSearchParams(location.search),go=q.get('go');
  const hc=((location.hash.match(/^#([A-Za-z]{4})$/)||[])[1]||q.get('join')||'').toUpperCase();
  try{history.replaceState(null,'',location.pathname)}catch(e){}
  const name=(ls.get('krabbel_name')||ls.get('wvo-name')||'').trim();
  if(/^[A-Z]{4}$/.test(hc)){const cd=app.querySelector('input[maxlength="4"]');if(cd)cd.value=hc;if(name)enter(name,hc,false);return}
  if(go==='new'&&name)enter(name,'',true);
  else if(go==='local')startLocal();
}
autoStart();
addEventListener('hashchange',()=>{if(!room&&!code)autoStart()});
})();""")

open(dst, "w", encoding="utf-8").write(s)
print("Krabbel omgezet:", dst)
