import test from "node:test";
import assert from "node:assert/strict";
import PDFDocument from "pdfkit";
import {extractRecruiterPdfText} from "../lib/recruiter-pdf.ts";
function fixture(text) {
 return new Promise((resolve,reject)=>{
  const doc=new PDFDocument({compress:false});
  const parts=[];doc.on("data",b=>parts.push(b));doc.on("end",()=>resolve(Buffer.concat(parts)));doc.on("error",reject);
  doc.font("Helvetica").text(text);doc.end();
 });
}
test("actual Gmail PDF extraction initializes CanvasFactory and extracts synthetic CV",async()=>{
 const result=await extractRecruiterPdfText(await fixture("JOBLY SYNTHETIC CV. Software engineer. TypeScript, PostgreSQL, quality assurance and accessibility. No personal data."));
 assert.match(result,/JOBLY SYNTHETIC CV/);assert.match(result,/TypeScript/);assert.ok(result.length>=80);
});
test("reject invalid signature and oversized input before native PDF import",async()=>{
 await assert.rejects(extractRecruiterPdfText(Buffer.from("not a PDF")));
 await assert.rejects(extractRecruiterPdfText(Buffer.alloc(12*1024*1024+1)));
});
test("corrupt PDF fails closed",async()=>{
 await assert.rejects(extractRecruiterPdfText(Buffer.from("%PDF-1.4\ninvalid\n%%EOF")));
});
