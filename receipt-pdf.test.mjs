import test from 'node:test';
import assert from 'node:assert/strict';
import {buildImagePDF,receiptFilename} from './receipt-pdf.mjs';
test('A4 PDF builder emits PDF signature, page count, length and correctly addressed xref',async()=>{
 const bytes=new Uint8Array([255,216,255,217]);
 const pdf=buildImagePDF([{bytes,width:2000,height:2828},{bytes,width:2000,height:2828}]);
 const raw=Buffer.from(await pdf.arrayBuffer());const content=raw.toString('latin1');
 assert.equal(pdf.type,'application/pdf');
 assert.ok(content.startsWith('%PDF-1.4'));
 assert.match(content,/\/Count 2/);
 assert.equal([...content.matchAll(/\/MediaBox \[0 0 595\.28 841\.89\]/g)].length,2);
 const offset=Number(content.match(/startxref\n(\d+)/)[1]);
 assert.equal(content.slice(offset,offset+4),'xref');
 const rows=content.slice(offset).split('\n').slice(3,11);
 rows.forEach((row,i)=>{const ptr=Number(row.slice(0,10));assert.equal(content.slice(ptr,ptr+String(i+1).length+6),(i+1)+' 0 obj')});
 assert.ok(content.trimEnd().endsWith('%%EOF'));
});
test('PDF builder rejects empty or malformed pages and filename disallows path traversal',()=>{
 assert.throws(()=>buildImagePDF([]));
 assert.throws(()=>buildImagePDF([{bytes:new Uint8Array([1,2,3,4]),width:2000,height:2828}]));
 assert.equal(receiptFilename('000089'),'ELR-receipt-000089.pdf');
 assert.equal(receiptFilename('../../a/b'),'ELR-receipt-a-b.pdf');
});
