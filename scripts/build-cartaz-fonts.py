#!/usr/bin/env python3
"""Build original CC0 sign-painter typefaces; no external outlines are used.

Build dependencies: fonttools, shapely. Optional specimen: Pillow.
Run from any directory: python3 scripts/build-cartaz-fonts.py [--specimen PATH]
All coordinates below are original centerlines. A flat, angled brush footprint
is swept along them, then the outlines are united before writing TrueType.
"""
from __future__ import annotations

import argparse
from pathlib import Path
import unicodedata

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely import affinity
from shapely.geometry import MultiPoint, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'data' / 'fonts'


def path(*commands):
    """Sample our own quadratic/cubic paths with an 18-unit maximum step."""
    points = []
    for command in commands:
        kind, *v = command
        if kind in ('M', 'L'):
            points.append(tuple(v))
            continue
        start = points[-1]
        if kind == 'Q':
            control, end = v[:2], v[2:]
            steps = max(8, int((abs(start[0]-end[0])+abs(start[1]-end[1]))/18))
            for i in range(1, steps+1):
                t = i/steps
                points.append(tuple((1-t)**2*start[j]+2*(1-t)*t*control[j]+t*t*end[j] for j in range(2)))
        elif kind == 'C':
            a, b, end = v[:2], v[2:4], v[4:]
            steps = max(12, int((abs(start[0]-end[0])+abs(start[1]-end[1]))/18))
            for i in range(1, steps+1):
                t = i/steps
                points.append(tuple((1-t)**3*start[j]+3*(1-t)**2*t*a[j]+3*(1-t)*t*t*b[j]+t**3*end[j] for j in range(2)))
    return points


def line(*points):
    return list(points)


# Cap height is 700. The small asymmetric differences are deliberate: optical
# balance and the movement of a loaded flat brush, rather than a geometric grid.
LETTERS = {
    'A': (560, [line((45,20),(246,675),(300,683),(525,20)), line((127,251),(435,268))]),
    'B': (530, [line((70,20),(62,680)), path(('M',65,677),('C',567,738,538,353,77,375)), path(('M',86,374),('C',584,448,583,-55,74,32))]),
    'C': (525, [path(('M',467,588),('C',290,827,35,657,45,342),('C',52,39,318,-95,486,125))]),
    'D': (555, [line((66,20),(62,680)), path(('M',62,677),('C',644,764,635,-40,72,27))]),
    'E': (485, [line((68,23),(60,676)), line((62,677),(445,686)), line((71,370),(407,381)), line((70,31),(455,37))]),
    'F': (475, [line((69,20),(60,679)), line((62,679),(442,686)), line((69,379),(398,391))]),
    'G': (565, [path(('M',489,586),('C',301,819,31,675,45,340),('C',52,29,319,-91,499,115)), line((501,97),(498,347),(317,347))]),
    'H': (555, [line((60,22),(58,679)), line((487,29),(477,690)), line((67,343),(477,359))]),
    'I': (165, [line((78,18),(72,686))]),
    'J': (415, [line((71,681),(345,687)), path(('M',332,681),('L',339,199),('C',343,-16,135,-38,57,111))]),
    'K': (535, [line((61,20),(57,681)), line((483,688),(95,323),(498,23))]),
    'L': (470, [line((63,682),(70,25),(444,35))]),
    'M': (700, [line((53,23),(56,676),(111,680),(352,179),(569,680),(620,687),(650,24))]),
    'N': (580, [line((57,23),(59,675),(104,679),(507,30),(513,688))]),
    'O': (560, [path(('M',284,690),('C',-15,691,-23,32,254,12),('C',561,-12,574,684,284,690))]),
    'P': (520, [line((64,20),(61,676)), path(('M',62,674),('C',589,771,570,302,77,343))]),
    'Q': (570, [path(('M',284,690),('C',-15,691,-23,32,254,12),('C',561,-12,574,684,284,690)), line((323,179),(542,-16))]),
    'R': (550, [line((64,20),(61,676)), path(('M',62,674),('C',579,769,567,316,78,352)), line((255,350),(517,20))]),
    'S': (510, [path(('M',456,585),('C',252,795,26,654,58,484),('C',86,337,426,392,454,215),('C',493,-14,164,-52,52,112))]),
    'T': (510, [line((35,678),(480,688)), line((257,672),(267,19))]),
    'U': (555, [path(('M',58,680),('L',66,226),('C',70,-57,485,-49,484,231),('L',480,689))]),
    'V': (545, [line((39,678),(252,23),(298,21),(513,687))]),
    'W': (760, [line((38,680),(191,21),(230,19),(390,524),(525,22),(566,23),(726,690))]),
    'X': (540, [line((48,680),(502,22)), line((494,686),(48,17))]),
    'Y': (530, [line((39,679),(263,347),(497,687)), line((263,347),(268,20))]),
    'Z': (500, [line((39,677),(455,686),(55,27),(466,37))]),
}

