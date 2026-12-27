"""One bounded stdin request. No document paths, network calls or diagnostics."""
import base64, io, json, logging, os, sys, warnings
logging.disable(logging.CRITICAL)
warnings.filterwarnings("ignore")
if os.name == "posix":
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (384*1024**2,)*2)
    resource.setrlimit(resource.RLIMIT_CPU, (5, 6))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
from pypdf import PdfReader
from pypdf.generic import IndirectObject

def read(job):
    data = base64.b64decode(job.pop("bytes"), validate=True)
    if len(data)>2*1024**2 or not data.startswith(b"%PDF-") or not data.rstrip().endswith(b"%%EOF"):
        return {"error":"invalid"}
    pdf=PdfReader(io.BytesIO(data), strict=True)
    secret=job.pop("password",None)
    if pdf.is_encrypted:
        if not secret:
            return {"error":"password-required"}
        if not pdf.decrypt(secret):
            return {"error":"incorrect-password"}
    del secret
    if len(pdf.pages)>32 or not pdf.pages:
        return {"error":"pages"}
    seen=set()
    def inspect(obj, depth=0):
        if depth>60 or len(seen)>6000:
            raise ValueError()
        if isinstance(obj,IndirectObject):
            key=(obj.idnum,obj.generation)
            if key in seen:
                return
            seen.add(key)
            obj=obj.get_object()
        if isinstance(obj,dict):
            if set(obj).intersection({"/OpenAction","/AA","/A","/JS","/JavaScript","/EmbeddedFiles","/EF","/URI","/Launch","/AcroForm","/XFA","/RichMedia","/Annots","/Filespec","/F","/FFilter","/GoToR"}):
                raise ValueError()
            if obj.get("/Filter") is not None and obj.get("/Subtype") != "/Image":
                raise ValueError() # FC1 supports uncompressed streams only
            for v in obj.values():
                inspect(v,depth+1)
        elif isinstance(obj,list):
            for v in obj:
                inspect(v,depth+1)
    inspect(pdf.trailer["/Root"])
    blocks=[]
    total=0
    empty=[]
    for i,page in enumerate(pdf.pages,1):
        count=len(blocks)
        def visitor(text,cm,tm,font,size):
            nonlocal total
            text=text.strip()
            if not text:
                return
            total+=len(text)
            if total>64000 or len(blocks)>2000 or len(text)>512:
                raise ValueError()
            x,y=tm[4:6]
            blocks.append(dict(page=i,x=round(x*cm[0]+y*cm[2]+cm[4],1),y=round(x*cm[1]+y*cm[3]+cm[5],1),text=text,method="pdf-text",warnings=[]))
        page.extract_text(visitor_text=visitor)
        if len(blocks)==count:
            empty.append(i)
    if not blocks:
        return {"error":"scan"}
    return {"blocks":blocks,"empty":empty,"pages":len(pdf.pages)}

if __name__=="__main__":
    try:
        print(json.dumps(read(json.loads(sys.stdin.buffer.read(3000000))),allow_nan=False))
    except Exception:
        print('{"error":"invalid"}')
