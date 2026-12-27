"""Generate only fictional samples and offline demo material."""
from pathlib import Path
import io, json, base64, hashlib, sys
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from PIL import Image, ImageDraw
from reportlab.lib.utils import ImageReader
import pypdfium2 as pdfium
from pypdf import PdfReader,PdfWriter
root=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(root/"workers"))
from extract import read
banner=["FINCREDS SYNTHETIC TEST DOCUMENT","NOT AN OFFICIAL CREDIT BUREAU REPORT"]
brands=[("TransUnion CIBIL","TC"),("Experian India","EX"),("Equifax India","EQ"),("CRIF High Mark","HM"),("Generic","GN")]
def make(i,mode="normal"):
    name,code=brands[i]
    b=io.BytesIO()
    c=canvas.Canvas(b,pagesize=A4,invariant=1,pageCompression=0)
    def header(n):
        c.setFillColor(colors.HexColor("#103e40"))
        c.rect(0,740,596,102,fill=1,stroke=0)
        c.setFillColor(colors.white)
        c.setFont("Helvetica-Bold",16)
        c.drawString(36,800,banner[0])
        c.setFont("Helvetica",11)
        c.drawString(36,776,banner[1])
        c.setFillColor(colors.HexColor("#164846"))
        c.drawString(36,26,"FinCreds | Fictional data only")
        c.drawRightString(550,26,"Page "+str(n))
    def write(rows):
        for j,line in enumerate(rows):
            y=708-j*19
            if isinstance(line,tuple):
                c.setFont("Helvetica",10)
                c.drawString(38,y,line[0])
                c.drawString(260,y,line[1])
            else:
                c.setFont("Helvetica-Bold",12)
                c.drawString(38,y,line)
    if mode!="scan":
        header(1)
    if mode=="scan":
        img=Image.new("RGB",(820,180),"white")
        for k,line in enumerate(banner):
            ImageDraw.Draw(img).text((10,20+40*k),line,fill="black")
        c.drawImage(ImageReader(img),35,500,width=500,height=110)
    elif mode=="unsupported":
        write(["Unrecognized document"])
    else:
        rows=[name+" | Credit summary","FC1 / "+code+" / Portfolio","Report",("Report date","28 Feb 2024"),("Accounts","2"),("Enquiries","1"),("Total balance","1,25,000.50")]
        if mode!="missing score":
            rows.extend([("Score","735"),("Minimum score","300"),("Maximum score","900")])
        rows.extend(["Account A",("Lender","Example Finance"),("Reference","****1234"),("Type","credit-card"),("Facility","revolving"),("Owner","individual"),("Status","closed" if mode=="conflict" else "active"),("Opened","2021-01-31"),("Limit","INR 100000"),("Balance","Rs. 45,000.50"),("Overdue","0"),("Minimum due","2500")])
        if mode!="missing rate":
            rows.append(("Rate","36"))
        rows.extend([("Rate type","fixed"),("Next due","2024-03-12"),("Reported","28/02/2024"),"Payment grid A",("Jan 2024","000"),("Dec 2023","030"),("Oct 2023","XU")])
        write(rows)
        c.showPage()
        header(2)
        dup=mode=="similar"
        write(["Account A continued",("Days past due","0"),"Account B",("Lender","Example Finance" if dup else "Sample Loans"),("Reference","****1234" if dup else "****5678"),("Type","personal-loan"),("Facility","installment"),("Owner","individual"),("Status","active"),("Opened","2022-04-20"),("Sanctioned","1,50,000"),("Balance","80000"),("Overdue","0"),("EMI","4000"),("Rate","12"),("Rate type","fixed"),("Tenure","24"),"Enquiry",("Lender","Test Credit"),("Enquiry date","2024-01-15"),("Requested","125000.50"),("Purpose","personal loan"),("Enquiry type","unknown")])
    c.save()
    return b.getvalue()
if __name__=="__main__":
    target=Path(__file__).parent
    samples=[]
    for i,title in enumerate([x[0] for x in brands]+["missing score","missing rate","similar","conflict","unsupported","scan"]):
        raw=make(i if i<5 else 0,"normal" if i<5 else title)
        encoded=base64.b64encode(raw).decode()
        output=read(dict(bytes=encoded))
        samples.append(dict(title=title,bytes=encoded,sha=hashlib.sha256(raw).hexdigest(),output=output))
        print(title,len(raw),len(output.get("blocks",[])))
        if i==0:
            pdf=pdfium.PdfDocument(raw)
            for n in range(2):
                pdf[n].render(scale=.78).to_pil().save(target/("preview5-"+str(n)+".png"))
    (target/"samples.json").write_text(json.dumps(samples,separators=(",",":")),encoding="utf8")

    if "--locked" in sys.argv:
        import getpass
        secret=getpass.getpass("Temporary synthetic training password: ")
        if not secret or len(secret.encode())>128:
            raise ValueError("Use 1 to 128 bytes")
        writer=PdfWriter(clone_from=PdfReader(io.BytesIO(make(0))))
        writer.encrypt(secret)
        del secret
        out=io.BytesIO()
        writer.write(out)
        (target/"locked.pdf").write_bytes(out.getvalue())
        (target/"locked.json").write_text(json.dumps({"sha":hashlib.sha256(out.getvalue()).hexdigest()}))
