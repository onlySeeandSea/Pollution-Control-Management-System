"""
Re-run the reference-document extraction used to build src/lib/reference/*.

Usage:  python scripts/extract_reference.py
Needs:  pip install python-docx openpyxl

Prints the JD text, the AOP table (merged cells collapsed), and every
populated cell, merged range, data validation and defined name of the
WACS workbook, so the seeded constants can be re-checked against the
source files in docs/reference/.
"""
from pathlib import Path

import docx
import openpyxl

REF = Path(__file__).resolve().parent.parent / "docs" / "reference"


def dump_docx(path: Path) -> None:
    print(f"\n===== {path.name} =====")
    d = docx.Document(str(path))
    for section in d.sections[:1]:
        for t in section.header.tables:
            for row in t.rows:
                print("HEADER:", [c.text.strip() for c in row.cells])
    for p in d.paragraphs:
        if p.text.strip():
            print("P:", p.text.strip())
    for i, t in enumerate(d.tables):
        print(f"-- table {i}: {len(t.rows)} rows")
        for row in t.rows:
            cells, prev = [], None
            for c in row.cells:
                if c._tc is prev:
                    continue
                prev = c._tc
                cells.append(c.text.strip().replace("\n", " / "))
            print(" | ".join(cells))


def dump_xlsx(path: Path) -> None:
    print(f"\n===== {path.name} =====")
    wb = openpyxl.load_workbook(str(path))
    for ws in wb.worksheets:
        print(f"-- sheet {ws.title!r} {ws.dimensions}")
        print("merged:", sorted(str(m) for m in ws.merged_cells.ranges))
        print("validations:", [(dv.type, dv.formula1, str(dv.sqref)) for dv in ws.data_validations.dataValidation])
        for row in ws.iter_rows():
            for c in row:
                if c.value is not None:
                    print(f"{c.coordinate}: {c.value!r}")
    print("defined names:", {n: wb.defined_names[n].attr_text for n in wb.defined_names})


if __name__ == "__main__":
    dump_docx(REF / "JD-PSU -Pollution-Control OfficerFinal.docx")
    dump_docx(REF / "AOP for WMPC 2028.docx")
    dump_xlsx(REF / "WACS -standardized form.xlsx")
