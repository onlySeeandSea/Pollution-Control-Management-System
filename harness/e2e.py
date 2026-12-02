import os, json, re
from playwright.sync_api import sync_playwright, expect
BASE="http://localhost:4173"
REF=os.path.abspath("../docs/reference/WACS -standardized form.xlsx")
results=[]
def check(name, cond, info=""):
    results.append((name, bool(cond), info)); print(("PASS " if cond else "FAIL ")+name+(" — "+str(info) if info else ""))
def go(pg, path):
    pg.evaluate(f"window.history.pushState(null,'','{path}'); window.dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(500)
def ls(pg, e): return pg.evaluate(f"JSON.parse(localStorage['pcms:v1:{e}']||'[]')")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width":1366,"height":900}, accept_downloads=True)
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto(BASE+"/login"); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    pg.click("[data-testid=demo-admin]"); pg.wait_for_timeout(1500)
    check("seed: 10 AOP activities from document", len(ls(pg,"aop_activities"))==10)
    check("seed: 11 KPIs", len(ls(pg,"aop_indicators"))==11)
    check("seed: 40 reference WC values", len([l for l in ls(pg,"waste_generation_logs") if l["source"].startswith("WACS -standardized")])==40)

    # ---- WACS create draft
    go(pg,"/wacs/new")
    pg.fill("#w-title","E2E Study"); pg.select_option("#w-campus","Lingayen Campus"); pg.fill("#w-start","2026-11-02")
    check("day dates auto-fill", pg.input_value("#w-day4")=="2026-11-06", pg.input_value("#w-day4"))
    pg.get_by_role("button", name=re.compile("^2 BIODEGRADABLES")).click(); pg.wait_for_timeout(200)
    pg.get_by_label("FOOD/KITCHEN WASTE, Day 1 (kg)").fill("12.5")
    pg.get_by_label("FOOD/KITCHEN WASTE, Day 2 (kg)").fill("abc")
    pg.get_by_label("GARDEN/PARK WASTE, Day 1 (kg)").fill("3")
    sub = pg.locator("text=/Sub-total [0-9]/").first.inner_text()
    check("live sub-total computes (12.5+3)", "15.5" in sub, sub)
    pg.get_by_role("button", name=re.compile("Save draft")).click(); pg.wait_for_timeout(400)
    check("invalid cell blocks save", "/wacs/new" in pg.url and pg.locator("[data-toast=warning]").count()>0)
    pg.get_by_label("FOOD/KITCHEN WASTE, Day 2 (kg)").fill("10")
    pg.get_by_role("button", name=re.compile("Submit")).click(); pg.wait_for_timeout(400)
    check("submit blocked when days 3-5 empty", "/wacs/new" in pg.url, pg.locator("[data-toast]").last.inner_text()[:80])
    pg.get_by_role("button", name=re.compile("Save draft")).click(); pg.wait_for_timeout(800)
    st=[s for s in ls(pg,"wacs_studies") if s["title"]=="E2E Study"]
    check("draft saved", len(st)==1 and st[0]["status"]=="Draft")
    sid=st[0]["id"]
    check("navigated to study view", sid in pg.url)
    ent=[e for e in ls(pg,"wacs_entries") if e["studyId"]==sid]
    check("entries persisted", len(ent)==2, ent)
    tot=pg.locator("tr:has-text('TOTAL') >> nth=-1").inner_text()
    check("view shows grand total 25.5", "25.5" in tot, tot)
    # edit → fill all days → submit
    go(pg,f"/wacs/{sid}/edit"); pg.get_by_role("button", name=re.compile("^2 BIODEGRADABLES")).click()
    for d in (3,4,5): pg.get_by_label(f"FOOD/KITCHEN WASTE, {'DAY 5' if d==5 else 'Day '+str(d)} (kg)").fill("1")
    pg.get_by_role("button", name=re.compile("Submit")).click(); pg.wait_for_timeout(800)
    st=[s for s in ls(pg,"wacs_studies") if s["id"]==sid][0]
    check("study submitted", st["status"]=="Submitted" and st["submittedAt"])
    # export xlsx
    with pg.expect_download() as dl: pg.get_by_role("button", name=re.compile("Excel \\(WACS form\\)")).click()
    dl.value.save_as("/tmp/e2e/study.xlsx"); check("WACS xlsx downloaded", os.path.getsize("/tmp/e2e/study.xlsx")>3000)
    with pg.expect_download() as dl: pg.get_by_role("button", name="PDF").first.click()
    dl.value.save_as("/tmp/e2e/study.pdf"); check("WACS PDF downloaded", open("/tmp/e2e/study.pdf","rb").read(4)==b"%PDF")
    # import reference workbook through import dialog
    go(pg,"/wacs"); pg.get_by_role("button", name=re.compile("Import Excel")).click()
    pg.set_input_files("#imp-file", REF); pg.fill("#imp-title","Imported reference form"); pg.select_option("#imp-campus","Bayambang Campus"); pg.fill("#imp-start","2025-04-07")
    pg.get_by_role("button", name=re.compile("^Import$")).click(); pg.wait_for_timeout(1000)
    imp=[s for s in ls(pg,"wacs_studies") if s["title"]=="Imported reference form"]
    check("import creates draft from workbook (building from A4)", imp and imp[0]["building"]=="PSU April 7, 2025" and "/edit" in pg.url, imp[0]["building"] if imp else None)
    # delete study
    go(pg,f"/wacs/{imp[0]['id']}"); pg.get_by_role("button", name=re.compile("^Delete$")).click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Delete study").click(); pg.wait_for_timeout(600)
    check("delete with confirmation", not [s for s in ls(pg,"wacs_studies") if s["title"]=="Imported reference form"])

    # ---- AOP accomplishment
    act=[a for a in ls(pg,"aop_activities") if a["seq"]==9][0]
    go(pg,f"/aop/{act['id']}")
    pg.get_by_role("button", name=re.compile("Record accomplishment")).click(); pg.wait_for_timeout(200)
    pg.select_option("#rf-quarter","2"); pg.fill("#rf-actualValue","2"); pg.fill("#rf-implementationDate","2028-05-20"); pg.fill("#rf-accomplishment","Two compost pits constructed")
    pg.get_by_role("button", name="Save").last.click(); pg.wait_for_timeout(600)
    acc=[a for a in ls(pg,"aop_accomplishments") if a["activityId"]==act["id"]]
    check("accomplishment saved", len(acc)==1 and acc[0]["actualValue"]==2)
    check("status auto → Ongoing", [a for a in ls(pg,"aop_activities") if a["id"]==act["id"]][0]["status"]=="Ongoing")
    check("progress 40% (2 of 5)", pg.locator("text=40%").count()>0)
    pg.select_option("#act-status","Completed"); pg.get_by_role("button", name="Save status").click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Mark completed").click(); pg.wait_for_timeout(500)
    check("status change with confirmation", [a for a in ls(pg,"aop_activities") if a["id"]==act["id"]][0]["status"]=="Completed")
    # evidence upload
    open("/tmp/e2e/evidence.pdf","wb").write(b"%PDF-1.4\n% e2e evidence\n")
    pg.get_by_role("button", name="Upload").click(); pg.set_input_files("#doc-file","/tmp/e2e/evidence.pdf"); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Upload").last.click(); pg.wait_for_timeout(700)
    docs=[d for d in ls(pg,"documents") if d["linkedId"]==act["id"]]
    check("evidence uploaded & linked", len(docs)==1 and docs[0]["category"]=="AOP Accomplishment Evidence")
    with pg.expect_download() as dl: pg.get_by_role("button", name=re.compile("^Download evidence")).click()
    dl.value.save_as("/tmp/e2e/ev.pdf"); check("evidence download intact", open("/tmp/e2e/ev.pdf","rb").read()==b"%PDF-1.4\n% e2e evidence\n")

    # ---- Documents: validation, replace, delete
    go(pg,"/documents"); pg.get_by_role("button", name="Upload document").click()
    open("/tmp/e2e/bad.exe","wb").write(b"MZ")
    pg.set_input_files("#doc-file","/tmp/e2e/bad.exe"); pg.wait_for_timeout(200)
    check("file type validation", pg.locator("text=is not allowed").count()>0)
    open("/tmp/e2e/smr.txt","w").write("SMR v1")
    pg.set_input_files("#doc-file","/tmp/e2e/smr.txt"); pg.fill("#doc-title","E2E SMR"); pg.select_option("#doc-cat","Self-Monitoring Report (SMR)")
    pg.get_by_role("button", name="Upload").last.click(); pg.wait_for_timeout(600)
    pg.fill("input[aria-label='Search documents']","E2E SMR"); pg.wait_for_timeout(200)
    check("search finds uploaded doc", pg.locator("tbody tr").count()==1)
    pg.get_by_role("button", name="Replace file of E2E SMR").click()
    open("/tmp/e2e/smr2.txt","w").write("SMR v2 updated")
    pg.set_input_files("#doc-file","/tmp/e2e/smr2.txt"); pg.get_by_role("button", name="Replace file").last.click(); pg.wait_for_timeout(600)
    d=[x for x in ls(pg,"documents") if x["title"]=="E2E SMR"][0]
    check("replace increments version", d["version"]==2 and d["fileName"]=="smr2.txt")
    pg.get_by_role("button", name="Delete E2E SMR").click(); pg.get_by_role("button", name="Delete").last.click(); pg.wait_for_timeout(500)
    check("document deleted", not [x for x in ls(pg,"documents") if x["title"]=="E2E SMR"])

    # ---- PCO
    go(pg,"/pco?tab=officers"); pg.reload(); pg.wait_for_timeout(1200)
    pg.get_by_role("button", name="Add officer").click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name=re.compile("Save")).last.click(); pg.wait_for_timeout(200)
    check("required field validation", pg.locator("text=Full name is required.").count()>0)
    pg.fill("#rf-fullName","E2E Officer"); pg.select_option("#rf-campus","Asingan Campus"); pg.fill("#rf-accreditationDate","2024-01-10")
    pg.get_by_role("button", name=re.compile("Save")).last.click(); pg.wait_for_timeout(200)
    check("cross-field validation (accreditation no.)", pg.locator("text=Enter the accreditation number too.").count()>0)
    pg.fill("#rf-accreditationNo","E2E-001"); pg.get_by_role("button", name=re.compile("Save")).last.click(); pg.wait_for_timeout(500)
    o=[x for x in ls(pg,"pco_officers") if x["fullName"]=="E2E Officer"]
    check("officer created", len(o)==1)
    check("renewal +3 years shown", pg.locator("text=Jan 10, 2027").count()>0)
    go(pg,"/pco?tab=compliance"); pg.reload(); pg.wait_for_timeout(1200)
    n_sub=len([r for r in ls(pg,"compliance_records") if r["status"]=="Submitted"])
    pg.locator("button[aria-label^='Mark ']").first.click(); pg.wait_for_timeout(500)
    check("mark submitted", len([r for r in ls(pg,"compliance_records") if r["status"]=="Submitted"])==n_sub+1)

    # ---- Monthly log
    go(pg,"/wacs/monthly"); pg.wait_for_timeout(400)
    cell=pg.get_by_label("Admin Building, Biodegradable, December (kg)")
    cell.fill("44"); pg.get_by_role("button", name="Save").last.click(); pg.wait_for_timeout(700)
    check("monthly cell saved", any(l["building"]=="Admin Building" and l["month"]==12 and l["amountKg"]==44 for l in ls(pg,"waste_generation_logs")))
    with pg.expect_download() as dl: pg.get_by_role("button", name="Export").click()
    dl.value.save_as("/tmp/e2e/monthly.xlsx"); check("monthly xlsx export", os.path.getsize("/tmp/e2e/monthly.xlsx")>2000)

    # ---- Reports
    go(pg,"/reports"); pg.wait_for_timeout(400)
    for label in ["AOP accomplishment","PCO compliance report","Document register","Monthly waste generation"]:
        pg.get_by_role("option", name=re.compile(label)).click(); pg.wait_for_timeout(300)
        with pg.expect_download() as dl: pg.get_by_role("button", name="PDF").click()
        fn="/tmp/e2e/"+label.replace(" ","_")+".pdf"; dl.value.save_as(fn)
        with pg.expect_download() as dl: pg.get_by_role("button", name="Excel").click()
        fx=fn[:-4]+".xlsx"; dl.value.save_as(fx)
        check(f"report '{label}' PDF+Excel", open(fn,"rb").read(4)==b"%PDF" and os.path.getsize(fx)>2000)

    # ---- Persistence
    pg.reload(); pg.wait_for_timeout(1500)
    check("data persists after reload", any(s["title"]=="E2E Study" for s in ls(pg,"wacs_studies")) and pg.locator("text=Reports and Analytics").count()>0)
    # ---- Dashboard reflects
    go(pg,"/"); pg.wait_for_timeout(500)
    check("dashboard: Completed count = 1", pg.locator("text=COMPLETED").count()+pg.locator("text=Completed").count()>0 and "1" in pg.locator("p:has-text('Completed') + p").first.inner_text())
    check("audit log populated", len(ls(pg,"audit_logs"))>10, len(ls(pg,"audit_logs")))

    # ---- Viewer role
    pg.get_by_role("button", name="Sign out").click(); pg.wait_for_timeout(500)
    pg.click("[data-testid=demo-viewer]"); pg.wait_for_timeout(1000)
    go(pg,"/wacs"); 
    check("viewer: no New study", pg.locator("text=New study").count()==0)
    go(pg,"/documents"); check("viewer: no upload/delete", pg.get_by_role("button", name="Upload document").count()==0 and pg.locator("button[aria-label^='Delete']").count()==0)
    go(pg,"/wacs/new"); check("viewer: create page blocked", pg.locator("text=You do not have permission").count()>0)
    # personnel cannot delete
    pg.get_by_role("button", name="Sign out").click(); pg.wait_for_timeout(400); pg.click("[data-testid=demo-personnel]"); pg.wait_for_timeout(900)
    go(pg,"/wacs"); check("personnel: can create, cannot delete", pg.locator("text=New study").count()>0 and pg.locator("button[aria-label^='Delete']").count()==0)

    # ---- Mobile
    pg.set_viewport_size({"width":390,"height":844}); go(pg,"/"); pg.wait_for_timeout(500)
    pg.screenshot(path="/tmp/e2e/mobile_dash.png")
    pg.get_by_role("button", name="Open menu").click(); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/e2e/mobile_menu.png")
    pg.get_by_role("link", name="WACS Management").last.click(); pg.wait_for_timeout(500)
    check("mobile nav works", "/wacs" in pg.url)
    sw = pg.evaluate("document.documentElement.scrollWidth")
    check("no horizontal page overflow on mobile", sw <= 392, sw)
    pg.screenshot(path="/tmp/e2e/mobile_wacs.png", full_page=True)
    check("no console/page errors", not errs, errs[:5])
    b.close()
print(f"\n{sum(r[1] for r in results)}/{len(results)} passed")
