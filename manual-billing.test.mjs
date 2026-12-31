import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePrice,parseQty,lineAmount,receiptFrom,formatINR,buildReceipt,manualBillingMarkup,CLINIC_CONTACT,PAYMENT_METHODS,normalizePatientPhone,patientWhatsAppUrl} from './manual-billing.mjs';
import {readFileSync} from 'node:fs';
const sample = () => ({
 invoice:'000042',date:'2027-01-01',billedTo:'Sample Customer',paymentMethod:'Cash',phone1:'',phone2:'',address:'',
 items:[{description:'Sample service A',price:'1000',qty:'1'},{description:'Sample service B',price:'1000.00',qty:'2'},{description:'Sample product C',price:'750',qty:'3'}]
});
test('manual receipt preserves leading zeros, exact INR amounts and row totals',()=>{
 const r=receiptFrom(sample());
 assert.equal(r.invoice,'000042');
 assert.deepEqual(r.items.map(x=>x.amount),[100000,200000,225000]);
 assert.equal(r.total,525000);
 assert.equal(formatINR(r.total),'5,250.00');
 assert.equal(lineAmount('0.10','3'),30);
 assert.equal(lineAmount('19.99','3'),5997);
});
test('price and quantity reject malformed decimals, negative, exponents and excess',()=>{
 for(const x of ['', 'NaN','-1','1.001','1e3','1,000','1000000.01','Infinity'])assert.throws(()=>parsePrice(x));
 for(const x of ['', '0','-1','1.5','1e2','10000','NaN'])assert.throws(()=>parseQty(x));
 assert.equal(parsePrice('0'),0);
 assert.equal(parsePrice('1000000.00'),100000000);
 assert.equal(parseQty('9999'),9999);
});
test('mandatory manual fields and calendar date, no synthetic fallback',()=>{
 for(const [k,v] of [['invoice',''],['billedTo',' '],['date','2027-02-30'],['date','']])assert.throws(()=>receiptFrom({...sample(),[k]:v}));
 assert.throws(()=>receiptFrom({...sample(),items:[]}));
 assert.throws(()=>receiptFrom({...sample(),items:Array.from({length:51},()=>sample().items[0])}));
 assert.throws(()=>receiptFrom({...sample(),items:[{description:'',price:'1',qty:'1'}]}),/Item 1/);
});
test('large totals are rejected rather than truncated or rounded',()=>{
 assert.throws(()=>receiptFrom({...sample(),items:[{description:'Sample',price:'1000000',qty:'9999'}]}),/Receipt total/);
});
test('optional footer is manually supplied, no hidden default, and trims safely',()=>{
 assert.deepEqual([receiptFrom(sample()).phone1,receiptFrom(sample()).phone2,receiptFrom(sample()).address],['','','']);
 const r=receiptFrom({...sample(),phone1:' 12345 ',address:'Example street\nTown'});
 assert.equal(r.phone1,'12345');assert.equal(r.address,'Example street\nTown');
 assert.throws(()=>receiptFrom({...sample(),phone1:'x'.repeat(41)}));
});
test('receipt rendering uses text nodes for user-provided values; no injected HTML',()=>{
 const old=globalThis.document;
 class Node {
  constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.style={setProperty(){}};this.attrs={};}
  append(...children){this.children.push(...children);}
  setAttribute(k,v){this.attrs[k]=v;}
 }
 globalThis.document={createElement:tag=>new Node(tag)};
 try {
  const payload='<img src=x onerror=alert(1)>';
  const paper=buildReceipt(receiptFrom({...sample(),billedTo:payload,items:[{description:payload,price:'0.10',qty:'3'}]}));
  const walk=node=>[node,...node.children.flatMap(walk)];
  const nodes=walk(paper);
  assert.equal(nodes.filter(n=>n.tagName==='img').length,2); // Only clinic logo nodes
  assert.equal(nodes.filter(n=>n.textContent===payload).length,2);
  assert.ok(nodes.some(n=>n.textContent==='₹0.30'));
  assert.ok(nodes.some(n=>n.textContent==='Invoice : 000042'));
  assert.ok(nodes.some(n=>n.textContent==='Date: 01/01/2027'));
  assert.ok(nodes.some(n=>n.textContent==='Payment: Cash'));
  for(const mode of ['UPI','Card']){const values=walk(buildReceipt(receiptFrom({...sample(),paymentMethod:mode})));assert.ok(values.some(n=>n.textContent==='Payment Receipt'));assert.ok(values.some(n=>n.textContent==='Payment: '+mode));}
 } finally {globalThis.document=old;}
});
test('UI keeps receipt editor separate from saved sample visit ledger and scopes printing',()=>{
 const markup=manualBillingMarkup();
 for(const name of ['invoice','date','billedTo','paymentMethod','phone1','phone2','address'])assert.match(markup,new RegExp('name="'+name+'"'));
 assert.doesNotMatch(markup,/name="(?:invoice|billedTo|date)"[^>]*value=/);
 assert.match(markup,/Generate receipt/);assert.match(markup,/Print \/ Save as PDF/);
 const js=readFileSync(new URL('./app.js',import.meta.url),'utf8');
 assert.match(js,/manualBillingMarkup\(\)\+'<details id="visit-invoice-ledger"/);assert.match(js,/mountManualBilling\(/);
 assert.match(js,/clearManualReceiptPrint\(\);if\(current==='billing'\)\$\('view'\)\.replaceChildren/);
 const css=readFileSync(new URL('./manual-billing.css',import.meta.url),'utf8');
 assert.match(css,/@page mb-receipt\{size:A4 portrait/);assert.match(css,/body\.mb-printing>\*:not\(#mb-print-receipt\)\{display:none!important\}/);
});

test('all approved payment methods are accepted and mode is mandatory',()=>{
 assert.deepEqual(PAYMENT_METHODS,['Cash','UPI','Card']);
 for(const method of PAYMENT_METHODS)assert.equal(receiptFrom({...sample(),paymentMethod:method}).paymentMethod,method);
 for(const method of [undefined,'','Cheque','cash','<script>'])assert.throws(()=>receiptFrom({...sample(),paymentMethod:method}),/payment method/);
});
test('verified clinic footer defaults are rendered as editable fields',()=>{
 const markup=manualBillingMarkup();
 assert.equal(CLINIC_CONTACT.phone1,'+91-964 964 7944');
 assert.equal(CLINIC_CONTACT.phone2,'+91-9966 214 794');
 assert.ok(CLINIC_CONTACT.address.includes('Prasadampadu, Vijayawada - 521108'));
 assert.ok(markup.includes('value="'+CLINIC_CONTACT.phone1+'"'));
 assert.ok(markup.includes('value="'+CLINIC_CONTACT.phone2+'"'));
 assert.ok(markup.includes(CLINIC_CONTACT.address+'</textarea>'));
 assert.ok(!markup.includes('readonly'));
 assert.equal(receiptFrom({...sample(),...CLINIC_CONTACT,phone1:'Edited clinic number'}).phone1,'Edited clinic number');
});

test('appointment-linked ledger is collapsed by default, separate from manual receipts',()=>{
 const js=readFileSync(new URL('./app.js',import.meta.url),'utf8');
 assert.match(js,/manualBillingMarkup\(\)\+'<details id="visit-invoice-ledger" class="card section mb-visit-ledger">/);
 assert.match(js,/Create appointment-linked invoice/);
 assert.doesNotMatch(js,/Create sample invoice/);
 assert.match(js,/if\(ledgerOpen\)\$\('visit-invoice-ledger'\)\.open=true/);
});

test('patient number is optional, normalized and securely routed to WhatsApp',()=>{
 assert.equal(normalizePatientPhone(''), '');
 const india='6'+'0'.repeat(9);
 assert.equal(normalizePatientPhone(india),'+91'+india);
 assert.equal(normalizePatientPhone('+91 '+india),'+91'+india);
 assert.equal(normalizePatientPhone('+1 (202) 555-0100'),'+12025550100');
 for(const invalid of ['123','0000000000','+91 0000000000','+abc','1234567890?text=secret','+1 202 555 0100/evil'])assert.throws(()=>normalizePatientPhone(invalid));
 assert.equal(patientWhatsAppUrl(''),null);
 assert.equal(patientWhatsAppUrl('+1 (202) 555-0100'),'https://wa.me/12025550100');
 assert.equal(receiptFrom({...sample(),patientPhone:'+1 (202) 555-0100'}).patientPhone,'+12025550100');
 assert.equal(receiptFrom(sample()).patientPhone,'');
});
test('payment mode is the first receipt field and share controls require an explicit click',()=>{
 const markup=manualBillingMarkup();
 assert.ok(markup.indexOf('name="paymentMethod"')<markup.indexOf('name="billedTo"'));
 assert.match(markup,/name="patientPhone" type="tel"/);
 assert.match(markup,/id="mb-download" class="primary" disabled/);
 assert.match(markup,/id="mb-share" disabled/);
 assert.match(markup,/id="mb-whatsapp" disabled/);
 assert.match(markup,/Nothing is sent automatically/);
});
