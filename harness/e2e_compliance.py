import os, re
from playwright.sync_api import sync_playwright
BASE="http://localhost:4173"
results=[]
def check(name, cond, info=""):
    results.append(bool(cond)); print(("PASS " if cond else "FAIL ")+name+(" — "+str(info) if info else ""))
def go(pg, path):
    pg.evaluate(f"window.history.pushState(null,'','{path}'); window.dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(500)
def ls(pg, e): return pg.evaluate(f"JSON.parse(localStorage['pcms:v1:{e}']||'[]')")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width":1366,"height":900}, accept_downloads=True)
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto(BASE+"/login"); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    pg.click("[data-testid=demo-admin]"); pg.wait_for_timeout(1500)
    perms=ls(pg,"env_permits")
    check("3 EMB permits seeded as real (non-sample) records", len(perms)==3 and not any(x.get("isSample") for x in perms), [x["permitNo"] for x in perms])
    check("GLH campus in settings", any("Golden Lion" in c for c in ls(pg,"app_settings")[0]["campuses"]))
    check("sample policy data seeded", len(ls(pg,"policy_inspections"))==2 and len(ls(pg,"waste_dispositions"))==8 and len(ls(pg,"event_waste_plans"))==1)

    # Upgrade path: simulate data saved by the earlier version
    pg.evaluate("""() => { for (const k of ['env_permits','monitoring_results','policy_inspections','event_waste_plans','waste_dispositions']) localStorage.removeItem('pcms:v1:'+k);
      const s=JSON.parse(localStorage['pcms:v1:app_settings']); s[0].campuses=s[0].campuses.filter(c=>!c.includes('Golden')).concat(['PSU-GLH']); localStorage['pcms:v1:app_settings']=JSON.stringify(s); }""")
    pg.reload(); pg.wait_for_timeout(1800)
    cs=ls(pg,"app_settings")[0]["campuses"]
    check("upgrade: permits + samples added to existing demo data", len(ls(pg,"env_permits"))==3 and len(ls(pg,"policy_inspections"))==2)
    check("upgrade: 'PSU-GLH' renamed to full name", "PSU-GLH" not in cs and any("Golden Lion" in c for c in cs))

    go(pg,"/compliance"); pg.wait_for_timeout(300)
    check("compliance page lists permits", pg.locator("text=DP-R01-24-12363").count()>0 and pg.locator("text=PTO-OL-R01-2024-07094").count()>0)
    wwdp=[x for x in ls(pg,"env_permits") if x["permitNo"]=="DP-R01-24-12363"][0]
    go(pg,f"/compliance/permits/{wwdp['id']}")
    check("permit detail: expiry + effluent standards", pg.locator("text=Dec 10, 2029").count()>0 and pg.locator("text=BOD 30 mg/L").count()>0)
    # SMR schedule
    pg.select_option("select[aria-label='Coverage year']","2027"); pg.get_by_role("button", name="Create SMR records").click(); pg.wait_for_timeout(600)
    smr=[r for r in ls(pg,"compliance_records") if r["title"].endswith("DP-R01-24-12363")]
    check("SMR schedule creates 4 records with due dates", len(smr)==4 and sorted(r["dueDate"] for r in smr)==["2027-04-15","2027-07-15","2027-10-15","2028-01-15"], sorted(r["dueDate"] for r in smr))
    pg.get_by_role("button", name="Create SMR records").click(); pg.wait_for_timeout(400)
    check("SMR schedule not duplicated", len([r for r in ls(pg,"compliance_records") if r["title"].endswith("DP-R01-24-12363")])==4)
    # Exceedance → incident
    n_inc=len(ls(pg,"incident_reports"))
    pg.get_by_role("button", name="Record results").click(); pg.wait_for_timeout(300)
    pg.fill("#mr-sample","2027-06-01"); pg.fill("#mr-results","2027-06-10"); pg.fill("#mr-lab","E2E Lab")
    pg.get_by_label("BOD result").fill("45"); pg.get_by_label("Ammonia result").fill("1")
    check("exceedance flagged live in form", pg.locator("text=exceed the standard").count()>0)
    pg.get_by_role("button", name="Save results").click(); pg.wait_for_timeout(800)
    inc=ls(pg,"incident_reports")
    mr=[r for r in ls(pg,"monitoring_results") if r["laboratory"]=="E2E Lab"]
    check("exceedance opens 24-hour incident report, linked", len(inc)==n_inc+1 and mr and mr[0]["incidentId"]==inc[-1]["id"] and "BOD 45" in inc[-1]["description"], inc[-1]["description"][:90])
    # upload scanned permit
    pg.get_by_role("button", name="Upload").click(); pg.set_input_files("#doc-file", os.path.abspath("../docs/reference/wwdp-permit.pdf")); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Upload").last.click(); pg.wait_for_timeout(700)
    d=[x for x in ls(pg,"documents") if x["linkedId"]==wwdp["id"]]
    check("scanned permit attached with permit category", d and d[0]["category"]=="Wastewater Discharge Permit")

    # Policy inspection
    go(pg,"/compliance?tab=inspections"); pg.reload(); pg.wait_for_timeout(1500)
    pg.get_by_role("button", name="New inspection").click(); pg.wait_for_timeout(300)
    pg.select_option("#pi-campus","Asingan Campus"); pg.fill("#pi-unit","E2E Library")
    pg.get_by_role("button", name="Save inspection").click(); pg.wait_for_timeout(300)
    check("inspection requires every item rated", pg.locator("text=Rate every item").count()>0)
    for r in pg.locator("input[type=radio][aria-label$=': Compliant']").all(): r.check()
    pg.locator("input[aria-label^='No single-use plastic'][aria-label$=': Non-compliant']").check()
    pg.check("#pi-rec"); pg.get_by_role("button", name="Save inspection").click(); pg.wait_for_timeout(300)
    check("findings required + recognition blocked when non-compliant", pg.locator("text=Describe the non-compliance").count()>0 and pg.locator("text=Only units without non-compliant").count()>0)
    pg.uncheck("#pi-rec"); pg.fill("#pi-findings","Styrofoam cups found"); pg.get_by_role("button", name="Save inspection").click(); pg.wait_for_timeout(600)
    ins=[i for i in ls(pg,"policy_inspections") if i["unit"]=="E2E Library"]
    check("inspection saved (16/17 compliant)", ins and list(ins[0]["ratings"].values()).count("Compliant")==16)
    # Event plan workflow
    go(pg,"/compliance?tab=events"); pg.reload(); pg.wait_for_timeout(1500)
    pg.get_by_role("button", name="Approve Campus Sports Fest (sample)").click(); pg.wait_for_timeout(500)
    ev=ls(pg,"event_waste_plans")[0]
    check("event plan approved with reviewer + date", ev["status"]=="Approved" and ev["reviewedBy"]=="Demo Administrator" and ev["reviewedDate"])

    # Disposition
    go(pg,"/wacs?tab=disposition"); pg.reload(); pg.wait_for_timeout(1500)
    sel=pg.locator("select[aria-label='Year']").first; sel.select_option("2026"); pg.wait_for_timeout(300)
    check("disposition tab shows sample entries + diversion share", pg.locator("text=Sold / composted / recycled").count()>0 and pg.locator("tbody tr").count()>=8)
    pg.get_by_role("button", name="Record").click(); pg.wait_for_timeout(300)
    pg.select_option("#rf-campus","Lingayen Campus"); pg.select_option("#rf-category","Special"); pg.select_option("#rf-disposition","Sold to junk shop"); pg.fill("#rf-quantityKg","3")
    pg.get_by_role("button", name=re.compile("Save")).last.click(); pg.wait_for_timeout(300)
    check("special waste cannot be sold to junk shop (Policy II.8)", pg.locator("text=Special/hazardous waste must go").count()>0)
    pg.select_option("#rf-disposition","Stored in Hazardous Waste Facility"); pg.get_by_role("button", name=re.compile("Save")).last.click(); pg.wait_for_timeout(300)
    check("process manual: hazardous waste needs label/code reference", pg.locator("text=Enter the label or code").count()>0)
    pg.fill("#rf-reference","M506 WEEE label"); pg.get_by_role("button", name=re.compile("Save")).last.click(); pg.wait_for_timeout(500)
    check("disposition saved", any(r["quantityKg"]==3 and r["category"]=="Special" for r in ls(pg,"waste_dispositions")))

    check("route summary shows process-manual routes", pg.locator("text=Recorded against the Waste Disposal process").count()>0 and pg.locator("text=/Route D/").count()>0)
    go(pg,"/compliance?tab=process"); pg.reload(); pg.wait_for_timeout(1500)
    check("process flowchart renders all four routes", pg.locator("text=COMPOST THROUGH COMPOSTING FACILITY").count()>0 and pg.locator("text=COORDINATE WITH THE LGU FOR DISPOSAL").count()>0 and pg.locator("text=COORDINATE WITH THE JUNK SHOP OWNERS").count()>0 and pg.locator("text=TURN OVER TO ACCREDITED HAZARDOUS WASTE TRANSPORTER / TSD FACILITY.").count()>0)
    pg.get_by_role("button", name="COORDINATE WITH THE LGU FOR DISPOSAL").click(); pg.wait_for_timeout(200)
    check("selecting a step shows responsible + details", pg.locator("text=Facilitate the transfer of residual").count()>0)
    go(pg,"/documents"); pg.get_by_role("button", name="Upload document").click()
    open("/tmp/e2e/logbook.txt","w").write("logbook page")
    pg.set_input_files("#doc-file","/tmp/e2e/logbook.txt"); pg.select_option("#doc-cat","Utility Personnel Logbook"); pg.get_by_role("button", name="Upload").last.click(); pg.wait_for_timeout(600)
    check("retention 'Keep until' shown for logbook (10 years, shredding)", pg.locator("text=/Keep until .* · Shredding/").count()>0)
    # Reports
    go(pg,"/reports"); pg.wait_for_timeout(400)
    for label in ["Waste disposition","EMB permits","Waste policy compliance"]:
        pg.get_by_role("option", name=re.compile(label)).click(); pg.wait_for_timeout(300)
        with pg.expect_download() as dl: pg.get_by_role("button", name="PDF").click()
        fn=f"/tmp/e2e/{label.replace(' ','_')}.pdf"; dl.value.save_as(fn)
        with pg.expect_download() as dl: pg.get_by_role("button", name="Excel").click()
        dl.value.save_as(fn[:-4]+".xlsx")
        check(f"report '{label}' PDF+Excel", open(fn,"rb").read(4)==b"%PDF" and os.path.getsize(fn[:-4]+".xlsx")>2000)
    # Dashboard reminders
    go(pg,"/"); pg.wait_for_timeout(500)
    check("dashboard shows EMB permits card (3/3 valid)", pg.locator("text=EMB permits valid").count()>0 and pg.locator("text=3/3").count()>0)
    check("dashboard upcoming includes SMR due", pg.locator("text=/SMR due — Q/").count()>0)
    # Viewer cannot create
    pg.get_by_role("button", name="Sign out").click(); pg.wait_for_timeout(400); pg.click("[data-testid=demo-viewer]"); pg.wait_for_timeout(1000)
    go(pg,"/compliance?tab=inspections"); pg.reload(); pg.wait_for_timeout(1300)
    check("viewer: no new inspection / no edit", pg.get_by_role("button", name="New inspection").count()==0 and pg.locator("button[aria-label^='Edit inspection']").count()==0)
    go(pg,f"/compliance/permits/{wwdp['id']}")
    check("viewer: no SMR generation / record results", pg.get_by_role("button", name="Create SMR records").count()==0 and pg.get_by_role("button", name="Record results").count()==0)
    check("no console/page errors", not errs, errs[:5])
    b.close()
print(f"\n{sum(results)}/{len(results)} passed")
