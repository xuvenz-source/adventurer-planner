#!/usr/bin/env python3
"""Dependency-free real-Chromium smoke test of the deployed HTML application."""
import pathlib, subprocess, tempfile, shutil, re, sys

root=pathlib.Path(__file__).resolve().parent.parent
chrome=next((shutil.which(x) for x in ('google-chrome','chromium','chromium-browser','google-chrome-stable') if shutil.which(x)),None)
if not chrome:
    raise SystemExit('FAIL: Chromium/Chrome executable unavailable (browser smoke must not silently skip)')
html=(root/'index.html').read_text(encoding='utf-8')
probe=r"""
<script>
(function(){
const checks=[];
function test(name,fn){try{if(!fn())throw Error('false');checks.push('PASS '+name)}catch(e){checks.push('FAIL '+name+': '+e.message)}}
test('planner boot',()=>!!window.AdventurerPlanner && document.querySelectorAll('#nav [data-tab]').length===9 && !!document.querySelector('#main').textContent.trim());
test('dataset counts',()=>window.AdventurerPlanner?.getDataCounts()?.classes===12 && window.AdventurerPlanner?.getDataCounts()?.subclasses===48);
for(const tab of ['character','levels','abilities','feats','spells','gear','review','library']){
 test('navigation '+tab,()=>{const b=document.querySelector('#nav [data-tab="'+tab+'"]');b.click();return !!document.querySelector('#nav [data-tab="'+tab+'"].active') && document.querySelector('#main').textContent.trim().length>20;});
}
test('return to Character',()=>{document.querySelector('#nav [data-tab="character"]').click();return document.querySelector('#nav [data-tab="character"]').classList.contains('active')});
test('theme toggle',()=>{const before=document.documentElement.dataset.theme;document.querySelector('#theme-toggle').click();const after=document.documentElement.dataset.theme;document.querySelector('#theme-toggle').click();return before!==after});
test('summary API',()=>Array.isArray(window.AdventurerPlanner?.getSummary()?.warnings));
const result=document.createElement('pre');result.id='browser-smoke-results';result.textContent=checks.join('\n');document.body.appendChild(result);
})();
</script>
"""
assert '</body>' in html
with tempfile.TemporaryDirectory() as td:
    page=pathlib.Path(td)/'planner.html'
    page.write_text(html.replace('</body>',probe+'</body>'),encoding='utf-8')
    cmd=[chrome,'--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-extensions','--disable-background-networking','--virtual-time-budget=4000','--dump-dom',page.as_uri()]
    run=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=65)
    output=run.stdout
    if run.returncode:
        print(run.stderr[-2000:],file=sys.stderr)
        raise SystemExit('FAIL: Chrome exited '+str(run.returncode))
    found=re.search(r'<pre id="browser-smoke-results">([\s\S]*?)</pre>',output)
    if not found:
        print(run.stderr[-1500:],file=sys.stderr)
        raise SystemExit('FAIL: Browser did not execute smoke checks')
    from html import unescape
    results=unescape(found.group(1))
    print(results)
    if 'FAIL ' in results or results.count('PASS ')!=13:
        raise SystemExit('FAIL: browser smoke checks')
    print('PASS: all 13 real-browser smoke checks')
    # The published GitHub Pages URL is checked separately from the local file.
    # A loaded header alone is not sufficient: JS must populate navigation.
    live=subprocess.run([chrome,'--headless=new','--no-sandbox','--disable-gpu',
        '--disable-dev-shm-usage','--disable-extensions','--disable-background-networking',
        '--virtual-time-budget=5000','--dump-dom',
        'https://xuvenz-source.github.io/adventurer-planner/'],
        stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=65)
    if live.returncode or len(re.findall(r'data-tab="(?:character|levels|abilities|feats|spells|gear|review|library)"',live.stdout))<8:
        print(live.stderr[-1000:],file=sys.stderr)
        raise SystemExit('FAIL: published GitHub Pages planner did not initialize its navigation')
    print('PASS: published GitHub Pages boots and renders navigation in Chrome')

