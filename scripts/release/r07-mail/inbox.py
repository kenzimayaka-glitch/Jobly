"""No credentials. Deliver exclusively to the internal disposable Mailpit container."""
import base64, email, email.policy, ipaddress, json, os, smtplib, sys, time, urllib.request
from email.utils import parseaddr
from urllib.parse import quote
host=os.environ['MAILBOX_IP']
assert os.environ['GITHUB_ACTIONS']=='true' and os.environ['RUNNER_ENVIRONMENT']=='github-hosted'
assert ipaddress.ip_address(host).is_private and ipaddress.ip_address(host).version==4
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def read(path):
    with opener.open('http://'+host+':8025/api/v1/'+path,timeout=5) as r:
        assert r.status==200
        return r.read()
def listing():
    return json.loads(read('messages'))
assert listing()['total']==0
def parse(raw):
    return email.message_from_bytes(raw,policy=email.policy.SMTPUTF8)
def address(message,field):
    assert len(message.get_all(field))==1
    return parseaddr(str(message[field]))[1]
raw=sys.stdin.buffer.read()
message=parse(raw)
sender='candidate@example.invalid'
receiver='hiring@example.invalid'
assert address(message,'To')==receiver and address(message,'From')==sender
assert address(message,'Bcc')==sender
parts=[p for p in message.walk() if p.get_content_type()=='application/pdf']
assert len(parts)==1
expected=parts[0].get_payload(decode=True)
assert expected.startswith(b'%PDF-')
# Simulate the provider's separate delivery to the recruiter. The raw submission above
# must contain the correct blind-copy recipient. Mailpit would rebuild a Bcc header
# for the control panel if we put both recipients in the same SMTP envelope.
wire=b'\r\n'.join(line for line in raw.split(b'\r\n') if not line.lower().startswith(b'bcc:'))
assert parse(wire).get('Bcc') is None
with smtplib.SMTP(host,1025,timeout=6) as smtp:
    assert smtp.sendmail(sender,[receiver],wire)=={}
for _ in range(40):
    snapshot=listing()
    if snapshot['total']:break
    time.sleep(.1)
assert snapshot['total']==1
uid=snapshot['messages'][0]['ID']
delivered=parse(read('message/'+quote(uid,safe='')+'/raw'))
assert address(delivered,'To')==receiver and address(delivered,'From')==sender
assert delivered.get('Bcc') is None
assert 'Software Engineer' in str(delivered['Subject'])
assert not any(p.defects for p in delivered.walk())
assert 'Synthetic cover letter' in delivered.get_body(preferencelist=('plain',)).get_content()
docs=[p for p in delivered.iter_attachments() if p.get_content_type()=='application/pdf']
assert len(docs)==1 and docs[0].get_filename().lower().endswith('.pdf')
pdf=docs[0].get_payload(decode=True)
assert pdf==expected
print(json.dumps(dict(id=uid,filename=docs[0].get_filename(),subject=str(delivered['Subject']),
                      sender=address(delivered,'From'),pdf=base64.b64encode(pdf).decode())))
