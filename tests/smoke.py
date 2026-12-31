from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(reduced_motion='reduce',viewport=dict(width=390,height=844),has_touch=True)
 p.set_default_timeout(10000)
 p.goto('http://127.0.0.1:4173/')
 p.wait_for_selector('.ready')
 assert p.locator('#head').count()
 f=p.locator('.file').first
 f.tap();assert 'selected' in f.get_attribute('class')
 p.wait_for_timeout(650);f.focus();p.keyboard.press('Enter');p.wait_for_selector('.detail');p.keyboard.press('Escape');p.wait_for_selector('.ready');print('keyboard OK',flush=True)
 f.tap();f.tap();p.wait_for_selector('.detail');p.go_back();p.wait_for_selector('.ready');print('touch OK',flush=True)
 r=f.bounding_box();p.mouse.move(r['x']+20,r['y']+20);p.mouse.down();p.mouse.move(195,209,steps=4);p.mouse.up();assert f.bounding_box()['x']>130;print('drag OK',flush=True)
 for i in range(6):
  p.locator(".burger").click()
  p.locator('nav a[href="#works"]').click();p.locator('.grid a').nth(i).click();p.wait_for_selector('.detail');assert p.url.endswith('study-'+str(i))
 print('six routes OK')
 for width in [390,1200]:
  p.set_viewport_size(dict(width=width,height=844))
  for j in [0,1,2]:
   p.locator('.tabs button').nth(j).click();p.wait_for_timeout(220);print(width,j,p.locator('.address').text_content(),flush=True)
   assert p.locator(".tabs button").nth(j).get_attribute("aria-pressed")=="true"
  def visit(key):
   if width==390:p.locator('.burger').click()
   p.locator(f'nav a[href="#{key}"]').last.click();p.wait_for_timeout(300)
  visit('about');p.locator('.about button').click();p.wait_for_timeout(300)
  p.eval_on_selector('.about','e=>e.scrollTop=e.querySelector(".row:nth-child(4)").offsetTop-e.clientHeight/2')
  p.wait_for_timeout(350)
  visit('contacts')
  p.locator('.starters button').first.click()
  p.locator('.smiley').click();p.locator('.emojis button').first.click()
  assert 'Rupak' in p.locator('textarea').input_value()
  assert p.locator('.chat button.copy').is_enabled()
  visit('works');p.locator('.grid a').first.click()
