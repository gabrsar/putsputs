function soundFigures(k, { box, orb, rod, disc, ring, screen, optical, t, hit, bass, i, h, detail, variant = 0 }) {
  const ivory = -1, brass = -2, dark = -3, walnut = -4;
  const green = -5, ice = -6, silver = -7, red = -8;
  const pulse = .008 + .017 * hit;
  const play = t * 2.4 + i * 1.3;
  const signal = (x, y, z, color) => orb(x, y, z, pulse, pulse, .009, color);

  // Place a part in the plane of a screen, lid or control deck.
  const plane = (y, z, tilt) => {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    return (x, v, w) => [x, y + c * v - s * w, z + s * v + c * w];
  };
  const rimmed = (x, y, z, radius, color, tilt = 0) => {
    disc(x, y, z, radius, color, tilt);
    ring(x, y, z, radius, .023, silver, tilt);
  };
  const feet = (x, y, z, depth, color = dark) => {
    for (const side of [-1, 1]) box(side * x, y, z, .075, .032, depth, color);
  };

  switch (k) {
    case 30: { // Upright, cocktail cabinet, compact sit-down
      if (variant === 1) {
        box(0, -.69, -.01, .33, .15, .24, walnut);
        box(0, -.835, 0, .41, .031, .37, dark);
        box(0, -.392, 0, .65, .16, .365, walnut);
        const tilt = -1.28;
        box(0, -.233, 0, .649, .348, .034, dark, 0, tilt);
        const panel = plane(-.233, 0, tilt);
        screen(...panel(0, 0, .037), .423, .227, tilt, 0, 4);
        for (const side of [-1, 1]) {
          box(...panel(side * .54, 0, .054), .092, .331, .026, h, 0, tilt);
          rod(...panel(side * .55, -.127, .077), ...panel(side * .55, -.127, .174), .024, silver);
          orb(...panel(side * .55, -.127, .185), .047, .046, .047, red);
          for (const y of [.051, .145]) disc(...panel(side * .55, y, .086), .042, ivory, tilt);
        }
        box(0, -.446, .368, .091, .052, .019, silver);
        box(0, -.448, .391, .048, .008, .006, dark);
        break;
      }
      const squat = variant === 2;
      const width = squat ? .591 : .45;
      const panelY = squat ? .006 : .335;
      const panelZ = squat ? .025 : .135;
      const tilt = squat ? -.38 : -.075;
      box(0, squat ? -.456 : -.28, -.11, width - .026, squat ? .36 : .57, squat ? .337 : .23, dark);
      box(0, squat ? -.033 : .45, -.162, width, squat ? .351 : .35, .253, dark);
      box(0, squat ? -.264 : -.03, .205, width + .011, .076, .198, h, 0, .17);
      for (const side of [-1, 1]) {
        const x = side * width;
        box(x, squat ? -.448 : -.28, -.039, .034, squat ? .362 : .55, squat ? .404 : .289, h);
        box(x, squat ? -.024 : .44, -.06, .034, .34, .272, h);
        box(x, squat ? -.375 : .631, .153, .016, squat ? .244 : .073, .105, silver);
      }
      box(0, panelY, panelZ, width - .071, .198, .043, silver, 0, tilt);
      const panel = plane(panelY, panelZ, tilt);
      box(...panel(0, 0, .044), width - .105, .165, .016, dark, 0, tilt);
      screen(...panel(0, 0, .064), width - .133, .141, tilt, 0, squat ? 5 : 2);
      box(0, squat ? .276 : .635, .103, width - .046, .064, .029, .095);
      box(.085, -.47, squat ? .307 : .139, .062, .031, .016, silver);
      box(.085, -.47, squat ? .325 : .157, .027, .008, .006, dark);
      rod(-.221, squat ? -.202 : .032, .272, -.221 + .034 * hit, squat ? -.081 : .152, .279, .022, silver);
      orb(-.221 + .034 * hit, squat ? -.081 : .152, .279, .047, .048, .046, red);
      for (const x of [.083, .186, .287]) disc(x, squat ? -.24 : -.007, .408, .036, x === .083 ? ivory : red);
      box(0, -.833, .02, width + .027, .033, squat ? .432 : .25, dark);
      if (squat) {
        // A low bucket seat and the rails that fix it to the machine.
        for (const x of [-.276, .276]) box(x, -.833, .534, .039, .033, .302, silver);
        box(0, -.665, .681, .287, .14, .103, dark);
        box(0, -.527, .652, .311, .062, .186, h);
        box(0, -.314, .806, .299, .225, .061, h, 0, .12);
      }
      break;
    }
    case 31: { // Game controller
      if (variant === 1) {
        box(0, .019, -.056, .708, .311, .121, dark);
        box(0, .014, .073, .68, .286, .031, ivory);
        box(0, .052, .113, .66, .148, .014, h);
        for (const x of [-.695, .695]) orb(x, .019, -.047, .083, .301, .129, dark);
        disc(-.462, .039, .139, .129, dark);
        box(-.462, .039, .159, .035, .098, .023, silver);
        box(-.462, .039, .177, .098, .035, .016, silver);
        for (const x of [.302, .493]) {
          ring(x, .013, .135, .09, .017, dark);
          disc(x, .013, .157 - .013 * hit, .068, red);
        }
        for (const x of [-.087, .087]) box(x, -.153, .112, .045, .016, .014, dark, .25);
        rod(0, .318, -.067, -.09, .548, -.103, .026, dark);
        rod(-.09, .548, -.103, -.247, .638, -.137, .023, dark);
        break;
      }
      if (variant === 2) {
        // A wing-shaped flight yoke with an open center and a central column.
        const lean = .14 * hit * Math.sin(play);
        box(0, -.462, -.1, .31, .13, .216, dark);
        rod(0, -.431, -.043, 0, -.064, -.079, .082, silver);
        box(0, -.048, -.038, .179, .099, .099, dark, lean);
        for (const side of [-1, 1]) {
          rod(side * .125, -.06 + side * lean * .125, -.03, side * .482, -.093 + side * lean * .482, -.057, .074, silver);
          rod(side * .482, -.093 + side * lean * .482, -.057, side * .646, .054 + side * lean * .646, -.024, .074, silver);
          orb(side * .641, .165 + side * lean * .641, -.023, .094, .229, .094, h, side * -.28 + lean);
          disc(side * .678, .267 + side * lean * .678, .05, .046, red);
          disc(side * .652, .17 + side * lean * .652, .072, .033, ivory);
        }
        screen(0, -.052, .069, .119, .052, 0, lean, 2);
        break;
      }
      orb(0, .065, -.095, .72, .297, .145, dark);
      for (const side of [-1, 1]) {
        orb(side * .557, -.139, -.071, .186, .399, .147, h, side * .52);
        box(side * .43, .284, -.073, .195, .057, .09, dark, -side * .09);
        orb(side * .22, -.005, .057, .115, .104, .073, dark);
        disc(side * .22, -.005, .137, .071, silver);
      }
      disc(-.445, .133, .088, .111, dark);
      box(-.445, .133, .136, .03, .093, .023, ivory);
      box(-.445, .133, .162, .093, .03, .016, ivory);
      for (const [dx, dy, color] of [[0, .088, .55], [.09, 0, red], [0, -.088, .11], [-.09, 0, .34]]) {
        disc(.45 + dx, .131 + dy, .12 + (color === red ? -.02 * hit : 0), .044, color);
      }
      for (const x of [-.073, .073]) box(x, .15, .068, .039, .017, .012, silver);
      signal(0, .229, .072, ice);
      break;
    }
    case 32: { // Cartridge console
      if (variant === 1) {
        const tilt = -.46;
        const deck = plane(-.064, .09, tilt);
        box(0, -.221, -.047, .745, .226, .295, dark);
        box(...deck(0, 0, 0), .729, .307, .102, silver, 0, tilt);
        disc(...deck(-.071, .019, .109), .283, dark, tilt);
        rimmed(...deck(-.071, .019, .121), .263, h, tilt);
        rod(...deck(-.25, .188, .131), ...deck(.101, .188, .131), .018, silver);
        for (const x of [-.481, -.235]) {
          box(x, -.228, .259, .081, .039, .013, silver);
          box(x, -.228, .275, .057, .019, .006, dark);
        }
        for (const x of [.467, .601]) disc(...deck(x, -.161, .129), .041, x === .467 ? red : ivory, tilt);
        for (let n = 0; n < 5; n++) box(.409 + n * .058, -.084, .319, .019, .009, .013, dark);
        feet(.541, -.445, -.021, .212);
        break;
      }
      if (variant === 2) {
        box(0, -.056, -.056, .5, .382, .329, h);
        box(0, -.056, .277, .463, .31, .064, dark);
        box(0, -.08, .346, .379, .098, .013, silver);
        for (const x of [-.268, -.09, .09, .268]) disc(x, -.078, .361, .047, dark);
        for (const x of [-.39, .39]) {
          rod(x, .22, -.285, x, .22, -.497, .052, dark);
          for (let n = 0; n < 5; n++) box(x + n * .018, .329, -.104, .006, .018, .168, dark);
        }
        rod(-.39, .22, -.497, .39, .22, -.497, .055, dark);
        rimmed(0, .344, -.05, .274, silver, -1.36);
        box(0, .276, .242, .163, .043, .027, dark);
        signal(.37, .244, .318, ice);
        feet(.352, -.445, -.021, .247);
        break;
      }
      box(0, -.127, -.077, .76, .31, .2, dark);
      feet(.571, -.445, -.018, .175);
      box(0, -.111, .009, .754, .257, .21, silver);
      box(0, .24, .005, .72, .117, .208, h, 0, -.25);
      box(-.1, .36, .015, .439, .045, .147, dark);
      box(-.1, .446, -.02, .364, .138, .085, walnut);
      box(-.1, .477, .077, .277, .063, .009, ivory);
      box(-.1, .496, .089, .215, .012, .004, red);
      box(0, -.161, .236, .719, .056, .021, dark);
      for (const x of [-.42, -.124]) {
        box(x, -.163, .263, .081, .04, .014, silver);
        box(x, -.165, .281, .063, .023, .009, dark);
      }
      box(.46, -.143, .267, .096, .037, .019, dark);
      box(.46, -.143, .295 - .017 * hit, .067, .024, .008, red);
      signal(.617, -.144, .264, .34);
      if (detail) for (let n = 0; n < 5; n++) box(.418 + n * .048, .255, .224, .012, .036, .009, dark, -.25);
      break;
    }
    case 33: { // Widescreen ultrabook, square business laptop, rugged field terminal
      const [width, height, deckDepth, shell, lidDepth, hingeTilt, deckTilt] = [
        [.781, .37, .415, silver, .042, -.33, -1.48],
        [.611, .459, .38, dark, .077, -.14, -1.52],
        [.718, .417, .402, h, .092, -.23, -1.46]
      ][variant];
      const rugged = variant === 2;
      const hingeY = -.328, hingeZ = -.353;
      const lid = plane(hingeY, hingeZ, hingeTilt);
      box(...lid(0, height, 0), width, height + .017, lidDepth, shell, 0, hingeTilt);
      box(...lid(0, height, lidDepth + .008), width - .04, height - .028, .018, dark, 0, hingeTilt);
      screen(...lid(0, height, lidDepth + .029), width - (rugged ? .097 : .069), height - .068, hingeTilt, 0, variant);
      disc(...lid(0, height * 2 - .037, lidDepth + .03), .012, silver, hingeTilt);
      if (variant === 1) {
        box(...lid(0, height * 2 + .017, .014), .086, .025, .036, silver, 0, hingeTilt);
        box(...lid(0, height * 2 + .018, .053), .041, .012, .011, dark, 0, hingeTilt);
      }
      if (rugged) for (const x of [-width, width]) {
        box(...lid(x, .122, 0), .049, .146, .126, dark, 0, hingeTilt);
        box(...lid(x, 2 * height - .086, 0), .059, .115, .125, dark, 0, hingeTilt);
        disc(...lid(x * .985, height * 2 - .075, .128), .017, silver, hingeTilt);
      }
      for (const side of [-1, 1]) {
        const x = side * width * .75;
        const barrel = rugged ? .127 : .091;
        rod(x - barrel, hingeY, hingeZ, x + barrel, hingeY, hingeZ, rugged ? .073 : .047, silver);
        if (detail) rod(x - .038, hingeY, hingeZ, x + .038, hingeY, hingeZ, rugged ? .077 : .05, dark);
      }
      const deck = plane(hingeY, hingeZ, deckTilt);
      const base = variant === 0 ? .051 : variant === 1 ? .102 : .131;
      box(...deck(0, -deckDepth, -base), width + .012, deckDepth + .013, base, dark, 0, deckTilt);
      box(...deck(0, -deckDepth, .016), width + .014, deckDepth + .011, .023, shell, 0, deckTilt);
      box(...deck(0, -.308, .042), width - .101, .177, .009, dark, 0, deckTilt);
      if (detail) {
        const count = rugged ? 11 : 12;
        const step = 2 * (width - .137) / count;
        for (let row = 0; row < 4; row++) for (let col = 0; col < count; col++) {
          if (row === 3 && col > 2 && col < count - 3) continue;
          const key = col === (Math.floor(play) % count) && row === 1 ? .007 * hit : 0;
          box(...deck((col + .5 - count / 2) * step, -.169 - row * .082, .054 - key), step * .43, .031, .011, variant === 0 ? silver : ivory, 0, deckTilt);
        }
        box(...deck(0, -.415, .055), step * (count - 6) * .46, .029, .012, variant === 0 ? silver : ivory, 0, deckTilt);
      } else {
        for (let row = 0; row < 4; row++) box(...deck(0, -.169 - row * .082, .054), width - .128, .019, .01, silver, 0, deckTilt);
      }
      if (variant === 1) {
        orb(...deck(.022, -.294, .079), .027, .025, .036, red);
        for (const x of [-.13, .13]) box(...deck(x, -.55, .052), .113, .035, .012, dark, 0, deckTilt);
      }
      box(...deck(0, -.644, .042), variant === 1 ? .156 : .226, .09, .012, dark, 0, deckTilt);
      box(...deck(0, -.644, .055), variant === 1 ? .138 : .205, .074, .005, variant === 0 ? silver : h, 0, deckTilt);
      signal(...deck(width - .044, -.723, .041), ice);
      if (rugged) {
        const end = deck(0, -.836, -.078);
        rod(-.235, end[1], end[2], -.235, end[1] - .015, end[2] + .128, .046, dark);
        rod(.235, end[1], end[2], .235, end[1] - .015, end[2] + .128, .046, dark);
        rod(-.235, end[1] - .015, end[2] + .128, .235, end[1] - .015, end[2] + .128, .055, dark);
      }
      // Rubber feet at the front and rear compensate for the tilt of the deck.
      const floor = [-.532, -.604, -.702][variant];
      for (const z of [-.212, .313]) {
        const bottom = -2 * base;
        const v = (z - hingeZ - Math.cos(deckTilt) * bottom) / Math.sin(deckTilt);
        const top = deck(0, v, bottom)[1] + .011;
        for (const side of [-1, 1]) {
          box(side * (width - .093), (floor + top) * .5, z, .071, (top - floor) * .5, .069, dark);
        }
      }
      if (variant === 1) {
        box(-width - .015, -.457, .031, .013, .053, .063, silver);
        box(-width - .029, -.457, .031, .005, .03, .046, dark);
      }
      break;
    }
    case 34: { // Click-wheel player, clip-on sports player, cassette Walkman
      if (variant === 1) {
        orb(0, .046, -.076, .375, .492, .165, dark);
        box(0, .064, .031, .306, .371, .082, h);
        box(0, .157, .119, .263, .179, .029, dark);
        screen(0, .157, .152, .224, .138, 0, 0, 5);
        for (const x of [-.14, 0, .14]) disc(x, -.136, .147, x ? .038 : .058, x ? silver : ice);
        rod(-.23, .394, -.149, -.23, .553, -.22, .043, dark);
        rod(.23, .394, -.149, .23, .553, -.22, .043, dark);
        rod(-.23, .553, -.22, .23, .553, -.22, .047, dark);
        box(0, -.082, -.226, .202, .282, .035, silver, 0, -.16);
        break;
      }
      if (variant === 2) {
        box(0, -.047, -.055, .515, .532, .187, dark);
        box(0, -.064, .136, .488, .511, .037, h);
        box(0, -.14, .183, .423, .262, .029, silver);
        box(0, -.113, .217, .337, .128, .017, dark);
        for (const x of [-.182, .182]) {
          ring(x, -.113, .24, .084, .013, ice);
          orb(x, -.113, .24, .028, .028, .013, ivory);
        }
        box(0, -.294, .221, .219, .019, .014, dark);
        screen(-.177, .323, .205, .213, .067, 0, 0, 3);
        for (let n = 0; n < 3; n++) box(-.238 + .235 * n, .493 - (n === 1 ? .027 * hit : 0), -.017, .089, .054, .084, silver);
        box(.548, .281, -.003, .039, .082, .093, red);
        rod(.336, .484, -.108, .457, .691, -.122, .046, dark);
        rod(.457, .691, -.122, .637, .649, -.154, .027, dark);
        break;
      }
      box(0, 0, -.045, .385, .685, .141, silver);
      box(0, 0, .108, .363, .654, .027, h);
      box(0, .293, .149, .3, .261, .018, dark);
      screen(0, .301, .177, .259, .218, 0, 0, 0);
      disc(0, -.308, .151, .239, dark);
      disc(0, -.308, .173, .218, ivory);
      disc(0, -.308, .196 - .013 * hit, .081, silver);
      ring(0, -.308, .207, .079, .009, dark);
      if (detail) for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        disc(.16 * Math.cos(a), -.308 + .16 * Math.sin(a), .18, .018, dark);
      }
      box(-.116, .696, -.042, .053, .018, .037, dark);
      break;
    }
    case 35: { // Round flip-top, sports clamshell, side-loading tray
      const tilt = variant === 1 ? -.61 : -.36;
      const tray = variant === 2;
      const face = plane(-.13, -.037, tilt);
      if (tray) {
        box(...face(-.196, -.036, -.066), .477, .43, .106, silver, 0, tilt);
        box(...face(-.196, -.036, .035), .455, .406, .028, h, 0, tilt);
        box(...face(.48, -.01, -.063), .349, .392, .043, dark, 0, tilt);
        box(...face(.819, -.01, -.08), .044, .38, .078, silver, 0, tilt);
        for (const y of [-.31, .29]) rod(...face(.161, y, -.061), ...face(.721, y, -.061), .018, silver);
      } else if (variant === 1) {
        box(...face(0, 0, -.104), .602, .453, .147, dark, 0, tilt);
        box(...face(0, 0, .017), .547, .411, .036, h, 0, tilt);
        for (const x of [-.589, .589]) {
          box(...face(x, 0, -.04), .044, .374, .114, dark, 0, tilt);
          box(...face(x, .258, .047), .063, .138, .049, dark, 0, tilt);
        }
      } else {
        orb(...face(0, 0, -.127), .672, .522, .124, dark);
        orb(...face(0, 0, -.059), .651, .495, .101, silver);
        disc(...face(0, 0, .019), .47, dark, tilt);
      }
      const offset = tray ? .509 : 0;
      disc(...face(offset, .012, .049), .337, dark, tilt);
      optical(...face(offset, .012, .068), .322, tilt, 0, 3 + variant);
      ring(...face(offset, .012, .091), .047, .016, silver, tilt);
      disc(...face(offset, .012, .103), .036, dark, tilt);
      if (!tray) {
        const hinge = face(0, .34, .056);
        const open = variant === 1 ? -1.97 : -1.63;
        const lid = plane(hinge[1], hinge[2], open);
        rod(-.433, hinge[1], hinge[2], .433, hinge[1], hinge[2], .047, dark);
        if (variant === 1) {
          box(...lid(0, -.344, 0), .539, .357, .064, h, 0, open);
          box(...lid(0, -.344, -.068), .491, .313, .016, dark, 0, open);
          for (const x of [-.53, .53]) box(...lid(x, -.35, 0), .041, .316, .078, dark, 0, open);
        } else {
          disc(...lid(0, -.391, .021), .443, silver, open);
          rimmed(...lid(0, -.391, -.027), .413, h, open);
          ring(...lid(0, -.391, -.034), .374, .023, dark, open);
          for (const x of [-.19, .19]) rod(...lid(x, -.022, 0), ...lid(x, -.086, 0), .033, silver);
        }
      }
      const ui = tray ? -.477 : -.468;
      box(...face(ui, -.095, .073), .105, .059, .022, dark, 0, tilt);
      screen(...face(ui, -.095, .101), .09, .042, tilt, 0, 2 + variant);
      for (const y of [-.21, -.29]) disc(...face(ui, y, .1), .035, y === -.21 ? ivory : red, tilt);
      break;
    }
    case 36: { // Loose CD, open jewel case, fabric wallet with disc
      if (variant === 0) {
        optical(0, 0, 0, .713, .18, .18, i % 3);
        break;
      }
      if (variant === 1) {
        box(-.234, -.09, -.078, .481, .488, .045, ice);
        box(-.234, -.09, -.024, .445, .45, .022, dark);
        ring(-.246, -.088, .007, .423, .026, silver);
        ring(-.246, -.088, .023, .079, .028, silver);
        // The cover folds away on two hinges, leaving the receiving tray visible.
        const edge = -.699;
        const hinge = 1.13;
        const cover = (x, y) => [edge - x * Math.cos(hinge), y, -.068 - x * Math.sin(hinge)];
        for (const y of [-.444, .282]) rod(edge, y - .068, -.069, edge, y + .068, -.069, .032, ice);
        const corners = [-.558, .385].map(y => [cover(.036, y), cover(.62, y)]);
        for (const [a, b] of corners) rod(...a, ...b, .019, ice);
        rod(...corners[0][1], ...corners[1][1], .022, ice);
        rod(...corners[0][0], ...corners[1][0], .023, ice);
        optical(.243, .12, .094, .514, .15, -.29, 3 + i % 3);
        for (const [x, y] of [[-.646, -.461], [.171, -.461], [.171, .293]]) box(x, y, .021, .031, .026, .025, ice);
        break;
      }
      box(-.084, -.221, -.124, .595, .409, .066, walnut, -.21);
      box(-.084, -.218, -.049, .563, .377, .025, dark, -.21);
      const flap = plane(.181, -.131, -.52);
      box(...flap(-.098, .196, 0), .594, .213, .048, h, 0, -.52);
      box(...flap(-.098, .196, .048), .553, .168, .012, walnut, 0, -.52);
      optical(.062, .173, .055, .564, -.11, .16, 3 + i % 3);
      box(-.093, -.36, .131, .582, .244, .035, walnut, -.21);
      box(-.069, -.203, .19, .567, .045, .026, h, -.21);
      box(-.473, -.496, .178, .093, .05, .019, silver, -.21);
      if (detail) for (let n = 0; n < 10; n++) {
        const x = -.543 + n * .102;
        box(x, -.527 - .212 * x, .174, .026, .009, .008, ivory, -.21);
      }
      break;
    }
    case 37: { // Record protruding from sleeve
      if (variant === 1) {
        // A picture disc with concentric grooves and an inlaid radial motif.
        disc(0, 0, -.018, .736, dark);
        disc(0, 0, -.009, .718, h);
        ring(0, 0, .007, .713, .028, dark);
        for (let n = 0; n < 7; n++) {
          const a = n * Math.PI * 2 / 7;
          const r = n % 2 ? .47 : .438;
          orb(r * Math.cos(a), r * Math.sin(a), .01, .218, .069, .012, n % 2 ? ivory : red, a);
        }
        for (let n = 0; n < 5; n++) ring(0, 0, .028, .32 + n * .067, .008, dark);
        disc(0, 0, .033, .162, ivory);
        ring(0, 0, .037, .151, .022, dark);
        disc(0, 0, .039, .029, silver);
        break;
      }
      if (variant === 2) {
        // A gatefold with a smaller record halfway out of the right-hand sleeve.
        box(.095, -.075, -.145, .411, .435, .046, dark);
        box(-.575, -.077, -.237, .273, .444, .051, walnut, .08);
        rod(-.319, -.512, -.176, -.319, .37, -.176, .028, h);
        box(-.567, -.056, -.176, .21, .372, .014, ivory, .08);
        for (let n = 0; n < 4; n++) box(-.572, -.201 + .108 * n, -.155, .12 + .022 * n, .018, .007, h, .08);
        disc(.385, .138, -.061, .491, dark);
        for (let n = 0; n < 5; n++) ring(.385, .138, -.041, .19 + n * .06, .006, silver);
        disc(.385, .138, -.029, .141, h);
        disc(.385, .138, -.014, .028, silver);
        box(.197, -.257, .026, .385, .254, .039, walnut, .08);
        box(.197, -.253, .074, .315, .114, .018, red, .08);
        box(.197, -.256, .097, .25, .019, .008, ivory, .08);
        break;
      }
      box(-.23, -.053, -.112, .496, .52, .055, walnut, -.16);
      disc(.186, .163, .006, .585, dark);
      for (let n = 0; n < 5; n++) ring(.186, .163, .019 + n * .002, .25 + n * .072, .007, n % 2 ? .62 : green);
      disc(.186, .163, .046, .197, red);
      ring(.186, .163, .062, .164, .013, ivory);
      disc(.186, .163, .079, .038, dark);
      box(-.255, -.266, .114, .487, .298, .068, walnut, -.16);
      box(-.26, -.19, .195, .434, .042, .016, ivory, -.16);
      box(-.412, -.37, .201, .203, .025, .01, h, -.16);
      const a = play * .38;
      disc(.186 + .144 * Math.cos(a), .163 + .144 * Math.sin(a), .085, .018 + pulse * .5, ivory);
      break;
    }
    case 38: { // Two-way loudspeaker
      if (variant === 1) {
        box(0, .159, -.103, .29, .503, .238, dark);
        box(0, .159, .146, .271, .489, .031, h);
        box(0, -.668, -.096, .225, .19, .172, dark);
        box(0, -.858, -.006, .384, .031, .295, silver);
        for (const [y, r, n] of [[.486, .123, hit], [.15, .194, bass], [-.249, .201, bass]]) {
          rimmed(0, y, .181, r, dark);
          orb(0, y, .192 + .033 * n, r * .795, r * .795, .039, y === .486 ? silver : ivory);
          orb(0, y, .226 + .033 * n, r * .32, r * .32, .032, dark);
        }
        break;
      }
      if (variant === 2) {
        box(0, -.485, -.104, .459, .346, .276, walnut);
        box(0, -.484, .191, .422, .302, .036, dark);
        ring(0, -.468, .246, .253, .042, silver);
        orb(0, -.468, .239 + .042 * bass, .222, .222, .061, ivory);
        orb(0, -.468, .285 + .042 * bass, .075, .075, .05, dark);
        feet(.308, -.857, -.03, .201);
        // The flare curves out from a recessed throat and ends at a rolled rim.
        rod(0, -.15, -.15, 0, .213, -.147, .086, dark);
        orb(0, .24, -.127, .171, .168, .131, brass);
        for (let n = 0; n < 10; n++) {
          const v = n / 10, next = (n + 1) / 10;
          rod(0, .24, -.048 + v * .334, 0, .24, -.048 + next * .334,
              .081 + .441 * v * v, brass, .081 + .441 * next * next);
        }
        ring(0, .24, .286, .522, .038, silver);
        disc(0, .24, -.025, .089, dark);
        break;
      }
      box(0, 0, -.146, .478, .778, .234, walnut);
      box(0, 0, .105, .436, .725, .053, dark);
      for (const [y, radius, band] of [[-.29, .339, bass], [.412, .166, hit]]) {
        ring(0, y, .189, radius, .047, silver);
        disc(0, y, .189, radius - .043, green);
        ring(0, y, .216, radius - .086, .018, h);
        orb(0, y, .204 + .043 * band, radius * .46, radius * .46, .052, dark);
        disc(0, y, .26 + .043 * band, radius * .16, ivory);
      }
      feet(.323, -.81, -.045, .145);
      feet(.323, -.857, -.045, .145);
      box(0, -.681, .167, .15, .03, .017, brass);
      if (detail) for (const x of [-.382, .382]) for (const y of [-.664, .664]) disc(x, y, .17, .016, silver);
      break;
    }
    case 39: { // Coil and two different plugs
      if (variant === 1) {
        const loops = [
          [[-.54, .503, .038], [-.574, .066, .011], [-.497, -.415, -.057], [-.123, -.567, -.101], [.231, -.451, -.096], [.354, -.213, -.01], [.361, -.014, .046]],
          [[-.54, .503, .038], [-.52, .019, .054], [-.387, -.335, .018], [-.02, -.476, -.04], [.419, -.377, -.065], [.553, -.225, -.01], [.559, -.017, .046]]
        ];
        for (let n = 0; n < loops.length; n++) {
          const points = loops[n].map(([x, y, z]) => [x, y, z + .03 * Math.sin(play + y) * bass]);
          for (let j = 1; j < points.length; j++) rod(...points[j - 1], ...points[j], .024, dark);
          const [x, y, z] = points.at(-1);
          rod(x, y, z, x, y + .159, z, .062, n ? red : ivory);
          rod(x, y + .159, z, x, y + .225, z, .041, silver);
          rod(x, y + .211, z, x, y + .293, z, .018, brass);
        }
        box(-.539, .54, .051, .075, .093, .049, h);
        box(-.539, .642, .055, .057, .064, .034, silver);
        break;
      }
      if (variant === 2) {
        for (const z of [-.146, .113]) {
          disc(-.145, -.021, z, .471, dark);
          ring(-.145, -.021, z + .008, .438, .043, h);
          for (let n = 0; n < 5; n++) {
            const a = 2 * Math.PI * n / 5;
            rod(-.145 + .116 * Math.cos(a), -.021 + .116 * Math.sin(a), z + .014,
                -.145 + .433 * Math.cos(a), -.021 + .433 * Math.sin(a), z + .014, .048, h);
          }
          disc(-.145, -.021, z + .021, .139, silver);
        }
        for (let n = 0; n < 6; n++) ring(-.145, -.021, -.123 + .039 * n, .343, .04, dark);
        rod(.175, -.136, .03, .46, -.392, .113, .027, dark);
        rod(.46, -.392, .113, .64, -.254 - .029 * bass, .124, .025, dark);
        rod(.64, -.254 - .029 * bass, .124, .641, -.079, .129, .049, h);
        box(.64, -.01, .131, .045, .05, .03, silver);
        box(.665, .049, .13, .009, .027, .011, brass);
        box(.614, .049, .13, .009, .027, .011, brass);
        rod(-.36, .42, -.033, -.361, .577, -.035, .033, silver);
        rod(-.361, .577, -.035, .01, .577, -.035, .062, dark);
        break;
      }
      for (let turn = 0; turn < 3; turn++) {
        const offset = (turn - 1) * .053;
        ring(-.074 + offset, -.072 + offset, -.1 + turn * .065, .49, .036, turn === 1 ? h : green, .23, -.14);
      }
      const flex = .026 * bass;
      rod(-.475, -.364, .049, -.684, -.459 - flex, .084, .032, green);
      rod(-.684, -.459 - flex, .084, -.759, -.353 - flex, .118, .032, green);
      rod(-.759, -.353 - flex, .118, -.759, -.187 - flex, .12, .053, h);
      box(-.759, -.094 - flex, .12, .073, .081, .053, silver);
      box(-.759, -.068 - flex, .176, .035, .033, .009, dark);
      rod(.373, .142, .036, .595, .284 + flex, .087, .032, green);
      rod(.595, .284 + flex, .087, .619, .447 + flex, .115, .049, h);
      rod(.619, .447 + flex, .115, .638, .665 + flex, .113, .024, brass, .016);
      for (const y of [.506, .567, .617]) disc(.624 + (y - .506) * .1, y + flex, .139, .024, dark);
      box(-.129, -.528, .068, .11, .046, .033, silver, -.24);
      break;
    }
    case 40: { // Headphones
      if (variant === 1) {
        // Open on-ear design with a double spring band.
        for (const z of [-.156, .019]) {
          for (let n = 0; n < 12; n++) {
            const a = n * Math.PI / 12, b = (n + 1) * Math.PI / 12;
            rod(.545 * Math.cos(a), .069 + .653 * Math.sin(a), z,
                .545 * Math.cos(b), .069 + .653 * Math.sin(b), z, .021, silver);
          }
        }
        box(0, .692, -.065, .198, .035, .127, dark);
        for (const side of [-1, 1]) {
          const x = side * .537;
          rod(x, .149, -.062, x, -.278, -.085, .039, silver);
          orb(x, -.244, -.017, .189, .186, .058, h);
          ring(x, -.244, .05, .147, .028, silver);
          disc(x, -.244, .057, .137, dark);
          ring(x, -.244, .066, .097, .017, h);
          orb(x, -.244, -.08, .163, .16, .063, ivory);
        }
        rod(.548, -.4, -.07, .622 + .031 * bass, -.61, -.054, .015, dark);
        rod(.622 + .031 * bass, -.61, -.054, .503, -.721, -.029, .015, dark);
        break;
      }
      if (variant === 2) {
        // Wireless buds, one lifted from its hinged charging case.
        box(0, -.348, -.112, .406, .22, .229, ivory);
        orb(0, -.332, -.107, .46, .26, .229, ivory);
        box(0, -.168, -.086, .374, .063, .219, dark);
        rod(-.34, -.124, -.253, .34, -.124, -.253, .043, silver);
        box(0, .013, -.298, .398, .192, .053, ivory, 0, -.27);
        box(0, .055, -.239, .335, .128, .025, dark, 0, -.27);
        for (const [x, y, z, angle] of [[-.211, -.11, .08, .27], [.384, .328, .047, -.48]]) {
          orb(x, y, z, .129, .113, .086, ivory, angle);
          orb(x - .068, y + .023, z + .024, .073, .068, .07, dark);
          box(x + .105 * Math.sin(angle), y - .106, z, .047, .143, .043, ivory, angle);
          disc(x, y, z + .079, .024, silver);
        }
        signal(0, -.378, .13, green);
        break;
      }
      const arcPoint = a => [.58 * Math.cos(a), -.025 + .72 * Math.sin(a)];
      for (let n = 0; n < 10; n++) {
        const [x, y] = arcPoint(n * Math.PI / 10);
        const [X, Y] = arcPoint((n + 1) * Math.PI / 10);
        rod(x, y, -.104, X, Y, -.104, .043, n > 1 && n < 8 ? dark : silver);
      }
      for (const side of [-1, 1]) {
        const x = side * .562;
        rod(side * .581, .033, -.104, x, -.244, -.101, .057, silver);
        orb(x, -.325, -.022, .194, .275, .12, h, side * -.14);
        orb(x - side * .053, -.326, .055, .144, .239, .11, dark, side * -.14);
        orb(x - side * .074, -.326, .158, .101, .168, .031, green, side * -.14);
        disc(x - side * .074, -.326, .193, .035 + pulse, silver);
      }
      rod(-.566, -.55, .039, -.542 + .07 * bass, -.739, .023, .024, dark);
      rod(-.542 + .07 * bass, -.739, .023, -.391 + .07 * bass, -.803, .021, .022, dark);
      break;
    }
    case 41: { // Compact cassette
      if (variant === 1) {
        // Microcassette with scalloped cheeks and an exposed tape guide.
        box(0, .053, -.059, .551, .292, .105, silver);
        for (const x of [-.514, .514]) orb(x, .039, -.041, .142, .252, .111, h);
        box(0, .117, .065, .485, .199, .038, dark);
        box(0, .255, .112, .301, .035, .014, ivory);
        for (const x of [-.223, .223]) {
          ring(x, .112, .108, .106, .025, silver);
          disc(x, .112, .123, .043, ivory);
          const a = play * (x < 0 ? 1.2 : .9);
          rod(x, .112, .134, x + .071 * Math.cos(a), .112 + .071 * Math.sin(a), .134, .012, h);
          orb(x * 1.87, -.197, .003, .065, .075, .07, dark);
        }
        box(0, -.183, .076, .286, .051, .041, ivory);
        rod(-.208, -.232, .053, .208, -.232, .053, .019, walnut);
        for (const x of [-.495, .495]) disc(x, .238, .129, .026, dark);
        break;
      }
      if (variant === 2) {
        // Tall eight-track cartridge with a stepped tape opening and a single reel.
        box(0, -.079, -.062, .439, .532, .16, dark);
        box(0, .503, -.061, .388, .105, .154, dark);
        box(0, .487, -.018, .277, .125, .083, walnut);
        box(0, .533, .171, .312, .023, .025, silver);
        for (const x of [-.356, .356]) box(x, .512, .115, .069, .099, .043, ivory);
        box(0, -.252, .116, .395, .308, .025, ivory);
        box(0, -.36, .146, .395, .046, .017, h);
        ring(-.145, .226, .126, .144, .024, silver);
        disc(-.145, .226, .133, .115, walnut);
        disc(-.145, .226, .148, .042, dark);
        for (const y of [-.184, -.249, -.466]) box(.14, y, .146, .201, .012, .009, dark);
        break;
      }
      box(0, -.029, -.085, .748, .486, .166, dark);
      box(0, -.033, .106, .722, .46, .061, h);
      box(0, .073, .177, .663, .285, .018, ivory);
      box(0, .249, .205, .664, .068, .018, red);
      box(0, .01, .206, .496, .113, .017, dark);
      box(0, -.345, .185, .356, .135, .039, silver);
      for (const x of [-.307, .307]) {
        const a = play * (x > 0 ? .8 : 1.4);
        disc(x, .012, .232, .133, dark);
        ring(x, .012, .252, .095, .026, silver);
        for (let n = 0; n < 3; n++) {
          const theta = a + n * Math.PI * 2 / 3;
          rod(x + .038 * Math.cos(theta), .012 + .038 * Math.sin(theta), .267,
              x + .074 * Math.cos(theta), .012 + .074 * Math.sin(theta), .267, .013, ivory);
        }
        disc(x * .83, -.353, .236, .041, dark);
      }
      box(0, .01, .229, .16, .064, .016, walnut);
      box(.022 * Math.sin(play) * bass, .01, .25, .102, .042, .01, dark);
      if (detail) for (const x of [-.631, .631]) for (const y of [-.397, .384]) disc(x, y, .178, .02, silver);
      break;
    }
    case 42: { // Walnut hi-fi deck, portable suitcase, open belt-drive turntable
      const tilt = -.89;
      const deck = plane(variant === 2 ? -.177 : -.23, -.015, tilt);
      const [cx, radius, finish] = [[-.192, .444, walnut], [-.087, .378, h], [-.207, .412, silver]][variant];
      if (variant === 1) {
        box(0, -.323, -.058, .684, .244, .273, h);
        box(0, -.316, -.058, .656, .234, .288, dark);
        rod(-.574, -.118, -.268, .574, -.118, -.268, .043, silver);
        box(0, .183, -.365, .686, .32, .052, h, 0, -.26);
        box(0, .197, -.311, .62, .247, .027, walnut, 0, -.26);
        for (const side of [-1, 1]) {
          box(side * .619, .165, -.319, .053, .282, .028, silver, 0, -.26);
          box(side * .423, -.366, .241, .078, .052, .028, silver);
        }
        rod(-.151, -.313, .258, -.151, -.296, .357, .034, dark);
        rod(.151, -.313, .258, .151, -.296, .357, .034, dark);
        rod(-.151, -.296, .357, .151, -.296, .357, .045, dark);
        feet(.518, -.594, -.055, .178);
      } else if (variant === 2) {
        box(...deck(-.179, -.018, -.104), .497, .432, .095, finish, 0, tilt);
        orb(.567, -.43, -.091, .166, .135, .183, dark);
        rod(...deck(.51, .267, -.127), ...deck(.51, .267, .18), .094, brass);
        rod(...deck(.364, -.118, -.137), ...deck(.588, -.13, -.123), .056, dark);
        for (const x of [-.562, .239]) box(x, -.541, -.055, .11, .085, .29, dark);
        box(.57, -.594, -.053, .099, .032, .139, dark);
      } else {
        box(0, -.354, -.04, .766, .212, .256, finish);
        box(...deck(0, 0, -.066), .744, .443, .065, silver, 0, tilt);
        feet(.55, -.594, -.055, .218);
        box(.542, -.413, .229, .101, .036, .017, dark);
        signal(.678, -.413, .257, green);
      }
      const center = variant === 1 ? .022 : 0;
      disc(...deck(cx, center, .049), radius, silver, tilt);
      disc(...deck(cx, center, .066), radius * .962, dark, tilt);
      for (let n = 0; n < 4; n++) {
        ring(...deck(cx, center, .074), radius * (.47 + .142 * n), .01, n % 2 ? dark : green, tilt);
      }
      disc(...deck(cx, center, .079), radius * .331, variant === 2 ? h : red, tilt);
      const a = play * .63;
      disc(...deck(cx + .096 * Math.cos(a), center + .096 * Math.sin(a), .083), .021, ivory, tilt);
      disc(...deck(cx, center, .091), .023, brass, tilt);
      const arm = variant === 1 ? .472 : .549;
      const needle = cx + .187 - .028 * bass;
      rimmed(...deck(arm, .237, .128), .104, dark, tilt);
      rod(...deck(arm, .237, .131), ...deck(arm - .049, -.103, .15), .023, silver);
      rod(...deck(arm - .049, -.103, .15), ...deck(needle, -.224, .14), .024, silver);
      box(...deck(needle, -.225, .126), .065, .037, .023, h, 0, tilt);
      break;
    }
    case 43: { // Offset solid-body electric guitar
      if (variant !== 0) {
        const acoustic = variant === 1;
        const angle = acoustic ? -.34 : .37;
        const c = Math.cos(angle), s = Math.sin(angle);
        const body = (x, y, z) => [x * c - y * s, y * c + x * s, z];
        if (acoustic) {
          orb(...body(0, -.456, -.026), .385, .335, .122, walnut, angle);
          orb(...body(0, -.194, -.026), .257, .255, .121, walnut, angle);
          orb(...body(0, -.457, .063), .363, .313, .052, brass, angle);
          orb(...body(0, -.193, .062), .245, .262, .051, brass, angle);
          orb(...body(0, -.343, .057), .23, .267, .059, brass, angle);
          disc(...body(0, -.151, .116), .121, dark);
          ring(...body(0, -.151, .119), .134, .012, ivory);
          ring(...body(0, -.151, .123), .15, .012, walnut);
          box(...body(0, -.459, .121), .144, .034, .028, dark, angle);
          box(...body(0, -.444, .153), .103, .01, .005, ivory, angle);
        } else {
          // Both wings extend below the bridge and leave an open V between them.
          for (const side of [-1, 1]) {
            const wing = angle - side * .565;
            const x = side * .206;
            box(...body(x, -.415, -.032), .132, .383, .083, h, wing);
            orb(...body(x + side * .17, -.65, -.032), .125, .181, .083, h, wing);
            box(...body(x, -.405, .05), .087, .272, .021, ivory, wing);
          }
          box(...body(0, -.257, -.017), .177, .179, .09, h, angle);
          for (const y of [-.192, -.313]) box(...body(0, y, .109), .102, .035, .022, dark, angle);
          box(...body(0, -.431, .098), .116, .033, .025, silver, angle);
          disc(...body(-.175, -.426, .083), .041, silver);
        }
        box(...body(0, .261, -.025), .079, .364, .068, walnut, angle);
        box(...body(0, .261, .053), .071, .375, .025, dark, angle);
        box(...body(0, .689, .005), acoustic ? .099 : .071, .141, .068, walnut, angle + (acoustic ? .065 : -.23));
        for (let n = 0; n < 7; n++) {
          const y = -.077 + n * (.103 - .004 * n);
          box(...body(0, y, .081), .071, .007, .006, silver, angle);
        }
        for (let n = 0; n < 3; n++) {
          const y = .595 + .067 * n;
          for (const x of acoustic ? [-.115, .115] : [-.092, .072]) {
            rod(...body(x * .491, y, .045), ...body(x, y, .045), .016, silver);
            orb(...body(x, y, .045), .022, .029, .027, silver, angle);
          }
        }
        for (let n = -1; n <= 1; n++) {
          const x = n * .032;
          const knot = body(x + .034 * hit * Math.sin(play * 6 + n), -.096, .119);
          rod(...body(x, -.439, .17), ...knot, .006, silver);
          rod(...knot, ...body(x, .716, .112), .006, silver);
        }
        break;
      }
      orb(-.311, -.395, -.085, .366, .411, .144, h, -.38);
      orb(-.059, -.271, -.065, .229, .364, .132, h, -.59);
      orb(-.194, -.385, .045, .254, .294, .053, ivory, -.44);
      box(.181, .23, -.024, .088, .416, .072, walnut, -.55);
      box(.181, .23, .065, .079, .419, .027, dark, -.55);
      box(.468, .695, .023, .119, .172, .07, h, -.59);
      for (let n = 0; n < 3; n++) {
        const y = .588 + n * .069, x = .409 + n * .045;
        disc(x - .105, y + .044, .115, .027, silver);
        disc(x + .105, y - .044, .115, .027, silver);
      }
      for (let n = 0; n < 5; n++) {
        const y = -.062 + n * .106, x = .181 + (y - .23) * .613;
        box(x, y, .1, .076, .008, .007, silver, -.55);
      }
      box(-.27, -.434, .118, .112, .037, .028, silver, -.55);
      box(-.212, -.333, .126, .095, .036, .029, dark, -.55);
      box(-.168, -.26, .114, .09, .027, .031, silver, -.55);
      for (let n = -1; n <= 1; n++) {
        const x = -.27 + n * .025;
        rod(x, -.434, .151, x + .483 + .024 * hit * Math.sin(play * 5 + n), .328, .133, .008, silver);
        rod(x + .483 + .024 * hit * Math.sin(play * 5 + n), .328, .133, .463 + n * .021, .68, .134, .008, silver);
      }
      disc(-.033, -.49, .142, .046, brass);
      disc(-.113, -.577, .129, .04, brass);
      break;
    }
    case 44: { // Stage keyboard, patch synthesizer, upright electric piano
      const tilt = variant === 2 ? -1.24 : -.82;
      const deck = plane(-.203, .027, tilt);
      const width = variant === 1 ? .703 : .877;
      if (variant === 2) {
        box(0, .117, -.184, width, .431, .155, walnut);
        box(0, .196, -.013, width - .025, .32, .042, dark);
        box(0, .405, .045, .476, .072, .034, walnut);
        for (const x of [-.674, .674]) {
          box(x, -.378, -.037, .066, .243, .117, walnut);
          box(x, -.679, .003, .087, .04, .226, dark);
        }
        for (const x of [-.119, 0, .119]) box(x, -.6, .039, .037, .027, .099, brass);
        box(0, -.618, -.073, .243, .033, .048, walnut);
        box(0, .571, -.158, .681, .034, .184, walnut);
      } else {
        box(...deck(0, .014, -.058), width, .313, .117, variant === 0 ? dark : walnut, 0, tilt);
        box(...deck(0, .23, .037), width - .018, .111, .047, h, 0, tilt);
        feet(width - .145, -.687, -.012, .098);
        if (variant === 0) {
          for (const x of [-.686, .686]) {
            rod(x, -.35, -.078, x, -.643, -.003, .031, dark);
            rod(x, -.35, .087, x, -.643, -.134, .031, silver);
            box(x, -.674, -.063, .055, .029, .189, dark);
          }
        } else {
          box(0, .099, -.22, width, .273, .13, dark, 0, -.21);
          box(0, .099, -.081, width - .032, .247, .032, h, 0, -.21);
          for (let row = 0; row < 2; row++) for (let col = 0; col < 7; col++) {
            disc(-.509 + col * .166, .193 - row * .156, -.017 + .034 * row, .039, col % 3 ? silver : dark, -.21);
          }
          rod(-.431, -.052, .015, -.308, .296, .109, .014, red);
          rod(-.308, .296, .109, .253, .353, .123, .014, red);
          rod(.253, .353, .123, .454, .03, -.011, .014, red);
          for (const x of [-.516, .516]) box(x, -.516, .055, .061, .141, .077, walnut, 0, -.19);
        }
      }
      const count = variant === 1 ? 10 : 14;
      const pitch = (2 * width - .28) / count;
      box(...deck(0, -.074, .066), width - .078, .199, .03, dark, 0, tilt);
      for (let n = 0; n < count; n++) {
        const x = (n + .5 - count / 2) * pitch;
        const pressed = n === Math.floor(play * .73 + 120) % count ? .033 * bass : 0;
        box(...deck(x, -.082, .107 - pressed), pitch * .47, .174, .023, ivory, 0, tilt);
        if (n < count - 1 && n % 7 !== 2 && n % 7 !== 6) box(...deck(x + .5 * pitch, -.006, .146), pitch * .253, .105, .026, dark, 0, tilt);
      }
      if (variant !== 1) {
        box(...deck(-.423, .218, .102), .219, .048, .011, dark, 0, tilt);
        for (const x of [-.545, -.423, -.301]) signal(...deck(x, .217, .122), ice);
        for (const x of [.36, .48, .6]) disc(...deck(x, .223, .106), .038, x === .6 ? red : silver, tilt);
      }
      break;
    }
    case 45: { // Rock kit, electronic pads, jazz trio kit
      const base = -.768;
      const legs = (x, y, z) => {
        for (const [dx, dz] of [[-.145, .112], [.145, .112], [0, -.128]]) {
          rod(x, y, z, x + dx, base + .023, z + dz, .018, silver);
          box(x + dx, base + .012, z + dz, .022, .012, .03, dark);
        }
      };
      const cymbal = (x, y, z, radius, tilt) => {
        const swing = .057 * hit * Math.sin(play * 7 + x * 3);
        rod(x, base + .021, z, x, y, z, .021, silver);
        legs(x, -.533, z);
        disc(x, y, z, radius, brass, tilt + swing);
        ring(x, y, z, radius * .91, .014, ivory, tilt + swing);
        orb(x, y + .016, z, .053, .033, .056, brass);
      };
      const tom = (x, y, z, radius, tilt, color) => {
        const head = plane(y, z, tilt);
        const center = head(x, 0, -.053);
        orb(...center, radius, radius * .793, .104, color);
        rimmed(...head(x, 0, .059), radius * .923, ivory, tilt);
        if (detail) for (const side of [-1, 1]) {
          rod(...head(x + side * radius * .87, 0, -.105), ...head(x + side * radius * .87, 0, .055), .017, silver);
        }
      };
      if (variant === 1) {
        // Electronic pads share an H-frame and a small module, with the kick pedal below.
        for (const x of [-.546, .546]) {
          rod(x, -.708, -.168, x, .313, -.168, .035, dark);
          box(x, -.744, -.131, .054, .024, .239, dark);
        }
        for (const y of [-.385, .147]) rod(-.546, y, -.168, .546, y, -.168, .034, silver);
        for (const [x, y, r] of [[-.385, .209, .19], [.042, .211, .162], [.413, .132, .181], [-.063, -.218, .213]]) {
          const tilt = -1.05;
          rod(x, y - .074, -.167, x, y - .059, .173, .031, dark);
          disc(x, y, .204, r, dark, tilt);
          ring(x, y, .204, r * .967, .022, silver, tilt);
          disc(x, y + .008 * hit, .215, r * .775, dark, tilt);
        }
        for (const [x, y] of [[-.618, .47], [.595, .522]]) {
          rod(x, .11, -.184, x, y, -.148, .024, silver);
          disc(x, y, -.148, .224, dark, -1.23 - .064 * hit * Math.sin(play * 7));
          ring(x, y, -.148, .221, .018, h, -1.23 - .064 * hit * Math.sin(play * 7));
        }
        box(-.689, -.117, .009, .105, .105, .041, dark, 0, -.57);
        screen(-.689, -.115, .062, .074, .058, -.57, 0, 4);
        box(.115, -.742, .165, .11, .026, .158, dark);
        box(.115, -.702, .179, .072, .02, .105, silver, 0, -.3);
        break;
      }
      const jazz = variant === 2;
      const kick = jazz ? .28 : .386;
      const kickX = jazz ? .117 : -.008, kickY = jazz ? -.425 : -.331;
      orb(kickX, kickY, -.054, kick, kick, jazz ? .174 : .205, h);
      rimmed(kickX, kickY, .162, kick * .929, ivory);
      ring(kickX, kickY, .178, kick * (.44 + .022 * hit), .014, dark);
      disc(kickX + kick * .49, kickY - kick * .33, .189, .061, dark);
      for (const side of [-1, 1]) {
        rod(kickX + side * kick * .64, kickY - kick * .37, .012, kickX + side * kick * 1.17, base + .021, .101, .021, silver);
        for (const q of [-.62, .62]) rod(kickX + side * kick * .76, kickY + q * kick, -.097, kickX + side * kick * .76, kickY + q * kick, .147, .019, silver);
      }
      if (jazz) {
        rod(-.396, base + .02, .045, -.396, -.061, .07, .031, silver);
        legs(-.396, -.49, .045);
        tom(-.396, -.031, .086, .232, -.79, silver);
        tom(.212, .076, -.093, .19, -1.086, h);
        cymbal(-.569, .413, -.131, .224, -1.18);
        cymbal(.473, .571, -.157, .349, -.98);
        disc(-.569, .382, -.131, .207, brass, -1.18);
      } else {
        tom(-.25, .159, -.035, .207, -1.04, h);
        tom(.198, .209, -.01, .187, -.97, h);
        tom(.533, -.24, -.052, .217, -1.22, h);
        rod(.533, base + .023, -.06, .533, -.293, -.061, .035, silver);
        legs(.533, -.494, -.061);
        rod(-.051, -.177, -.066, -.051, .173, -.054, .046, silver);
        cymbal(-.595, .46, -.117, .261, -1.12);
        cymbal(.58, .525, -.166, .294, -1.01);
      }
      break;
    }
    case 46: { // Trumpet, bell pointing diagonally out of the picture
      if (variant !== 0) {
        const pocket = variant === 1;
        const bellX = pocket ? .545 : .671, bellY = pocket ? .19 : -.069;
        const bellZ = pocket ? .182 : .253, bellTilt = .22, bellAngle = -.21;
        const flare = pocket ? .224 : .289;
        const bends = pocket
          ? [[-.585, .259, -.11], [-.393, .249, -.074], [-.083, .253, -.097], [.206, .201, -.129], [.309, .052, -.107], [.297, -.164, -.061], [.178, -.29, -.051], [-.234, -.319, -.07], [-.395, -.227, -.084], [-.426, -.069, -.056], [-.36, .046, -.04], [-.202, .093, -.039], [.104, .113, -.031], [.286, .13, .004], [.395, .163, .05]]
          : [[-.778, .253, -.157], [-.545, .253, -.14], [-.49, .242, -.127], [-.459, .102, -.101], [-.484, -.077, -.101], [-.416, -.238, -.12], [-.223, -.309, -.13], [.166, -.327, -.12], [.373, -.288, -.066], [.531, -.143, .021]];
        for (let n = 1; n < bends.length; n++) {
          const r = .037 + .012 * n / bends.length;
          rod(...bends[n - 1], ...bends[n], r, brass);
          if (n < bends.length - 1) orb(...bends[n], r, r, r, brass);
        }
        const [mouthX, mouthY, mouthZ] = bends[0];
        rod(mouthX - .091, mouthY, mouthZ, mouthX + .072, mouthY, mouthZ, .035, silver, .025);
        orb(mouthX - .088, mouthY, mouthZ, .031, .054, .054, silver);
        const [endX, endY, endZ] = bends.at(-1);
        const bell = plane(bellY, bellZ, bellTilt);
        const flarePoint = v => [
          endX + (bellX - endX) * v,
          endY + (bellY - endY) * v,
          endZ + (bellZ - endZ) * v
        ];
        for (let n = 0; n < 10; n++) {
          const v = n / 10, next = (n + 1) / 10;
          rod(...flarePoint(v), ...flarePoint(next), .049 + (flare - .049) * v * v,
              brass, .049 + (flare - .049) * next * next);
        }
        const rimTilt = -Math.atan2(bellY - endY, bellZ - endZ);
        ring(bellX, bellY, bellZ, flare, .031, silver, rimTilt, bellAngle);
        disc(...bell(bellX, 0, -.047), flare * .64, walnut, bellTilt, bellAngle);
        orb(...bell(bellX, 0, -.033), flare * .215, flare * .215, .024, dark);
        for (let n = 0; n < 3; n++) {
          const x = (pocket ? -.189 : -.333) + n * .148;
          const y = pocket ? .243 : .095;
          const z = pocket ? .029 : .002;
          const press = .062 * hit * Math.max(0, Math.sin(play + n * 2.09));
          rod(x, y - .381, z, x, y, z, .045, brass);
          rod(x, y, z, x, y + .088 - press, z, .019, silver);
          box(x, y + .096 - press, z, .058, .016, .042, ivory);
          rod(x, y - .34, z, x, y - .34, z - .093, .027, brass);
        }
        if (!pocket) {
          rod(-.389, -.182, -.099, -.284, -.404, -.068, .031, brass);
          rod(-.284, -.404, -.068, .076, -.437, -.077, .031, brass);
          rod(.076, -.437, -.077, .248, -.313, -.096, .031, brass);
        }
        break;
      }
      rod(-.818, .155, .021, -.431, .145, .022, .037, brass);
      disc(-.835, .155, .027, .063, silver, 0, .14);
      rod(-.443, .142, .023, .266, .142, .027, .045, brass);
      rod(.266, .142, .026, .647, .197, .09, .049, brass, .16);
      orb(.663, .199, .096, .226, .172, .086, brass, .23);
      disc(.705, .215, .182, .163, brass, .26, .22);
      ring(.705, .215, .203, .153, .025, ivory, .26, .22);
      disc(.705, .215, .216, .122, walnut, .26, .22);
      orb(.703, .214, .225, .057, .072, .028, dark);
      rod(-.428, .14, -.002, -.518, .011, -.003, .042, brass);
      rod(-.518, .011, -.003, -.475, -.185, -.003, .041, brass);
      rod(-.475, -.185, -.003, .29, -.185, -.003, .041, brass);
      rod(.29, -.185, -.003, .372, -.101, .005, .041, brass);
      rod(.372, -.101, .005, .362, .154, .009, .041, brass);
      for (let n = 0; n < 3; n++) {
        const x = -.295 + n * .164;
        const press = .079 * hit * Math.max(0, Math.sin(play * 1.68 + n * 2.09));
        rod(x, -.247, .091, x, .235, .091, .047, brass);
        rod(x, .229, .091, x, .358 - press, .091, .02, silver);
        box(x, .363 - press, .091, .069, .019, .041, ivory);
      }
      break;
    }
  }
}
