"""Build web/public/ABS-2E-Quick-Reference.pdf, the one-page reference sheet.

This PDF used to be produced ad hoc, with no generator kept, so every correction
meant rebuilding it from scratch and guessing at the previous layout. It is a
script now: edit CONTENT below, re-run, commit the result.

    python scripts/make-quick-reference.py

Two things this file is strict about.

RULES TEXT IS VERBATIM. Every rule string here is transcribed word for word from
the published Quick Reference. Do not tighten, re-word, or trim one to make the
page fit - change the type size or the layout instead. A shortened rule is a
changed rule, and this sheet is what someone reads at the table.

NO SOLID BARS. Section headings used to be white type reversed out of seven
full-width black rectangles. On screen that reads as structure; printed, it is
seven bands of solid toner across a sheet people run off on a home printer.
Headings are set in the house blue over a hairline rule instead - same reading
order, a fraction of the ink.

Typography is the app's own: Libre Franklin for text, Archivo for the display
headings, converted from the woff2 files the site already serves so the sheet
and the app cannot drift apart.
"""

from __future__ import annotations

import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as RLTTFont
from reportlab.graphics import renderPDF
from reportlab.platypus import (
    FrameBreak,
    BaseDocTemplate,
    Frame,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "web" / "fonts"
OUT = ROOT / "web" / "public" / "ABS-2E-Quick-Reference.pdf"
BUILD = ROOT / "build" / "fonts"

# House palette, matching web/style.css, which takes these from the final
# rulebook's own vector colours (December 2026): teal #28716A, pink #CF57A0 and
# its dark corner shade #C7158D, body ink #231F20. The sheet used to carry the
# app's retired NASA blue and red (#0b3d91, #fc3d21), so it no longer looked
# like the app it ships with.
INK = colors.HexColor("#231f20")
INK2 = colors.HexColor("#393939")
INK3 = colors.HexColor("#525252")
TEAL = colors.HexColor("#28716a")
PINK = colors.HexColor("#cf57a0")
PINK_DEEP = colors.HexColor("#c7158d")
HAIR = colors.HexColor("#c6c6c6")
WORDMARK_SVG = ROOT / "web" / "brand" / "abs-wordmark.svg"

# ---------------------------------------------------------------------------
# Fonts. The site ships woff2; reportlab needs TTF, and fontTools will do the
# conversion losslessly (woff2 is just a compressed wrapper around the same
# glyph data). Converted copies are cached under build/ and are not committed.
# ---------------------------------------------------------------------------
FONTS = {
    "QR": "libre-franklin-500",
    "QR-Bold": "libre-franklin-700",
    "QR-Italic": "libre-franklin-italic",
    "QR-Display": "archivo-800",
}


def register_fonts() -> None:
    BUILD.mkdir(parents=True, exist_ok=True)
    for name, stem in FONTS.items():
        src = FONT_DIR / f"{stem}.woff2"
        if not src.exists():
            sys.exit(f"missing font {src}")
        ttf = BUILD / f"{stem}.ttf"
        if not ttf.exists() or ttf.stat().st_mtime < src.stat().st_mtime:
            f = TTFont(str(src))
            f.flavor = None
            f.save(str(ttf))
        pdfmetrics.registerFont(RLTTFont(name, str(ttf)))
    pdfmetrics.registerFontFamily("QR", normal="QR", bold="QR-Bold", italic="QR-Italic")


# The Mass mark (U+24DC, circled latin small m) is not in Libre Franklin. The
# published sheet prints the symbol, so we substitute a font that has it when
# the machine offers one and fall back to the word otherwise - a fallback that
# is still correct English, never a missing-glyph box.
#
# MS Gothic comes first because it IS the book's mark: the layout's Akzidenz has
# no U+24DC, so InDesign fell back to MS Gothic, and web/icons.ts's MASS_MARK is
# that same glyph outline. Segoe UI Symbol (the old first choice) draws a much
# smaller, thinner circle that printed as an illegible speck at 8.4pt.
MASS_FONT = None
for candidate in (
    "C:/Windows/Fonts/msgothic.ttc",
    "C:/Windows/Fonts/seguisym.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
):
    if Path(candidate).exists():
        try:
            if 0x24DC in TTFont(candidate, fontNumber=0).getBestCmap():
                pdfmetrics.registerFont(RLTTFont("QR-Sym", candidate, subfontIndex=0))
                MASS_FONT = "QR-Sym"
                break
        except Exception:
            pass


def mass(text: str) -> str:
    """Render the circled-m Mass mark, or spell it out if no font has the glyph."""
    if MASS_FONT:
        # A no-break space before the mark keeps "the ship's ⓜ" together: left
        # to wrap, the mark started a line on its own and read as a stray dot.
        text = text.replace(" \u24dc", "&nbsp;\u24dc")
        return text.replace("\u24dc", f'<font face="{MASS_FONT}">\u24dc</font>')
    return text.replace("\u24dc", "Mass")


# ---------------------------------------------------------------------------
# CONTENT - verbatim from the published Quick Reference.
# <b> and <i> are reportlab inline markup and carry the source's own emphasis.
# ---------------------------------------------------------------------------

ROUND_STRUCTURE = [
    ("Command Phase:", "Gain CMD tokens. Make Initiative Check: winner picks who gets Initiative. Loser gets +1 CMD token."),
    ("Jump Phase:", "Take turns. On your turn: Open A Jump Point, Jump In unit (within 6\" of Jump Point), or Pass (take no further turns). If all players have passed, the phase ends."),
    ("Tactical Phase:", "Take turns. On your turn, Drag To Select a battlegroup and activate it, completing each activation step with all units before starting the next step. After activating a unit, give it an Activated token. If all units have activated, the phase ends."),
    ("End Phase:", "Clear Activated tokens. Discard unused CMD tokens."),
]

# Page numbers and "Assign" (the pre-release printed "Assigned" and "Page XX")
# are taken from the final book's own Quick Reference, pp.220-222 (December
# 2026). One exception: the book prints "Page 4" for Mother's Wing, a typo for
# page 48, where the rule actually is.
ACTIVATIONS = [
    ("Movement Step:", "Pivot any amount, then move ahead up to Thrust value. Page 36."),
    ("Passive Attacks Step:", "Suffer Passive Attacks. Page 38."),
    ("Action Step:", "Take one Action. Page 38."),
]

ACTIONS = [
    ("Open Fire (action):", "Attack with all weapon systems. Roll equal or under Silhouette to hit. Target makes shield saves on the dice that hit. Assign unsaved hits to damaged ships first. Page 46."),
    # The published sheet sets Scan's colon outside the bold; reproduced as printed.
    ("Scan (action)", ": Scan a single object or ship within 3\" or collect any/all Free-floating asset tokens within 3\"."),
    ("Scramble Squadrons (action):", "Select one Mass 0 unit carried by the unit and deploy it wholly within 6\". The scrambled unit takes one action and then receives an Activated token."),
    ("Jump Hop (action):", "If all the ships in this unit are within 6\" of a friendly Jump Point, remove all the ships in this unit from play and set them up within 6\" of a friendly Jump Point in another Sector."),
    ("Jump Out (action):", "If all the ships in this unit are within 6\" of a friendly Jump Point, remove all the ships in this unit from play and place them into your Reserves area."),
    ("Resupply (action):", "<i>Utility Ships only</i>. Select a friendly Mass 1, 2 or 3 ship within 3\" to resupply. Until the end of the round, the resupplied ship counts as +1 Mass for the purposes of Blockading, up to a maximum of +\u24dc (where \u24dc is the mass of the resupplied ship)."),
]

COMMANDS = [
    ("All Hands (1 CMD):", "After a friendly unit takes its first action in the Action Step, spend 1 CMD token to take a second (different) action with it."),
    ("Executive Oversight (1 CMD):", "Re-roll one attack die, initiative die or saving throw."),
    ("Power to Engines (1 CMD):", "At the start of a friendly unit's movement step, spend 1 CMD token to move twice during this movement step (pivoting and moving ahead both times)."),
    ("Power to Weapons (1 CMD):", "Before rolling to attack with a friendly unit, spend 1 CMD token to subtract 1 from the result of each attack dice (to a minimum of 1), for the current Salvo. This increases the chance of critical hits but doesn't prevent duds."),
    ("Power to Shields (1 CMD):", "Before rolling Saving Throws with a friendly unit with a Shields value of 1 or more, spend 1 CMD token to add 1 to this unit's Shields value, for the current Salvo only."),
    ("Red Alert (1 CMD):", "When a friendly ship without an Activated token would be destroyed, spend 1 CMD token: it isn't destroyed, and regains 1HP instead. At the end of your next activation, if this ship is still in play, it is reduced to 0HP, and you cannot use Red Alert to save it. If a ship jumps out after using Red Alert, it isn't reduced to 0HP and is saved from destruction, but cannot return to play."),
    ("Requisition (1 CMD):", "<i>Hypergrowth only</i>. When it is your turn to Jump In a unit, you can spend 1 CMD token to form a new unit using the ships in your Shipyard. Pay their cost in Credits. Gather the appropriate miniatures and jump them into play as if they were in your Reserves area."),
]

FORGET = [
    ("Unit Coherence:", "Ships have to stay within 6\" of all other ships in their unit. Page 28."),
    ("Drag To Select a Battlegroup:", "Select an unactivated unit as lead. Select unactivated units within 6\" of the lead unit, with a combined Mass of 10 or less. Page 35."),
    ("Squadron Capacity", ": A unit can carry a number of Squadrons up to twice its Combined Mass. Page 28."),
    ("Attack Dice Damage Values:", "D6 is 1, D8 is 2, D10 is 3, and D12 is 5."),
    ("Primary Arc:", "45° arc of fire to front. Auxiliary Arc: 180° arc of fire to front. Page 42."),
    ("Facilities:", "360° arc of fire. Will Passive attack every unit in range."),
    ("Explosion Check:", "Roll a D6. If you roll equal to or under the ship's \u24dc, it Explodes and all units within 3\" suffers a \u24dcD6 attack, causing 1 damage per hit. Page 47."),
    ("Easy Target:", "If a unit moved less than 3\" and didn't Jump, it is an 'Easy Target': enemy units may re-roll attack dice. Page 37."),
    ("Inertial Strain:", "If any single pivot is more than 90 degrees, ship cannot make Primary attacks. Page 36."),
    ("Mother's Wing:", "radius is 2\u24dc\". Can protect Objectives. Page 48."),
    ("Escort:", "Most ships within 6\". Tie-break on greatest Combined Mass within 6\". Page 23."),
    ("Blockade:", "Greatest Combined Mass within 6\". Tie-break on most ships within 6\". Page 23."),
    ("Gravity Well:", "Jump Points cannot be placed within 9\" of a Planetoid. Units cannot jump within 9\" of a Planetoid."),
]

# Not on the published Quick Reference page, kept from the rulebook because the
# sheet is meant to answer these at the table. VERBATIM, whole sentences from
# the final book (December 2026), each with its page.
#
# These two sections used to be summaries written for the sheet in July 2026
# ("Each 2 or 3 is one success...", "Critical: a natural 1 adds...") - six
# lines that read like rules text but were nobody's words. Found by checking
# every line of the sheet against the book's text; everything else on the
# sheet was already word for word.
INITIATIVE = [
    "Roll a number of D6 equal to your faction's Initiative value. Each roll of a 2 or 3 counts as one success; each roll of a 1 counts as two successes.",
    "The player that rolls the most successes wins the Initiative Check and chooses which player has the Initiative for this round. If two or more players are tied, the tied players sum their dice values: the player with the lowest sum wins the Initiative Check. If still tied, the tied player clockwise from the last player to have Initiative wins the Initiative Check.",
    "The player(s) that didn't win the Initiative Check receive 1 additional CMD token each. Page 30.",
]

# From the official FAQ (planetsmashergames.com/a-billion-suns/abs2e-faq/,
# 2026-12-15), "Can I Stack Commands?", verbatim. Set beside the Commands
# heading. The FAQ's first sentence is kept: without it, "a single CMD token
# during a given Salvo" reads as if Executive Oversight could only be used once
# a Salvo, which the very next FAQ line says is wrong. The parenthetical after
# "different dice" is left off; the sentence stands without it.
COMMANDS_FAQ = [
    'If a Command is worded as "spend 1 CMD" it means "spend exactly 1 CMD and not more".',
    "This means you cannot stack multiple Power To Weapons or Power To Shields commands to gain additional bonuses to your attack or shield rolls. You can only spend a single CMD token during a given Salvo.",
    "You can use Executive Oversight multiple times during the same salvo, to re-roll the same or different dice.",
]

# The bold leads are the book's own headings for each passage.
COMBAT = [
    ("Roll To Hit:", "Attack dice that roll equal to or under the target's Silhouette value are Hits. Page 45."),
    ("Critical Hits:", "Any attack dice that results in a (natural or modified) 1 is a Critical Hit and adds a bonus hit from the same weapon system. Page 45."),
    ("Duds:", "You discard attack dice that rolled a dud (which is a die that rolled the maximum value possible on that die type), even if that die would otherwise have scored a hit. Page 45."),
    ("Saving Throws:", "Each saving throw must use the same type of dice as the weapon system that caused the hit (making it harder to deflect more powerful weapons). Any saving throw that rolls equal to or under the target's Shields value deflects one hit. Duds do not deflect hits. Page 46."),
]

# ---------------------------------------------------------------------------
# Styles
# ---------------------------------------------------------------------------
BODY_SIZE = 8.2
LEAD = 9.4

body = ParagraphStyle(
    "body", fontName="QR", fontSize=BODY_SIZE, leading=LEAD, textColor=INK2,
    alignment=TA_LEFT, spaceAfter=0,
)
entry = ParagraphStyle("entry", parent=body, leftIndent=8.5, firstLineIndent=-8.5, spaceAfter=2.6)
bullet = ParagraphStyle("bullet", parent=body, leftIndent=8.5, firstLineIndent=-8.5, spaceAfter=2.6)
# Headings as the app sets them: Archivo 800 in ink, Title Case, not
# tracked-out blue capitals.
head = ParagraphStyle(
    "head", fontName="QR-Display", fontSize=11, leading=13, textColor=INK,
    spaceBefore=0, spaceAfter=4,
)


def load_wordmark(height: float):
    """The wordmark SVG as a reportlab Drawing, in white, scaled to height."""
    try:
        from svglib.svglib import svg2rlg
    except ImportError:
        sys.exit("svglib is needed for the wordmark: add --with svglib")
    import tempfile
    svg = WORDMARK_SVG.read_text(encoding="utf-8").replace("currentColor", "#ffffff")
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False, encoding="utf-8") as f:
        f.write(svg)
        tmp = f.name
    d = svg2rlg(tmp)
    Path(tmp).unlink()
    k = height / d.height
    d.scale(k, k)
    d.width, d.height = d.width * k, d.height * k
    return d


