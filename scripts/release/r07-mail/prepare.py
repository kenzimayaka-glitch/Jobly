"""Reuse the real handler and grant fixture, run only the new private SMTP path."""
from pathlib import Path
source = Path('scripts/jobly-gmail-jia-bulk.test.mjs').read_text()
support = source[:source.index('\ntest("Talent OAuth')] + source[source.index('async function grant('):source.index('test("Declining gmail.send')]
anchor = 'return Response.json({id:"message-qa",threadId:"thread-qa"});'
assert support.count(anchor)==1
support = support.replace(anchor, '''
      state.mailpit=JSON.parse(execFileSync("python3",["scripts/release/r07-mail/inbox.py"],{
        input:Buffer.from(raw,"base64url"),maxBuffer:8*1024*1024,timeout:25000,encoding:"utf8"
      }));
      return Response.json({id:state.mailpit.id,threadId:"thread-qa"});''')
Path('scripts/isolated-r07-mail.mjs').write_text('import {execFileSync} from "node:child_process";\n'+support+Path('scripts/release/r07-mail/smtp.inc.mjs').read_text())
