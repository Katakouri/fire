#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generates two executive 14-slide widescreen (16:9) PowerPoint (.pptx) presentations
with embedded high-resolution platform screenshots:
  1. presentations/Fire_Rescue_Command_Center_V5_Proposal_EN.pptx (English LTR)
  2. presentations/Fire_Rescue_Command_Center_V5_Proposal_AR.pptx (Arabic RTL)
Plus two standalone interactive HTML slide decks (with keyboard navigation, slide jump menu,
fullscreen presentation mode, and 1-click PDF print) for instant browser/PDF preview.
Zero external Python packages required (uses standard library zipfile + xml).
"""

import os
import zipfile
import base64
from xml.sax.saxutils import escape

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SHOT_DIR = os.path.join(BASE_DIR, "screenshots")

# Widescreen 16:9 dimensions in EMUs (1 inch = 914400 EMUs; 13.333" x 7.5")
SLIDE_W = 12192000
SLIDE_H = 6858000

def emu(inches):
    return int(round(inches * 914400))

def xml_esc(s):
    return escape(str(s or ""), {'"': "&quot;", "'": "&apos;"})

def make_rect_shape(sid, name, x, y, w, h, fill_hex, line_hex=None, line_w=12700, radius=None):
    prst = "roundRect" if radius else "rect"
    av = f'<a:avLst><a:gd name="adj" fmla="val {radius}"/></a:avLst>' if radius else "<a:avLst/>"
    ln_xml = (
        f'<a:ln w="{line_w}"><a:solidFill><a:srgbClr val="{line_hex}"/></a:solidFill></a:ln>'
        if line_hex else '<a:ln><a:noFill/></a:ln>'
    )
    fill_xml = (
        f'<a:solidFill><a:srgbClr val="{fill_hex}"/></a:solidFill>'
        if fill_hex else '<a:noFill/>'
    )
    return f"""
    <p:sp>
      <p:nvSpPr>
        <p:cNvPr id="{sid}" name="{xml_esc(name)}"/>
        <p:cNvSpPr/>
        <p:nvPr/>
      </p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm>
        <a:prstGeom prst="{prst}">{av}</a:prstGeom>
        {fill_xml}
        {ln_xml}
      </p:spPr>
      <p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>
    </p:sp>"""

def make_textbox(sid, name, x, y, w, h, paragraphs, rtl=False, valign="t", fill_hex=None, line_hex=None, radius=None, pad_in=0.14):
    prst = "roundRect" if radius else "rect"
    av = f'<a:avLst><a:gd name="adj" fmla="val {radius}"/></a:avLst>' if radius else "<a:avLst/>"
    fill_xml = f'<a:solidFill><a:srgbClr val="{fill_hex}"/></a:solidFill>' if fill_hex else '<a:noFill/>'
    ln_xml = f'<a:ln w="12700"><a:solidFill><a:srgbClr val="{line_hex}"/></a:solidFill></a:ln>' if line_hex else '<a:ln><a:noFill/></a:ln>'
    pad = emu(pad_in)
    p_xml_list = []
    for p in paragraphs:
        txt = p.get("text", "")
        sz = int(p.get("size", 14) * 100)
        b_attr = ' b="1"' if p.get("bold") else ' b="0"'
        col = p.get("color", "ECF2F9")
        algn = p.get("align", "r" if rtl else "l")
        rtl_attr = ' rtl="1"' if rtl else ' rtl="0"'
        spc_after = int(p.get("space_after", 6) * 100)
        bullet_prefix = "•  " if p.get("bullet") else ""
        full_txt = xml_esc(bullet_prefix + txt)
        p_xml_list.append(f"""
        <a:p>
          <a:pPr algn="{algn}"{rtl_attr}>
            <a:lnSpc><a:spcPct val="116000"/></a:lnSpc>
            <a:spcAft><a:spcPts val="{spc_after}"/></a:spcAft>
          </a:pPr>
          <a:r>
            <a:rPr lang="{'ar-SA' if rtl else 'en-US'}" sz="{sz}"{b_attr} dirty="0">
              <a:solidFill><a:srgbClr val="{col}"/></a:solidFill>
              <a:latin typeface="Segoe UI"/>
              <a:cs typeface="Segoe UI"/>
            </a:rPr>
            <a:t>{full_txt}</a:t>
          </a:r>
        </a:p>""")

    return f"""
    <p:sp>
      <p:nvSpPr>
        <p:cNvPr id="{sid}" name="{xml_esc(name)}"/>
        <p:cNvSpPr txBox="1"/>
        <p:nvPr/>
      </p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm>
        <a:prstGeom prst="{prst}">{av}</a:prstGeom>
        {fill_xml}
        {ln_xml}
      </p:spPr>
      <p:txBody>
        <a:bodyPr wrap="square" lIns="{pad}" tIns="{pad}" rIns="{pad}" bIns="{pad}" anchor="{valign}"/>
        <a:lstStyle/>
        {''.join(p_xml_list)}
      </p:txBody>
    </p:sp>"""

def make_picture(sid, name, r_id, x, y, w, h, line_hex="3898EC"):
    return f"""
    <p:pic>
      <p:nvPicPr>
        <p:cNvPr id="{sid}" name="{xml_esc(name)}"/>
        <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
        <p:nvPr/>
      </p:nvPicPr>
      <p:blipFill>
        <a:blip r:embed="{r_id}"/>
        <a:stretch><a:fillRect/></a:stretch>
      </p:blipFill>
      <p:spPr>
        <a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        <a:ln w="19050"><a:solidFill><a:srgbClr val="{line_hex}"/></a:solidFill></a:ln>
      </p:spPr>
    </p:pic>"""

def build_slide_xml(slide, idx, total, rtl=False):
    shapes = []
    sid = 2

    # 1. Full slide dark command navy background
    shapes.append(make_rect_shape(sid, "Bg", 0, 0, SLIDE_W, SLIDE_H, "07101D"))
    sid += 1

    # Top accent stripe (Emergency Orange)
    shapes.append(make_rect_shape(sid, "TopBar", 0, 0, SLIDE_W, emu(0.11), "EA580C"))
    sid += 1

    # Header bar
    shapes.append(make_rect_shape(sid, "HeaderBg", emu(0.45), emu(0.26), emu(12.43), emu(1.06), "0E1B2E", "1E3A5F", 12700, 12000))
    sid += 1

    # Badge + Title + Subtitle in Header
    shapes.append(make_textbox(
        sid, "HeaderTitle",
        emu(0.65), emu(0.30), emu(12.03), emu(0.98),
        [
            {"text": slide["tag"], "size": 10.5, "bold": True, "color": "F97316", "space_after": 2},
            {"text": slide["title"], "size": 20.5, "bold": True, "color": "FFFFFF", "space_after": 2},
            {"text": slide["subtitle"], "size": 11.8, "bold": False, "color": "94A3B8", "space_after": 0},
        ],
        rtl=rtl, pad_in=0.06
    ))
    sid += 1

    layout = slide.get("layout", "split")

    if layout == "hero":
        if rtl:
            img_x, txt_x = emu(0.45), emu(7.35)
        else:
            txt_x, img_x = emu(0.45), emu(5.95)

        shapes.append(make_textbox(
            sid, "HeroCard",
            txt_x, emu(1.48), emu(5.25), emu(3.92),
            [
                {"text": slide["box_title"], "size": 15.5, "bold": True, "color": "38BDF8", "space_after": 8},
                *[{"text": b, "size": 12.2, "bold": False, "color": "E2E8F0", "space_after": 6, "bullet": True} for b in slide["bullets"]]
            ],
            rtl=rtl, fill_hex="101F35", line_hex="25466E", radius=14000, pad_in=0.17
        ))
        sid += 1

        shapes.append(make_picture(sid, "HeroShot", "rId2", img_x, emu(1.48), emu(6.93), emu(3.92), "EA580C"))
        sid += 1

        kpis = slide.get("kpis", [])
        card_w = emu(2.96)
        gap = emu(0.19)
        for i, kpi in enumerate(kpis):
            idx_pos = (len(kpis) - 1 - i) if rtl else i
            kx = emu(0.45) + idx_pos * (card_w + gap)
            shapes.append(make_textbox(
                sid, f"Kpi_{i}",
                kx, emu(5.55), card_w, emu(1.16),
                [
                    {"text": kpi[0], "size": 19, "bold": True, "color": "F97316", "space_after": 2, "align": "ctr"},
                    {"text": kpi[1], "size": 11, "bold": True, "color": "FFFFFF", "space_after": 1, "align": "ctr"},
                    {"text": kpi[2], "size": 9.5, "bold": False, "color": "94A3B8", "space_after": 0, "align": "ctr"},
                ],
                rtl=rtl, valign="ctr", fill_hex="0F1D31", line_hex="274973", radius=15000, pad_in=0.08
            ))
            sid += 1

    elif layout == "cards4":
        cards = slide.get("cards", [])
        cw = emu(6.08)
        ch = emu(2.06)
        for i, c in enumerate(cards[:4]):
            row = i // 2
            col = (1 - (i % 2)) if rtl else (i % 2)
            cx = emu(0.45) + col * (cw + emu(0.27))
            cy = emu(1.48) + row * (ch + emu(0.20))
            shapes.append(make_textbox(
                sid, f"Card_{i}",
                cx, cy, cw, ch,
                [
                    {"text": c["head"], "size": 14.2, "bold": True, "color": c.get("color", "F97316"), "space_after": 6},
                    *[{"text": b, "size": 11.6, "bold": False, "color": "E2E8F0", "space_after": 5, "bullet": True} for b in c["items"]]
                ],
                rtl=rtl, fill_hex="101E33", line_hex=c.get("border", "264770"), radius=14000, pad_in=0.15
            ))
            sid += 1

        if slide.get("footer_box"):
            shapes.append(make_textbox(
                sid, "FooterTakeaway",
                emu(0.45), emu(5.96), emu(12.43), emu(0.74),
                [{"text": slide["footer_box"], "size": 12.2, "bold": True, "color": "38BDF8", "space_after": 0, "align": "ctr"}],
                rtl=rtl, valign="ctr", fill_hex="0D2238", line_hex="3898EC", radius=14000, pad_in=0.08
            ))
            sid += 1

    elif layout == "split":
        if rtl:
            img_x, txt_x = emu(0.45), emu(8.02)
        else:
            txt_x, img_x = emu(0.45), emu(5.52)

        shapes.append(make_textbox(
            sid, "SplitText",
            txt_x, emu(1.48), emu(4.86), emu(4.30),
            [
                {"text": slide["box_title"], "size": 14.2, "bold": True, "color": "F97316", "space_after": 6},
                *[{"text": b, "size": 11.5, "bold": False, "color": "E2E8F0", "space_after": 5.5, "bullet": True} for b in slide["bullets"]],
                {"text": slide.get("impact_label", ""), "size": 11.5, "bold": True, "color": "4ADE80", "space_after": 2},
                {"text": slide.get("impact_text", ""), "size": 10.8, "bold": False, "color": "CBD5E1", "space_after": 0},
            ],
            rtl=rtl, fill_hex="101E33", line_hex="264770", radius=14000, pad_in=0.15
        ))
        sid += 1

        shapes.append(make_picture(sid, "FeatureShot", "rId2", img_x, emu(1.48), emu(7.36), emu(4.30), "3898EC"))
        sid += 1

        pills = slide.get("pills", [])
        pw = emu(4.02)
        pg = emu(0.18)
        for i, pl in enumerate(pills[:3]):
            idx_pos = (2 - i) if rtl else i
            px = emu(0.45) + idx_pos * (pw + pg)
            shapes.append(make_textbox(
                sid, f"Pill_{i}",
                px, emu(5.94), pw, emu(0.76),
                [
                    {"text": pl[0], "size": 11.5, "bold": True, "color": "38BDF8", "space_after": 1},
                    {"text": pl[1], "size": 10.2, "bold": False, "color": "CBD5E1", "space_after": 0},
                ],
                rtl=rtl, valign="ctr", fill_hex="0D1B2E", line_hex="1F3B5C", radius=12000, pad_in=0.09
            ))
            sid += 1

    footer_txt = (
        f"Fire Rescue Mobile Command Center V5.6  |  Executive Presentation  |  Slide {idx} of {total}"
        if not rtl else
        f"مركز قيادة الإطفاء والإنقاذ المتنقل V5.6  |  العرض التنفيذي الشامل  |  شريحة {idx} من {total}"
    )
    shapes.append(make_textbox(
        sid, "FooterNum",
        emu(0.45), emu(6.95), emu(12.43), emu(0.35),
        [{"text": footer_txt, "size": 9.5, "bold": False, "color": "64748B", "space_after": 0, "align": "r" if not rtl else "l"}],
        rtl=rtl, pad_in=0.02
    ))

    return f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/><a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      {''.join(shapes)}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>"""