ICON_DIR = Path(__file__).resolve().parent / "qr-icons"
PHASE_ICONS = ["command", "jump", "tactical", "end"]


def load_icon(name: str, size: float):
    """One of the app's own phase-tab icons (see qr-icons/README.md)."""
    from svglib.svglib import svg2rlg
    d = svg2rlg(str(ICON_DIR / f"{name}.svg"))
    k = size / d.height
    d.scale(k, k)
    d.width, d.height = d.width * k, d.height * k
    return d


def with_icons(paras, names, width, size=9.0):
    """Each paragraph beside its icon, in the app's tab order: an icon column,
    then the numbered line, so the icon marks the phase as the app's rules tabs
    do."""
    gap = size + 4
    out = []
    for para, name in zip(paras, names):
        t = Table([[load_icon(name, size), para]], colWidths=[gap, width - gap])
        t.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (0, 0), 0.4),
            ("TOPPADDING", (1, 0), (1, 0), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        out.append(t)
    return out


faq_note = ParagraphStyle(
    "faq", fontName="QR", fontSize=6.9, leading=8.3, textColor=INK2,
    spaceAfter=2,
)


def commands_head(width):
    """The Commands heading with the FAQ's stacking ruling to its right."""
    note = [Paragraph(t, faq_note) for t in COMMANDS_FAQ]
    note.append(Paragraph('<font color="#525252">FAQ, 15 December 2026</font>', faq_note))
    head_w = 76
    t = Table([[Paragraph("Commands", head), note]], colWidths=[head_w, width - head_w])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        # Smaller type and the space beside the heading set it apart; no rule.
        ("LEFTPADDING", (1, 0), (1, 0), 4),
    ]))
    return t


