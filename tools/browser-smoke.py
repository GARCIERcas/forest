"""Optional desktop and touch gameplay smoke test (requires Python Playwright).
Run: python tools/browser-smoke.py index.html [capture-directory]
Set FOREST_CHROME to use an existing test browser instead of Playwright Chromium.
"""
import os
import pathlib
import sys
from playwright.sync_api import sync_playwright
path=pathlib.Path(sys.argv[1]).resolve().as_uri()
chrome=os.environ.get('FOREST_CHROME')
qa=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else None
if qa: qa.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mobile in (False,True):
  pg=b.new_page(viewport=({'width':390,'height':650} if mobile else {'width':800,'height':520}),device_scale_factor=1,offline=True,is_mobile=mobile,has_touch=mobile)
  errors,requests=[],[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
  pg.on('request',lambda req: requests.append(req.url) if req.url.startswith(('http://','https://')) else None)
  pg.goto(path,wait_until='load',timeout=90000)
  pg.wait_for_function("() => !document.querySelector('#start').disabled",timeout=90000)
  assert pg.get_by_role('button',name='Отражения · вкл').count()==1
  pg.click('#ray')
  assert pg.locator('#ray').get_attribute('aria-pressed')=='false'
  pg.click('#start')
  assert pg.locator('#cover').is_hidden()
  if mobile:
   assert pg.locator('[data-key=ArrowUp]').is_visible()
   page_gas=pg.locator('[data-key=ArrowUp]')
   pos=page_gas.bounding_box();x,y=pos['x']+pos['width']/2,pos['y']+pos['height']/2
   cdp=pg.context.new_cdp_session(pg)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   pg.wait_for_function("() => +document.querySelector('#speed').textContent >= 7", timeout=25000)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   pg.click('#pause')
  else:
   pg.keyboard.down('ArrowUp')
   pg.wait_for_function("() => +document.querySelector('#speed').textContent >= 7", timeout=25000)
   pg.keyboard.up('ArrowUp')
   pg.keyboard.press('Escape')
  assert pg.locator('#cover').is_visible()
  assert pg.locator('#restart').is_visible()
  pg.click('#ray')
  assert pg.locator('#ray').get_attribute('aria-pressed')=='true'
  pg.click('#restart')
  assert pg.locator('#cover').is_hidden()
  assert pg.locator('#dist').text_content()=='0.00'
  assert not errors,errors
  assert not requests,requests
  if mobile and qa:
   pg.screenshot(path=str(qa/'mobile.png'),timeout=30000)
  pg.close()
  print(('touch' if mobile else 'desktop')+': offline load, shader compile, start, acceleration, pause, SSR toggle and restart PASS',flush=True)
 b.close()
