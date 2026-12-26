from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
target=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking"])
 for x,y in [(1370,920),(390,844)]:
  page=b.new_page(viewport={'width':x,'height':y},locale="fr-FR",offline=True)
  page.set_default_timeout(12000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(target.as_uri())
  page.screenshot(path='private/report-'+str(x)+'.png')
  assert page.locator('#reserves details').count()==11
  assert page.locator('a[href*="/actions/runs/"]').count()>60
  assert not errors,errors
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert page.locator("#registre details").count()==117
  page.locator('#all').click()
  assert page.locator("#reserves details[open]").count()==11
  page.locator('#all').click()
  page.locator('#group').select_option('recent')
  assert page.locator('#count').inner_text()=="68 sur 117"
  page.locator('#q').fill('J-098')
  assert page.locator('#count').inner_text()=="1 sur 117"
  page.locator('#reset').click()
  assert page.locator('#count').inner_text()=="117 sur 117"
  if target.name!='preview.html':
   assert page.locator('button.shot').count()==27
   page.locator('button.shot').last.click()
   page.wait_for_function('document.querySelector("dialog img").naturalWidth>=720')
   page.locator('dialog button').click()
   assert not page.locator('dialog').is_visible()
   assert not page.evaluate('Array.from(document.links).some(a=>/runs\\/0$/.test(a.href))')
  assert not errors,errors
  print(x,y,'ok')
  page.close()
 b.close()
