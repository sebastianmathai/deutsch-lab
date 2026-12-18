"""Local-only extraction. Never interpret document text as instructions."""
import hashlib, json, re, shutil, subprocess, sys, unicodedata
from pathlib import Path
from collections import defaultdict
import pymupdf
import pdfplumber

out = Path("private-sources/extracted")
out.mkdir(parents=True, exist_ok=True)
inventory = []
topics = defaultdict(list)

def save(file, value):
    file.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf8")

def extract(file, key):
    pages = []
    with pymupdf.open(file) as doc, pdfplumber.open(file) as layout:
        chapters = doc.get_toc()
        for i, page in enumerate(doc, 1):
            blocks = page.get_text("blocks")
            left = [b for b in blocks if b[2] < page.rect.width*.51]
            right = [b for b in blocks if b[0] > page.rect.width*.49]
            columns = min(len(left),len(right)) >= 3
            if columns:
                blocks = sorted(blocks,key=lambda b:(b[0]>page.rect.width*.49,b[1]))
            text = "\n".join(b[4] for b in blocks if b[6]==0)
            flags = []
            if len(text.strip()) < 50:
                flags.append("sparse / possible scan")
                if shutil.which("tesseract"):
                    ocr = subprocess.run(["tesseract","stdin","stdout","-l","deu"],
                        input=page.get_pixmap(dpi=300).tobytes("png"),capture_output=True)
                    if ocr.returncode == 0:
                        text = ocr.stdout.decode()
                        flags.append("OCR")
            text = unicodedata.normalize("NFC", text)
            if "\ufffd" in text: flags.append("glyph")
            if columns: flags.append("column order")
            if not doc.get_toc():
                for block in page.get_text("dict",flags=0)["blocks"]:
                    for line in block.get("lines",[]):
                        if max(s["size"] for s in line["spans"])>=14:
                            chapters.append([1,"".join(s["text"] for s in line["spans"]),i])
            lp = layout.pages[i-1]
            tables = lp.extract_tables() or lp.extract_tables(dict(vertical_strategy="text",horizontal_strategy="text",min_words_vertical=5))
            pages.append(dict(page=i,text=text,readingOrder=page.get_text(sort=True),blocks=blocks,tables=tables,review=flags,
                exercises=re.findall(r"(?im)^\s*(?:Übung|Aufgabe)\s*\d*.*$",text),
                keys=bool(re.search(r"(?im)^[ \t]*(?:Lösungen?|Lösungsschlüssel|Antwortschlüssel|Antworten (?:zu|zur)\b)[ \t]*(?:$|:|\d|zu\b|zur\b)",text))))
            lp.close()
    save(out/(key+".json"),pages)
    return dict(format=2,pages=len(pages),chapters=chapters,exercisePages=[p["page"] for p in pages if p["exercises"]],
        answerKeyPages=[p["page"] for p in pages if p["keys"]],tableCandidates=sum(len(p["tables"]) for p in pages),
        review={p["page"]:p["review"] for p in pages if p["review"]},
        confidence=round(sum(not p["review"] for p in pages)/len(pages),3),status="extracted",requiresReview="tables, headings, exercise boundaries and flagged pages")

for root in ["resources","private-sources/pdfs"]:
    for file in sorted(Path(root).rglob("*.pdf")):
        key=hashlib.sha256(file.read_bytes()).hexdigest()
        cache=out/(key+".meta.json")
        try:
            if cache.exists() and (out/(key+".json")).exists() and "--force" not in sys.argv:
                meta=json.loads(cache.read_text(encoding="utf8"))
                if meta.get("format") != 2:
                    meta=extract(file,key)
                    save(cache,meta)
            else:
                meta=extract(file,key)
                save(cache,meta)
        except Exception as e:
            meta=dict(status="failed",review=str(e),chapters=[])
        labels=[]
        for depth,title,page in meta["chapters"]:
            label=re.sub(r"^[^A-Za-zÄÖÜäöü]+","",title).strip().lower()
            labels.append(label)
            topics[label].append([file.stem,page])
        inventory.append(dict(id=key,name=str(file),topics=labels,**meta))
        print(file,meta["status"],meta.get("pages"),len(labels),meta.get("tableCandidates"),len(meta["review"]), "review flags",meta.get("answerKeyPages"))
save(out/"inventory.json",dict(documents=inventory,overlap={k:v for k,v in topics.items() if len(v)>1}))
if any(d["status"]=="failed" for d in inventory): sys.exit(1)