DIGITS = {
    '0': (540, [path(('M',279,675),('C',38,677,-31,69,218,29),('C',511,-18,557,682,279,675))]),
    '1': (330, [line((25,526),(227,675),(210,26))]),
    '2': (530, [path(('M',35,545),('C',272,815,572,653,434,439),('C',351,312,164,163,52,43)), path(('M',53,41),('Q',291,63,480,24))]),
    '3': (530, [path(('M',44,570),('C',262,779,565,671,440,483),('Q',390,414,267,360),('C',571,491,568,132,378,48),('Q',191,-34,38,98))]),
    '4': (540, [line((422,26),(439,674),(382,674),(37,257),(484,259))]),
    '5': (530, [line((467,675),(118,674),(72,379)), path(('M',72,380),('C',362,547,552,341,432,147),('C',332,-20,146,4,35,95))]),
    '6': (535, [path(('M',414,661),('C',162,623,-29,263,83,103),('C',220,-98,510,55,460,286),('C',420,478,161,365,71,171))]),
    '7': (510, [line((30,675),(468,675),(148,25)), line((126,342),(370,330))]),
    '8': (535, [path(('M',271,374),('C',-18,493,98,723,324,681),('C',559,637,473,436,271,374),('C',-39,274,13,-34,278,24),('C',545,82,549,296,271,374))]),
    '9': (535, [path(('M',468,491),('C',492,721,196,733,88,580),('C',-29,416,170,248,333,381),('Q',422,452,459,570)), path(('M',458,570),('Q',458,273,197,26))]),
}


def brush(strokes, price=False):
    # An original parallelogram nib creates the diagonal starts and finishes.
    # Price numerals use a much broader, more loaded brush.
    nib = [(-52,-34),(55,-8),(58,38),(-54,12)]
    if price:
        nib = [(-78,-49),(78,-22),(85,43),(-76,23)]
    swept = []
    for stroke in strokes:
        if len(stroke) == 1:
            swept.append(Polygon([(stroke[0][0]+x,stroke[0][1]+y) for x,y in nib]))
        for a,b in zip(stroke,stroke[1:]):
            swept.append(MultiPoint([(p[0]+x,p[1]+y) for p in (a,b) for x,y in nib]).convex_hull)
    result = unary_union(swept)
    # A tiny lean belongs to the price hand; product lettering stays upright.
    if price:
        result = affinity.affine_transform(result,[1,.045,0,1,0,0])
    return result


