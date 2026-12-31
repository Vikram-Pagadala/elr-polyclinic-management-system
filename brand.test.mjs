import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8');
function luminance(h){const v=h.replace('#','').match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;}
const contrast=(a,b)=>{let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
test('official branding assets are local, passive SVGs with website brand colors',()=>{
 for(const name of ['elr-logo.svg','elr-icon.svg']){
  const svg=read(name);
  assert.match(svg,/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg,/#160e45/);assert.match(svg,/#bb2118/);
  assert.doesNotMatch(svg,/<(?:script|foreignObject|image|a)\b|\son\w+=|\bhref=/i);
 }
 const html=read('index.html');assert.match(html,/rel="icon" href="elr-icon.svg"/);assert.match(html,/img src="elr-logo.svg"/);assert.match(html,/elr-brand.css\?v=/);
 const bill=read('manual-billing.mjs');assert.match(bill,/image.src = '\.\/elr-logo.svg'/);assert.match(bill,/src="\.\/elr-logo.svg"/);
});
test('website action and text palette meet AA contrast in both modes',()=>{
 const pairs=[['#160e45','#ffffff'],['#504e65','#fbfaff'],['#bb2118','#ffffff'],['#f6f4ff','#1d1e39'],['#c7c8df','#282a48'],['#ff8981','#160e45'],['#ff8981','#282a48']];
 for(const [a,b] of pairs)assert.ok(contrast(a,b)>=4.5,a+' / '+b+' = '+contrast(a,b));
 const css=read('elr-brand.css');for(const token of ['#bb2118','#160e45','#fbfaff','#111226','#1d1e39','#ff8981','#c7c8df'])assert.ok(css.includes(token));
 assert.match(css,/font-display:swap/);assert.ok(read('assets/fonts/DM-Sans-OFL.txt').includes('SIL Open Font License'));
});
