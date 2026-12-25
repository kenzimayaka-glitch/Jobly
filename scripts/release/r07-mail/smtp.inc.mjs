test("Private SMTP receipt, MIME parsing, PDF extraction, unique import and byte-for-byte private retrieval (Google simulated)",async()=>{
  const f=fixture();
  assert.equal((await grant(f)).get("gmail"),"connected");
  f.tables.CandidateGmailConnection[0].accessTokenExpiresAt="2001-01-01T00:00:00Z";
  f.captureOutbox=true;
  const job={id:"r07",recruiterUserId:recruiter.id,title:"Software Engineer",description:"Kotlin TypeScript",
    applicationProfile:{applicationEmail:recruiter.email}};
  f.tables.RecruiterJob.push(job);
  f.tables.Application.push({id:"draft",userId:talent.id,status:"USER_REVIEW",sourceType:"EMAIL",recruiterJobId:job.id,
    tailoredCvText:"Synthetic CV for Software Engineer, Kotlin TypeScript client and PostgreSQL server, product design, accessibility and software quality."});
  const receipt=await f.submit("draft",{expectedRecipient:recruiter.email,letterText:"Synthetic cover letter"});
  assert.equal(receipt.status,200);
  const data=await receipt.json(), box=f.mailpit;
  assert.ok(box.id);
  assert.equal(data.proof.messageId,box.id);
  assert.equal(data.proof.to,recruiter.email);
  assert.equal(data.proof.from,box.sender);
  assert.equal(data.application.status,"SUBMITTED");
  assert.equal((await (await f.submit("draft",{expectedRecipient:recruiter.email})).json()).alreadySubmitted,true);
  assert.equal(f.calls.filter(x=>x.path.endsWith("/messages/send")).length,1);
  const received=Buffer.from(box.pdf,"base64");
  assert.match(await extractRecruiterPdfText(received),/Software Engineer/);
  const recipient=fixture(recruiter);
  assert.equal((await recipient.connect()).status,200);
  recipient.tables.RecruiterJob.push(job);
  recipient.pdf=received;
  recipient.messages=[{id:box.id,threadId:"thread-qa",payload:{headers:[{name:"From",value:box.sender},{name:"Subject",value:box.subject}],
    parts:[{filename:box.filename,mimeType:"application/pdf",body:{attachmentId:"part",size:received.length}}]}}];
  for(const count of [1,0]){
    const response=await recipient.call("recruiter/gmail/import","POST");
    assert.equal(response.status,200);
    assert.equal((await response.json()).imported,count);
  }
  assert.equal(recipient.tables.Application.length,1);
  const row=recipient.tables.Application[0];
  assert.equal(row.recruiterJobId,job.id);
  assert.equal(row.sourceEmail,talent.email);
  const file=await recipient.call("recruiter/gmail/attachment?applicationId="+row.id);
  assert.equal(file.status,200);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),received);
  console.log("One SMTP message, one PDF, one application after replay, original bytes preserved");
});
