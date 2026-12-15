from datetime import timedelta, timezone
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit

pdfmetrics.registerFont(TTFont("UI", "C:/Windows/Fonts/arial.ttf"))
pdfmetrics.registerFont(TTFont("Bold", "C:/Windows/Fonts/arialbd.ttf"))
labels = {
    "en": ["Repair estimate","Customer","Vehicle","Issued","Valid until","Proposed work","Total","Decision","Pending","Approved","Rejected","Replaced","Expired","Repair case"],
    "ru": ["Смета ремонта","Клиент","Автомобиль","Выдана","Действует до","Работы","Итого","Решение","На рассмотрении","Одобрено","Отклонено","Заменено","Истекло","Заявка"],
    "kk": ["Жөндеу сметасы","Клиент","Көлік","Берілген күні","Жарамдылық мерзімі","Жұмыс сипаттамасы","Барлығы","Шешім","Күтуде","Мақұлданды","Қабылданбады","Ауыстырылды","Мерзімі өтті","Өтінім"]
}


def stamp(date):
    return date.astimezone(timezone(timedelta(hours=5))).strftime("%d.%m.%Y  %H:%M")


def render_pdf(q, lang):
    out = BytesIO()
    c = Canvas(out, pagesize=(595,842))
    t = labels[lang]
    c.setTitle(f"DrivePro QT-{q['id']}")
    c.setFillColorRGB(.07,.08,.1)
    c.rect(0,730,595,112,fill=1,stroke=0)
    c.setFillColorRGB(1,1,1)
    c.setFont("Bold",25)
    c.drawString(42,781,"DrivePro")
    c.setFont("UI",14)
    c.drawRightString(550,783,f"{t[0]}   /   QT-{q['id']}")
    c.setFillColorRGB(.1,.12,.15)
    y = 685
    for caption,value in [(t[13],f"DP-{q['repair']:04d}"),(t[1],q["name"]),(t[2],q["vehicle"]),
                          (t[3],stamp(q["issued"])),(t[4],stamp(q["expiry"]))]:
        c.setFont("UI",12)
        c.drawString(42,y,caption)
        c.setFont("Bold", min(12, 3950 / max(1,pdfmetrics.stringWidth(value,"Bold",12))))
        c.drawRightString(550,y,value)
        y -= 33
    c.line(42,y,550,y)
    c.setFont("Bold",15)
    c.drawString(42,y-37,t[5])
    y -= 68
    c.setFont("UI",12)
    for line in simpleSplit(" ".join(q["description"].split()),"UI",12,500):
        while line:
            size = len(line)
            while pdfmetrics.stringWidth(line[:size],"UI",12)>505:
                size -= 1
            c.drawString(42,y,line[:size])
            line = line[size:]
            y -= 18
    c.line(42,252,550,252)
    c.setFont("Bold",20)
    c.drawString(42,210,t[6])
    c.drawRightString(550,210,f"{q['cost']:,} KZT")
    c.setFont("UI",13)
    c.drawString(42,151,t[7])
    status = "expired" if q["expired"] else q["result"]
    decision = t[8+["pending","approved","rejected","replaced","expired"].index(status)]
    if q["decided"]:
        decision += "   /   "+stamp(q["decided"])
    c.drawRightString(550,151,decision)
    c.setFont("UI",10)
    c.drawString(42,55,"DrivePro Auto Service    /    UTC+05:00")
    c.save()
    return out.getvalue()