def section(title: str):
    # Spacing groups the sections; no rule under the heading.
    return [Paragraph(title, head)]


def numbered(rows):
    out = []
    for i, (name, text) in enumerate(rows, 1):
        out.append(Paragraph(
            f'<font color="#28716a"><b>{i}</b></font>&nbsp;&nbsp;'
            f'<b><font color="#231f20">{name}</font></b> {mass(text)}',
            entry,
        ))
    return out


def listed(rows):
    out = []
    for name, text in rows:
        joiner = "" if text.startswith(":") else " "
        out.append(Paragraph(
            f'<font color="#cf57a0">\u2013</font>&nbsp;&nbsp;'
            f'<b><font color="#231f20">{name}</font></b>{joiner}{mass(text)}',
            entry,
        ))
    return out


def plain(items):
    return [
        Paragraph(f'<font color="#cf57a0">\u2013</font>&nbsp;&nbsp;{mass(t)}', bullet)
        for t in items
    ]


def damage_table():
    data = [["DIE", "D6", "D8", "D10", "D12"], ["DMG", "1", "2", "3", "5"]]
    t = Table(data, colWidths=[26, 25, 25, 27, 27], rowHeights=[13, 15])
    t.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, 0), "QR-Bold", 6.6),
        ("FONT", (0, 1), (0, 1), "QR-Bold", 6.6),
        ("FONT", (1, 1), (-1, 1), "QR-Display", 10),
        # Header row in the app's teal band, white type (5.74:1).
        ("BACKGROUND", (0, 0), (-1, 0), TEAL),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("TEXTCOLOR", (0, 1), (0, 1), INK3),
        ("TEXTCOLOR", (1, 1), (-1, 1), INK),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        # Hairlines only. This grid used to be drawn in full-strength ink.
        ("GRID", (0, 0), (-1, -1), 0.4, HAIR),
    ]))
    return t


