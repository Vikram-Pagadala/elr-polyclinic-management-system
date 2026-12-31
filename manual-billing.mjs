import {dateOK} from './model.js';
import {makeReceiptPDF,receiptFilename} from './receipt-pdf.mjs?v=20270101-share';

const MAX_LINES = 50;
export const CLINIC_CONTACT = Object.freeze({
  phone1: '+91-964 964 7944',
  phone2: '+91-9966 214 794',
  address: 'D.No. 10-68, Ballemvari St., Near Alankar Bakery,\nPrasadampadu, Vijayawada - 521108'
});
export const PAYMENT_METHODS = Object.freeze(['Cash','UPI','Card']);
export function normalizePatientPhone(value) {
  const text=String(value??'').trim();
  if(!text)return '';
  if(!/^\+?[\d\s()-]+$/.test(text))throw Error('Enter a valid patient WhatsApp number.');
  let digits=text.replace(/\D/g,'');
  if(!text.startsWith('+')) {
    if(/^\d{10}$/.test(digits))digits='91'+digits;
    else if(!/^91\d{10}$/.test(digits))throw Error('Use a 10-digit Indian number or include the international +country code.');
  }
  if(!/^[1-9]\d{7,14}$/.test(digits)||(digits.startsWith('91')&&!/^91[6-9]\d{9}$/.test(digits)))throw Error('Enter a valid mobile number, including country code if outside India.');
  return '+'+digits;
}
export function patientWhatsAppUrl(value) {
  const phone=normalizePatientPhone(value);
  return phone?'https://wa.me/'+phone.slice(1):null;
}
const MAX_PRICE = 100_000_000; // paise; ₹10,00,000 per item
const MAX_TOTAL = 10_000_000_000; // paise; ₹10,00,00,000
const requiredText = (value, name, max) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max || /[\u0000-\u001f]/.test(value)) throw new Error('Enter a valid ' + name + '.');
  return value.trim();
};
const optionalText = (value, name, max) => {
  if (value == null || value === '') return '';
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b-\u001f]/.test(value)) throw new Error('Enter a valid ' + name + '.');
  return value.trim();
};
export function parsePrice(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(text)) throw new Error('Enter a price in rupees with up to two decimals.');
  const [whole, fraction = ''] = text.split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise > MAX_PRICE) throw new Error('Price must not exceed ₹10,00,000.');
  return paise;
}
export function parseQty(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,4}$/.test(text) || Number(text) < 1 || Number(text) > 9999) throw new Error('Enter a whole quantity from 1 to 9,999.');
  return Number(text);
}
export function lineAmount(price, qty) { return parsePrice(price) * parseQty(qty); }
export const formatINR = paise => (paise / 100).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
export function receiptFrom(input) {
  const invoice = requiredText(input.invoice, 'invoice number', 40);
  const billedTo = requiredText(input.billedTo, 'billed-to name', 120);
  if (!dateOK(input.date)) throw new Error('Select a valid receipt date.');
  if (!PAYMENT_METHODS.includes(input.paymentMethod)) throw new Error('Select Cash, UPI or Card as the payment method.');
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > MAX_LINES) throw new Error('Enter between 1 and 50 line items.');
  let total = 0;
  const items = input.items.map((item, i) => {
    try {
      const description = requiredText(item.description, 'description', 180);
      const price = parsePrice(item.price), qty = parseQty(item.qty);
      const amount = price * qty;
      total += amount;
      if (!Number.isSafeInteger(total) || total > MAX_TOTAL) throw new Error('Receipt total must not exceed ₹10,00,00,000.');
      return {description, price, qty, amount};
    } catch (error) { throw new Error('Item ' + (i + 1) + ': ' + error.message); }
  });
  return {invoice, billedTo, date: input.date, paymentMethod: input.paymentMethod, patientPhone: normalizePatientPhone(input.patientPhone), phone1: optionalText(input.phone1, 'phone number', 40), phone2: optionalText(input.phone2, 'second phone number', 40), address: optionalText(input.address, 'clinic address', 250), items, total};
}
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function logo(cls) {
  const image = el('img', null, cls);
  image.src = './receipt-logo.png';
  image.alt = 'ELR Polyclinic';
  image.width = 594;
  image.height = 231;
  return image;
}
export function buildReceipt(receipt) {
  const paper = el('article', null, 'mb-paper'); paper.setAttribute('aria-label', receipt.paymentMethod === 'Cash' ? 'Cash receipt' : 'Payment receipt');
  const header = el('header', null, 'mb-receipt-head');
  header.append(logo('mb-logo'), el('h2', receipt.paymentMethod === 'Cash' ? 'Cash Receipt' : 'Payment Receipt'));
  const meta = el('div', null, 'mb-receipt-meta');
  const who = el('div'); who.append(el('strong', 'BILLED TO: '), el('span', receipt.billedTo)); if(receipt.patientPhone)who.append(el('div','Phone: '+receipt.patientPhone,'mb-patient-phone'));
  const details = el('div', null, 'mb-receipt-details');
  const date = receipt.date.split('-').reverse().join('/');
  details.append(el('div', 'Invoice : ' + receipt.invoice), el('div', 'Date: ' + date), el('div', 'Payment: ' + receipt.paymentMethod));
  meta.append(who, details);
  const table = el('table', null, 'mb-receipt-table');
  const columns = el('colgroup');
  for (const width of ['41%', '18%', '16.5%', '24.5%']) { const col = el('col'); col.style.width = width; columns.append(col); }
  const head = el('thead'), tr = el('tr');
  ['Description:', 'Price (₹):', 'Qty:', 'Amt (₹):'].forEach(label => { const th = el('th',label); th.scope = 'col'; tr.append(th); });
  head.append(tr); const body = el('tbody');
  receipt.items.forEach(item => {
    const row = el('tr'); 
    [item.description, formatINR(item.price), String(item.qty), formatINR(item.amount)].forEach(value => row.append(el('td', value)));
    body.append(row);
  });
  if (receipt.items.length < 6) {
    const spacer = el('tr', null, 'mb-spacer'); spacer.setAttribute('aria-hidden','true');
    spacer.style.setProperty('--mb-spacer', String(6-receipt.items.length));
    for(let i=0;i<4;i++) spacer.append(el('td'));
    body.append(spacer);
  }
  table.append(columns, head, body);
  const footer = el('footer', null, 'mb-receipt-foot');
  const contact = el('div', null, 'mb-contact');
  contact.append(logo('mb-footer-logo'));
  for (const text of [receipt.phone1, receipt.phone2, receipt.address]) if (text) contact.append(el('p', text));
  const total = el('div', null, 'mb-total-signature');
  const totalLine = el('div', null, 'mb-receipt-total');
  totalLine.append(el('strong', 'Total:'), el('strong', '₹' + formatINR(receipt.total)));
  total.append(totalLine, el('div', 'Signature', 'mb-signature'));
  footer.append(contact, total);
  paper.append(header, meta, table, footer);
  return paper;
}

