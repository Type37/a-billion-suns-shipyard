# Lines Audit (9 December 2026)

Every visible line on the main screens, with a keep or cut verdict against the rule "separate with space, not lines; keep a line only where it does a job spacing cannot (the line tabs sit on, table row lines, a field's bottom edge, the edge of a card that is itself an object)". Measured on the dev server at 1024px and 375px, computed styles including Carbon's shadow DOM. Line numbers are `web/style.css` as of commit 332d852 and drift by a few lines with later edits. Nothing has been changed yet.

Every box that looked 2px is 1px in the CSS: a phone draws 1px as 2 device pixels, and some lines touch another line. The only real 2px lines are on Solo.

## Every Screen
1. Pink line under the masthead, `.topbar` :527, 3px. Cut: no job, and 3px is for status edges. The palette comment names plum for "keylines and title rules", so it's your call.
2. Line above the footer, `.game-info-footer` :582. Cut: the margin already separates it.
3. Cyan line in the shared WarLore footer, `.wlf-rule`, 3.2px. Comes from the external footer stylesheet. Cut upstream.
4. Focus rings, 2px. Keep (keyboard focus), though 2px is off the scale.

## Home
1. Menu card boxes, `.index-row` :859. Cut: use a Carbon clickable tile (grey ground), as Solo's stock cards do.
2. Rulebook block edge, `.index-book-link` :839. Cut: invisible on its own fill.
3. Hover-only 7px red bar and offset shadow, :869 to :880. Cut.

## Fleets
1. Fleet card box, `.fleet-card` :916. Keep (object).
2. Actions menu box inside the card, `cds-overflow-menu.card-menu` :8207. Cut: box inside a box; Carbon's overflow menu is a ghost icon button.

