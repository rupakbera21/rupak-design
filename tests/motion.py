"""Run against a local preview, or pass the production URL as argument one."""
import sys
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1200, "height": 800})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.wait_for_selector(".ready")
    expect(page.locator("#head")).to_be_visible()
    icon = page.locator(".file").first
    icon.hover()
    expect(icon.locator(".peek")).to_have_css("opacity", "1")
    icon.click()
    page.keyboard.press("Space")
    expect(icon.locator(".peek")).to_have_css("opacity", "0")
    page.mouse.move(600, 430)
    page.mouse.down()
    page.mouse.move(645, 465, steps=4)
    page.mouse.up()
    expect(page.locator(".pixel-layer,.shard")).to_have_count(0)
    page.locator('nav a[href="#about"]').click()
    page.locator(".about button").click()
    page.wait_for_function("document.querySelector('.about').scrollTop > 350")
    page.locator('nav a[href="#works"]').click()
    cover = page.locator(".cover").first
    cover.hover()
    expect(cover.locator(".art")).to_have_css("transform", "matrix(1.04, 0, 0, 1.04, 0, 0)")
    cover.click()
    page.locator(".tabs button").nth(1).click()
    expect(page.locator(".address")).to_contain_text("Interface")
    page.keyboard.press("Escape")
    expect(page.locator(".works")).to_be_visible()
    assert not errors, errors
    browser.close()
