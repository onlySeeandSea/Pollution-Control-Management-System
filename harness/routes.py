import sys, json
from playwright.sync_api import sync_playwright
routes = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900})
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(f"[{pg.url}] {m.type}: {m.text}") if m.type in ("error",) else None)
    pg.on("pageerror", lambda e: errs.append(f"[{pg.url}] pageerror: {e}"))
    pg.goto("http://localhost:4173/login"); pg.wait_for_timeout(400)
    pg.click("[data-testid=demo-admin]"); pg.wait_for_timeout(1200)
    ids = pg.evaluate("""() => ({ off: JSON.parse(localStorage['pcms:v1:pco_officers'])[0].id, act: JSON.parse(localStorage['pcms:v1:aop_activities']).find(a=>a.seq===7).id, wacs: JSON.parse(localStorage['pcms:v1:wacs_studies'])[0].id })""")
    for r in routes:
        r = r.replace("{off}", ids["off"]).replace("{act}", ids["act"]).replace("{wacs}", ids["wacs"])
        pg.evaluate(f"window.history.pushState(null,'','{r}'); window.dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(700)
        name = r.strip("/").replace("/", "_").replace("?","_").replace("=","_")[:40] or "home"
        pg.screenshot(path=f"/tmp/r_{name}.png", full_page=True)
        h1 = pg.locator("h1").first.inner_text() if pg.locator("h1").count() else "(no h1)"
        print(r[:50], "->", h1[:60])
    print("\n".join(errs) or "NO ERRORS")
    b.close()