let printRoot = null;
export function clearManualReceiptPrint() {
  document.body.classList.remove('mb-printing'); printRoot?.remove(); printRoot = null;
}
export function manualBillingMarkup() {
  return `<article class="card section mb-card" id="manual-billing">
    <div class="mb-banner"><div><p class="eyebrow">RECEIPT &amp; BILLING</p><h2>Manual billing</h2><p>Enter the invoice details and payment method. Quantities and prices calculate the line amounts and total.</p></div><img src="./receipt-logo.png" alt="ELR Polyclinic" width="150"></div>
    <p class="small muted">Use sample values in this public workspace. Receipt drafts stay in this page only; nothing is saved or uploaded. Generate a receipt, download the PDF or open the print dialog. Patient phone is optional for printing and required for WhatsApp sharing.</p>
    <form id="mb-form" autocomplete="off" novalidate>
      <h3>Receipt details</h3>
      <div class="mb-fields">
        <label>Payment method <select name="paymentMethod" required><option value="">Select a payment method</option><option value="Cash">Cash</option><option value="UPI">UPI</option><option value="Card">Card</option></select></label>
        <label>Billed to <input name="billedTo" type="text" maxlength="120" placeholder="Enter billed-to name" required></label>
        <label>Patient phone / WhatsApp <input name="patientPhone" type="tel" maxlength="25" inputmode="tel" placeholder="10-digit number or +country code"></label>
        <label>Invoice number <input name="invoice" type="text" maxlength="40" placeholder="Enter invoice number" required></label>
        <label>Date <input name="date" type="date" required></label>
      </div>
      <div class="mb-line-head"><h3>Charges</h3><button type="button" id="mb-add">+ Add line item</button></div>
      <div id="mb-lines" class="mb-lines"></div>
      <div class="mb-running"><span>Grand total (INR)</span><strong id="mb-total" aria-live="polite">₹0.00</strong></div>
      <h3>Clinic footer <span class="small muted">(prefilled, editable)</span></h3>
      <div class="mb-fields mb-footer-fields">
        <label>Phone 1 <input name="phone1" type="tel" maxlength="40" value="${CLINIC_CONTACT.phone1}" placeholder="Enter clinic phone"></label>
        <label>Phone 2 <input name="phone2" type="tel" maxlength="40" value="${CLINIC_CONTACT.phone2}" placeholder="Enter another phone"></label>
        <label>Clinic address <textarea name="address" maxlength="250" rows="2" placeholder="Enter clinic address">${CLINIC_CONTACT.address}</textarea></label>
      </div>
      <p id="mb-error" role="alert" class="mb-error" hidden></p>
      <div class="mb-actions"><button type="submit" class="primary">Generate receipt →</button><button type="button" id="mb-reset">Clear fields</button></div>
    </form>
    <section id="mb-preview" class="mb-preview" aria-labelledby="mb-preview-title" hidden>
      <div class="mb-preview-heading"><div><p class="eyebrow">A4 PRINT PREVIEW</p><h3 id="mb-preview-title" tabindex="-1">Receipt preview</h3></div><div class="mb-export-actions"><button type="button" id="mb-download" class="primary" disabled>Download PDF</button><button type="button" id="mb-print">Print / Save as PDF</button></div></div>
      <div class="mb-share"><div><strong>Share receipt on WhatsApp</strong><p id="mb-share-recipient" class="small muted"></p><p class="small muted">Confirm the intended recipient before sharing. On supported devices, choose WhatsApp in the share sheet, then select the patient. On other devices, Share PDF downloads the file and opens the entered patient chat; attach the file yourself and confirm Send. Nothing is sent automatically.</p></div><div class="mb-export-actions"><button type="button" id="mb-share" disabled>Share PDF via WhatsApp</button><button type="button" id="mb-whatsapp" disabled>Open patient WhatsApp ↗</button></div><p id="mb-share-status" class="small muted" role="status" aria-live="polite"></p></div>
      <div id="mb-document"></div>
    </section>
  </article>`;
}
export function mountManualBilling(root) {
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = '1';
  const form = root.querySelector('#mb-form'), lines = root.querySelector('#mb-lines'), add = root.querySelector('#mb-add');
  const preview = root.querySelector('#mb-preview'), output = root.querySelector('#mb-document'), error = root.querySelector('#mb-error');
  let serial = 0, generated = null, pdfFile = null, pdfRevision = 0;
  const download = root.querySelector('#mb-download'), share = root.querySelector('#mb-share'), whatsapp = root.querySelector('#mb-whatsapp');
  const shareStatus = root.querySelector('#mb-share-status'), recipient = root.querySelector('#mb-share-recipient');
  function updateShareControls() {
    download.disabled=!pdfFile;
    share.disabled=!pdfFile||!generated?.patientPhone;
    whatsapp.disabled=!generated?.patientPhone;
  }
  async function preparePDF(receipt,paper,revision) {
    shareStatus.textContent='Preparing downloadable PDF…';
    try {
      const logoImg=paper.querySelector('img'); if(typeof logoImg.decode==='function')await logoImg.decode();
      const blob=await makeReceiptPDF(receipt,logoImg);
      if(revision!==pdfRevision||generated!==receipt||!root.isConnected)return;
      pdfFile=new File([blob],receiptFilename(receipt.invoice),{type:'application/pdf'});
      shareStatus.textContent=receipt.patientPhone?'PDF ready. Verify the patient number before sharing.':'PDF ready. Enter patient phone to enable WhatsApp sharing.';
    } catch(err) { if(revision!==pdfRevision||!root.isConnected)return;shareStatus.textContent='Download unavailable. Use Print / Save as PDF instead.'; }
    updateShareControls();
  }
  function savePDF(){
    if(!pdfFile)return;
    const url=URL.createObjectURL(pdfFile), link=document.createElement('a');link.href=url;link.download=pdfFile.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  download.addEventListener('click',savePDF);
  share.addEventListener('click',async()=>{
    if(!pdfFile||!generated?.patientPhone)return;
    // Direct file share requires user selection and confirmation in the OS share sheet.
    const payload={files:[pdfFile],title:'ELR Polyclinic receipt'};const revision=pdfRevision;
    try{
      if(typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[pdfFile]})) {
        await navigator.share(payload);
        if(revision===pdfRevision)shareStatus.textContent='Share sheet completed; delivery is not confirmed here.';
      }else{
        const url=patientWhatsAppUrl(generated.patientPhone);savePDF();if(url)window.open(url,'_blank','noopener,noreferrer');shareStatus.textContent='PDF download and patient chat requested. Attach the PDF in WhatsApp and confirm Send.';
      }
    }catch(err){if(revision===pdfRevision&&err?.name!=='AbortError')shareStatus.textContent='File sharing unavailable. Download the PDF and attach it in WhatsApp.';}
  });
  whatsapp.addEventListener('click',()=>{
    if(!generated?.patientPhone)return;
    const url=patientWhatsAppUrl(generated.patientPhone);
    if(!url)return;
    // Only a validated number enters the URL; receipt and medical details do not.
    window.open(url,'_blank','noopener,noreferrer');
    shareStatus.textContent='WhatsApp chat opened. Attach the downloaded PDF and confirm Send.';
  });
  const showError = msg => { error.hidden = !msg; error.textContent = msg || ''; };
  function invalidate() { generated = null; pdfFile=null; pdfRevision++; preview.hidden = true; output.replaceChildren(); clearManualReceiptPrint(); shareStatus.textContent=''; recipient.textContent=''; updateShareControls(); showError(''); }
  const rows = () => [...lines.querySelectorAll('.mb-line')];
  function recalc() {
    let total = 0, valid = true;
    rows().forEach(row => {
      let amount = null;
      try { amount = lineAmount(row.querySelector('[data-price]').value, row.querySelector('[data-qty]').value); } catch { valid = false; }
      row.querySelector('.mb-amount strong').textContent = amount == null ? '—' : '₹' + formatINR(amount);
      if (amount != null) total += amount;
    });
    root.querySelector('#mb-total').textContent = valid && rows().length ? '₹' + formatINR(total) : total ? '₹' + formatINR(total) + ' (partial)' : '₹0.00';
  }
  function rowField(id, text, attr, type, placeholder, options = {}) {
    const label = el('label', text), input = el('input'); input.id = id; label.htmlFor = id;
    input.type = type; input.placeholder = placeholder; input.required = true; input.setAttribute(attr,'');
    Object.entries(options).forEach(([k,v])=>input.setAttribute(k,String(v))); label.append(input); return label;
  }
  function renumber() {
    const list = rows();
    list.forEach((row, index) => { row.querySelector('.mb-line-number').textContent = 'Item ' + (index + 1); const rm = row.querySelector('.mb-remove'); rm.setAttribute('aria-label','Remove item ' + (index + 1)); rm.disabled = list.length === 1; });
    add.disabled = list.length >= MAX_LINES;
  }
  function addLine(focus = false) {
    if (rows().length >= MAX_LINES) return;
    const id = 'mb-line-' + (++serial), row = el('div', null, 'mb-line');
    const name = el('span','', 'mb-line-number');
    const desc = rowField(id+'-d','Description','data-description','text','Service or product',{maxlength:180});
    const price = rowField(id+'-p','Price (₹)','data-price','text','0.00',{inputmode:'decimal',maxlength:12});
    const qty = rowField(id+'-q','Quantity','data-qty','text','1',{inputmode:'numeric',maxlength:4});
    const amount = el('div',null,'mb-amount'); amount.append(el('span','Amount'),el('strong','—'));
    const remove = el('button','Remove','mb-remove'); remove.type='button';
    remove.addEventListener('click', () => { if (rows().length > 1) { row.remove(); invalidate(); renumber(); recalc(); add.focus(); } });
    row.append(name,desc,price,qty,amount,remove); lines.append(row); renumber(); recalc();
    if (focus) desc.querySelector('input').focus();
  }
  add.addEventListener('click',()=>{invalidate();addLine(true)});
  form.addEventListener('input',()=>{invalidate();recalc()});
  form.addEventListener('submit', event => {
    event.preventDefault(); event.stopPropagation();
    try {
      const values = Object.fromEntries(new FormData(form));
      generated = receiptFrom({...values, items:rows().map(row=>({description:row.querySelector('[data-description]').value, price:row.querySelector('[data-price]').value, qty:row.querySelector('[data-qty]').value}))});
      showError(''); pdfFile=null; const revision=++pdfRevision;const paper=buildReceipt(generated);output.replaceChildren(paper);recipient.textContent=generated.patientPhone?'Patient WhatsApp: '+generated.patientPhone:'Enter the patient phone before sharing.';updateShareControls();preparePDF(generated,paper,revision);root.querySelector('#mb-preview-title').textContent = generated.paymentMethod === 'Cash' ? 'Cash receipt preview' : 'Payment receipt preview'; preview.hidden=false;
      root.querySelector('#mb-preview-title').focus(); 
    } catch (err) { invalidate(); showError(err.message); }
  });
  root.querySelector('#mb-reset').addEventListener('click',()=>{form.reset();lines.replaceChildren();invalidate();addLine();form.querySelector('input').focus()});
  root.querySelector('#mb-print').addEventListener('click', ()=>{
    if(!generated) return;
    clearManualReceiptPrint(); document.body.classList.remove('rk-printing');
    printRoot=el('div',null,'mb-print-only'); printRoot.id='mb-print-receipt'; printRoot.append(buildReceipt(generated));
    document.body.append(printRoot); document.body.classList.add('mb-printing');
    const cleanup = () => clearManualReceiptPrint();
    window.addEventListener('afterprint',cleanup,{once:true}); 
    const picture = printRoot.querySelectorAll('img');
    Promise.all([...picture].map(img=>typeof img.decode==='function'?img.decode().catch(()=>{}):Promise.resolve())).then(()=>{if(printRoot&&document.body.classList.contains('mb-printing')) window.print()});
  });
  addLine();
}
