// Self-contained A4 image-backed PDF export; no external services or libraries.
// Native Print / Save as PDF remains available for selectable-text output.
const W=1000,H=1414,SCALE=2;
const NAVY='#160e45',RED='#bb2118',BLACK='#181818';
const encoder=new TextEncoder();
export function buildImagePDF(pages){
 if(!Array.isArray(pages)||!pages.length||pages.length>50)throw Error('Invalid PDF pages.');
 let chunks=[],pos=0,offsets=[0];const push=data=>{const b=typeof data==='string'?encoder.encode(data):data;chunks.push(b);pos+=b.length};
 const object=(id,body)=>{offsets[id]=pos;push(id+' 0 obj\n');push(body);push('\nendobj\n')};
 push('%PDF-1.4\n%');push(new Uint8Array([226,227,207,211,10]));
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 const kids=pages.map((_,i)=>(3+i*3)+' 0 R').join(' ');
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids [ '+kids+' ] >>');
 pages.forEach((p,i)=>{
  if(!(p.bytes instanceof Uint8Array)||p.bytes.length<4||p.bytes[0]!==255||p.bytes[1]!==216||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1)throw Error('Invalid JPEG page.');
  const id=3+i*3;
  object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
  offsets[id+1]=pos;push((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+p.width+' /Height '+p.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.bytes.length+' >>\nstream\n');push(p.bytes);push('\nendstream\nendobj\n');
  const stream='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
  object(id+2,'<< /Length '+encoder.encode(stream).length+' >>\nstream\n'+stream+'endstream');
 });
 const xref=pos,count=3+pages.length*3;push('xref\n0 '+count+'\n0000000000 65535 f \n');
 for(let i=1;i<count;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 push('trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'});
}
const money=p=>(p/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const font=(ctx,size=23,bold=false)=>{ctx.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif'};
function wrap(ctx,text,max){
 const out=[];for(const p of String(text).split('\n')){let line='';
  for(const word of p.split(/\s+/).filter(Boolean)){
   if(ctx.measureText(word).width>max){if(line){out.push(line);line=''}for(const char of word){if(line&&ctx.measureText(line+char).width>max){out.push(line);line=''}line+=char}}
   else if(!line)line=word;
   else if(ctx.measureText(line+' '+word).width<=max)line+=' '+word;
   else{out.push(line);line=word}
  }out.push(line);
 }return out;
}
const drawLines=(ctx,lines,x,y,leading=28)=>{for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],x,y+i*leading);return y+lines.length*leading};
const logoDraw=(ctx,img,x,y,width)=>{const h=width*img.naturalHeight/img.naturalWidth;ctx.drawImage(img,x,y,width,h);return h};
const canvasPage=()=>{const c=document.createElement('canvas');c.width=W*SCALE;c.height=H*SCALE;const ctx=c.getContext('2d',{alpha:false});if(!ctx)throw Error('PDF canvas is unavailable.');ctx.scale(SCALE,SCALE);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.textBaseline='top';ctx.fillStyle=BLACK;return {c,ctx}};
const jpegPage=async(c)=>{const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94));if(!blob)throw Error('Could not render PDF.');return {bytes:new Uint8Array(await blob.arrayBuffer()),width:c.width,height:c.height}};
export function receiptFilename(invoice){const safe=String(invoice).replace(/[^A-Za-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'receipt';return 'ELR-receipt-'+safe+'.pdf'}
export async function makeReceiptPDF(receipt,logo){
 if(!logo||!logo.naturalWidth||!logo.naturalHeight)throw Error('Clinic logo did not load.');
 const tmp=canvasPage().ctx, cols=[58,425,595,730,942];
 font(tmp,22,true);const buyer=wrap(tmp,'BILLED TO: '+receipt.billedTo,515);
 const idLines=wrap(tmp,'Invoice : '+receipt.invoice,300);
 const metaRight=[...idLines,'Date: '+receipt.date.split('-').reverse().join('/'),'Payment: '+receipt.paymentMethod];
 const buyerLines=[...buyer,...(receipt.patientPhone?['Phone: '+receipt.patientPhone]:[])];
 const tableTop=284+Math.max(buyerLines.length,metaRight.length)*28+17, bodyTop=tableTop+51;
 const bodyBottom=1048;const usable=bodyBottom-bodyTop;
 if(usable<150)throw Error('Receipt header is too large.');
 font(tmp,22);const items=receipt.items.map(row=>({...row,lines:wrap(tmp,row.description,cols[1]-cols[0]-28)})).map(row=>({...row,h:Math.max(62,row.lines.length*27+24)}));
 const groups=[];let group=[],space=0;for(const row of items){if(group.length&&space+row.h>usable){groups.push(group);group=[];space=0}if(row.h>usable)throw Error('Receipt item is too long.');group.push(row);space+=row.h}if(group.length)groups.push(group);
 const pages=[];
 for(let i=0;i<groups.length;i++){
  const {c,ctx}=canvasPage();
  logoDraw(ctx,logo,250,30,500);
  ctx.textAlign='center';ctx.fillStyle=RED;font(ctx,31,true);
  const title=receipt.paymentMethod==='Cash'?'Cash Receipt':'Payment Receipt';ctx.fillText(title,W/2,236);const tw=ctx.measureText(title).width;ctx.fillRect(W/2-tw/2,269,tw,2);
  ctx.textAlign='left';ctx.fillStyle=BLACK;font(ctx,22,true);
  // Header metadata shares a variable-height block. Font and wraps match measure.
  drawLines(ctx,buyerLines,cols[0],284,28);drawLines(ctx,metaRight,cols[4]-300,284,28);
  ctx.fillStyle=NAVY;ctx.fillRect(cols[0],tableTop,cols[4]-cols[0],51);
  const headerY=tableTop;let rowY=headerY+51;
  ctx.fillStyle='#fff';font(ctx,24,false);ctx.textAlign='left';ctx.fillText('Description:',cols[0]+13,headerY+13);
  ctx.textAlign='center';['Price (₹):','Qty:','Amt (₹):'].forEach((v,j)=>ctx.fillText(v,(cols[j+1]+cols[j+2])/2,headerY+13));
  ctx.fillStyle=BLACK;font(ctx,22);for(const row of groups[i]){
   ctx.textAlign='left';drawLines(ctx,row.lines,cols[0]+13,rowY+12,27);
   ctx.textAlign='right';ctx.fillText(money(row.price),cols[2]-14,rowY+12);
   ctx.textAlign='center';ctx.fillText(String(row.qty),(cols[2]+cols[3])/2,rowY+12);
   ctx.textAlign='right';ctx.fillText(money(row.amount),cols[4]-14,rowY+12);rowY+=row.h;
  }
  const tableBottom=Math.max(rowY,bodyBottom);
  ctx.strokeStyle=RED;ctx.lineWidth=2;ctx.beginPath();for(const x of cols.slice(1,-1)){ctx.moveTo(x,headerY);ctx.lineTo(x,tableBottom)}ctx.moveTo(cols[0],headerY+51);ctx.lineTo(cols[4],headerY+51);ctx.moveTo(cols[0],tableBottom);ctx.lineTo(cols[4],tableBottom);ctx.stroke();
  ctx.textAlign='left';ctx.fillStyle=BLACK;
  if(i===groups.length-1){
   const foot=tableBottom+23;logoDraw(ctx,logo,cols[0],foot,236);
   const contact=[receipt.phone1,receipt.phone2,receipt.address].filter(Boolean);let y=foot+100;
   let size=19,leading=23,blocks=[];
   for(;size>=12;size--){font(ctx,size);leading=size+4;blocks=contact.map(value=>wrap(ctx,value,510));if(blocks.reduce((n,lines)=>n+lines.length*leading+4,0)<=H-48-y)break}
   for(const lines of blocks)y=drawLines(ctx,lines,cols[0],y,leading)+4;
   
   ctx.textAlign='left';font(ctx,25,true);ctx.fillText('Total:',cols[3]-68,foot+12);
   ctx.textAlign='right';ctx.fillText('₹'+money(receipt.total),cols[4],foot+12);
   ctx.strokeStyle='#777';ctx.beginPath();ctx.moveTo(715,1325);ctx.lineTo(cols[4],1325);ctx.stroke();ctx.textAlign='center';font(ctx,20);ctx.fillText('Signature',(715+cols[4])/2,1335);
  }else{font(ctx,21,true);ctx.fillText('Continued on next page',cols[0],tableBottom+30);}
  ctx.fillStyle='#666';font(ctx,17);ctx.textAlign='right';ctx.fillText('Page '+(i+1)+' of '+groups.length,cols[4],H-30);
  pages.push(await jpegPage(c));
 }
 return buildImagePDF(pages);
}