def punctuation(char, price=False):
    p = lambda *pts: Polygon(pts)
    dot = p((55,-2),(133,9),(139,78),(60,67))
    if char == '.': return dot,195
    if char == ',': return p((60,68),(142,79),(114,-64),(42,-100),(70,2)),195
    if char == ':': return unary_union([affinity.translate(dot,yoff=115),affinity.translate(dot,yoff=430)]),195
    if char == ';': return unary_union([affinity.translate(dot,yoff=430),p((60,190),(142,201),(114,58),(42,22),(70,124))]),195
    if char in '-–—': return brush([line((45,310),(290 if char=='-' else 480,325))]),345 if char=='-' else 540
    if char in "'\"‘’“”":
        part=p((52,700),(130,711),(110,558),(49,532),(68,630))
        if char in '\"“”': part=unary_union([part,affinity.translate(part,xoff=139)])
        return part,200 if char in "'‘’" else 330
    if char == '!': return unary_union([brush([line((91,251),(103,689))]),dot]),200
    if char == '?': return unary_union([brush([path(('M',53,567),('C',178,775,461,700,381,488),('Q',352,408,217,339),('L',211,225))]),affinity.translate(dot,xoff=121)]),450
    if char == '/': return brush([line((45,9),(357,692))]),410
    if char == '\\': return brush([line((45,692),(357,9))]),410
    if char == '%':
        oval=brush([path(('M',115,687),('C',-25,685,4,432,120,437),('C',250,443,257,687,115,687))])
        return unary_union([oval,affinity.translate(oval,xoff=325,yoff=-429),brush([line((40,10),(488,690))])]),550
    if char == '$':
        return unary_union([brush(LETTERS['S'][1],price),brush([line((245,-77),(258,777))])]),570
    if char in '()[]{}':
        left=char in '([{'
        if char in '()': shape=brush([path(('M',222,749),('C',22,495,27,163,218,-70))])
        elif char in '[]': shape=brush([line((227,748),(92,749),(96,-65),(228,-63))])
        else: shape=brush([path(('M',230,750),('Q',85,754,104,510),('Q',102,373,43,345),('Q',120,298,108,158),('Q',82,-66,231,-65))])
        return (shape if left else affinity.scale(shape,xfact=-1,yfact=1,origin=(150,0))),320
    if char == '+': return brush([line((50,338),(444,347)),line((247,139),(247,556))]),500
    if char == '=': return brush([line((45,240),(438,246)),line((45,431),(438,437))]),500
    if char == '_': return brush([line((30,-75),(445,-71))]),490
    if char == '*': return brush([line((70,430),(316,621)),line((67,619),(318,430)),line((192,380),(192,674))]),390
    if char == '#': return brush([line((173,45),(232,678)),line((374,47),(433,680)),line((63,257),(501,269)),line((80,463),(518,475))]),580
    if char == '&': return brush([path(('M',490,53),('L',167,472),('C',28,666,339,779,348,579),('C',355,451,10,371,70,136),('C',121,-50,431,-4,480,329))]),550
    if char == '@': return brush([path(('M',429,408),('C',448,625,192,560,170,346),('C',148,117,430,146,429,408),('L',429,233),('C',440,105,590,257,563,454),('C',526,849,18,733,18,335),('C',18,12,394,-87,559,65))]),650
    if char in '<>':
        shape=brush([line((364,586),(62,343),(366,97))])
        return (shape if char=='<' else affinity.scale(shape,xfact=-1,yfact=1,origin=(214,0))),450
    if char == '|': return brush([line((85,-64),(85,760))]),210
    if char in '^~`':
        if char=='^': return brush([line((45,548),(196,701),(352,552))]),410
        if char=='`': return brush([line((98,714),(204,553))]),290
        return brush([path(('M',43,571),('Q',115,683,217,603),('Q',304,535,376,638))]),430
    if char == '…': return unary_union([affinity.translate(dot,xoff=i*170) for i in range(3)]),530
    if char == '•': return affinity.translate(dot,xoff=15,yoff=300),225
    if char == '×': return brush([line((55,175),(380,526)),line((55,526),(380,175))]),450
    if char == 'º':
        shape=brush([path(('M',138,691),('C',-6,697,-5,452,134,448),('C',268,448,279,686,138,691))])
        return shape,310
    if char == 'ª':
        shape=brush([path(('M',138,691),('C',-6,697,-5,452,134,448),('C',268,448,279,686,138,691)),line((235,686),(235,445))])
        return shape,310
    return None


def accent(mark, width):
    cx=width*.5
    if mark == '\u0301': return brush([line((cx-45,791),(cx+77,929))])
    if mark == '\u0300': return brush([line((cx+50,791),(cx-65,929))])
    if mark == '\u0302': return brush([line((cx-110,800),(cx,909),(cx+114,805))])
    if mark == '\u0303': return brush([path(('M',cx-140,830),('Q',cx-70,935,cx+8,857),('Q',cx+83,785,cx+146,901))])
    if mark == '\u0308': return unary_union([Polygon([(cx-128,810),(cx-52,817),(cx-49,883),(cx-126,877)]),Polygon([(cx+55,817),(cx+132,825),(cx+136,890),(cx+57,882)])])
    if mark == '\u0327': return brush([path(('M',cx+21,-20),('L',cx-31,-100),('Q',cx+107,-76,cx+74,-184),('Q',cx+25,-239,cx-65,-191))])
    if mark == '\u030a': return brush([path(('M',cx,796),('C',cx-130,796,cx-127,959,cx,959),('C',cx+121,957,cx+124,796,cx,796))])
    return None


def glyph_outline(geometry):
    pen=TTGlyphPen(None)
    if geometry is None or geometry.is_empty: return pen.glyph()
    polygons=[geometry] if geometry.geom_type=='Polygon' else geometry.geoms
    for polygon in polygons:
        # TrueType clockwise outer contours, counter-clockwise counters.
        from shapely.geometry.polygon import orient
        polygon=orient(polygon,sign=-1)
        for ring in [polygon.exterior,*polygon.interiors]:
            coords=list(ring.coords)[:-1]
            if len(coords)<3: continue
            pen.moveTo(tuple(round(v) for v in coords[0]))
            for point in coords[1:]: pen.lineTo(tuple(round(v) for v in point))
            pen.closePath()
    return pen.glyph()


