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
test("actual Gmail PDF extraction extracts synthetic CV",async()=>{
 const result=await extractRecruiterPdfText(await fixture("JOBLY SYNTHETIC CV. Software engineer. TypeScript, PostgreSQL, quality assurance and accessibility. No personal data."));
 assert.match(result,/JOBLY SYNTHETIC CV/);assert.match(result,/TypeScript/);assert.ok(result.length>=80);
});
test("reject invalid signature and oversized input before parsing",async()=>{
 await assert.rejects(extractRecruiterPdfText(Buffer.from("not a PDF")));
 await assert.rejects(extractRecruiterPdfText(Buffer.alloc(12*1024*1024+1)));
});
test("corrupt PDF fails closed",async()=>{
 await assert.rejects(extractRecruiterPdfText(Buffer.from("%PDF-1.4\ninvalid\n%%EOF")));
});
test("second-page portrait survives extraction with page breaks",async()=>{
 const {readJoblyPdf}=await import("../lib/recruiter-pdf.ts");
 const jpeg=await import("jpeg-js");
 const image=jpeg.encode({width:140,height:180,data:Buffer.alloc(140*180*4,230)},85);
 const bytes=await new Promise((resolve,reject)=>{
   const doc=new PDFDocument(),parts=[];
   doc.on("data",b=>parts.push(b)).on("end",()=>resolve(Buffer.concat(parts))).on("error",reject);
   doc.text("Première page").addPage().text("Deuxième page").image(image.data);doc.end();
 });
 const cv=await readJoblyPdf(bytes,true);
 assert.equal(cv.total,2);assert.match(cv.text,/Première page\n\nDeuxième page/);
 assert.match(cv.photo,/^data:image\/jpeg;base64,/);
 assert.equal((await readJoblyPdf(bytes)).photo,"");
});
