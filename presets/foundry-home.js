function homeFigures(k, {box, orb, rod, disc, ring, glow, screen, crushedTin, t, hit, bass, i, h, detail, variant = 0}) {
  const phase = t + i * 1.71;
  const accent = (h + .06) % 1;
  const tau = Math.PI * 2;
  const flat = Math.PI / 2;
  switch (k) {
    case 47: { // Desk lamp with a bent brass arm and a warm ceramic shade.
      if (variant === 1) { // Articulated workshop lamp.
        const elbow = .52 + .04 * Math.sin(phase * 1.4) * bass;
        box(-.25, -.712, 0, .34, .048, .27, -3);
        rod(-.37, -.665, 0, -.37, -.535, 0, .126, -7, .094);
        for (const z of [-.075, .075]) {
          rod(-.37, -.562, z, -.57, .066, z, .027, -7);
          rod(-.57, .066, z, elbow, .56, z, .028, -7);
          rod(-.39, -.44, z, -.55, .01, z, .012, -2);
        }
        for (const [x, y] of [[-.37, -.562], [-.57, .066], [elbow, .56]]) {
          rod(x, y, -.12, x, y, .12, .067, -3);
          disc(x, y, .125, .037, -7);
        }
        rod(elbow, .565, 0, .4, .448, 0, .12, -3, .131);
        rod(.4, .45, 0, .265, .157, 0, .129, accent, .29);
        disc(.265, .154, 0, .279, -1, flat, -.43);
        ring(.265, .154, 0, .283, .028, -7, flat, -.43);
        orb(.274, .159, .018, .104, .087, .102, -1);
        glow(.269, .101, .12, .225, .098, .17 + .36 * hit);
        break;
      }
      if (variant === 2) { // Low mushroom lamp with a cap and opal diffuser.
        rod(0, -.76, 0, 0, -.688, 0, .344, -7, .367);
        rod(0, -.687, 0, 0, -.47, 0, .365, accent, .148);
        rod(0, -.47, 0, 0, .174, 0, .147, accent, .213);
        orb(0, .178, 0, .552, .121, .552, -1);
        orb(0, .24, 0, .586, .089, .586, accent);
        rod(0, .257, 0, 0, .357, 0, .583, accent, .522);
        rod(0, .356, 0, 0, .53, 0, .522, accent, .367);
        orb(0, .407, 0, .38, .242, .38, accent);
        ring(0, .219, 0, .533, .024, -2, flat);
        disc(0, -.76, 0, .344, -3, flat);
        glow(0, .167, .44, .227, .092, .16 + .37 * hit);
        break;
      }
      const sway = .028 * Math.sin(phase * 1.4) * bass;
      rod(-.19, -.76, 0, -.19, -.67, 0, .33, -3, .28);
      disc(-.19, -.76, 0, .33, -3, flat);
      rod(-.19, -.67, 0, -.19, -.61, 0, .25, -2, .21);
      rod(-.24, -.62, 0, -.34, .34, -.02, .06, -2, .045);
      rod(-.34, .34, -.02, .13 + sway, .56, .015, .045, -2);
      orb(-.34, .34, -.02, .081, .081, .073, -4);
      rod(.13 + sway, .57, .015, .32 + sway, .2, .015, .105, accent, .31);
      rod(.32 + sway, .2, .015, .351 + sway, .144, .015, .306, accent, .29);
      disc(.351 + sway, .144, .015, .29, -1, flat, .5);
      orb(.356 + sway, .125, .038, .153, .065, .11, -2);
      glow(.385 + sway, .099, .17, .22, .095, .19 + .47 * hit);
      orb(-.03, -.61, .12, .045, .025, .045, -7);
      if (detail) rod(-.28, -.665, -.21, -.72, -.727, -.22, .027, -3);
      break;
    }
    case 48: { // Corded linen with offset seams and compressed corners.
      if (variant === 1) { // Cylindrical bolster with ruched end caps.
        rod(-.632, 0, 0, .632, 0, 0, .279, accent, .279);
        for (const side of [-1, 1]) {
          orb(.619 * side, 0, 0, .135, .279, .279, accent);
          ring(.66 * side, 0, 0, .27, .025, -1, flat, flat);
          orb(.74 * side, 0, 0, .055, .112, .112, .109);
          if (detail) for (let j = 0; j < 7; j++) {
            const a = j * tau / 7;
            rod(.732 * side, .117 * Math.cos(a), .117 * Math.sin(a),
              .668 * side, .248 * Math.cos(a), .248 * Math.sin(a), .011, -4);
          }
        }
        rod(-.62, -.115, .253, .62, -.115, .253, .014, -1);
        break;
      }
      if (variant === 2) { // Round deep-button pillow with pulled-in tufts.
        rod(0, 0, -.186, 0, 0, .175, .584, accent, .599);
        orb(0, 0, -.152, .581, .581, .14, accent);
        ring(0, 0, .168, .587, .032, -2);
        for (let j = 0; j < 7; j++) {
          const a = j * tau / 7;
          const x = Math.cos(a), y = Math.sin(a);
          orb(.29 * x, .29 * y, .182, .31, .143, .129 + .01 * bass, accent, a);
          if (detail) rod(.081 * x, .081 * y, .208, .217 * x, .217 * y, .246, .01, -4);
        }
        orb(0, 0, .223, .094, .094, .049, -1);
        break;
      }
      const rise = .024 * bass;
      box(0, -.04, .005, .63, .4, .144, accent, -.085);
      orb(0, -.02 + rise, .04, .748, .494, .265, .09, -.085);
      for (const side of [-1, 1]) {
        const x = side * .645;
        const y = -.065 * side;
        orb(x, y + .308, -.008, .199, .11, .133, .13, side * .36);
        orb(x, y - .322, -.008, .199, .105, .133, .13, -side * .36);
        rod(x, y - .33, .123, x, y + .34, .122, .018, -1);
      }
      rod(-.63, .387, .128, .62, .281, .128, .018, -1);
      rod(-.63, -.286, .128, .62, -.392, .128, .018, -1);
      if (detail) {
        rod(-.59, .33, .204, -.46, .251, .224, .015, .07);
        rod(.625, -.35, .197, .48, -.26, .234, .014, .07);
        box(.763, -.19, -.011, .062, .047, .014, -1, -.18);
      }
      break;
    }
    case 49: { // Wristwatch with a mechanical seconds hand and a winding crown.
      if (variant === 1) { // Octagonal digital sports watch with segmented bracelet.
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++) {
            const y = side * (.45 + .163 * j);
            const z = -.033 - .032 * j;
            box(0, y, z, .201 - .012 * j, .078, .104, -3);
            box(0, y, z + .088, .082, .075, .036, -7);
          }
          rod(.38 * side, -.159, .031, .46 * side, -.159, .031, .06, -7);
        }
        box(0, 0, 0, .349, .357, .153, -3);
        box(0, 0, .045, .311, .314, .134, -7, Math.PI / 4);
        box(0, 0, .186, .325, .263, .029, -3);
        box(0, 0, .219, .278, .215, .009, .47);
        for (const x of [-.147, .023, .17]) {
          const bars = Math.floor(phase * .9 + i + (x + .15) * 13);
          for (let j = 0; j < 7; j++) {
            if ((bars + 3 * j) % 6 === 1) continue;
            const row = j % 3;
            const side = j < 3 ? 0 : j < 5 ? -.049 : .049;
            const y = j < 3 ? (row - 1) * .143 : (j % 2 - .5) * .14;
            box(x + side, y, .236, side ? .012 : .046, side ? .069 : .01, .005, -3);
          }
        }
        break;
      }
      if (variant === 2) { // Long rectangular dress watch with a mesh bracelet.
        rod(0, -.883, -.097, 0, -.395, -.002, .101, -2, .137);
        rod(0, .395, -.002, 0, .883, -.097, .137, -2, .101);
        for (const side of [-1, 1]) {
          for (let j = 0; j < (detail ? 6 : 3); j++) {
            const u = j / (detail ? 5 : 2);
            box(0, side * (.443 + .37 * u), .105 - .076 * u, .148 - .033 * u, .017, .026, j % 2 ? -7 : -2);
          }
        }
        box(0, 0, .029, .255, .406, .109, -2);
        box(0, .008, .157, .21, .366, .039, -3);
        box(0, .012, .2, .179, .336, .009, -1);
        rod(.244, .069, .067, .313, .069, .067, .052, -2);
        box(0, .253, .219, .021, .048, .007, -2);
        box(0, -.234, .219, .016, .03, .007, -2);
        rod(0, .018, .225, -.076, .129, .225, .017, -3);
        rod(0, .018, .234, .112 * Math.cos(phase * .4), .018 + .23 * Math.sin(phase * .4), .234, .011, -3);
        break;
      }
      const sweep = -phase * .32 - hit * .24;
      box(0, .565, -.033, .205, .34, .084, -4, .038);
      box(0, -.565, -.033, .205, .34, .084, -4, -.025);
      box(0, -.728, .066, .244, .094, .045, -7);
      box(0, -.724, .12, .192, .058, .012, -4);
      orb(0, 0, .013, .418, .418, .144, -7);
      disc(0, 0, .183, .377, -3);
      ring(0, 0, .203, .378, .026, -2);
      rod(.377, .019, .043, .487, .019, .043, .064, -2, .054);
      for (let j = 0; j < 4; j++) {
        const angle = j * Math.PI / 2;
        const x = Math.cos(angle), y = Math.sin(angle);
        rod(.305 * x, .305 * y, .222, .344 * x, .344 * y, .222, .017, -1);
      }
      rod(0, 0, .231, -.129, .121, .23, .025, -1, .013);
      rod(0, 0, .242, .181, .145, .242, .018, -1, .01);
      rod(-.06 * Math.cos(sweep), -.06 * Math.sin(sweep), .26,
        .295 * Math.cos(sweep), .295 * Math.sin(sweep), .26, .011, -8);
      orb(0, 0, .265, .033, .033, .021, -2);
      if (detail) for (let j = 0; j < 3; j++) disc(0, .55 + j * .075, .063, .024, -3);
      break;
    }
    case 50: { // Teak recliner, cut in profile so the hinged back stays readable.
      if (variant === 1) { // Upholstered wingback chair, facing +Z.
        for (const x of [-.43, .43]) for (const z of [-.265, .265]) {
          rod(x, -.755, z, x * .9, -.382, z * .9, .033, -4, .067);
          rod(x, -.76, z, x, -.752, z, .033, -4);
          disc(x, -.76, z, .033, -4, flat);
        }
        box(0, -.326, .01, .527, .125, .34, accent);
        box(0, -.181, .08, .39, .104, .297, -1);
        orb(0, .292, -.197, .463, .47, .164, accent);
        box(0, .178, -.146, .391, .453, .111, accent);
        for (const side of [-1, 1]) {
          orb(.429 * side, .379, -.106, .144, .323, .153, accent, side * .12);
          rod(.488 * side, -.09, -.187, .488 * side, -.077, .326, .093, accent, .088);
          orb(.488 * side, -.077, .325, .087, .087, .09, -1);
        }
        if (detail) for (const x of [-.16, .16]) for (const y of [.22, .49]) {
          orb(x, y, -.027, .029, .029, .025, -2);
        }
        break;
      }
      if (variant === 2) { // Bent tubular cantilever with a mesh seat.
        for (const z of [-.269, .269]) {
          rod(.52, -.723, z, -.54, -.723, z, .037, -7);
          rod(-.54, -.723, z, -.635, -.612, z, .037, -7);
          orb(-.54, -.723, z, .037, .037, .037, -7);
          rod(-.635, -.612, z, -.542, -.247, z, .037, -7);
          rod(-.542, -.247, z, .188, -.184, z, .037, -7);
          rod(.188, -.184, z, .505, .56, z, .037, -7);
          rod(.417, .03, z, -.263, .017, z, .036, -7);
          box(-.138, .051, z, .299, .039, .062, -3);
        }
        box(-.184, -.215, 0, .38, .058, .265, accent, .082);
        box(.342, .202, 0, .406, .044, .264, -3, 1.168);
        const ribs = detail ? 8 : 4;
        for (let j = 0; j <= ribs; j++) {
          const u = j / ribs;
          rod(.182 + .308 * u, -.176 + .741 * u, -.26,
            .182 + .308 * u, -.176 + .741 * u, .26, .02, accent);
        }
        break;
      }
      const angle = -.81 + .052 * bass;
      rod(-.76, -.3, -.13, -.8, -.686, -.13, .048, -4);
      rod(.679, -.25, -.13, .8, -.653, -.13, .048, -4);
      rod(-.72, -.295, .137, -.81, -.691, .137, .059, -4);
      rod(.664, -.266, .137, .81, -.655, .137, .059, -4);
      for (const x of [-.806, .8]) for (const z of [-.13, .137]) {
        box(x, -.711, z, .066, .049, .065, -4);
      }
      rod(-.74, -.39, .152, .724, -.39, .152, .053, -4);
      rod(.46, -.343, .127, .724, .31, .127, .043, -4);
      box(-.212, -.265, 0, .63, .087, .234, -4, .025);
      box(-.212, -.141, .012, .614, .085, .226, -5, .025);
      box(.554, .133, -.004, .361, .097, .229, -4, -angle);
      box(.488, .185, .012, .359, .091, .224, -5, -angle);
      box(.662, .407, .074, .111, .093, .177, -1, -angle);
      orb(.305, -.207, .27, .068, .068, .043, -7);
      if (detail) {
        for (let j = 0; j < 4; j++) {
          const x = -.64 + j * .24;
          rod(x, -.071 + .025 * x, -.194, x, -.071 + .025 * x, .221, .011, -1);
        }
      }
      break;
    }
    case 51: { // Enameled stockpot. The lid breathes and briefly exposes the lip.
      const lift = .069 * hit;
      if (variant === 1) { // Low cast-iron skillet with a long handle and pour lips.
        disc(-.17, -.76, 0, .422, -3, flat);
        rod(-.17, -.76, 0, -.17, -.692, 0, .422, -3, .486);
        rod(-.17, -.692, 0, -.17, -.54, 0, .486, -3, .551);
        rod(-.17, -.685, 0, -.17, -.543, 0, .446, -4, .512);
        disc(-.17, -.678, 0, .449, -4, flat);
        ring(-.17, -.54, 0, .531, .044, -7, flat);
        for (const side of [-1, 1]) {
          box(-.341, -.554, .502 * side, .125, .022, .137, -3, .16);
          rod(-.43, -.534, .436 * side, -.378, -.553, .567 * side, .02, -7);
        }
        rod(.349, -.584, 0, .631, -.48, 0, .066, -3, .052);
        box(.589, -.461, 0, .116, .044, .082, -4, .344);
        for (const z of [-.051, .051]) rod(.652, -.439, z, .803, -.385, z, .028, -4);
        rod(.803, -.385, -.051, .803, -.385, .051, .03, -4);
        break;
      }
      if (variant === 2) { // Belly-shaped pressure cooker with a locking yoke.
        disc(0, -.76, 0, .335, -7, flat);
        rod(0, -.76, 0, 0, -.683, 0, .335, -7, .389);
        rod(0, -.683, 0, 0, -.49, 0, .389, -7, .509);
        rod(0, -.49, 0, 0, -.119, 0, .509, -7, .495);
        rod(0, -.119, 0, 0, .089, 0, .495, -7, .429);
        rod(0, .088, 0, 0, .141, 0, .447, -3, .441);
        orb(0, .117, 0, .438, .187, .438, accent);
        for (const x of [-.48, .48]) {
          rod(x, -.092, 0, x, .167, 0, .054, -7);
          orb(x, .151, 0, .063, .063, .063, -2);
        }
        rod(-.48, .149, 0, -.28, .327, 0, .049, -7);
        rod(.48, .149, 0, .28, .327, 0, .049, -7);
        rod(-.28, .327, 0, .28, .327, 0, .051, -7);
        rod(-.145, .379, 0, .145, .379, 0, .071, -3);
        rod(.252, .209, .117, .252, .432 + lift * .64, .117, .037, -2);
        orb(.252, .454 + lift * .64, .117, .063, .043, .063, -8);
        if (detail) glow(.275, .541 + lift, .179, .094, -6, .27 * hit);
        break;
      }
      rod(0, -.76, 0, 0, -.662, 0, .319, -3, .365);
      disc(0, -.76, 0, .319, -3, flat);
      rod(0, -.664, 0, 0, .175, 0, .365, accent, .38);
      rod(0, .157, 0, 0, .212, 0, .386, -7);
      rod(0, .207 + lift, 0, 0, .292 + lift, 0, .398, -1, .27);
      orb(0, .292 + lift, 0, .24, .054, .24, -1);
      rod(0, .319 + lift, 0, 0, .414 + lift, 0, .048, -2, .069);
      orb(0, .428 + lift, 0, .09, .043, .088, -2);
      for (const side of [-1, 1]) {
        rod(.342 * side, .081, .09, .58 * side, .081, .09, .045, -3);
        rod(.58 * side, .081, .09, .654 * side, .003, .09, .045, -3);
        rod(.654 * side, .003, .09, .42 * side, -.097, .09, .045, -3);
      }
      if (detail) {
        for (const x of [-.29, .29]) disc(x, -.034, .246, .032, -7);
        glow(.18, .316 + lift, .21, .19, .52, hit * .22);
      }
      break;
    }
    case 52: { // Spun aluminum profile with separate rolled rims and a stamped end.
      const ribs = variant === 0;
      const crushed = variant === 2;
      const profile = ribs ? [
        [0, -.46, 0, .442, -7], [0, -.432, 0, .482, -7], [0, -.382, 0, .484, accent],
        [0, .368, 0, .485, -7], [0, .407, 0, .464, -7], [0, .431, 0, .406, -7]
      ] : crushed ? [
        [-.118, -.662, .038, .269, -7], [.048, .496, .057, .246, -7]
      ] : [
        [0, -.779, 0, .25, -7], [0, -.741, 0, .299, -7], [0, -.69, 0, .319, accent],
        [0, -.595, 0, .326, accent], [0, .484, 0, .326, accent],
        [0, .553, 0, .318, accent], [0, .614, 0, .299, -7],
        [0, .66, 0, .27, -7], [0, .697, 0, .246, -7], [0, .726, 0, .246, -7]
      ];
      if (crushed) crushedTin(accent);
      else for (let j = 1; j < profile.length; j++) {
        const [x, y, z, radius, color] = profile[j - 1];
        const [nextX, nextY, nextZ, nextRadius] = profile[j];
        rod(x, y, z, nextX, nextY, nextZ, radius, color, nextRadius);

      }
      const [baseX, baseY, baseZ, baseRadius] = profile[0];
      const [x, y, z, radius] = profile[profile.length - 1];
      disc(baseX, baseY, baseZ, baseRadius, -7, flat);
      disc(x, y, z, radius, -7, flat);
      ring(x, y + .012, z, radius - .007, .028, -7, flat);
      ring(x, y + .014, z, radius - .054, .012, -3, flat);
      orb(x, y + .008, z + .104, .073, .02, .091, -3);
      orb(x, y + .026, z - .045, .025, .02, .025, -2);
      const raised = crushed ? .8 + .16 * hit : .055;
      const tabY = y + .035 + .093 * Math.sin(raised);
      const tabZ = z - .045 - .093 * Math.cos(raised);
      ring(x, tabY, tabZ, .071, .029, -7, flat - raised);
      rod(x, y + .032, z - .045, x, tabY - .042 * Math.sin(raised),
        tabZ + .042 * Math.cos(raised), .035, -7);
      if (ribs) {
        for (let j = 0; j < 5; j++) {
          const level = -.314 + j * .126;
          rod(0, level, 0, 0, level + .019, 0, .483, -7, .502);
          rod(0, level + .019, 0, 0, level + .043, 0, .502, accent, .483);
        }
        ring(0, baseY - .009, 0, .39, .023, -3, flat);
      } else if (!crushed) {
        rod(0, -.31, 0, 0, .101, 0, .331, .91, .331);
        rod(0, .116, 0, 0, .143, 0, .332, -1, .332);
        disc(0, -.113, .336, .165, -1);
        disc(0, -.113, .341, .115, accent);
        rod(-.091, -.201, .345, .079, -.034, .345, .024, -1);
      }
      break;
    }
    case 53: { // Toothbrush with a rubber grip and individually flexing tufts.
      const bend = .064 * hit * Math.sin(phase * 4);
      if (variant === 1) { // Powered brush with a round oscillating head.
        orb(0, -.59, 0, .18, .247, .162, -1);
        rod(0, -.605, 0, 0, -.168, 0, .179, -1, .161);
        rod(0, -.168, 0, 0, .102, 0, .162, -1, .108);
        rod(0, .102, 0, .034, .466, -.034, .077, -7, .053);
        rod(.035, .45, -.032, .035, .616, -.018, .063, -1, .111);
        orb(.035, .623, -.023, .149, .149, .102, -1);
        disc(.035, .623, .089, .125, accent);
        for (let j = 0; j < 8; j++) {
          const a = j * tau / 8 + bend * 5;
          const x = .035 + .089 * Math.cos(a), y = .623 + .089 * Math.sin(a);
          rod(x, y, .085, x, y, .181, .032, j % 2 ? -1 : accent, .024);
          disc(x, y, .181, .024, -1);
        }
        orb(0, -.258, .153, .083, .131, .037, accent);
        disc(0, -.227, .19, .043, -3);
        if (detail) glow(0, -.431, .18, .054, .41, .22 + .29 * hit);
        break;
      }
      if (variant === 2) { // Folding travel brush with the handle open at its hinge.
        box(-.255, -.4, -.021, .126, .42, .111, accent, -.42);
        rod(-.418, -.747, .092, -.088, -.04, .092, .058, -3);
        box(-.392, -.367, -.026, .072, .378, .105, accent, -.66);
        orb(-.089, -.038, .01, .138, .131, .131, -3);
        disc(-.089, -.038, .147, .078, -7);
        rod(-.071, -.065, -.012, .393 + bend, .505, -.012, .066, -1, .052);
        box(.446 + bend, .578, -.019, .093, .164, .053, -1, -.705);
        for (let j = 0; j < 4; j++) {
          const x = .37 + .047 * j + bend, y = .473 + .054 * j;
          rod(x - .04, y + .028, .026, x - .043, y + .03, .139, .03, -6, .021);
          rod(x + .044, y - .026, .026, x + .047, y - .024, .139, .03, -1, .021);
          orb(x, y, .14, .04, .024, .024, -1, -.705);
        }
        break;
      }
      rod(-.265, -.759, .01, -.039, -.055, .01, .131, accent, .079);
      orb(-.259, -.749, .01, .126, .107, .117, accent, -.28);
      box(-.15, -.403, .091, .076, .29, .035, -5, -.313);
      rod(-.039, -.055, 0, .194 + bend, .566, -.02, .075, -1, .088);
      orb(.237 + bend, .646, -.012, .124, .208, .081, accent, -.33);
      for (let j = 0; j < 5; j++) {
        const y = .505 + .059 * j;
        const x = .212 + bend + j * .021;
        orb(x - .039, y, .077, .041, .044, .072, -1);
        orb(x + .04, y, .077, .041, .044, .074, j % 2 ? -1 : -6);
      }
      if (detail) for (let j = 0; j < 3; j++) {
        rod(-.232 + j * .031, -.56 + j * .102, .119,
          -.145 + j * .031, -.59 + j * .102, .119, .019, -6);
      }
      break;
    }
    case 54: { // Compact, instant-film and reflex bodies with separate optics.
      let lensX, lensY, lensZ, radius, flashX, flashY, flashZ;
      if (variant === 0) {
        lensX = .066; lensY = -.064; lensZ = .466 + .024 * Math.sin(phase * .72); radius = .231;
        flashX = -.442; flashY = .239; flashZ = .168;
        box(0, -.032, -.063, .714, .345, .189, -3);
        box(0, .279, -.061, .706, .059, .19, -7);
        box(0, -.385, -.063, .683, .045, .193, -7);
        orb(-.584, -.049, .092, .11, .269, .093, -3);
        box(.388, .355, -.069, .104, .03, .089, -7);
        box(-.037, -.042, -.256, .469, .258, .017, -7);
        box(-.037, -.041, -.278, .426, .222, .012, .62);
        disc(.535, .083, -.278, .062, -7);
        rod(lensX, lensY, .102, lensX, lensY, .239, .308, -7, .279);
        rod(lensX, lensY, .233, lensX, lensY, lensZ - .119, .244, -3);
        rod(lensX, lensY, lensZ - .127, lensX, lensY, lensZ, .217, -7, radius);
        ring(lensX, lensY, lensZ - .126, .218, .022, -2);
      } else if (variant === 1) {
        lensX = .013; lensY = .112; lensZ = .4; radius = .202;
        flashX = .35; flashY = .394; flashZ = .239;
        box(0, -.137, -.014, .684, .313, .327, -3);
        box(0, -.296, .064, .708, .148, .385, -1);
        box(0, .252, -.011, .59, .253, .27, -1, 0, -.14);
        box(0, .193, .242, .494, .175, .052, accent);
        box(-.352, .394, .235, .101, .058, .027, -3);
        box(-.352, .394, .269, .073, .038, .009, -6);
        rod(lensX, lensY, .272, lensX, lensY, lensZ, .224, -3, radius);
        box(0, -.322, .451, .562, .042, .019, -3);
        const feed = .055 + .092 * hit;
        box(0, -.339 - feed, .514 + feed, .459, .026, .227, -1, 0, .49);
        box(0, -.319 - feed, .512 + feed, .353, .013, .149, .53, 0, .49);
        for (const side of [-1, 1]) box(.595 * side, -.241, -.116, .047, .101, .131, -7);
        disc(-.373, .05, .312, .058, -8);
      } else {
        lensX = -.047; lensY = -.076; lensZ = .866; radius = .307;
        flashX = -.021; flashY = .424; flashZ = .175;
        box(-.059, -.062, -.084, .639, .392, .226, -3);
        box(-.059, .29, -.083, .615, .1, .23, -7);
        box(-.053, .411, -.088, .221, .163, .21, -3);
        box(-.123, .422, -.084, .087, .194, .188, -3, -.43);
        box(.03, .422, -.084, .087, .194, .188, -3, .43);
        orb(.515, -.094, .111, .22, .381, .204, -3, .057);
        disc(.522, .306, .212, .078, -7);
        rod(.302, .402, -.084, .302, .454, -.084, .121, -3);
        disc(.302, .455, -.084, .121, -7, flat);
        box(-.027, .427, -.31, .119, .078, .027, -7);
        box(-.027, .427, -.344, .082, .047, .013, .61);
        rod(lensX, lensY, .112, lensX, lensY, .327, .363, -3, .329);
        rod(lensX, lensY, .325, lensX, lensY, .625, .329, -3, .261);
        rod(lensX, lensY, .619, lensX, lensY, .723, .261, -7, .278);
        rod(lensX, lensY, .718, lensX, lensY, lensZ, .281, -3, radius);
        ring(lensX, lensY, .682, .277, .029, -2);
        if (detail) for (let j = 0; j < 20; j++) {
          const a = j * tau / 20;
          const x = lensX + .303 * Math.cos(a), y = lensY + .303 * Math.sin(a);
          rod(x, y, .339, x, y, .488, .013, -7, .009);
        }
      }
      ring(lensX, lensY, lensZ + .006, radius - .017, .035, -7);
      disc(lensX, lensY, lensZ - .01, radius * .897, -3);
      orb(lensX, lensY, lensZ - .009, radius * .826, radius * .826, radius * .119, .62);
      disc(lensX, lensY, lensZ + radius * .119, radius * (.322 + .14 * bass), -3);
      orb(lensX - .276 * radius, lensY + .28 * radius, lensZ + radius * .122,
        radius * .205, radius * .07, radius * .022, -6, .69);
      box(flashX, flashY, flashZ, .125, .057, .024, -3);
      box(flashX, flashY, flashZ + .025, .082, .037, .011, -1);
      if (detail) glow(flashX, flashY, flashZ + .05, .113, .12, .43 * hit);
      break;
    }
    case 55: { // Manual typewriter with a visible platen and staggered ivory keys.
      if (variant === 1) { // Open-frame mechanical typewriter with a raised carriage.
        for (const side of [-1, 1]) {
          box(.603 * side, -.726, 0, .109, .034, .365, -3);
          rod(.615 * side, -.699, -.27, .615 * side, .176, -.185, .064, -2);
          rod(.615 * side, -.692, .32, .615 * side, .176, -.185, .043, -2);
          rod(.615 * side, -.692, .32, .615 * side, -.699, -.27, .061, -3);
          orb(.422 * side, .082, -.048, .189, .084, .168, -3);
          ring(.422 * side, .114, -.048, .143, .025, -2, flat);
        }
        rod(-.753, .258, -.171, .753, .258, -.171, .105, -3);
        rod(-.787, .258, -.171, .787, .258, -.171, .046, -7);
        rod(-.697, .286, -.06, -.806, .44, -.051, .023, -7);
        box(-.004, .47, -.197, .363, .291, .015, -1, -.04, -.14);
        for (let j = 0; j < 8; j++) {
          const x = -.465 + .133 * j;
          const moving = j === Math.floor(phase * 1.91) % 8;
          rod(x, -.547, .359, x * .66, moving ? .034 + .112 * hit : .034, -.04, .014, -7);
          orb(x, -.55 - .024 * (moving ? hit : 0), .349, .047, .035, .062, -1);
          if (detail) orb(x + .025, -.394, .205, .042, .034, .061, -1);
        }
        rod(-.381, -.612, .391, .381, -.612, .391, .042, -3);
        break;
      }
      if (variant === 2) { // Electric wedge typewriter with a return carriage cover.
        box(0, -.608, -.044, .754, .152, .351, -3);
        box(0, -.426, -.036, .738, .161, .329, -1, 0, .21);
        box(0, -.118, -.221, .721, .23, .173, -1);
        box(0, .044, -.115, .546, .077, .155, -3);
        rod(-.608, .112, -.18, .608, .112, -.18, .087, -3);
        orb(.672, .116, -.158, .066, .085, .079, accent);
        box(.033, .377, -.18, .415, .341, .021, -1, -.03, -.16);
        box(.033, .204, -.125, .355, .011, .008, -3, -.03, -.16);
        box(0, -.408, .235, .569, .218, .112, -3, 0, .28);
        for (let row = 0; row < 3; row++) {
          for (let j = 0; j < (detail ? 8 : 5); j++) {
            const x = -.479 + j * (detail ? .133 : .225) + .026 * row;
            box(x, -.526 + .119 * row, .354 - .029 * row, detail ? .053 : .088, .039, .028, row === 2 ? -7 : -1, 0, .28);
          }
        }
        disc(.674, -.354, .266, .039, .4);
        break;
      }
      box(0, -.47, -.07, .727, .25, .253, accent);
      for (const x of [-.538, .538]) for (const z of [-.245, .109]) {
        box(x, -.733, z, .109, .027, .096, -3);
      }
      box(0, -.192, .066, .608, .218, .114, -3, 0, -.24);
      rod(-.718, .22, -.008, .718, .22, -.008, .109, -3);
      orb(-.74, .22, -.008, .095, .113, .097, -7);
      orb(.74, .22, -.008, .095, .113, .097, -7);
      box(0, .447 - .045 * bass, -.042, .366, .29, .02, -1, .073, -.12);
      rod(-.592, .252, .094, -.815, .436, .094, .026, -7);
      orb(-.838, .458, .094, .057, .043, .046, -3);
      for (const side of [-1, 1]) box(.536 * side, .029, .119, .139, .166, .09, accent);
      const movingKey = Math.floor(phase * 1.7) % 10;
      for (let row = 0; row < 2; row++) for (let j = 0; j < 5; j++) {
        const x = -.416 + .196 * j + .037 * row;
        const y = -.231 + .147 * row;
        const down = movingKey === row * 5 + j ? .041 * hit : 0;
        orb(x, y, .207 - down, .066, .054, .038, -1);
      }
      box(.012, -.362, .189, .29, .037, .04, -1);
      if (detail) for (let j = 0; j < 3; j++) {
        rod(-.236, .414 + j * .071, .009, .155 - .072 * j, .441 + j * .071, .009, .009, -7);
      }
      break;
    }
    case 56: { // Rotary phone. The handset and dark finger wells survive at thumbnail size.
      const pull = .11 * hit;
      if (variant === 1) { // Push-button desk phone, with handset in a side cradle.
        box(0, -.61, -.022, .646, .15, .373, -3);
        box(.018, -.351, -.058, .621, .248, .298, -1, 0, -.15);
        box(.262, -.29, .263, .278, .259, .045, -3);
        box(.262, -.033, .228, .206, .048, .03, .47);
        for (let row = 0; row < 3; row++) for (let j = 0; j < 3; j++) {
          box(.099 + .161 * j, -.41 + .116 * row, .322, .055, .039, .037, -7);
        }
        rod(-.444, -.487, .22, -.444, .275 + pull, .22, .084, -1);
        for (const y of [-.476, .19 + pull]) {
          orb(-.443, y, .279, .191, .18, .136, accent);
          disc(-.444, y, .419, .088, -3);
        }
        for (let j = 0; j < 6; j++) {
          orb(-.56 - .021 * j, -.395 - .044 * j, .14 + .026 * Math.sin(2.5 * j), .034, .038, .049, -3);
        }
        break;
      }
      if (variant === 2) { // Candlestick phone with separate ear receiver and hook.
        disc(0, -.76, 0, .391, -3, flat);
        rod(0, -.76, 0, 0, -.683, 0, .393, -3, .37);
        rod(0, -.679, 0, 0, -.62, 0, .369, -2, .206);
        rod(0, -.631, 0, 0, .524, 0, .072, -3, .061);
        orb(0, .402, .052, .105, .121, .112, -2);
        rod(0, .424, .041, 0, .505, .257, .097, -3, .169);
        rod(0, .505, .257, 0, .554, .391, .169, -3, .207);
        disc(0, .554, .392, .206, -3, -.35);
        ring(0, .556, .399, .179, .019, -2, -.35);
        rod(-.037, .262, 0, -.305, .265, 0, .042, -2);
        rod(-.277, -.378 + pull, .028, -.276, .164 + pull, -.015, .086, -3, .112);
        orb(-.277, .178 + pull, -.013, .133, .133, .134, -3);
        ring(-.278, .186 + pull, .117, .101, .02, -2);
        rod(-.298, -.369 + pull, -.046, -.361, -.567, -.136, .022, -3);
        rod(-.36, -.567, -.135, -.431, -.674, -.148, .022, -3);
        rod(-.431, -.674, -.148, -.239, -.704, -.207, .022, -3);
        break;
      }
      box(0, -.431, -.037, .694, .297, .236, .025);
      box(0, -.729, -.037, .601, .031, .218, -3);
      orb(0, -.231, -.035, .702, .391, .241, .025);
      rod(-.527, .311, -.032, .529, .311, -.032, .16, -8);
      orb(-.57, .277, .01, .213, .211, .2, -8, -.3);
      orb(.57, .277, .01, .213, .211, .2, -8, .3);
      orb(-.59, .211, .188, .149, .108, .041, .025);
      orb(.59, .211, .188, .149, .108, .041, .025);
      orb(0, -.237, .197, .302, .296, .045, -3);
      disc(0, -.237, .258, .28, -7);
      ring(0, -.237, .271, .264, .019, -2);
      disc(0, -.237, .282, .11, -1);
      for (let j = 0; j < 8; j++) {
        const angle = j * Math.PI * .22 + .31 + pull;
        disc(.191 * Math.cos(angle), -.237 + .191 * Math.sin(angle), .29, .042, -3);
      }
      box(.196, -.396, .301, .017, .055, .025, -2, .56);
      if (detail) {
        rod(.58, .181, -.065, .747, .056, -.065, .021, -3);
        for (let j = 0; j < 5; j++) {
          const y = .047 - .068 * j;
          orb(.76 + Math.sin(j * 1.3) * .022, y, -.048, .042, .049, .044, -3);
        }
      }
      break;
    }
    case 57: { // Table fan with a static cage and a small instantaneous gust.
      if (variant === 1) { // Rectangular window fan with a center impeller.
        box(0, -.714, -.04, .61, .046, .224, -3);
        for (const x of [-.583, .583]) box(x, -.1, -.043, .095, .594, .199, accent);
        for (const y of [-.632, .422]) box(0, y, -.043, .589, .095, .199, accent);
        for (const z of [-.25, .171]) ring(0, -.102, z, .481, .031, -7);
        for (let j = 0; j < 5; j++) {
          const angle = phase * (1.72 + .12 * bass) + j * tau / 5;
          orb(.228 * Math.cos(angle), -.102 + .228 * Math.sin(angle), -.029,
            .209, .07, .035, -1, angle + .39);
        }
        orb(0, -.102, .042, .123, .123, .126, -3);
        for (let j = -3; j <= 3; j++) {
          const x = .123 * j;
          const y = Math.sqrt(.466 ** 2 - x * x);
          rod(x, -.102 - y, .183, x, -.102 + y, .183, .015, -3);
          if (detail) rod(-y, -.102 + x, -.26, y, -.102 + x, -.26, .013, -3);
        }
        orb(.507, .439, .151, .067, .06, .045, -3);
        break;
      }
      if (variant === 2) { // Slotted tower fan on an oval turntable.
        rod(0, -.76, 0, 0, -.682, 0, .336, -3, .309);
        disc(0, -.76, 0, .336, -3, flat);
        rod(0, -.689, 0, 0, -.551, 0, .222, accent, .191);
        rod(0, -.552, 0, 0, .582, 0, .191, accent, .191);
        orb(0, .569, 0, .191, .136, .187, accent);
        box(0, .029, .126, .147, .545, .072, -3);
        for (let j = 0; j < (detail ? 15 : 9); j++) {
          const y = -.465 + (.945 * j) / (detail ? 14 : 8);
          const flow = .16 * Math.sin(phase * 1.8 - j * .34) * (.3 + .7 * hit);
          box(0, y, .202, .135, .014, .029, -7, 0, flow);
        }
        disc(0, .579, .135, .054, -3);
        disc(0, .578, .147, .027, .45);
        break;
      }
      const y = .195;
      const radius = .52;
      rod(0, -.76, -.079, 0, -.685, -.079, .335, -4, .286);
      disc(0, -.76, -.079, .335, -4, flat);
      rod(0, -.71, -.09, 0, -.19, -.09, .076, -7, .063);
      orb(0, y, -.154, .188, .185, .143, -5);
      ring(0, y, -.102, radius, .026, -7);
      for (let j = 0; j < 3; j++) {
        const angle = phase * 2.05 + hit * .42 + j * Math.PI * 2 / 3;
        const x = .258 * Math.cos(angle);
        const bladeY = y + .258 * Math.sin(angle);
        orb(x, bladeY, .007, .202, .087 + .013 * bass, .048, -6, angle + .31);
      }
      ring(0, y, .171, radius, .031, -7);
      ring(0, y, .202, .371, .015, -7);
      ring(0, y, .224, .21, .016, -7);
      for (let j = 0; j < 8; j++) {
        const angle = j * Math.PI / 4;
        const x = Math.cos(angle), dy = Math.sin(angle);
        rod(.104 * x, y + .104 * dy, .239, .51 * x, y + .51 * dy, .173, .012, -7);
        if (detail && j % 2 === 0) rod(.514 * x, y + .514 * dy, -.095, .514 * x, y + .514 * dy, .169, .016, -7);
      }
      orb(0, y, .245, .13, .13, .071, -5);
      disc(0, y, .325, .067, -2);
      break;
    }
    case 58: { // Stovetop coffee maker with a narrowed waist, spout and wooden grip.
      const lid = .038 * hit;
      if (variant === 1) { // Espresso machine with a group head and drip tray.
        box(0, -.683, .031, .658, .077, .48, -3);
        box(0, -.588, .102, .642, .054, .421, -7);
        box(0, -.04, -.257, .624, .482, .179, accent);
        box(0, .382, -.035, .625, .208, .398, -7);
        box(0, .286, .324, .612, .112, .087, accent);
        box(0, .6, -.061, .533, .037, .317, -3);
        rod(-.115, .236, .24, -.115, .092, .24, .176, -3, .146);
        rod(-.115, .092, .24, -.115, .04, .24, .143, -7, .114);
        rod(-.035, .061, .302, .383, .012, .486, .039, -7, .06);
        rod(.377, .013, .483, .594, -.019, .586, .064, -4, .067);
        rod(.429, .261, .26, .49, -.179, .317, .022, -7);
        rod(.49, -.179, .317, .415, -.336, .361, .024, -7);
        disc(-.172, .356, .412, .069, -1);
        rod(-.171, .356, .417, -.154, .396, .417, .008, -3);
        for (const x of [.258, .411]) disc(x, .353, .423, .036, x > .3 ? -3 : -8);
        for (let j = 0; j < (detail ? 9 : 5); j++) {
          const x = -.495 + j * (detail ? .123 : .247);
          rod(x, -.53, -.032, x, -.53, .474, .014, -3);
        }
        rod(-.14, -.536, .242, -.14, -.379, .242, .097, -1, .138);
        ring(-.14, -.381, .242, .132, .019, -1, flat);
        disc(-.14, -.428, .242, .117, -4, flat);
        ring(-.014, -.45, .243, .064, .026, -1);
        if (detail) orb(-.115, -.183 - .156 * hit, .241, .017, .033, .017, -4);
        break;
      }
      if (variant === 2) { // Cafetière in a wire cage with a tall plunger.
        rod(0, -.76, 0, 0, -.682, 0, .354, -7, .354);
        disc(0, -.76, 0, .353, -7, flat);
        rod(0, -.695, 0, 0, -.144, 0, .282, -4, .283);
        disc(0, -.145, 0, .282, -4, flat);
        for (const y of [-.671, -.188, .376]) ring(0, y, 0, .315, .032, -7, flat);
        for (let j = 0; j < 6; j++) {
          const a = j * tau / 6;
          const x = .314 * Math.cos(a), z = .314 * Math.sin(a);
          rod(x, -.698, z, x, .389, z, .021, -7);
        }
        rod(0, .375, 0, 0, .462, 0, .331, -7, .265);
        disc(0, .462, 0, .265, -7, flat);
        rod(0, .418, 0, 0, .847 - .077 * hit, 0, .028, -7);
        orb(0, .861 - .077 * hit, 0, .107, .041, .107, -3);
        rod(-.24, .333, 0, -.476, .408, 0, .067, -7, .096);
        box(-.448, .413, 0, .099, .014, .07, -3, -.28);
        rod(.32, .335, 0, .593, .296, 0, .044, -3);
        rod(.593, .296, 0, .66, .134, 0, .055, -3);
        rod(.66, .134, 0, .628, -.304, 0, .058, -4);
        rod(.628, -.304, 0, .307, -.412, 0, .048, -3);
        break;
      }
      rod(0, -.76, 0, 0, -.659, 0, .34, -3, .382);
      disc(0, -.76, 0, .34, -3, flat);
      rod(0, -.67, 0, 0, -.208, 0, .377, -7, .246);
      rod(0, -.213, 0, 0, -.137, 0, .259, -3, .264);
      rod(0, -.14, 0, 0, .417, 0, .263, accent, .365);
      rod(0, .408 + lid, 0, 0, .479 + lid, 0, .38, -7, .109);
      rod(0, .472 + lid, 0, 0, .581 + lid, 0, .07, -3, .099);
      rod(-.25, .216, -.045, -.552, .452, -.045, .093, accent, .125);
      box(-.542, .466, -.045, .119, .026, .108, -7, -.09);
      rod(.29, .326, -.01, .629, .274, -.01, .055, -3);
      rod(.629, .274, -.01, .689, .105, -.01, .06, -4, .068);
      rod(.689, .105, -.01, .517, -.223, -.01, .068, -4, .048);
      rod(.517, -.223, -.01, .256, -.166, -.01, .045, -3);
      disc(-.111, -.42, .308, .046, -2);
      if (detail) glow(-.551, .55 + .082 * bass, -.033, .14, .12, hit * .28);
      break;
    }
    case 59: { // A bell canopy with scalloped panels and a bent varnished handle.
      if (variant === 1) { // Closed walking umbrella with bundled ribs.
        rod(-.012, -.663, .008, .174, .782, .008, .031, -7, .019);
        rod(.174, .781, .008, .188, .891, .009, .021, -2, .014);
        orb(.092, .277, -.002, .128, .524, .11, accent, -.125);
        for (let j = 0; j < 5; j++) {
          const a = j * tau / 5;
          const x = Math.cos(a), z = Math.sin(a);
          orb(.101 + .091 * x, .205, .075 * z, .066, .492, .061, j % 2 ? accent : .058, -.128 + x * .079);
          rod(.05 + .106 * x, -.225, .106 * z, .171, .731, -.001, .014, -3);
        }
        box(.063, -.034, 0, .174, .048, .139, -4, -.12);
        disc(.137, -.04, .14, .027, -2);
        rod(.012, -.48, .008, -.025, -.778, .008, .054, -4);
        rod(-.025, -.778, .008, -.133, -.849, .008, .054, -4);
        rod(-.133, -.849, .008, -.248, -.802, .008, .054, -4);
        rod(-.248, -.802, .008, -.268, -.661, .008, .051, -4);
        orb(-.268, -.66, .008, .053, .053, .053, -4);
        break;
      }
      if (variant === 2) { // Wide, shallow bamboo parasol with hanging tassels.
        const tip = .074 * Math.sin(.91 * phase) * (.6 + .4 * hit);
        rod(-.24, -.829, 0, .101, .684, 0, .034, -4, .026);
        rod(-.24, -.827, 0, -.185, -.593, 0, .057, -2);
        rod(.095, .341, 0, .095, .477, 0, .793, accent, .553);
        rod(.095, .477, 0, .095, .586, 0, .553, accent, .303);
        rod(.095, .586, 0, .095, .651, 0, .303, accent, .057);
        orb(.095, .648, 0, .074, .051, .074, -1);
        for (let j = 0; j < 8; j++) {
          const a = j * tau / 8;
          const x = Math.cos(a), z = Math.sin(a);
          rod(.095 + .054 * x, .656, .054 * z, .095 + .552 * x, .482, .552 * z, .016, -1);
          rod(.095 + .552 * x, .482, .552 * z, .095 + .799 * x, .347, .799 * z, .017, -4);
          orb(.095 + .794 * x, .35, .799 * z, .042, .042, .042, -2);
          if (j % 2 === 0 || detail) {
            rod(.095 + .792 * x, .35, .798 * z, .095 + .802 * x + tip, .174, .806 * z, .012, -2);
            orb(.095 + .802 * x + tip, .16, .806 * z, .036, .054, .036, -8);
          }
        }
        break;
      }
      const open = .905 + .08 * bass;
      const rim = .205 - .056 * hit;
      rod(0, -.72, 0, 0, .786, 0, .032, -7);
      orb(0, .399, -.01, .886 * open, .299, .263, accent);
      orb(0, .69, 0, .073, .086, .069, -2);
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * .329 * open;
        const y = rim + Math.abs(x) * .129;
        const z = .176 - Math.abs(x) * .204;
        orb(x, y + .064, z, .208 * open, .145, .092, j % 2 ? accent : .054, x * .26);
        rod(x, y - .025, z + .043, x * .57, .561, .248 - Math.abs(x) * .133, .016, -2, .012);
        if (detail) orb(x, y - .034, z + .04, .027, .028, .027, -2);
      }
      rod(0, -.589, .008, 0, -.78, .008, .058, -4);
      rod(0, -.78, .008, -.082, -.867, .008, .058, -4);
      rod(-.082, -.867, .008, -.196, -.853, .008, .058, -4);
      rod(-.196, -.853, .008, -.259, -.756, .008, .054, -4);
      orb(-.259, -.752, .008, .055, .057, .055, -2);
      break;
    }
    case 60: { // Running shoe with a raised toe spring and small moving lace ends.
      const flex = .045 * hit;
      if (variant === 1) { // High hiking boot, lug sole and hooked lacing.
        box(.021, -.457, 0, .766, .11, .3, -3, .02);
        orb(.422, -.295, .015, .416, .206, .303, -4);
        box(-.373, -.047, .005, .38, .393, .254, accent, .14);
        orb(-.383, .278, .005, .333, .147, .25, -3, .086);
        orb(-.36, .325, .005, .286, .096, .21, -4, .081);
        orb(-.123, -.206, .007, .403, .198, .258, accent, -.333);
        box(.08, -.121, .014, .211, .043, .209, -3, -.533);
        for (let j = 0; j < 5; j++) {
          const x = -.24 + .098 * j, y = .205 - .084 * j;
          for (const z of [-.231, .231]) orb(x, y, z, .038, .044, .024, -7);
          rod(x, y, -.231, x + .045, y - .023, .231, .018, -1);
        }
        for (let j = 0; j < 5; j++) box(-.615 + .305 * j, -.559, 0, .098, .049, .275, -3);
        rod(-.704, .243, .015, -.729, .441, .015, .031, -3);
        orb(-.726, .454, .015, .036, .03, .039, -4);
        break;
      }
      if (variant === 2) { // High-heeled sandal with an open toe and ankle straps.
        orb(.285, -.417, .012, .533, .067, .221, -3, -.126);
        box(-.292, -.223, .001, .374, .06, .198, accent, -.481);
        orb(-.569, -.114, .003, .204, .075, .207, accent, .028);
        rod(-.56, -.172, 0, -.636, -.667, 0, .079, -3, .035);
        box(-.641, -.686, 0, .047, .023, .053, -3);
        for (const side of [-1, 1]) {
          const z = side * .177;
          rod(-.538, -.114, z, -.647, .278, z, .037, accent, .029);
          rod(.27, -.398, z, .357, -.203, z, .048, accent, .046);
          rod(.357, -.203, z, .41, -.145, .072 * side, .046, accent, .051);
          rod(-.564, .302, z, -.342, .266, z, .029, accent);
        }
        rod(.41, -.145, -.072, .41, -.145, .072, .051, accent);
        rod(-.34, .267, -.179, -.34, .267, .179, .031, accent);
        rod(-.562, .3, -.175, -.562, .3, .175, .032, accent);
        box(-.403, .276, .189, .064, .046, .023, -2);
        if (detail) box(-.403, .276, .216, .038, .025, .011, -3);
        break;
      }
      orb(-.008, -.322, -.008, .834, .121, .275, -3, -.019);
      orb(-.009, -.255, .012, .838, .12, .278, -1, -.02);
      box(.503, -.254, .075, .267, .079, .205, -1, .08);
      orb(.429, -.124 + flex, .015, .418, .173, .247, accent, -.055);
      orb(-.433, -.053, -.013, .4, .269, .24, accent, -.304);
      orb(-.403, .177, -.018, .29, .098, .192, -3, -.166);
      orb(-.619, .036, .088, .185, .204, .183, -5, -.199);
      box(-.133, .103, .026, .291, .08, .192, -5, -.453);
      rod(-.64, -.126, .22, -.299, -.176, .245, .032, -2);
      rod(-.299, -.176, .245, .125, -.05, .246, .032, -2, .019);
      for (let j = 0; j < 4; j++) {
        const x = -.28 + .127 * j;
        const y = .143 - j * .047;
        rod(x, y, -.103, x + .052, y - .029, .197, .027, -1);
      }
      if (detail) {
        rod(-.243, .164, .151, -.428 - flex, .235, .258, .017, -1);
        for (let j = 0; j < 4; j++) box(-.49 + j * .31, -.373, .177, .083, .029, .059, -3);
      }
      break;
    }
    case 61: { // Round spectacles with dropped temples and soft reflections.
      const lift = .029 * bass;
      if (variant === 1) { // Squared acetate frames with a keyhole bridge.
        for (const side of [-1, 1]) {
          const x = .429 * side;
          box(x, .016, .092, .354, .258, .04, -3);
          box(x, .014, .138, .295, .193, .014, .611);
          box(x, .244, .129, .33, .051, .03, accent);
          orb(x + .306 * side, .158, .17, .026, .027, .02, -7);
          rod(.745 * side, .151, .087, .827 * side, .077, -.416, .043, -3);
          rod(.827 * side, .077, -.416, .741 * side, -.091, -.523, .041, -3);
          if (detail) rod(x - .171, .098, .157, x + .015, .147, .157, .01, -6);
        }
        rod(-.115, .133, .094, .115, .133, .094, .054, -3);
        break;
      }
      if (variant === 2) { // Cat-eye sweeping outward with high hinged temples.
        const rim = [[.113, .084], [.235, .141], [.525, .191], [.822, .35],
          [.794, .142], [.704, -.112], [.546, -.233], [.305, -.251], [.14, -.139], [.113, .084]];
        for (const side of [-1, 1]) {
          orb(.433 * side, -.005, .072, .322, .205, .041, .594, .249 * side);
          orb(.61 * side, .08, .064, .212, .109, .05, .594, .594 * side);
          for (let j = 1; j < rim.length; j++) {
            const [x, y] = rim[j - 1], [u, v] = rim[j];
            rod(x * side, y, .102 - x * .042, u * side, v, .102 - u * .042, j < 5 ? .045 : .026, j < 5 ? accent : -3);
            orb(u * side, v, .102 - u * .042, .032, .032, .032, j < 5 ? accent : -3);
          }
          rod(.799 * side, .274, .031, .9 * side, .163, -.376, .032, -3);
          rod(.9 * side, .163, -.376, .831 * side, .048, -.548, .037, accent);
          orb(.773 * side, .248, .103, .042, .021, .014, -2, .52 * side);
        }
        rod(-.147, .099, .1, 0, .133, .107, .025, -2);
        rod(0, .133, .107, .147, .099, .1, .025, -2);
        break;
      }
      for (const side of [-1, 1]) {
        const x = .444 * side;
        ring(x, .03, .126, .34, .033, -2);
        ring(x, .03, .11, .304, .013, -5);
        rod(.761 * side, .128, .112, .854 * side, .082, -.265, .036, -2);
        rod(.854 * side, .082, -.265, .8 * side, -.142, -.349, .032, -4);
        rod(.769 * side, .131, .113, .842 * side, .131, .113, .035, -2);
        orb(.143 * side, -.047, .132, .041, .066, .025, -1, side * .3);
        rod(x - .114, .164 + lift, .152, x - .047, .201 + lift, .152, .012, -6);
        if (detail) rod(x - .079, .116 + lift, .156, x + .056, .188 + lift, .156, .008, -6);
      }
      rod(-.128, .065, .129, -.067, .149, .129, .032, -2);
      rod(-.067, .149, .129, .067, .149, .129, .029, -2);
      rod(.067, .149, .129, .128, .065, .129, .032, -2);
      break;
    }
    case 62: { // Open book with a curved gutter, layered folios and a ribbon bookmark.
      const leaf = .09 * hit;
      if (variant === 1) { // Thick closed ledger with spine ribs and a brass clasp.
        box(.05, .001, -.013, .489, .664, .183, -1);
        for (const z of [-.207, .186]) box(.039, -.003, z, .524, .685, .045, -4);
        rod(-.503, -.674, -.019, -.503, .674, -.019, .21, -4);
        for (const y of [-.519, -.371, .371, .519]) {
          rod(-.503, y - .018, -.019, -.503, y + .018, -.019, .222, -2);
        }
        for (const x of [-.344, .375]) box(x, 0, .233, .021, .545, .013, -2);
        for (const y of [-.526, .526]) box(.024, y, .235, .366, .021, .013, -2);
        box(.024, .239, .244, .201, .087, .016, -2);
        box(.023, .238, .264, .161, .056, .007, -4);
        box(.53, -.047, .226, .084, .061, .035, -2);
        box(.594, -.047, .048, .031, .061, .181, -2);
        disc(.505, -.045, .267, .019, -3);
        if (detail) for (let j = 0; j < 6; j++) {
          const z = -.139 + .051 * j;
          rod(.544, -.624, z, .544, .625, z, .007, -4);
        }
        break;
      }
      if (variant === 2) { // Slim paperback bent back with a loose curling page.
        box(-.341, -.101, -.017, .363, .579, .04, accent, .205, -.23);
        box(-.331, -.093, .036, .349, .553, .06, -1, .205, -.23);
        rod(.042, -.551, .04, -.082, .556, .04, .059, -4, .052);
        orb(.233, .032, .031, .338, .556, .119, -1, -.12, .11);
        box(.354, .046, -.083, .352, .582, .022, accent, -.19, .29);
        orb(.434 + leaf * .43, .173, .133 + leaf, .316, .465, .075, -1, -.42, -.3);
        rod(.094, -.375, .148, .428 + leaf, -.234, .187 + leaf, .012, -4, .008);
        rod(.115, -.245, .163, .55 + leaf, -.065, .208 + leaf, .011, -4, .008);
        rod(.146, -.098, .169, .598 + leaf, .066, .206 + leaf, .01, -4, .008);
        if (detail) {
          for (let j = 0; j < 4; j++) {
            const y = .314 - .161 * j;
            rod(-.59, y - .108, .163, -.177, y - .016, .182, .009, -4);
          }
        }
        break;
      }
      for (const side of [-1, 1]) {
        const x = side * .418;
        const tilt = side * .164;
        box(x, .022, -.081, .431, .579, .087, -4, tilt);
        box(x * .982, .043, -.009, .405, .55, .101, -2, tilt);
        box(x * .945, .059, .087, .385, .53, .064, -1, tilt);
        orb(side * .163, .035, .085, .171, .51, .094, -1, tilt);
        box(side * .657, .107, .076, .013, .501, .086, .109, tilt);
        for (let j = 0; j < (detail ? 5 : 3); j++) {
          const y = .317 - j * .126;
          const length = j % 3 === 2 ? .171 : .34;
          rod(x - .17, y - .028 * side, .169, x - .17 + length, y + (length - .17) * .164 * side, .169, .01, -4);
        }
      }
      rod(0, -.598, -.017, 0, .49, -.017, .069, -4);
      box(.018 + leaf, -.527, .176, .031, .216, .012, -8, -.205);
      box(.084 + leaf, -.726, .172, .028, .059, .012, -8, .28);
      orb(.64, .453, .141 + leaf, .104, .136, .031, -1, .25);
      break;
    }
    case 81: { // Handsets: glass slab, clamshell and a keyboard communicator.
      if (variant === 0) {
        box(0, 0, -.036, .393, .794, .088, -7);
        box(0, -.006, .051, .389, .788, .038, -3);
        screen(0, -.014, .093, .354, .732, 0, 0, 0);
        box(0, .739, .093, .098, .022, .009, -3);
        disc(.059, .738, .106, .014, .617);
        box(.389, .287, -.009, .017, .14, .044, -7);
        box(-.391, .115, -.01, .017, .082, .04, accent);
        box(-.213, .529, -.129, .135, .163, .035, accent);
        for (const y of [.465, .597]) {
          rod(-.22, y, -.139, -.22, y, -.192, .057, -7);
          disc(-.22, y, -.196, .051, -3);
          disc(-.22, y, -.199, .034, .62);
        }
        barPort(0, -.785, -.015, .065);
      } else if (variant === 1) {
        const hingeY = -.122, hingeZ = .08;
        const upperTilt = -.39, lowerTilt = -1.07;
        const upperY = hingeY + .418 * Math.cos(upperTilt);
        const upperZ = hingeZ + .418 * Math.sin(upperTilt);
        const lowerY = hingeY - .415 * Math.cos(lowerTilt);
        const lowerZ = hingeZ - .415 * Math.sin(lowerTilt);
        box(0, upperY, upperZ, .366, .427, .069, accent, 0, upperTilt);
        box(0, upperY - .065 * Math.sin(upperTilt), upperZ + .065 * Math.cos(upperTilt),
          .346, .404, .025, -3, 0, upperTilt);
        screen(0, upperY - .093 * Math.sin(upperTilt), upperZ + .093 * Math.cos(upperTilt),
          .3, .322, upperTilt, 0, 2);
        box(0, lowerY, lowerZ, .366, .419, .083, -7, 0, lowerTilt);
        box(0, lowerY - .08 * Math.sin(lowerTilt), lowerZ + .08 * Math.cos(lowerTilt),
          .347, .383, .019, -3, 0, lowerTilt);
        rod(-.375, hingeY, hingeZ, .375, hingeY, hingeZ, .09, -3);
        for (const x of [-.369, .369]) orb(x, hingeY, hingeZ, .029, .085, .085, -7);
        for (let row = 0; row < 4; row++) for (let j = 0; j < 3; j++) {
          const offset = -.242 + .137 * row;
          const x = -.195 + .196 * j;
          box(x, lowerY + offset * Math.cos(lowerTilt) - .1 * Math.sin(lowerTilt),
            lowerZ + offset * Math.sin(lowerTilt) + .1 * Math.cos(lowerTilt),
            .069, .041, .021, row === 3 ? accent : -1, 0, lowerTilt);
        }
        disc(-.134, upperY + .179, upperZ - .144, .079, -3, upperTilt);
        disc(-.134, upperY + .179, upperZ - .148, .052, .62, upperTilt);
      } else {
        box(0, -.13, -.032, .364, .646, .114, -3);
        box(0, .228, -.016, .45, .543, .104, -7);
        box(0, .204, .089, .41, .488, .03, -3);
        screen(0, .264, .122, .369, .377, 0, 0, 4);
        rod(.276, .754, -.054, .286, .896, -.054, .034, -3, .027);
        orb(.286, .898, -.054, .027, .03, .027, -3);
        box(0, .078, -.133, .291, .396, .037, accent);
        for (const side of [-1, 1]) for (const y of [-.168, .42]) {
          box(.436 * side, y, -.018, .039, .102, .108, -3);
        }
        box(0, -.499, .09, .319, .235, .032, -3);
        for (let row = 0; row < 4; row++) for (let j = 0; j < 5; j++) {
          const x = -.247 + .118 * j + .012 * row;
          box(x, -.363 - .106 * row, .133, .049, .034, .02, row === 3 && j === 2 ? .44 : -7);
        }
        disc(0, -.167, .129, .065, -7);
        disc(0, -.167, .14, .026, -3);
        barPort(0, -.777, -.015, .054);
      }
      break;
    }
    case 82: { // Tablets: portrait slate, kickstand display and two-panel folio.
      if (variant === 0) {
        box(0, 0, -.047, .547, .807, .076, -7);
        box(0, 0, .024, .531, .794, .035, -3);
        screen(0, -.007, .063, .482, .733, 0, 0, 1);
        disc(0, .768, .062, .014, .62);
        box(-.534, .346, -.033, .021, .123, .035, -3);
        disc(-.414, .65, -.13, .073, -3);
        disc(-.414, .65, -.135, .051, .618);
        rod(.598, -.566, -.019, .598, .569, -.019, .031, -1, .031);
        rod(.598, -.566, -.019, .598, -.668, -.019, .031, -7, .002);
        box(.558, .473, -.025, .033, .069, .029, -3);
        box(.558, -.492, -.025, .033, .065, .029, -3);
        barPort(0, -.805, -.048, .062);
      } else if (variant === 1) {
        box(0, .073, -.057, .862, .549, .101, accent);
        box(0, .073, .039, .84, .523, .034, -3);
        screen(0, .073, .077, .745, .441, 0, 0, 3);
        for (const side of [-1, 1]) {
          box(.803 * side, -.432, -.029, .064, .052, .131, -3);
          box(.803 * side, .579, -.029, .064, .052, .131, -3);
          for (let j = 0; j < 4; j++) {
            box(.802 * side, -.106 + .073 * j, .076, .012, .016, .009, -7);
          }
        }
        const kick = .61;
        box(0, -.333, -.362, .719, .393, .035, -3, 0, kick);
        box(0, -.644, -.588, .672, .059, .051, -7, 0, kick);
        rod(-.678, -.014, -.139, .678, -.014, -.139, .036, -7);
        disc(.641, .44, -.162, .064, -3);
        disc(.641, .44, -.17, .049, .618);
      } else {
        rod(-.75, 0, -.02, .75, 0, -.02, .077, -7);
        for (const side of [-1, 1]) {
          const tilt = -.14 - .28 * side;
          const y = side * .384 * Math.cos(tilt);
          const z = -.02 + side * .384 * Math.sin(tilt);
          box(0, y, z, .754, .378, .07, side > 0 ? accent : -4, 0, tilt);
          box(0, y - .068 * Math.sin(tilt), z + .068 * Math.cos(tilt),
            .731, .349, .031, -3, 0, tilt);
          screen(0, y - .103 * Math.sin(tilt), z + .103 * Math.cos(tilt),
            .691, .307, tilt, 0, side > 0 ? 2 : 5);
          box(.759, y, z, .03, .157, .082, -3, 0, tilt);
        }
        for (const x of [-.636, .636]) orb(x, 0, -.02, .076, .082, .08, -3);
      }
      break;
    }
  }

  function barPort(x, y, z, width) {
    box(x, y, z, width, .023, .03, -3);
    if (detail) for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
      orb(x + side * (width + .043 + .038 * j), y + .004, z, .01, .021, .009, -3);
    }
  }
}