def build():
    register_fonts()
    doc = BaseDocTemplate(
        str(OUT), pagesize=LETTER,
        leftMargin=10 * mm, rightMargin=10 * mm, topMargin=12 * mm, bottomMargin=8 * mm,
        title="A Billion Suns Second Edition - Quick Reference",
        author="A Billion Suns 2e Shipyard",
        subject="Quick Reference",
    )
    gutter = 6 * mm
    col_w = (doc.width - gutter) / 2
    page_w, page_h = LETTER
    BAND = 34        # the app's 64px teal bar, scaled to the page
    KEY = 2.5        # and its 3px pink keyline under it
    frame_top = page_h - BAND - KEY - 37
    frame_h = frame_top - doc.bottomMargin
    frames = [
        Frame(doc.leftMargin, doc.bottomMargin, col_w, frame_h, id="l",
              leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0),
        Frame(doc.leftMargin + col_w + gutter, doc.bottomMargin, col_w, frame_h, id="r",
              leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0),
    ]
    wordmark = load_wordmark(height=13)

    def masthead(canv, _doc):
        # The app's top bar: a full-width teal band carrying the game's own
        # wordmark (web/brand/abs-wordmark.svg, the vector paths from the
        # official Quick Start), a pink keyline under it, then the page title
        # in ink, as the app titles a page under its bar. The hand-drawn
        # delta-A triangle that used to sit here is gone: the wordmark is the
        # source's own mark.
        canv.saveState()
        canv.setFillColor(TEAL)
        canv.rect(0, page_h - BAND, page_w, BAND, stroke=0, fill=1)
        canv.setFillColor(PINK)
        canv.rect(0, page_h - BAND - KEY, page_w, KEY, stroke=0, fill=1)
        if wordmark is not None:
            renderPDF.draw(wordmark, canv, doc.leftMargin, page_h - BAND / 2 - wordmark.height / 2)
        canv.setFillColor(colors.white)
        canv.setFont("QR-Bold", 7.2)
        canv.drawRightString(doc.leftMargin + doc.width, page_h - BAND / 2 - 2.5, "Second Edition")
        canv.setFillColor(INK)
        canv.setFont("QR-Display", 20)
        canv.drawString(doc.leftMargin, page_h - BAND - KEY - 26, "Quick Reference")
        canv.setFillColor(INK3)
        canv.setFont("QR", 6.6)
        canv.drawRightString(
            doc.leftMargin + doc.width, page_h - BAND - KEY - 26,
            "type37.github.io/a-billion-suns-shipyard",
        )
        canv.restoreState()

    doc.addPageTemplates([PageTemplate(id="two", frames=frames, onPage=masthead)])

    story: list = []
    # Column order is set so Commands never breaks across the gutter (Jet,
    # December 2026). The left column runs the turn in order: the round,
    # the Initiative Check the Command Phase calls for, the activation steps,
    # the actions, then combat, which is what Open Fire leads into. The right
    # column holds Commands whole, then the reminders. The FrameBreak pins
    # Commands to the top of the right column.
    #
    # The damage table sits under "Attack Dice Damage Values", the book's own
    # line it illustrates, rather than at the head of Combat: there it pushed
    # the left column over by a line.
    story += section("Round Structure") + with_icons(numbered(ROUND_STRUCTURE), PHASE_ICONS, col_w)
    story.append(Spacer(0, 5))
    story += section("Initiative Check") + plain(INITIATIVE)
    story.append(Spacer(0, 5))
    story += section("Activations") + numbered(ACTIVATIONS)
    story.append(Spacer(0, 5))
    story += section("Actions") + listed(ACTIONS)
    story.append(Spacer(0, 5))
    story += section("Combat") + listed(COMBAT)
    story.append(FrameBreak())
    story.append(KeepTogether([commands_head(col_w)] + listed(COMMANDS)))
    story.append(Spacer(0, 5))
    forget = listed(FORGET)
    at = next(i for i, (name, _) in enumerate(FORGET) if name.startswith("Attack Dice Damage"))
    forget[at + 1:at + 1] = [KeepTogether([damage_table(), Spacer(0, 4)])]
    story += section("Rules You Might Forget") + forget

    # Never split one rule across the two columns: Power to Shields broke
    # after its first two lines once the headings grew to the app's size.
    story = [KeepTogether([f]) if isinstance(f, Paragraph) else f for f in story]
    doc.build(story)
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    build()