## Builder
1. Fleet name field bottom line, `.name-box` :8198. Keep.
2. Faction and era selects, Carbon bottom line. Keep.
3. Actions menu box, `.hdr-menu` :8207. Cut.
4. Black line above the faction rule, `.frule-full` :5307. Cut.
5. The teal rule above the unit list is the credits meter, `.sy-meter` :8300, 4px. Keep as a meter but give it space: it touches the first card, and 4px is off the scale.
6. Unit card box, `.sy-ship` :8019. Keep (Jet asked for cards).
7. Unit name field, grey ground plus bottom line, :8200. Keep (field edge).
8. Quantity stepper: a box plus two inner dividers, :8207, :1607. Cut: use the `.num-field` look at :8773.
9. Remove-unit button box, `.sy-unit-remove`. Cut: ghost icon button.
10. Divider between units and personnel, `.sy-personnel` :3719. Cut: the 32px gap already separates them. On Hypergrowth the same rule draws a 930px line beside nothing, which is a bug.
11. Lines between personnel cards, `.sy-hvp` :3738. Cut.
12. Chosen personnel 3px teal edge, :3744. Keep (status).
13. Personnel name field bottom line, :8249. Keep.
14. Personnel tick square, `.sy-hvp-check`. Keep (it's the checkbox).
15. Assign carriers block: top line :3926, heading underline :1565, row lines :3929. Cut all three.
16. Carrier picker box on four sides, :3934. Cut to a bottom line only.
17. Enter Play Mode and Print setup, full-width tertiary buttons, :8276. Cut: ghost buttons or natural width.

## Add Unit
1. Dialog edge. Keep (Carbon).
2. Ship card boxes. Keep (objects).
3. Unlabelled 3px teal lines between Mass groups, :8323. Cut: use a "Mass N" heading with space. (Comment says Jet asked to "color the dividers one of our accent colors, make it a lil thicker".)

## Play
1. Breadcrumb bar line, `.play-bar` :6007. Cut: it lies on the tab row's top edge.
2. Boxed phase tabs, `.switcher` :4014, `.switcher-opt` :4021, `.phase-n` :2228. Cut: use Carbon line tabs.
3. Print, Reset game, End play: tertiary boxes joined on phones, :8317. Cut: ghost buttons.
4. Boxed tokens, `.cmd-pip` :6030. Cut: the fill and glyph carry them.
5. Token minus and plus buttons on desktop, `.stepper-btn` :2978. Cut.
6. Line under the token row, `.cmd-strip` :6023. Cut.
7. Checklist 3px left edge, `.phase-checklist` :2242. Cut: the tint already marks it.
8. Victory point minus and plus boxes. Cut: use `.num-field`.
9. Line above notes, `.play-notes` :6083. Cut.
10. Command cards, `.pc-cmd` :4962, three sides plus a teal left edge. Cut: the grey tile is enough.
11. Unit card box plus 3px status edge. Keep both.
12. Reserve, Jumped in, Activated boxes. Keep (controls), lowest priority.
13. Phones: pinned block line plus shadow (:6419, :6422) and bottom bar line plus shadow (:6389). Cut the lines; the shadows stay.

## Ship Compendium
1. Search field bottom line. Keep.
2. Era, Faction, Mass: native selects with the browser's default box. Cut: use `cds-select`.
3. Table and Compare toggle box. Keep (your call).
4. Frame around the whole table, `.comp-scroll` :2310, 6,000px tall (19,400px on phones). Cut.
5. Table row lines, :2328. Keep.
6. Faction group header is a solid ink band, :2344, with a grey line along its top, :2371. Cut the band to a bold heading with space, and cut the grey line.
7. "Build a fleet" box, `.cg-build`. Only needed while the black band stays.
8. Sorted column marker, 3px. Keep.
9. Phones: each row becomes a card. Keep the cards, cut the frame.

## Solo
1. 2px line under "Junkspace", `.solo-head` :8696. Cut on the list page; on the outfit page keep it as the tab line but make it 1px, and make the selected tab 3px.
2. Outfit cards: keep the box, cut the 3px teal top edge (:2475). Drop the meter frame (:2486).
3. Perk list row lines, `.perk-list li` :2990. Cut.

## Custom Rules
1. Faction table: keep row lines, cut the frame (`.table-scroll` :1066).
2. Faction plaques: cut the 3px teal left edge (:985).
3. Editor: cut section lines (:2054), personnel row lines (:2149) and the line inside the ship dialog (:8630).

## Learn and Rules
1. Header line, `.ltp-head` :6985. Keep from 901px (tabs sit on it); cut below that.
2. Selected tab 3px. Keep.
3. Learn and Rules split hairline, :7054. Cut.
4. Progress bar 5px, :7017. Keep as a meter, off the scale.
5. Scope callout 3px plum edge, :7135. Cut.
6. Era cards: keep the box, cut the inner line (:7390).
7. Prev and Next boxes, :7697. Cut: ghost buttons.
8. Line above each section heading, `.ltp-h3` :7151. Cut.
9. Stats list frame, :7542. Cut the frame.
10. Side note left line, :7449. Cut.
11. Folds, :7656 and :7631. Cut: use Carbon accordion.
12. Glossary dotted underline. Keep (it opens a popover).
13. Commands grid frame and gap lines, :7413. Cut: space and grey tiles.
14. Tactical sub-tabs frame, :7062. Cut: Carbon line tabs.
15. Phone bottom tab bar line plus shadow, :7795. Cut the line.

## Lines That Stack or Touch
1. Builder: the 4px meter ends on the first card's top edge, reading as one 5px line. The 12px gap at :8184 only covers Hypergrowth.
2. Builder: chosen personnel edge against the column line (deliberate, comment at :3719).
3. Builder: Assign carriers panel line, heading underline, row lines, 47px apart.
4. Builder and Fleets: box inside a box (menu in card, stepper in card).
5. Play desktop: breadcrumb bottom line on the tab row top edge.
6. Play phones: joined buttons, boxed tabs, boxed tokens, pinned block line and shadow, four layers in 160px.
7. Play and Learn phones: a line and a shadow on the same edge, three times.
8. Compendium phones: every card's sides sit flush on the table frame (2px black sides on 115 cards). Custom Rules does the same.
9. Compendium: grey line on top of each black group band.
10. Rules: tab line, title, then a heading line 16px below.
11. Learn: era card edge plus the line inside it.

## Off the 1px and 3px Scale
- 2px: Solo head and tabs, the Jump fork diagram, focus outlines.
- 4px: builder meter. 5px: Learn progress. 7px: Home hover bar. 8px: outfit meter. 3.2px: WarLore footer.
- 3px where nothing is a status: topbar, Mass group lines, scope callout, checklist, outfit card top, faction plaque, unchosen Jump cards, Custom Rules ship edge.