def create_pptx(output_path, slides, rtl=False):
    total = len(slides)
    with zipfile.ZipFile(output_path, "w", zipfile.ZIP_DEFLATED) as zf:
        slide_overrides = "\n".join(
            f'  <Override PartName="/ppt/slides/slide{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'
            for i in range(1, total + 1)
        )
        zf.writestr("[Content_Types].xml", f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.theme+xml"/>
  <Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>
  <Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>
  <Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>
{slide_overrides}
</Types>""")

        zf.writestr("_rels/.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>""")

        sld_id_lst = "\n".join(
            f'    <p:sldId id="{255 + i}" r:id="rId{i + 1}"/>'
            for i in range(1, total + 1)
        )
        zf.writestr("ppt/presentation.xml", f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
                saveSubsetFonts="1">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
{sld_id_lst}
  </p:sldIdLst>
  <p:sldSz cx="{SLIDE_W}" cy="{SLIDE_H}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>""")

        pres_rels = "\n".join(
            f'  <Relationship Id="rId{i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{i}.xml"/>'
            for i in range(1, total + 1)
        )
        zf.writestr("ppt/_rels/presentation.xml.rels", f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
{pres_rels}
  <Relationship Id="rId{total + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/>
  <Relationship Id="rId{total + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/>
  <Relationship Id="rId{total + 4}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
  <Relationship Id="rId{total + 5}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/>
</Relationships>""")

        zf.writestr("ppt/presProps.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presProps xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>""")
        zf.writestr("ppt/viewProps.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:viewProps xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>""")
        zf.writestr("ppt/tableStyles.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>""")

        zf.writestr("ppt/slideLayouts/slideLayout1.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>""")
        zf.writestr("ppt/slideLayouts/_rels/slideLayout1.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>""")

        zf.writestr("ppt/slideMasters/slideMaster1.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>""")
        zf.writestr("ppt/slideMasters/_rels/slideMaster1.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>""")

        zf.writestr("ppt/theme/theme1.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="FRMCC Theme">
  <a:themeElements>
    <a:clrScheme name="FRMCC">
      <a:dk1><a:srgbClr val="07101D"/></a:dk1>
      <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="0E1B2E"/></a:dk2>
      <a:lt2><a:srgbClr val="E2E8F0"/></a:lt2>
      <a:accent1><a:srgbClr val="EA580C"/></a:accent1>
      <a:accent2><a:srgbClr val="3898EC"/></a:accent2>
      <a:accent3><a:srgbClr val="22C55E"/></a:accent3>
      <a:accent4><a:srgbClr val="F59E0B"/></a:accent4>
      <a:accent5><a:srgbClr val="EF4444"/></a:accent5>
      <a:accent6><a:srgbClr val="06B6D4"/></a:accent6>
      <a:hlink><a:srgbClr val="38BDF8"/></a:hlink>
      <a:folHlink><a:srgbClr val="94A3B8"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="FRMCCFont">
      <a:majorFont><a:latin typeface="Segoe UI"/><a:ea typeface="Segoe UI"/><a:cs typeface="Segoe UI"/></a:majorFont>
      <a:minorFont><a:latin typeface="Segoe UI"/><a:ea typeface="Segoe UI"/><a:cs typeface="Segoe UI"/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="FRMCCFmt">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>""")

        embedded_images = {}
        for i, sl in enumerate(slides, start=1):
            img_file = sl.get("image")
            rels_extra = ""
            if img_file:
                if img_file not in embedded_images:
                    media_name = f"image{len(embedded_images) + 1}.png"
                    embedded_images[img_file] = media_name
                    img_bytes = open(os.path.join(SHOT_DIR, img_file), "rb").read()
                    zf.writestr(f"ppt/media/{media_name}", img_bytes)
                media_name = embedded_images[img_file]
                rels_extra = f'\n  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/{media_name}"/>'

            zf.writestr(f"ppt/slides/slide{i}.xml", build_slide_xml(sl, i, total, rtl=rtl))
            zf.writestr(f"ppt/slides/_rels/slide{i}.xml.rels", f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>{rels_extra}
</Relationships>""")