def make_font(price=False):
    family='Suburban Preco' if price else 'Suburban Cartaz'
    glyphs={'.notdef': glyph_outline(Polygon([(40,0),(40,700),(450,700),(450,0)],holes=[[(110,85),(380,85),(380,615),(110,615)]]))}
    metrics={'.notdef':(520,40)}
    cmap={}
    characters=''.join(chr(i) for i in range(32,127))+''.join(chr(i) for i in range(160,256))+'–—‘’“”…•'
    for char in characters:
        cp=ord(char); name=f'uni{cp:04X}'
        geometry=None; advance=310
        if char in ' \u00a0': pass
        else:
            upper=char.upper()
            decomposed=unicodedata.normalize('NFD',upper)
            base=decomposed[0]
            if base in LETTERS:
                advance, strokes=LETTERS[base]
                geometry=brush(strokes)
                for mark in decomposed[1:]:
                    decoration=accent(mark,advance)
                    if decoration is not None: geometry=unary_union([geometry,decoration])
                # This display face deliberately has capital-shaped lowercase.
                if char.islower():
                    geometry=affinity.scale(geometry,xfact=.82,yfact=.82,origin=(0,0));advance*=.82
            elif base in DIGITS:
                advance, strokes=DIGITS[base]
                geometry=brush(strokes,price=price)
            else:
                result=punctuation(char,price)
                if result is not None: geometry,advance=result
                else:
                    # Symbols not used in Portuguese text remain explicit missing
                    # glyphs rather than falsely claiming an empty supported glyph.
                    continue
        if geometry is not None:
            # Exact side bearings include accents/brush overshoot.
            minimum=geometry.bounds[0]
            geometry=affinity.translate(geometry,xoff=36-minimum)
            advance=max(advance+65,geometry.bounds[2]+36)
        glyphs[name]=glyph_outline(geometry)
        metrics[name]=(round(advance),36 if geometry is not None else 0)
        cmap[cp]=name
    order=list(glyphs)
    fb=FontBuilder(1000,isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=1050,descent=-280)
    fb.setupNameTable({'familyName':family,'styleName':'Regular','uniqueFontIdentifier':f'Suburban: {family} Regular: 1.000','fullName':f'{family} Regular','psName':family.replace(' ','')+'-Regular','version':'Version 1.000','copyright':'Original outlines dedicated to the public domain under CC0 1.0 Universal.','licenseDescription':'CC0 1.0 Universal Public Domain Dedication.','licenseInfoURL':'https://creativecommons.org/publicdomain/zero/1.0/'})
    fb.setupOS2(sTypoAscender=1050,sTypoDescender=-280,sTypoLineGap=0,usWinAscent=1050,usWinDescent=280,sxHeight=574,sCapHeight=700,usWeightClass=400,fsType=0)
    fb.setupPost()
    fb.setupMaxp()
    fb.font['head'].created=fb.font['head'].modified=3879792000 # 2026-12-11 UTC, deterministic.
    destination=OUTPUT/('suburban-preco.ttf' if price else 'suburban-cartaz.ttf')
    fb.save(destination)
    print(f'{destination.relative_to(ROOT)}: {len(cmap)} characters, {destination.stat().st_size} bytes')


def specimen(destination):
    from PIL import Image, ImageDraw, ImageFont
    image=Image.new('RGB',(1600,1360),'#fff31a'); draw=ImageDraw.Draw(image)
    cartaz=lambda size:ImageFont.truetype(str(OUTPUT/'suburban-cartaz.ttf'),size)
    preco=lambda size:ImageFont.truetype(str(OUTPUT/'suburban-preco.ttf'),size)
    draw.text((55,20),'SUBURBAN CARTAZ / PREÇO',font=cartaz(73),fill='#d01b21')
    draw.text((55,135),'ABCDEFGHIJKLMNOPQRSTUVWXYZ',font=cartaz(64),fill='#191714')
    draw.text((55,232),'AÇAÍ • PÃO • AÇÚCAR • CAFÉ',font=cartaz(80),fill='#191714')
    draw.text((55,352),'0123456789  R$ % , . ! ?',font=preco(100),fill='#d01b21')
    draw.line((55,534,1545,534),fill='#d01b21',width=4)
    draw.text((65,551),'BANANA',font=cartaz(131),fill='#191714')
    draw.text((65,738),'PRATA / KG',font=cartaz(55),fill='#191714')
    draw.text((720,535),'2',font=preco(405),fill='#d01b21')
    draw.text((1030,586),',50',font=preco(191),fill='#d01b21')
    draw.text((680,868),'R$',font=cartaz(60),fill='#d01b21')
    draw.line((55,1014,1545,1014),fill='#d01b21',width=4)
    draw.text((55,1038),'Ã Â Á À É Ê Í Ó Ô Õ Ú Ü Ç',font=cartaz(65),fill='#191714')
    draw.text((55,1160),'(1.234,56)  150%  + - / : ;',font=preco(75),fill='#d01b21')
    destination=Path(destination);destination.parent.mkdir(parents=True,exist_ok=True)
    image.save(destination)
    print(destination)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--specimen',type=Path,help='Optionally render a PNG specimen (requires Pillow).')
    args=parser.parse_args()
    OUTPUT.mkdir(parents=True,exist_ok=True)
    make_font();make_font(price=True)
    if args.specimen:specimen(args.specimen)
