from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width":1366,"height":900})
    pg.goto("http://localhost:4173/login"); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    pg.click("[data-testid=demo-admin]"); pg.wait_for_timeout(1500)
    pid = pg.evaluate("JSON.parse(localStorage['pcms:v1:env_permits']).find(p=>p.permitNo==='DP-R01-24-12363').id")
    for path,name in [(f"/compliance/permits/{pid}","permit"),("/compliance?tab=inspections","insp"),("/compliance?tab=policy","policy")]:
        pg.evaluate(f"window.history.pushState(null,'','{path}'); window.dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(1500)
        pg.screenshot(path=f"/tmp/c_{name}.png", clip={"x":288,"y":0,"width":1078,"height":1300}, full_page=True)
    b.close()