# ==============================================================================
# SLIDE DECK CONTENT — ENGLISH (LTR) — 14 EXECUTIVE SLIDES
# ==============================================================================
SLIDES_EN = [
    {
        "layout": "hero",
        "tag": "EXECUTIVE PROPOSAL TO MANAGEMENT & FIRE / HSE SUPERVISION",
        "title": "Fire Rescue Mobile Command Center V5.6",
        "subtitle": "100% Offline-First, Bilingual (AR/EN) Emergency Command, 4-Shift Auto-Archiving & Tactical CAD Platform",
        "image": "en_01_dashboard.png",
        "box_title": "Executive Summary — What V5.6 Delivers:",
        "bullets": [
            "13 Integrated Modules in 1 Offline Platform: Command Dashboard, 4-Shift Continental Rotation, 12-Layer CAD Map, Incidents, SCBA Barcode Board, Work Permits (PTW), Drills, 9 Calculators & Reports.",
            "4-Shift System (ALPHA · BRAVO · CHARLIE · DELTA): 12h shifts (06:00–18:00 / 18:00–06:00, 2M-2N-4Off) with automatic 12-hour document registration & archiving by Shift Name.",
            "12-Layer CAD Map & Live SCBA Barcode Locator: Hide/show any plant layer, reset map to default in 1 click, and track every SCBA wearer on the map via 1D/2D location barcodes.",
            "100% Offline & $0 Licensing Cost: Runs on any PC, tablet, or ECC Wallboard with zero internet or cloud dependency."
        ],
        "kpis": [
            ("4 Shifts · 12h", "Alpha · Bravo · Charlie · Delta", "2M-2N-4Off + Auto 12h Document Archiving"),
            ("12 Map Layers", "Tactical CAD + 1-Click Reset", "Plume, 3-Hydrant Relay, PTW & Map Builder"),
            ("1D/2D Barcode", "SCBA Location & Map Locator", "18 plant zones + instant scanner check-in"),
            ("100% Offline", "Bilingual AR/EN (1,048 Terms)", "PWA + single-file Portable HTML bundle")
        ]
    },
    {
        "layout": "cards4",
        "tag": "01 · PLATFORM AT A GLANCE (EASY 4-PILLAR OVERVIEW)",
        "title": "How the Platform Works: 4 Simple Operational Pillars",
        "subtitle": "Designed so any Shift Commander, Supervisor, or Firefighter can master the workflow in minutes",
        "cards": [
            {
                "head": "Pillar 1 · 4-Shift Operations & Auto-12h Archiving (#/shifts)",
                "color": "F97316",
                "border": "EA580C",
                "items": [
                    "Runs the 8-day Continental cycle (ALPHA, BRAVO, CHARLIE, DELTA — 2 Morning, 2 Night, 4 Off) with a live top-bar countdown.",
                    "Guides crews through an 8-step 12h daily routine and automatically archives a 7-section Shift Dossier every 12 hours at 06:00 & 18:00."
                ]
            },
            {
                "head": "Pillar 2 · 12-Layer CAD Facility Map & Work Permits (#/map & #/ptw)",
                "color": "38BDF8",
                "border": "0284C7",
                "items": [
                    "Toggle 12 facility layers (Tanks, Trains, Flares, Roads, Detectors, PTW Permits, etc.) or click 'Reset Map to Default' anytime.",
                    "Plots wind plumes, thermal radiation rings, road closures, and 3-hydrant water relays + includes a full Map Builder & PTW Register."
                ]
            },
            {
                "head": "Pillar 3 · SCBA 1D/2D Location Barcodes & Incident ICS (#/ba & #/incidents)",
                "color": "4ADE80",
                "border": "16A34A",
                "items": [
                    "Assign each SCBA wearer to 1 of 18 facility locations, print/scan Dual 1D+2D Barcodes, and click 'See on Map' for live telemetry.",
                    "Full ICS-207 command chart, apparatus dispatch, PAR roll-call timer, 1-click MAYDAY, and Black-Box Incident Timeline Replay."
                ]
            },
            {
                "head": "Pillar 4 · 9 NFPA Calculators, Live Drills & Executive Reports (#/tools & #/reports)",
                "color": "A78BFA",
                "border": "7C3AED",
                "items": [
                    "9 verified calculators (Tank Foam, Pump EPDP, Thermal Radiation, SCBA Duration) + ERG 2024 Day/Night isolation matrix.",
                    "6 Live Drills + 8 Graded Quizzes + 12-Point NFPA Audit + 10 Bilingual Reports filtered by Shift Name (PDF, Excel, CSV, JSON)."
                ]
            }
        ],
        "footer_box": "Everything runs in 1 unified window — switch between Arabic (RTL) and English (LTR) in 1 click."
    },
    {
        "layout": "cards4",
        "tag": "02 · BEFORE VS. AFTER OPERATIONAL IMPACT",
        "title": "Why Supervisors & Crews Need V5.6: Problems Solved",
        "subtitle": "Direct comparison between traditional paper/spreadsheet operations and the V5.6 Command Center",
        "cards": [
            {
                "head": "1. Shift Handover & Document Registration (100% Automated)",
                "color": "F97316",
                "border": "EA580C",
                "items": [
                    "BEFORE: Paper logbooks, missed shift checklists, and manual end-of-shift reports that get lost between Alpha/Bravo/Charlie/Delta.",
                    "AFTER: Every record is auto-stamped with the active Shift Name, and at 06:00 & 18:00 the complete 12h Shift Dossier is archived automatically."
                ]
            },
            {
                "head": "2. Facility Map Clarity & Emergency Routing (< 10 Seconds)",
                "color": "38BDF8",
                "border": "0284C7",
                "items": [
                    "BEFORE: Static paper plot plans that cannot hide clutter, show active Hot Work permits, or reroute trucks around blocked roads.",
                    "AFTER: Hide/show 12 map layers individually, plot downwind plumes & 3-hydrant relays in 1 click, and reset the map to default anytime."
                ]
            },
            {
                "head": "3. SCBA Firefighter Location & Air Tracking (NFPA 1852 / 1561)",
                "color": "4ADE80",
                "border": "16A34A",
                "items": [
                    "BEFORE: Manual tally boards where Entry Control Officers cannot visualize which unit/deck each BA wearer is inside on the plant map.",
                    "AFTER: Dual 1D/2D Location Barcodes for 18 plant places + 1-click 'See on Map' pin inspector with live bar pressure & ETW countdown."
                ]
            },
            {
                "head": "4. Zero Network Dependency & Tamper-Proof Governance",
                "color": "A78BFA",
                "border": "7C3AED",
                "items": [
                    "BEFORE: Cloud tools fail during power/network outages; spreadsheet records can be altered without an audit trail.",
                    "AFTER: 100% offline PWA & Portable HTML with SHA-256 hash-chained audit logs, AES-GCM encrypted backups, and LAN Multi-Tablet Sync."
                ]
            }
        ],
        "footer_box": "Bottom Line: 70% faster tactical decisions, zero lost shift documents, and full NFPA audit readiness."
    },
    {
        "layout": "split",
        "tag": "03 · EXECUTIVE COMMAND DASHBOARD (#/dashboard)",
        "title": "Unified Command Dashboard & Live Telemetry Bar",
        "subtitle": "Single-pane-of-glass situational awareness with live Shift Countdown, Weather Vector, and Readiness KPIs",
        "image": "en_01_dashboard.png",
        "box_title": "What Supervisors See at a Glance:",
        "bullets": [
            "Live Top Command Bar: Active Shift & Handover Countdown pill (e.g., ALPHA 06:00–18:00), mission elapsed timer (T+), wind vector, and Alert Level.",
            "Real-Time Readiness KPIs: Active incidents, available fire engines, firewater pumps, ring-main hydrants, active SCBA wearers, and open CAPA.",
            "ECC Wallboard Kiosk Mode (Alt+K): 1-click full-screen control room display showing live pump status, blocked roads, and active BA teams.",
            "Quick Command Actions: Declare Incident, generate Shift Handover or 1-Page Supervisor Briefing Pack, and trigger emergency siren test."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Assess total plant readiness, active shift status, and any impaired fire protection asset in under 5 seconds.",
        "pills": [
            ("Live Shift Countdown", "Always visible in top bar with remaining HH:MM:SS"),
            ("ECC Wallboard Mode", "High-contrast full-screen view for control rooms"),
            ("1-Page Supervisor Brief", "Instant executive readiness & incident summary")
        ]
    },
    {
        "layout": "split",
        "tag": "04 · NEW: 4-SHIFT ROTATION & AUTO-12H DOCUMENT ARCHIVING (#/shifts)",
        "title": "4-Shift Continental System (Alpha · Bravo · Charlie · Delta)",
        "subtitle": "12-Hour Shifts (06:00–18:00 Morning / 18:00–06:00 Night · 2M-2N-4Off) with Automatic 12h Dossier Registration",
        "image": "en_02_shifts_routine.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "8-Day Continental Rotation & 4-Shift Scorecard: Tracks ALPHA, BRAVO, CHARLIE & DELTA (2M-2N-4Off) with an executive performance scorecard comparing Routine %, Apparatus Readiness & Drill Grades.",
            "8-Step 12-Hour Daily Shift Routine: Time-stamped checklist from 06:00 Roll-Call & 06:30 Truck Check to 08:30 PTW/Impairment Sweep, 10:00 Drill & 17:30 Log Closure.",
            "Dual-Commander Digital Signature Pad: Touch/mouse signature pads for Outgoing & Incoming Shift Commanders embedded directly into the 12-hour Shift Dossier PDF.",
            "Muster Headcount, NFPA 25 Impairments & Auto-12h Vault: Tracks 6 Muster Assembly Points, active hydrant/pump impairment tags, and auto-archives the 8-section Shift Dossier every 12h."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Guarantees 100% accountability across all 4 shifts — every 12 hours, all shift documents, commander signatures, muster counts, and impairments are registered by shift name.",
        "pills": [
            ("✍️ Dual Digital Signatures", "Outgoing & Incoming Commander sign-off in PDF"),
            ("📊 4-Shift Scorecard", "Compares Alpha, Bravo, Charlie & Delta readiness"),
            ("🟢 Muster & NFPA 25 Tags", "Live 6-point muster headcount + hydrant impairment log")
        ]
    },
    {
        "layout": "split",
        "tag": "05 · UPDATED: 12-LAYER TACTICAL CAD FACILITY MAP (#/map)",
        "title": "Tactical CAD Map: 12 Place Layers, Reset Button & Plume",
        "subtitle": "Clean V5 Dark Tactical CAD canvas with individual place layer toggles, 1-click Reset to Default, and 3-Hydrant Relay",
        "image": "en_03_facility_map.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "1-Click 'Reset Map to Default' Button: Instantly restores default zoom/pan, clears temporary plumes/cordons, reopens roads, and resets all layers.",
            "12 Toggleable Facility Place & Tactical Layers: Show or hide LNG Tanks, Process Trains, Flares, Buildings, Roads, Fire Stations, Detectors, ESD/Muster, PTW, Hazards, Distances & Legend.",
            "Downwind Plume & Thermal Radiation Rings: Plots vapor dispersion cone and Hot (4.7 kW/m²), Warm (1.6 kW/m²), and Cold hazard zones.",
            "Smart Road-Closure Routing & 3-Hydrant Relay: Automatically routes fire trucks around closed roads and connects the 3 closest active hydrants."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Commanders can declutter the map to focus on exact facility places and reset the tactical board to a clean default state in 1 click.",
        "pills": [
            ("🔄 Reset Map to Default", "1-click full tactical & viewport restoration"),
            ("12 Facility Place Layers", "Hide or isolate any plant zone on demand"),
            ("3-Hydrant Relay & Route", "Auto-calculates hose distances & detour routes")
        ]
    },
    {
        "layout": "split",
        "tag": "06 · CODE-DRIVEN MAP BUILDER & PRE-FIRE PLANS (#/map)",
        "title": "Custom Map Builder Studio & Editable Pre-Fire Plans",
        "subtitle": "Customize the facility map visually, overlay real site blueprints, or generate entire tank farms via JSON code",
        "image": "en_04_map_builder.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "Visual & Code Map Builder (🛠️ Map Builder): Click-to-place or edit storage tanks, process units, buildings, hydrants, ESD valves, muster points & roads.",
            "1-Click Plant Templates & JSON Editor: Load 'Industrial Tank Farm', 'Blank Metric Grid', or 'Khor Samar Default', or edit raw JSON coordinates.",
            "Offline Site Blueprint Overlay: Import any real engineering CAD drawing or aerial photo (PNG/JPG/SVG) 100% offline with opacity slider.",
            "Editable Pre-Fire Plans (PFP): Customize unit hazards, foam application rates, ESD valves, and isolation notes stored locally in IndexedDB."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Adapt the platform to new plant expansions or additional company sites in-house with zero external software development cost.",
        "pills": [
            ("Visual + JSON Studio", "Add tanks, hydrants, roads & ESD valves in seconds"),
            ("Offline CAD Overlay", "Align tactical pins over real engineering plot plans"),
            ("Editable Unit PFPs", "Update pre-fire plans anytime in the field")
        ]
    },
    {
        "layout": "split",
        "tag": "07 · NEW: ACTIVE WORK PERMITS & FIRE-WATCH REGISTER (#/ptw)",
        "title": "Permit-to-Work (PTW) Command Section & Map Pins",
        "subtitle": "Real-time visibility into Hot Work, Confined Space, Excavation, and Radiography permits across the plant",
        "image": "en_05_ptw_permits.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "Dedicated PTW Command Route (#/ptw): Filter active permits by status (Active / Suspended / Closed) and category (Hot Work, Confined Space, Cold Work, Radiography, Excavation).",
            "Atmospheric Gas-Test Verification: Tracks LEL (% LEL), Oxygen (O2 %), and Toxic H2S (ppm) readings alongside mandatory fire-watch and spark containment precautions.",
            "Interactive On-Map PTW Pins: Every active permit appears on the Facility Map (📋 PTW layer); click 'Locate on Map' to zoom directly to the work site.",
            "1-Click Emergency Suspension: Suspend all open Hot Work permits immediately when a gas leak or Site Alert Level 2/3 is declared."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Prevents ignition conflicts by showing commanders every active Hot Work and Confined Space operation near an emergency.",
        "pills": [
            ("5 Permit Categories", "Hot Work, Confined Space, Cold, Radiography, Excavation"),
            ("Gas Test & Fire-Watch", "Verifies LEL, O2, H2S & assigned standby watch"),
            ("Live Map Integration", "Click any permit to inspect its exact plant location")
        ]
    },
    {
        "layout": "split",
        "tag": "08 · UPDATED: SCBA LOCATION BARCODES & LIVE MAP LOCATOR (#/ba)",
        "title": "SCBA Entry Control, 1D/2D Location Barcodes & Map View",
        "subtitle": "Assign every BA wearer to a mapped plant location, scan 1D/2D barcodes, and view live BA telemetry inside the map",
        "image": "en_06_ba_barcode.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "SCBA Location Barcode Studio (18 Plant Places): Choose the exact facility location (TK-1..4, Train 1..3, Jetty, LPG Rack, etc.) for any BA set and generate a Dual 1D Linear Barcode + 2D QR Badge.",
            "Instant 1D/2D Barcode Scanner Input: Plug in any USB/Bluetooth barcode scanner (or click Quick-Scan presets) to check in wearers and auto-assign their map location.",
            "1-Click '🗺️ See on Map' Locator: Flies straight to the wearer's exact coordinates on the Facility Map and opens the On-Map SCBA Telemetry Inspector.",
            "Live Cylinder Decay, ETW & PAR Safety: Real-time pressure bars (300→0 bar), Estimated Time to Whistle (ETW), 15-min PAR roll-call timer, and 1-click MAYDAY."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Combines physical barcode check-in speed with real-time spatial tracking of every breathing apparatus team inside the facility.",
        "pills": [
            ("Dual 1D + 2D Barcodes", "Printable Code-39 linear barcode + ISO QR badge"),
            ("🗺️ See BA Inside Map", "Inspect live bar pressure & ETW directly on CAD map"),
            ("PAR & MAYDAY Alarms", "15-min roll-call countdown + audible PASS alarm")
        ]
    },
    {
        "layout": "split",
        "tag": "09 · INCIDENT COMMAND, ICS-207 & BLACK-BOX REPLAY (#/incidents)",
        "title": "Incident Lifecycle, ICS-207 Roster & Black-Box Replay",
        "subtitle": "End-to-end NIMS / NFPA 1561 incident management from dispatch to animated timeline reconstruction",
        "image": "en_07_incidents_ics.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "Structured Incident Command Workflow: Auto-numbered incidentsStamped with active Shift Name, severity, status progression, and mandatory closure review.",
            "Interactive ICS-207 Command Organization: Assign Incident Commander, Safety Officer, Ops Chief, BA Entry Control, HazMat Lead & Water Supply Officer.",
            "Live Apparatus Dispatch & Release: Assign engines/trucks to an incident (automatically updates fleet availability and logs to the audit timeline).",
            "🎬 Black-Box Incident Timeline Replay: Step through every chronological timestamp of an incident on the tactical map for post-incident debriefing."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Delivers crystal-clear command accountability during the response and effortless visual reconstruction for After-Action Reviews (AAR).",
        "pills": [
            ("ICS-207 Chain of Command", "Role roster linked directly to incident record"),
            ("🎬 Black-Box Map Replay", "Replays incident progression step-by-step on map"),
            ("1-Click ICS-214 Export", "Generates official NIMS Activity Log automatically")
        ]
    },
    {
        "layout": "split",
        "tag": "10 · LIVE DRILL DIRECTOR & TABLETOP QUIZZES (#/simulation)",
        "title": "6 Live Plant Emergency Drills & 8 Graded Quizzes",
        "subtitle": "Continuous shift competency building with time-stepped map scenarios and automatic 0–100% grading",
        "image": "en_08_simulation_quiz.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "6 Full-Physics Live Drills (SC-01 to SC-06): Time-stepped T+00 to T+15 progression for LNG Tank Fire, Process Train Jet Fire, LPG Rack Rupture, Marine Jetty Spill, Substation Fire & H2S Cloud.",
            "Dynamic Supervisor Mid-Drill Injects: Introduce sudden Wind Shift (+45°), Road Closure, Hydrant Failure, or Firefighter MAYDAY to test crew adaptability.",
            "8 Multi-Stage Tabletop Certification Quizzes: 24 graded decision stages covering Boilover, Confined Space RIT, ESD Isolation, LOTO, and START MCI Triage.",
            "Auto-Registration to Shift Training Log: Saves drill scores (Grade A+ to D) directly to the active Shift's training and AAR records."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Turns routine shift training into objective, measurable competency records stamped by Shift Name.",
        "pills": [
            ("6 Live Map Scenarios", "Auto-plots plumes & dispatches units on CAD map"),
            ("4 Supervisor Injects", "Test crew reaction to sudden wind or hydrant loss"),
            ("8 Graded Quizzes (A+..D)", "Instant tactical feedback & training log export")
        ]
    },
    {
        "layout": "split",
        "tag": "11 · 9 NFPA ENGINEERING CALCULATORS & ERG 2024 (#/tools)",
        "title": "9 Fire Engineering Calculators & ERG 2024 Isolation",
        "subtitle": "Zero-error hydraulic, foam concentrate, pump pressure, thermal radiation, and chemical isolation math",
        "image": "en_09_calculators_erg.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "NFPA 11 Tank & Bund Foam Calculator: Computes foam solution flow (L/min & GPM), concentrate liters, 200L drums, 1000L IBC totes, and cooling water demand.",
            "Engine Pump Discharge Pressure (EPDP): Calculates hose friction loss across 38/52/65/100mm lines, elevation head, nozzle pressure, and required pump bar/PSI.",
            "Thermal Radiation Zone Calculator: Computes Hot (37.5 / 12.5 kW/m²), Warm (4.7 kW/m²), and Cold (1.6 kW/m²) radii and plots them onto the Facility Map in 1 click.",
            "SCBA Duration & ERG 2024 Matrix: Exact cylinder working duration + Day/Night Protective Action Distances for LNG, LPG, H2S, Ammonia & Chlorine."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Eliminates high-stress manual calculation errors and plots calculated hazard radii directly onto the tactical map.",
        "pills": [
            ("9 Verified Calculators", "Foam, Tank, Pump EPDP, SCBA, Radiation, Water, Flow, Hose, Units"),
            ("1-Click Plot to Map", "Transfers calculated radiation rings to CAD map"),
            ("ERG 2024 & GHS SDS", "Instant UN guide lookup with PPE & isolation zones")
        ]
    },
    {
        "layout": "split",
        "tag": "12 · APPARATUS CREW ROSTERS, NFPA AUDIT & REPORTS (#/equipment & #/reports)",
        "title": "Truck Checklists, 12-Pt NFPA Audit & Shift Reports",
        "subtitle": "Daily compartment verification, on-duty apparatus crew rosters, and bilingual reports filtered by Shift Name",
        "image": "en_10_nfpa_reports.png",
        "box_title": "Key Capabilities Shown:",
        "bullets": [
            "Daily Apparatus Checklists & On-Duty Crew Roster: Verify every compartment on Engine E-01, Rescue R-01 & HazMat HM-TR-01 and assign Officer, Driver, FF-1 & FF-2.",
            "12-Point NFPA Compliance Self-Audit: Score facility readiness across 12 NFPA standards (NFPA 11, 15, 20, 25, 59A, 72, 600, 1561, 1852, 2001) and spawn CAPA in 1 click.",
            "10 Bilingual Report Types (AR / EN / Bilingual): Includes 12h Auto-Registered Shift Dossiers, Supervisor Briefing Pack, Shift Handover, ICS-214, Incident, BA & AAR.",
            "Shift-Filtered Archive Vault: Filter all saved reports by ALPHA, BRAVO, CHARLIE, or DELTA and export to PDF/Print, Excel, CSV, or JSON."
        ],
        "impact_label": "Supervisor Benefit:",
        "impact_text": "Provides instant audit evidence for corporate HSE inspections and keeps all shift reports organized by Shift Name.",
        "pills": [
            ("Apparatus Crew Roster", "Tracks Officer, Driver & Firefighters per truck"),
            ("12-Pt NFPA Self-Audit", "1-click CAPA generation for any compliance gap"),
            ("Shift-Filtered Reports", "Filter & export PDF/Excel by Alpha/Bravo/Charlie/Delta")
        ]
    },
    {
        "layout": "cards4",
        "tag": "13 · OFFLINE ARCHITECTURE, SECURITY & 3-STEP ROLLOUT PLAN",
        "title": "100% Offline Reliability, Security & Simple Rollout Plan",
        "subtitle": "Zero IT infrastructure overhead — deploy today via browser, PWA, or single USB Portable HTML file",
        "cards": [
            {
                "head": "1. 100% Offline PWA + Single-File Portable HTML",
                "color": "38BDF8",
                "border": "0284C7",
                "items": [
                    "Operates completely offline via Service Worker cache OR as a single 761 KB Portable HTML file on any PC or tablet.",
                    "Clicking 'Save Portable HTML (App + Data)' packs the entire software + all current shift records and custom maps into 1 file."
                ]
            },
            {
                "head": "2. Multi-Tablet Sync (QR Code, USB JSON & Live LAN SSE)",
                "color": "F97316",
                "border": "EA580C",
                "items": [
                    "Exchange Field Sync Packets offline between field tablets via QR code or USB flash drive in seconds.",
                    "On station Wi-Fi/LAN, real-time Server-Sent Events (SSE) synchronize incidents, BA boards, and shift logs across all screens automatically."
                ]
            },
            {
                "head": "3. Tamper-Evident SHA-256 Audit Log & AES-GCM Backups",
                "color": "4ADE80",
                "border": "16A34A",
                "items": [
                    "Every action is chained with FIPS 180-4 SHA-256 cryptographic hashes — any tampering is detected in 1 click.",
                    "Role-based access (Admin, Commander, HSE, Firefighter, Read-Only) with PIN lockout protection and AES-GCM encrypted backups."
                ]
            },
            {
                "head": "4. Easy 3-Step Rollout Plan for Supervision",
                "color": "A78BFA",
                "border": "7C3AED",
                "items": [
                    "Step 1 (Day 1): Load the single Portable HTML file onto the ECC Control Room PC and Shift Commander tablet.",
                    "Step 2 (Week 1): Enter the 4 Shift Crew Rosters (Alpha/Bravo/Charlie/Delta) and run the 8-step 12h Daily Routine & Truck Checklists.",
                    "Step 3 (Month 1): Review the Auto-Registered 12h Shift Dossiers every morning at 06:00 and evening at 18:00."
                ]
            }
        ],
        "footer_box": "Ready for Immediate Field Deployment — 55/55 Automated Verification Checks Passed (100% Offline & Bilingual)."
    }
]


# ==============================================================================
# SLIDE DECK CONTENT — ARABIC (RTL) — 14 EXECUTIVE SLIDES
# ==============================================================================
SLIDES_AR = [
    {
        "layout": "hero",
        "tag": "عرض تنفيذي شامل للإدارة العليا ومشرفي الإطفاء والإنقاذ والسلامة (HSE)",
        "title": "مركز قيادة الإطفاء والإنقاذ المتنقل V5.6",
        "subtitle": "منصة ذكية ثنائية اللغة (عربي/إنجليزي) تعمل 100% بدون إنترنت لقيادة الطوارئ، نظام الـ 4 ورديات، والخريطة التكتيكية",
        "image": "ar_01_dashboard.png",
        "box_title": "الملخص التنفيذي — ماذا تقدم المنصة بالإصدار V5.6؟",
        "bullets": [
            "13 نظاماً متكاملاً في منصة واحدة بدون إنترنت: لوحة القيادة، نظام الـ 4 ورديات، خريطة المنشأة (12 طبقة)، الحوادث، باركود أجهزة التنفس، تصاريح العمل PTW، التمارين، 9 حاسبات، والتقارير.",
            "نظام الـ 4 ورديات (ALPHA · BRAVO · CHARLIE · DELTA): مناوبات 12 ساعة (06:00–18:00 صباحي / 18:00–06:00 ليلي · يومان صباحي، يومان ليلي، 4 راحة) مع أرشفة تلقائية لجميع الوثائق باسم الوردية كل 12 ساعة.",
            "خريطة CAD بـ 12 طبقة وباركود مواقع التنفس (SCBA): إخفاء/إظهار أي منطقة، زر إعادة الخريطة للوضع الافتراضي، وتتبع موقع كل إطفائي بالباركود على الخريطة.",
            "تعمل 100% بدون إنترنت وبصفر تكلفة تراخيص: جاهزة للتشغيل الفوري على أي حاسوب أو جهاز لوحي أو شاشة غرفة تحكم (ECC)."
        ],
        "kpis": [
            ("4 ورديات · 12 ساعة", "ألفا · برافو · تشارلي · دلتا", "2 صباحي · 2 ليلي · 4 راحة + أرشفة تلقائية"),
            ("12 طبقة للخريطة", "خريطة CAD + زر استعادة افتراضي", "سحابة الغاز، إمداد 3 صنابير، وتصاريح PTW"),
            ("باركود 1D / 2D", "تحديد مواقع SCBA على الخريطة", "18 موقعاً بالمنشأة + مسح فوري بالماسح"),
            ("100% بدون إنترنت", "ثنائي اللغة AR/EN (1,048 مصطلح)", "تطبيق PWA + ملف HTML محمول ومستقل")
        ]
    },
    {
        "layout": "cards4",
        "tag": "01 · نظرة شاملة ومبسطة (كيف تعمل المنصة في 4 ركائز؟)",
        "title": "شرح مبسط للمنصة: 4 ركائز تشغيلية واضحة",
        "subtitle": "مصممة بواجهة احترافية سهلة تتيح لأي مشرف أو قائد وردية أو رجل إطفاء استيعابها خلال دقائق",
        "cards": [
            {
                "head": "الركيزة 1 · إدارة الـ 4 ورديات والأرشفة التلقائية كل 12 ساعة (#/shifts)",
                "color": "F97316",
                "border": "EA580C",
                "items": [
                    "تشغيل جدول الـ 8 أيام القياسي (ALPHA, BRAVO, CHARLIE, DELTA — يومان صباحي 06–18، يومان ليلي 18–06، 4 أيام راحة) مع عدّاد تنازلي حي.",
                    "قائمة روتين يومي من 8 مهام لكل 12 ساعة، وعند الساعة 06:00 و18:00 يقوم النظام تلقائياً بتسجيل وأرشفة ملف الوردية الكامل باسم الوردية."
                ]
            },
            {
                "head": "الركيزة 2 · خريطة المنشأة بـ 12 طبقة وتصاريح العمل (#/map و #/ptw)",
                "color": "38BDF8",
                "border": "0284C7",
                "items": [
                    "إمكانية إخفاء أو إظهار 12 طبقة للمنشأة (الخزانات، خطوط الإنتاج، المباني، الطرق، الكواشف، تصاريح العمل) مع زر «إعادة الخريطة للوضع الافتراضي».",
                    "رسم سحابة الغاز، دوائر الإشعاع الحراري، إغلاقات الطرق، وإمداد 3 صنابير + استوديو بناء الخريطة بالكود وقسم خاص لتصاريح العمل (PTW)."
                ]
            },
            {
                "head": "الركيزة 3 · باركود مواقع أجهزة التنفس (SCBA) وقيادة الحوادث (#/ba و #/incidents)",
                "color": "4ADE80",
                "border": "16A34A",
                "items": [
                    "اختيار موقع كل حامل جهاز تنفس من 18 موقعاً بالمنشأة، طباعة ومسح باركود مزدوج (1D + 2D QR)، وزر «عرض على الخريطة» لمتابعة الضغط مباشرة.",
                    "هيكل قيادة الحادث ICS-207، إسناد الآليات، عدّاد التمام PAR، زر الاستغاثة MAYDAY، وإعادة تشغيل الجدول الزمني للحادث (Black-Box Replay)."
                ]
            },
            {
                "head": "الركيزة 4 · 9 حاسبات هندسية، تمارين حية، وتقارير بالوردية (#/tools و #/reports)",
                "color": "A78BFA",
                "border": "7C3AED",
                "items": [
                    "9 حاسبات معتمدة (رغوة الخزانات NFPA 11، ضغط المضخات EPDP، الإشعاع الحراري، مدة الأسطوانة) + جدول مسافات العزل ERG 2024.",
                    "6 فرضيات طوارئ حية + 8 اختبارات طاولة تقييمية + تدقيق NFPA (12 بنداً) + 10 تقارير رسمية مصنفة باسم الوردية (PDF, Excel, CSV, JSON)."
                ]
            }
        ],
        "footer_box": "جميع الأنظمة تعمل في شاشة موحدة مع التبديل الفوري بين العربية (RTL) والإنجليزية (LTR) بضغطة زر."
    },
    {
        "layout": "cards4",
        "tag": "02 · المقارنة التشغيلية (قبل وبعد اعتماد المنصة)",
        "title": "لماذا يحتاج المشرفون وفرق الإطفاء للإصدار V5.6؟",
        "subtitle": "مقارنة واضحة بين العمل الورقي التقليدي والأتمتة الذكية في مركز القيادة المتنقل",
        "cards": [
            {
                "head": "1. تسليم الورديات وأرشفة الوثائق (أتمتة 100% كل 12 ساعة)",
                "color": "F97316",
                "border": "EA580C",
                "items": [
                    "سابقاً: سجلات ورقية متفرقة، نسيان بعض بنود الفحص اليومي، وتأخر إعداد تقارير تسليم الورديات بين ألفا وبرافو وتشارلي ودلتا.",
                    "الآن: كل سجل يُختم تلقائياً باسم الوردية النشطة، وعند الساعة 06:00 و18:00 يُحفظ ملف الوردية الشامل (7 أقسام) تلقائياً باسم الوردية."
                ]
            },
            {
                "head": "2. وضوح خريطة المنشأة وتوجيه الآليات (أقل من 10 ثوانٍ)",
                "color": "38BDF8",
                "border": "0284C7",
                "items": [
                    "سابقاً: خرائط ورقية مزدحمة لا يمكن إخفاء تفاصيلها أو معرفة مواقع تصاريح العمل الساخن أو الطرق المغلقة عليها.",
                    "الآن: التحكم بـ 12 طبقة لإخفاء أي موقع غير مطلوب، رسم سحابة الغاز وإمداد 3 صنابير فوراً، وزر استعادة الخريطة للوضع الافتراضي."
                ]
            },
            {
                "head": "3. تتبع مواقع رجال الإطفاء وأجهزة التنفس (NFPA 1852 / 1561)",
                "color": "4ADE80",
                "border": "16A34A",
                "items": [
                    "سابقاً: لوحات تسجيل يدوية لا تُظهر موقع حامل جهاز التنفس على خريطة المنشأة أو الوقت الدقيق المتبقي لصافرة الهواء.",
                    "الآن: باركود مزدوج (1D + 2D) لكل جهاز تنفس مرتبط بـ 18 موقعاً بالمنشأة مع زر «عرض على الخريطة» ومؤشر حي للضغط ووقت الصافرة."
                ]
            },
            {
                "head": "4. الاستقلالية عن الإنترنت والحوكمة المشفرة",
                "color": "A78BFA",
                "border": "7C3AED",
                "items": [
                    "سابقاً: توقف الأنظمة السحابية عند انقطاع الشبكة أثناء الطوارئ، وسهولة تعديل الجداول التقليدية دون أثر رقابي.",
                    "الآن: عمل كامل 100% بدون إنترنت مع سجل تدقيق متسلسل ومشفر (SHA-256) ونسخ احتياطي مشفر ومزامنة محلية حية (LAN)."
                ]
            }
        ],
        "footer_box": "الخلاصة: توفير 70% من وقت اتخاذ القرار، صفر ضياع لوثائق الورديات، وجاهزية دائمة لتدقيق السلامة."
    },
    {
        "layout": "split",
        "tag": "03 · لوحة القيادة والتحكم التنفيذية (#/dashboard)",
        "title": "لوحة التحكم الموحدة وشريط القياسات الحية (Telemetry)",
        "subtitle": "رؤية شاملة وفورية لقادة الورديات والمشرفين مع عدّاد الوردية النشطة، الرياح، ومؤشرات الجاهزية",
        "image": "ar_01_dashboard.png",
        "box_title": "ماذا يرى المشرف في نظرة واحدة؟",
        "bullets": [
            "شريط القيادة العلوي الحي: شارة الوردية النشطة والعدّاد التنازلي للتسليم (مثل ALPHA 06:00–18:00)، مؤقت الحادث (T+)، الرياح، ومستوى التأهب.",
            "مؤشرات الجاهزية الفورية (KPIs): الحوادث النشطة، سيارات الإطفاء، مضخات المياه، الصنابير، حاملو أجهزة التنفس، والإجراءات التصحيحية.",
            "وضع شاشة غرفة التحكم (ECC Wallboard): عرض ملء الشاشة بضغطة زر يعرض حالة المضخات، الطرق المغلقة، وفرق التنفس النشطة.",
            "أزرار استجابة سريعة: إعلان حادث، إصدار حزمة إيجاز المشرف (صفحة واحدة)، تقرير تسليم الوردية، واختبار صافرة الإنذار."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "تقييم كامل لجاهزية المنشأة والوردية المستلمة وأي معدات متأثرة خلال 5 ثوانٍ فقط من فتح الشاشة.",
        "pills": [
            ("عدّاد الوردية الحي", "يظهر دائماً في الشريط العلوي مع الوقت المتبقي للتسليم"),
            ("شاشة غرفة التحكم ECC", "وضع عرض كامل عالي التباين لشاشات غرف العمليات"),
            ("حزمة إيجاز المشرف", "تقرير تنفيذي شامل في صفحة واحدة بضغطة زر")
        ]
    },
    {
        "layout": "split",
        "tag": "04 · جديد: نظام الـ 4 ورديات والأرشفة التلقائية كل 12 ساعة (#/shifts)",
        "title": "نظام الـ 4 ورديات (ألفا · برافو · تشارلي · دلتا) والروتين اليومي",
        "subtitle": "مناوبات 12 ساعة (06:00–18:00 صباحي / 18:00–06:00 ليلي · 2 صباحي، 2 ليلي، 4 راحة) مع تسجيل تلقائي للوثائق",
        "image": "ar_02_shifts_routine.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "دورة الـ 8 أيام وبطاقة تقييم الـ 4 ورديات: مقارنة موضوعية بين (ALPHA, BRAVO, CHARLIE, DELTA) في نسبة إنجاز الروتين اليومي، جاهزية الآليات، ودرجات التمارين.",
            "جدول الروتين اليومي (8 مهام لكل 12 ساعة): يبدأ من 06:00 تمام الوردية، 06:30 فحص الآليات، 08:30 تصاريح PTW، 10:00 التمرين، حتى 17:30 إغلاق السجل.",
            "لوحة التوقيع الرقمي للقائدين (المسلّم والمستلم): توقيع إلكتروني باللمس أو الماوس يُدمج مباشرة في ملف الوردية الرسمي (PDF) عند تسليم الوردية.",
            "حصر نقاط التجمع وبطاقات العزل (NFPA 25) والأرشفة التلقائية: متابعة 6 نقاط تجمع وسجل الصنابير المعزولة مع أرشفة ملف الوردية (8 أقسام) تلقائياً كل 12 ساعة."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "حوكمة كاملة بدون أي تدخل يدوي — كل 12 ساعة يتم تسجيل وأرشفة جميع الوثائق وتوقيعات القادة وحصر الأفراد باسم الوردية.",
        "pills": [
            ("✍️ توقيع رقمي للقائدين", "اعتماد إلكتروني للقائد المسلّم والمستلم داخل ملف PDF"),
            ("📊 بطاقة أداء الـ 4 ورديات", "مقارنة جاهزية وأداء ألفا وبرافو وتشارلي ودلتا"),
            ("🟢 حصر الإخلاء وعزل NFPA 25", "متابعة 6 نقاط تجمع وسجل عزل الصنابير والمضخات")
        ]
    },
    {
        "layout": "split",
        "tag": "05 · محدّث: خريطة المنشأة التكتيكية بـ 12 طبقة وزر الاستعادة (#/map)",
        "title": "خريطة المنشأة (CAD): 12 طبقة للمواقع، زر الاستعادة، والسحابة",
        "subtitle": "خريطة تكتيكية داكنة موحدة مع أزرار إخفاء/إظهار لـ 12 طبقة وزر إعادة الخريطة للوضع الافتراضي",
        "image": "ar_03_facility_map.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "زر «🔄 إعادة الخريطة للوضع الافتراضي»: يعيد الخريطة فوراً بضغطة واحدة إلى الإعدادات والأبعاد الافتراضية ويمسح السحابات والإغلاقات المؤقتة.",
            "12 طبقة قابلة للإخفاء والإظهار: التحكم الفردي بطبقات (خزانات LNG، خطوط الإنتاج، الشعلات، المباني، الطرق، الإطفاء، الكواشف، العزل والتجمع، تصاريح PTW، المخاطر، المسافات، المفتاح).",
            "سحابة الغاز ودوائر الإشعاع الحراري: رسم سحابة انتشار الغاز المسال مع النطاق الساخن (4.7 kW/m²) والدافئ (1.6 kW/m²) والبارد.",
            "توجيه الآليات وإمداد 3 صنابير: إغلاق أي طريق بنقرة واحدة مع إعادة حساب أقصر مسار لسيارة الإطفاء وربط أقرب 3 صنابير بالخدمة."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "تمكين القائد من إخفاء أي عناصر غير ضرورية للتركيز على منطقة الحادث، وإعادة الخريطة لوضعها الطبيعي بضغطة زر.",
        "pills": [
            ("🔄 زر الوضع الافتراضي", "استعادة فورية لكامل الخريطة والطبقات والزوم"),
            ("12 طبقة لمواقع المنشأة", "إخفاء أو عزل أي منطقة أو طبقة على الخريطة فوراً"),
            ("إمداد 3 صنابير ومسار ذكي", "حساب تلقائي لطول الخراطيم والمسار البديل")
        ]
    },
    {
        "layout": "split",
        "tag": "06 · استوديو بناء الخريطة بالكود وخطط ما قبل الحريق (#/map)",
        "title": "تخصيص خريطة المنشأة بالكود وتعديل خطط ما قبل الحريق",
        "subtitle": "بناء أو تعديل مخطط المنشأة بصرياً أو عبر صورة مخطط هندسي أو بكود JSON بدون إنترنت",
        "image": "ar_04_map_builder.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "استوديو بناء الخريطة (🛠️ Map Builder): إضافة وتحريك الخزانات، وحدات المعالجة، المباني، الصنابير، صمامات العزل ESD، نقاط التجمع، والطرق.",
            "قوالب جاهزة ومحرر كود JSON: توليد خريطة حظيرة خزانات كاملة بضغطة زر أو تحرير وتصدير واستيراد كود الخريطة JSON.",
            "تركيب صورة مخطط الموقع (Offline Blueprint): استيراد أي مخطط هندسي أو صورة جوية للمنشأة (PNG/JPG/SVG) والتحكم بشفافيتها بدون إنترنت.",
            "تعديل خطط ما قبل الحريق (PFP): تحديث المخاطر وصمامات العزل ومعدلات الرغوة لكل وحدة وحفظها محلياً في قاعدة البيانات."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "مرونة كاملة لتحديث خريطة المنشأة عند أي توسعة جديدة داخلياً دون الحاجة لمبرمجين أو شركات خارجية.",
        "pills": [
            ("بناء بصري + كود JSON", "إضافة الخزانات والصنابير والطرق خلال ثوانٍ"),
            ("تركيب مخطط CAD حقيقي", "مطابقة الدبابيس التكتيكية فوق المخطط الهندسي للموقع"),
            ("خطط PFP قابلة للتعديل", "تحديث خطط ما قبل الحريق لكل وحدة في أي وقت")
        ]
    },
    {
        "layout": "split",
        "tag": "07 · جديد: سجل تصاريح العمل النشطة ومراقبة الحريق (#/ptw)",
        "title": "قسم تصاريح العمل (PTW) ودبابيس المراقبة على الخريطة",
        "subtitle": "متابعة حية لتصاريح العمل الساخن، الأماكن المغلقة، الحفريات، والتصوير الإشعاعي في جميع أنحاء المنشأة",
        "image": "ar_05_ptw_permits.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "قسم مستقل لتصاريح العمل (#/ptw): فلترة التصاريح حسب الحالة (نشط / معلّق / مغلق) والنوع (عمل ساخن، مكان مغلق، عمل بارد، تصوير إشعاعي، حفريات).",
            "توثيق فحوصات الغاز ومراقب الحريق: عرض قراءات الغازات القابلة للاشتعال (LEL %)، الأكسجين (O2 %)، وكبريتيد الهيدروجين (H2S ppm) واسم مراقب الحريق.",
            "دبابيس حية لتصاريح PTW على الخريطة: يظهر كل تصريح نشط على خريطة المنشأة مع زر «تحديد على الخريطة» للانتقال المباشر لموقع العمل.",
            "تعليق فوري عند الطوارئ: إمكانية تعليق تصاريح العمل الساخن بضغطة زر عند حدوث تسرب غاز أو رفع مستوى التأهب بالمنشأة."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "منع تضارب الأعمال الخطرة وإعطاء قائد الحادث رؤية فورية لأي أعمال لحام أو دخول أماكن مغلقة قرب موقع الطوارئ.",
        "pills": [
            ("5 فئات لتصاريح العمل", "عمل ساخن، أماكن مغلقة، بارد، إشعاعي، وحفريات"),
            ("فحص الغاز ومراقب الحريق", "توثيق قراءات LEL و O2 و H2S وإجراءات الوقاية"),
            ("ربط مباشر بالخريطة", "انتقال فوري من سجل التصريح إلى موقعه على الخريطة")
        ]
    },
    {
        "layout": "split",
        "tag": "08 · محدّث: باركود مواقع أجهزة التنفس (SCBA) والـ Map Locator (#/ba)",
        "title": "لوحة أجهزة التنفس، باركود المواقع (1D/2D)، والعرض على الخريطة",
        "subtitle": "تحديد موقع كل حامل جهاز تنفس بالباركود من 18 موقعاً وعرض بياناته وضغط الأسطوانة مباشرة داخل الخريطة",
        "image": "ar_06_ba_barcode.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "استوديو باركود مواقع التنفس (18 موقعاً بالمنشأة): اختيار الموقع الدقيق لكل إطفائي (TK-1..4، Train 1..3، الرصيف البحري، إلخ) وتوليد بطاقة باركود خطي 1D + رمز 2D QR.",
            "حقل المسح الفوري بالباركود (📷 Scanner Input): دعم قارئات الباركود (USB/Bluetooth) والأزرار السريعة لتسجيل دخول الإطفائي وتحديد موقعه تلقائياً.",
            "زر «🗺️ عرض على الخريطة» لكل جهاز تنفس: ينتقل فوراً إلى موقع الإطفائي على خريطة المنشأة ويفتح نافذة بيانات الضغط ووقت الصافرة والفريق.",
            "مؤشرات الضغط، وقت الصافرة (ETW)، وعدّاد التمام PAR: متابعة حية للضغط (300→0 بار) مع صافرة PASS، عدّاد تمام كل 15 دقيقة، وزر استغاثة MAYDAY."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "دمج سرعة المسح بالباركود مع التتبع المكاني الحي لموقع وضغط هواء كل رجل إطفاء داخل خريطة المنشأة.",
        "pills": [
            ("باركود مزدوج 1D + 2D QR", "بطاقة قابلة للطباعة والمسح الضوئي لكل موقع وجهاز"),
            ("🗺️ عرض BA داخل الخريطة", "فحص ضغط الأسطوانة ووقت الصافرة مباشرة على الخريطة"),
            ("عدّاد PAR ونداء MAYDAY", "تنبيهات صوتية وبصرية فورية لحماية فرق الاقتحام")
        ]
    },
    {
        "layout": "split",
        "tag": "09 · قيادة الحوادث، هيكل ICS-207، وإعادة التشغيل الزمني (#/incidents)",
        "title": "إدارة الحوادث، هيكل القيادة ICS-207، وإعادة التشغيل (Replay)",
        "subtitle": "توثيق متكامل للحوادث وفق معايير NIMS / NFPA 1561 مع إعادة تشغيل الحادث خطوة بخطوة على الخريطة",
        "image": "ar_07_incidents_ics.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "سجل حوادث مختوم باسم الوردية: ترقيم ذكي آمن، تصنيف النوع والخطورة، مراحل الاستجابة، وشرط توثيق المراجعة قبل الإغلاق.",
            "هيكل قيادة الحادث التفاعلي (ICS-207): تعيين قائد الحادث، ضابط السلامة، قائد العمليات، ضابط تحكم BA، مسؤول المواد الخطرة، ومسؤول الإمداد المائي.",
            "إسناد وتحرير الآليات الميدانية: ربط سيارات الإطفاء بالحادث (يحدّث حالة الآلية تلقائياً ويسجل الإسناد في الجدول الزمني).",
            "🎬 إعادة تشغيل الحادث (Black-Box Timeline Replay): إعادة عرض أحداث الحادث زمنياً على الخريطة لتحليل الاستجابة وتدريب القادة."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "وضوح كامل في تسلسل القيادة أثناء الحادث، مع أداة بصرية لإعادة استعراض الحادث في اجتماعات ما بعد الحدث (AAR).",
        "pills": [
            ("هيكل قيادة ICS-207", "توزيع واضح للمسؤوليات القيادية أثناء الطوارئ"),
            ("🎬 إعادة تشغيل الحادث", "محاكاة التسلسل الزمني للحادث على الخريطة التكتيكية"),
            ("تقرير ICS-214 رسمي", "إصدار سجل النشاط الرسمي بضغطة زر واحدة")
        ]
    },
    {
        "layout": "split",
        "tag": "10 · مركز المحاكاة والتمارين والاختبارات التقييمية (#/simulation)",
        "title": "6 فرضيات طوارئ حية و8 اختبارات طاولة تقييمية بالدرجات",
        "subtitle": "رفع جاهزية الورديات الأربع عبر تمارين حية على الخريطة واختبارات قيادية مصححة تلقائياً (0–100%)",
        "image": "ar_08_simulation_quiz.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "6 فرضيات طوارئ ميدانية حية (SC-01 إلى SC-06): تدرج زمني (T+00 إلى T+15) لحريق خزان LNG، خط الإنتاج، منصة الصهاريج، الرصيف البحري، المحطة الفرعية، وسحابة H2S.",
            "مفاجآت تكتيكية حية للمشرف (Injects): إدخال تغير مفاجئ للرياح (+45°)، إغلاق طريق، تعطل صنبور، أو إصابة إطفائي أثناء التمرين لاختبار سرعة القرار.",
            "8 اختبارات طاولة متعددة المراحل: 24 مرحلة قرار تغطي الفوران الحراري (Boilover)، إنقاذ الأماكن المحصورة RIT، عزل ESD، العزل الكهربائي LOTO، وفرز الإصابات.",
            "تسجيل تلقائي في أرشيف الوردية: حفظ نتيجة التمرين والتقدير (A+ إلى D) مباشرة في سجل التدريب ومراجعة ما بعد الحدث للوردية النشطة."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "قياس موضوعي وموثق لكفاءة قادة الورديات الأربع وربط نتائج التمارين تلقائياً بملف الوردية.",
        "pills": [
            ("6 فرضيات حية على الخريطة", "ترسم السحابة وتحرك الآليات تلقائياً حسب المراحل"),
            ("4 مفاجآت ميدانية للمشرف", "اختبار تعامل القائد مع تغير الرياح أو تعطل الصنابير"),
            ("8 اختبارات مصححة تلقائياً", "تقييم فوري بالتقدير مع شرح الإجابة النموذجية")
        ]
    },
    {
        "layout": "split",
        "tag": "11 · 9 حاسبات هندسية (NFPA) وجدول العزل ERG 2024 (#/tools)",
        "title": "9 حاسبات هندسية للإطفاء وجدول مسافات العزل ERG 2024",
        "subtitle": "حسابات فورية خالية من الأخطاء لرغوة الخزانات، ضغط المضخات، الإشعاع الحراري، والمواد الخطرة",
        "image": "ar_09_calculators_erg.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "حاسبة رغوة الخزانات وأحواض الاحتواء (NFPA 11): تحسب تدفق المحلول (لتر/دقيقة وGPM)، كمية المركز، عدد البراميل (200L) والحاويات (1000L)، ومياه التبريد.",
            "حاسبة ضغط المضخة وفاقد الاحتكاك (EPDP): تحسب فاقد الضغط في الخراطيم (38/52/65/100مم) وفرق الارتفاع وضغط القاذف المطلوب (بار/PSI).",
            "حاسبة الإشعاع الحراري: تحسب أنصاف أقطار النطاق الساخن والدافئ والبارد وترسمها مباشرة على خريطة المنشأة بضغطة زر.",
            "مدة عمل أسطوانة SCBA وجدول ERG 2024: حساب وقت العمل الآمن ومسافات العزل النهارية والليلية للغاز المسال وLPG وH2S والكلور والأمونيا."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "القضاء التام على الأخطاء الحسابية تحت ضغط الحادث وإرسال دوائر الخطر المحسوبة مباشرة إلى الخريطة.",
        "pills": [
            ("9 حاسبات هندسية معتمدة", "الرغوة، الخزانات، المضخات، التنفس، الإشعاع، المياه، التدفق، الخراطيم، الوحدات"),
            ("رسم مباشر على الخريطة", "إرسال دوائر الإشعاع الحراري فوراً إلى خريطة المنشأة"),
            ("جداول ERG 2024 و SDS", "بحث فوري بأرقام UN ومعدات الوقاية ومسافات الإخلاء")
        ]
    },
    {
        "layout": "split",
        "tag": "12 · طواقم الآليات، تدقيق NFPA، وتقارير الورديات (#/equipment و #/reports)",
        "title": "فحص الآليات وطواقمها، تدقيق NFPA، والتقارير المؤرشفة بالوردية",
        "subtitle": "قوائم فحص المقصورات، تحديد طاقم كل آلية، تدقيق 12 معيار NFPA، وتقارير ثنائية اللغة مصنفة بالوردية",
        "image": "ar_10_nfpa_reports.png",
        "box_title": "أبرز القدرات المعروضة:",
        "bullets": [
            "فحص مقصورات الآليات وتحديد الطاقم المستلم: فحص جاهزية سيارة الإطفاء E-01 والإنقاذ R-01 والمواد الخطرة HM-TR-01 مع تسجيل الضابط والسائق والإطفائيين.",
            "التدقيق الذاتي لمعايير NFPA (12 بنداً): تقييم امتثال المنشأة لـ 12 معيار NFPA وتوليد إجراءات تصحيحية (CAPA) بضغطة زر لأي ملاحظة.",
            "10 أنواع من التقارير الرسمية (عربي / إنجليزي / مزدوج): تشمل ملفات الورديات المسجلة تلقائياً كل 12 ساعة، حزمة إيجاز المشرف، تسليم الوردية، وICS-214.",
            "فلترة التقارير حسب اسم الوردية: استعراض وتصدير تقارير وردية ALPHA أو BRAVO أو CHARLIE أو DELTA بصيغ PDF وExcel وCSV وJSON."
        ],
        "impact_label": "الفائدة للمشرف:",
        "impact_text": "توثيق رسمي كامل لجاهزية الآليات وطواقمها، وسهولة مراجعة تقارير أي وردية للتدقيق الداخلي أو الخارجي.",
        "pills": [
            ("تحديد طاقم كل آلية", "توثيق الضابط والسائق ورجال الإطفاء لكل سيارة"),
            ("تدقيق NFPA (12 بنداً)", "تحويل أي ملاحظة تدقيق إلى إجراء تصحيحي CAPA فوراً"),
            ("فلترة التقارير بالوردية", "عرض وتصدير تقارير ألفا وبرافو وتشارلي ودلتا بضغطة زر")
        ]
    },
    {
        "layout": "cards4",
        "tag": "13 · البنية التحتية بدون إنترنت، الأمان، وخطة التشغيل السريعة",
        "title": "العمل الكامل بدون إنترنت، الأمان الرقمي، وخطة التعميم (3 خطوات)",
        "subtitle": "لا تحتاج إلى خوادم خارجية أو إعدادات معقدة — تعمل فوراً من المتصفح أو من ملف HTML محمول واحد",
        "cards": [
            {
                "head": "1. تطبيق PWA بدون إنترنت + ملف HTML محمول ومستقل",
                "color": "38BDF8",
                "border": "0284C7",
                "items": [
                    "تعمل المنصة 100% بدون إنترنت كتطبيق قابل للتثبيت أو كملف HTML محمول واحد (761 كيلوبايت) يعمل من أي ذاكرة USB.",
                    "زر «حفظ نسخة HTML محمولة» يدمج البرنامج بالكامل مع جميع سجلات الورديات والخريطة المخصصة في ملف واحد."
                ]
            },
            {
                "head": "2. مزامنة متعددة الأجهزة (رمز QR و USB وشبكة محلية LAN SSE)",
                "color": "F97316",
                "border": "EA580C",
                "items": [
                    "تبادل حزم المزامنة الميدانية بين الأجهزة اللوحية بدون شبكة عبر رمز QR أو ملف JSON في ثوانٍ.",
                    "عند الاتصال بالشبكة المحلية للمحطة (LAN)، تتحدث جميع الشاشات والأجهزة اللوحية لحظياً وتلقائياً."
                ]
            },
            {
                "head": "3. سجل تدقيق مشفر SHA-256 ونسخ احتياطي محمي AES-GCM",
                "color": "4ADE80",
                "border": "16A34A",
                "items": [
                    "كل عملية موثقة بسلسلة تجزئة رقمية (FIPS 180-4 SHA-256) تكشف أي تلاعب بالسجلات بضغطة زر.",
                    "صلاحيات محددة لكل دور (مسؤول، قائد، سلامة، إطفائي، عرض فقط) مع حماية PIN ونسخ احتياطي مشفر بكلمة مرور."
                ]
            },
            {
                "head": "4. خطة التشغيل السريعة للمشرفين (3 خطوات بسيطة)",
                "color": "A78BFA",
                "border": "7C3AED",
                "items": [
                    "الخطوة 1 (اليوم 1): فتح ملف المنصة المحمول على شاشة غرفة التحكم (ECC) وجهاز قائد الوردية.",
                    "الخطوة 2 (الأسبوع 1): إدخال أسماء طواقم الـ 4 ورديات (ألفا/برافو/تشارلي/دلتا) وتطبيق الروتين اليومي وفحص الآليات.",
                    "الخطوة 3 (بشكل مستمر): مراجعة ملفات الورديات المؤرشفة تلقائياً كل 12 ساعة (عند 06:00 صباحاً و18:00 مساءً)."
                ]
            }
        ],
        "footer_box": "جاهزة للتشغيل الميداني الفوري — اجتازت 55/55 فحصاً آلياً بنجاح (100% بدون إنترنت وثنائية اللغة)."
    }
]


def create_html_deck(output_path, slides, rtl=False):
    """Creates a self-contained interactive HTML slide deck with embedded base64 images, keyboard/click navigation, fullscreen mode, and PDF print."""
    dir_attr = "rtl" if rtl else "ltr"
    lang_attr = "ar" if rtl else "en"
    slide_html_list = []
    nav_options = []
    total = len(slides)

    for idx, sl in enumerate(slides, start=1):
        nav_options.append(f'<option value="slide-{idx}">{idx:02d}. {xml_esc(sl["title"])}</option>')
        img_tag = ""
        if sl.get("image"):
            b64 = base64.b64encode(open(os.path.join(SHOT_DIR, sl["image"]), "rb").read()).decode("ascii")
            img_tag = f'<img class="shot" src="data:image/png;base64,{b64}" alt="{xml_esc(sl["title"])}">'

        layout = sl.get("layout", "split")
        body_html = ""
        if layout == "hero":
            bullets = "".join(f"<li>{xml_esc(b)}</li>" for b in sl["bullets"])
            kpis = "".join(
                f'<div class="kpi"><b>{xml_esc(k[0])}</b><span>{xml_esc(k[1])}</span><small>{xml_esc(k[2])}</small></div>'
                for k in sl.get("kpis", [])
            )
            body_html = f"""
            <div class="split hero-grid">
              <div class="panel"><h3>{xml_esc(sl["box_title"])}</h3><ul>{bullets}</ul></div>
              <div class="shot-wrap">{img_tag}</div>
            </div>
            <div class="kpi-row">{kpis}</div>"""
        elif layout == "cards4":
            cards = "".join(
                f'<div class="card4"><h3>{xml_esc(c["head"])}</h3><ul>' +
                "".join(f"<li>{xml_esc(it)}</li>" for it in c["items"]) +
                "</ul></div>"
                for c in sl.get("cards", [])
            )
            foot = f'<div class="takeaway">{xml_esc(sl.get("footer_box", ""))}</div>' if sl.get("footer_box") else ""
            body_html = f'<div class="grid4">{cards}</div>{foot}'
        else:
            bullets = "".join(f"<li>{xml_esc(b)}</li>" for b in sl["bullets"])
            pills = "".join(
                f'<div class="pill"><b>{xml_esc(p[0])}</b><span>{xml_esc(p[1])}</span></div>'
                for p in sl.get("pills", [])
            )
            body_html = f"""
            <div class="split">
              <div class="panel">
                <div>
                  <h3>{xml_esc(sl["box_title"])}</h3>
                  <ul>{bullets}</ul>
                </div>
                <div class="impact"><b>{xml_esc(sl.get("impact_label", ""))}</b> {xml_esc(sl.get("impact_text", ""))}</div>
              </div>
              <div class="shot-wrap">{img_tag}</div>
            </div>
            <div class="pill-row">{pills}</div>"""

        slide_html_list.append(f"""
        <section class="slide" id="slide-{idx}" data-idx="{idx}">
          <div class="topbar"></div>
          <header class="hdr">
            <div class="hdr-top">
              <div class="tag">{xml_esc(sl["tag"])}</div>
              <span class="sl-badge">{'شريحة' if rtl else 'SLIDE'} {idx:02d} / {total:02d}</span>
            </div>
            <h1>{xml_esc(sl["title"])}</h1>
            <p>{xml_esc(sl["subtitle"])}</p>
          </header>
          {body_html}
          <footer class="ftr">Fire Rescue Mobile Command Center V5.6 · {idx} / {total}</footer>
        </section>""")

    other_deck = "Fire_Rescue_Command_Center_V5_Proposal_EN.html" if rtl else "Fire_Rescue_Command_Center_V5_Proposal_AR.html"
    other_label = "🌐 English Version" if rtl else "🌐 النسخة العربية"

    html = f"""<!doctype html>
<html lang="{lang_attr}" dir="{dir_attr}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{xml_esc(slides[0]["title"])}</title>
<style>
  *{{box-sizing:border-box}}
  body{{margin:0;background:#030811;color:#ecf2f9;font-family:"Segoe UI",Tahoma,system-ui,sans-serif;scroll-behavior:smooth}}
  .toolbar{{position:sticky;top:0;z-index:99;background:rgba(7,16,29,.95);backdrop-filter:blur(10px);padding:10px 24px;border-bottom:1px solid #1e3a5f;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}}
  .tb-group{{display:flex;align-items:center;gap:8px;flex-wrap:wrap}}
  .toolbar select{{background:#0e1b2e;color:#fff;border:1px solid #274973;padding:7px 12px;border-radius:7px;font-weight:600;font-size:13px}}
  .toolbar button,.toolbar a.btn-link{{background:#ea580c;color:#fff;border:0;padding:8px 14px;border-radius:7px;font-weight:700;cursor:pointer;text-decoration:none;font-size:13px;display:inline-flex;align-items:center;gap:6px}}
  .toolbar button.sec,.toolbar a.btn-link.sec{{background:#10233d;border:1px solid #2b507e;color:#38bdf8}}
  .deck{{max-width:1380px;margin:22px auto;display:grid;gap:30px;padding:0 16px 40px}}
  .slide{{aspect-ratio:16/9;background:#07101d;border:1px solid #1e3a5f;border-radius:14px;padding:24px 30px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;box-shadow:0 18px 44px rgba(0,0,0,.65)}}
  .topbar{{position:absolute;top:0;left:0;right:0;height:7px;background:linear-gradient(90deg,#ea580c,#3898ec)}}
  .hdr{{background:#0e1b2e;border:1px solid #1e3a5f;border-radius:10px;padding:11px 18px}}
  .hdr-top{{display:flex;justify-content:space-between;align-items:center;gap:8px}}
  .hdr .tag{{color:#f97316;font-size:12px;font-weight:800;letter-spacing:.4px}}
  .sl-badge{{background:#132742;color:#38bdf8;border:1px solid #274973;padding:2px 9px;border-radius:99px;font-size:11px;font-weight:700}}
  .hdr h1{{margin:3px 0;font-size:23.5px;color:#fff}}
  .hdr p{{margin:0;font-size:13.2px;color:#94a3b8}}
  .split{{display:grid;grid-template-columns:4.9fr 7.6fr;gap:18px;flex:1;margin:12px 0;min-height:0}}
  .panel{{background:#101e33;border:1px solid #264770;border-radius:10px;padding:15px 18px;display:flex;flex-direction:column;justify-content:space-between}}
  .panel h3{{margin:0 0 8px;color:#f97316;font-size:16.5px}}
  .panel ul{{margin:0;padding-inline-start:20px;display:grid;gap:7px;font-size:13.2px;line-height:1.43;color:#e2e8f0}}
  .impact{{margin-top:10px;padding:9px 12px;background:#0b2239;border-inline-start:4px solid #4ade80;border-radius:6px;font-size:12.3px}}
  .impact b{{color:#4ade80;display:block;margin-bottom:2px}}
  .shot-wrap{{display:flex;align-items:center;justify-content:center;background:#050c17;border:2px solid #3898ec;border-radius:10px;overflow:hidden;min-height:0}}
  .shot{{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}}
  .kpi-row{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}}
  .kpi{{background:#0f1d31;border:1px solid #274973;border-radius:10px;padding:10px 12px;text-align:center}}
  .kpi b{{display:block;font-size:20px;color:#f97316}}
  .kpi span{{display:block;font-size:12.5px;font-weight:700;color:#fff;margin-top:2px}}
  .kpi small{{display:block;font-size:11px;color:#94a3b8;margin-top:2px}}
  .pill-row{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}}
  .pill{{background:#0d1b2e;border:1px solid #1f3b5c;border-radius:9px;padding:9px 14px}}
  .pill b{{display:block;font-size:13px;color:#38bdf8}}
  .pill span{{font-size:11.5px;color:#cbd5e1}}
  .grid4{{display:grid;grid-template-columns:1fr 1fr;gap:14px;flex:1;margin:12px 0}}
  .card4{{background:#101e33;border:1px solid #264770;border-radius:10px;padding:15px 18px}}
  .card4 h3{{margin:0 0 10px;color:#f97316;font-size:16px}}
  .card4 ul{{margin:0;padding-inline-start:20px;display:grid;gap:8px;font-size:13.2px;line-height:1.45}}
  .takeaway{{background:#0d2238;border:1px solid #3898ec;border-radius:9px;padding:10px 16px;text-align:center;font-weight:700;color:#38bdf8;font-size:13.8px}}
  .ftr{{font-size:11px;color:#64748b;text-align:end;margin-top:4px}}
  @media print{{
    body{{background:#07101d}}
    .toolbar{{display:none}}
    .deck{{margin:0;padding:0;max-width:none;gap:0}}
    .slide{{page-break-after:always;border-radius:0;border:0;width:100vw;height:100vh}}
    @page{{size:landscape;margin:0}}
  }}
</style>
</head>
<body>
  <div class="toolbar">
    <div class="tb-group">
      <b>🔥 {xml_esc(slides[0]["title"])} — {'العرض التنفيذي الشامل (14 شريحة)' if rtl else 'Executive Presentation Deck (14 Slides)'}</b>
    </div>
    <div class="tb-group">
      <select id="slideJump" aria-label="Jump to slide" onchange="document.getElementById(this.value).scrollIntoView({{behavior:'smooth'}})">
        {''.join(nav_options)}
      </select>
      <button class="sec" onclick="stepSlide(-1)">◀ {'السابق' if rtl else 'Prev'}</button>
      <button class="sec" onclick="stepSlide(1)">{'التالي' if rtl else 'Next'} ▶</button>
      <a class="btn-link sec" href="{other_deck}">{other_label}</a>
      <button onclick="window.print()">🖨️ {'طباعة / حفظ PDF' if rtl else 'Print / Save as PDF'}</button>
    </div>
  </div>
  <div class="deck">
    {''.join(slide_html_list)}
  </div>
  <script>
    let curSlide = 1;
    const totalSlides = {total};
    function stepSlide(delta) {{
      curSlide = Math.max(1, Math.min(totalSlides, curSlide + delta));
      const el = document.getElementById('slide-' + curSlide);
      if (el) {{
        el.scrollIntoView({{ behavior: 'smooth' }});
        document.getElementById('slideJump').value = 'slide-' + curSlide;
      }}
    }}
    document.addEventListener('keydown', (e) => {{
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {{ e.preventDefault(); stepSlide(1); }}
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {{ e.preventDefault(); stepSlide(-1); }}
    }});
  </script>
</body>
</html>"""
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html)


if __name__ == "__main__":
    en_pptx = os.path.join(BASE_DIR, "Fire_Rescue_Command_Center_V5_Proposal_EN.pptx")
    ar_pptx = os.path.join(BASE_DIR, "Fire_Rescue_Command_Center_V5_Proposal_AR.pptx")
    en_html = os.path.join(BASE_DIR, "Fire_Rescue_Command_Center_V5_Proposal_EN.html")
    ar_html = os.path.join(BASE_DIR, "Fire_Rescue_Command_Center_V5_Proposal_AR.html")

    create_pptx(en_pptx, SLIDES_EN, rtl=False)
    create_pptx(ar_pptx, SLIDES_AR, rtl=True)
    create_html_deck(en_html, SLIDES_EN, rtl=False)
    create_html_deck(ar_html, SLIDES_AR, rtl=True)

    print("Generated EN PPTX:", en_pptx, f"({os.path.getsize(en_pptx):,} bytes)")
    print("Generated AR PPTX:", ar_pptx, f"({os.path.getsize(ar_pptx):,} bytes)")
    print("Generated EN HTML:", en_html, f"({os.path.getsize(en_html):,} bytes)")
    print("Generated AR HTML:", ar_html, f"({os.path.getsize(ar_html):,} bytes)")
