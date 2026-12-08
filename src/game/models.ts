import * as THREE from 'three';
import { CharacterDef, CharacterSkin, ObstacleType, PowerUpType } from './types';

export interface CharacterRig {
  group: THREE.Group;
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  backpack: THREE.Group;
  jetpackFlames: THREE.Group;
  shieldBubble: THREE.Mesh;
  sneakerGlows: THREE.Mesh[];
}

export interface CharacterAnimInput {
  runDistance: number;
  speed: number;
  y: number;
  vy: number;
  isGrounded: boolean;
  isSliding: boolean;
  slideProgress?: number; // 0 (start) -> 1 (end)
  dt?: number;
  hasJetpack: boolean;
  hasShield: boolean;
  hasSneakers: boolean;
  isCrashed: boolean;
  isIdle: boolean;
  elapsed: number;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

export function buildCharacterRig(charDef: CharacterDef, skin: CharacterSkin): CharacterRig {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const isKurta = charDef.backpackStyle === 'kurta_vest';
  const isYogiRobe = charDef.backpackStyle === 'yogi_robe';
  const isPowerSuit = charDef.backpackStyle === 'power_suit';

  const primaryMat = new THREE.MeshStandardMaterial({
    color: skin.primaryColor,
    roughness: 0.62,
    metalness: 0.05,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: skin.secondaryColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: skin.accentColor,
    roughness: 0.36,
    metalness: 0.22,
    emissive: skin.accentColor,
    emissiveIntensity: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skin.skinTone,
    roughness: 0.76,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: skin.hairColor,
    roughness: 0.65,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: skin.shoeColor,
    roughness: 0.38,
    metalness: 0.2,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.35,
    metalness: 0.45,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.22,
    metalness: 0.85,
  });

  // 1. Sculpted Torso (pivot at pelvis y = 0.86)
  const torso = new THREE.Group();
  torso.position.set(0, 0.86, 0);
  root.add(torso);

  // Smooth rounded shoulder dome eliminating flat top cylinder edges
  const shoulderDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    isKurta ? accentMat : primaryMat
  );
  shoulderDome.scale.set(1.04, 0.34, 0.72);
  shoulderDome.position.y = 0.66;
  torso.add(shoulderDome);

  if (isYogiRobe) {
    // Yogi Ji: Bright Orange Traditional Outfit (Kurta + Dhoti hem + Hugged Angavastram band)
    const robeCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.72, 18),
      primaryMat
    );
    robeCore.scale.set(1.14, 1, 0.74);
    robeCore.position.y = 0.34;
    robeCore.castShadow = true;
    torso.add(robeCore);

    // Flared traditional lower dhoti/robe drape
    const robeHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.35, 0.48, 18),
      primaryMat
    );
    robeHem.scale.set(1.15, 1, 0.76);
    robeHem.position.y = -0.13;
    torso.add(robeHem);

    // Gold border collar trim on orange kurta
    const collarTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.025, 8, 20),
      accentMat
    );
    collarTrim.rotation.x = Math.PI / 2;
    collarTrim.position.set(0, 0.69, 0);
    torso.add(collarTrim);

    // Sacred Rudraksha Mala / beads necklace resting cleanly over upper chest
    const malaMat = new THREE.MeshStandardMaterial({
      color: '#78350f',
      roughness: 0.75,
    });
    const mala = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 8, 24), malaMat);
    mala.rotation.x = Math.PI / 2.25;
    mala.position.set(0, 0.61, -0.04);
    torso.add(mala);
  } else if (isKurta) {
    // Smooth tailored Kurta base + Nehru/Modi sleeveless vest
    const kurtaCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.72, 18),
      primaryMat
    );
    kurtaCore.scale.set(1.15, 1, 0.74);
    kurtaCore.position.y = 0.35;
    kurtaCore.castShadow = true;
    torso.add(kurtaCore);

    // Flared Kurta lower hem around hips
    const kurtaHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.32, 0.34, 18),
      primaryMat
    );
    kurtaHem.scale.set(1.16, 1, 0.76);
    kurtaHem.position.y = -0.08;
    torso.add(kurtaHem);

    // Sleeveless Vest shell
    const vestBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.275, 0.66, 18),
      accentMat
    );
    vestBody.scale.set(1.16, 1, 0.78);
    vestBody.position.y = 0.34;
    vestBody.castShadow = true;
    torso.add(vestBody);

    // Mandarin collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.036, 10, 20),
      accentMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.68, -0.01);
    torso.add(collar);

    // Front button placket & pocket square (facing -Z forward)
    const placket = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.025, 0.44, 6, 10),
      accentMat
    );
    placket.position.set(0, 0.36, -0.2);
    torso.add(placket);

    for (const by of [0.5, 0.38, 0.26]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
      btn.position.set(0, by, -0.22);
      torso.add(btn);
    }

    // Folded pocket square on left chest
    const pocketSq = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.08, 4),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
    );
    pocketSq.position.set(-0.14, 0.51, -0.2);
    pocketSq.rotation.z = -0.25;
    torso.add(pocketSq);
  } else if (isPowerSuit) {
    // Donald Trump: Sharp Navy Suit Jacket + White Dress Shirt V + Crimson Tie
    const suitCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.24, 0.72, 18),
      primaryMat
    );
    suitCore.scale.set(1.18, 1, 0.75);
    suitCore.position.y = 0.34;
    suitCore.castShadow = true;
    torso.add(suitCore);

    const suitHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.265, 0.22, 18),
      primaryMat
    );
    suitHem.scale.set(1.18, 1, 0.75);
    suitHem.position.y = -0.05;
    torso.add(suitHem);

    // Crisp white dress shirt chest V
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
    const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 4), shirtMat);
    shirtV.rotation.x = Math.PI;
    shirtV.scale.set(1, 1, 0.35);
    shirtV.position.set(0, 0.52, -0.185);
    torso.add(shirtV);

    // Signature long power tie
    const tieBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.036, 0.42, 6, 10),
      accentMat
    );
    tieBody.scale.set(1.15, 1, 0.45);
    tieBody.position.set(0, 0.38, -0.21);
    const tieTip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.1, 4), accentMat);
    tieTip.rotation.x = Math.PI;
    tieTip.scale.set(1, 1, 0.45);
    tieTip.position.set(0, 0.14, -0.21);
    torso.add(tieBody, tieTip);
  } else {
    // Rahul Gandhi: Crisp Athletic Polo Tee + Belt
    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.23, 0.72, 18),
      primaryMat
    );
    chest.scale.set(1.14, 1, 0.72);
    chest.position.y = 0.34;
    chest.castShadow = true;
    torso.add(chest);

    const poloCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.032, 8, 20),
      accentMat
    );
    poloCollar.rotation.x = Math.PI / 2;
    poloCollar.position.set(0, 0.69, 0);
    torso.add(poloCollar);

    const placket = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.02, 0.18, 4, 8),
      accentMat
    );
    placket.position.set(0, 0.56, -0.185);
    torso.add(placket);

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.24, 0.12, 16),
      secondaryMat
    );
    belt.scale.set(1.14, 1, 0.72);
    belt.position.y = 0.02;
    torso.add(belt);
  }

  // Smooth rounded shoulder caps
  const shoulderGeo = new THREE.SphereGeometry(0.105, 14, 12);
  const shL = new THREE.Mesh(shoulderGeo, primaryMat);
  shL.position.set(-0.295, 0.61, 0);
  const shR = shL.clone();
  shR.position.x = 0.295;
  torso.add(shL, shR);

  // 2. Sculpted Smooth Head (SphereGeometry oval, zero boxes)
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 12), skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 24, 20), skinMat);
  skull.scale.set(0.94, 1.08, 0.96);
  skull.position.y = 0.25;
  skull.castShadow = true;
  head.add(skull);

  // Sculpted nose & ears
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.045, 6, 10), skinMat);
  nose.position.set(0, 0.24, -0.22);
  nose.rotation.x = -0.35;
  head.add(nose);

  const earGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1.1, 0.8);
  earL.position.set(-0.22, 0.25, 0.01);
  const earR = earL.clone();
  earR.position.x = 0.22;
  head.add(earL, earR);

  // Expressive friendly cartoon eyes, catchlights, brows & smile (facing -Z forward)
  const eyeGeo = new THREE.SphereGeometry(0.036, 12, 12);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.085, 0.285, -0.195);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  head.add(eyeL, eyeR);

  const eyeSparkMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const sparkGeo = new THREE.SphereGeometry(0.013, 8, 8);
  const sparkL = new THREE.Mesh(sparkGeo, eyeSparkMat);
  sparkL.position.set(-0.075, 0.298, -0.224);
  const sparkR = sparkL.clone();
  sparkR.position.x = 0.095;
  head.add(sparkL, sparkR);

  const smileMat = new THREE.MeshBasicMaterial({ color: '#7c2d12' });
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.01, 6, 14, Math.PI * 0.85),
    smileMat
  );
  smile.rotation.z = Math.PI * 1.075;
  smile.position.set(0, 0.195, -0.215);
  head.add(smile);

  const browGeo = new THREE.CapsuleGeometry(0.015, 0.06, 4, 8);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.rotation.z = Math.PI / 2 - 0.08;
  browL.position.set(-0.085, 0.34, -0.2);
  const browR = new THREE.Mesh(browGeo, hairMat);
  browR.rotation.z = Math.PI / 2 + 0.08;
  browR.position.set(0.085, 0.34, -0.2);
  head.add(browL, browR);

  // Hair or shaved head with cute top hair tuft
  if (charDef.accessory !== 'bald_kundal') {
    // Smooth sculpted hair cap
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(0.95, 1.02, 0.98);
    hairCap.position.set(0, 0.27, 0.02);
    hairCap.rotation.x = 0.26;
    head.add(hairCap);

    const hairSideGeo = new THREE.SphereGeometry(0.11, 12, 10);
    const hsL = new THREE.Mesh(hairSideGeo, hairMat);
    hsL.scale.set(0.45, 1.1, 1.0);
    hsL.position.set(-0.19, 0.32, 0.06);
    const hsR = hsL.clone();
    hsR.position.x = 0.19;
    head.add(hsL, hsR);
  }

  // Character-unique Head Accessories (all curved / sculpted)
  if (charDef.accessory === 'bald_kundal') {
    // Yogi Ji: Small top hair tuft (Shikha)
    const tuftBase = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), hairMat);
    tuftBase.position.set(0, 0.495, 0.05);
    const tuftTip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 12), hairMat);
    tuftTip.position.set(0, 0.545, 0.085);
    tuftTip.rotation.x = 0.48;
    head.add(tuftBase, tuftTip);

    // Yogi Ji: Golden Kundal earrings
    const kundalGeo = new THREE.TorusGeometry(0.052, 0.015, 10, 18);
    const kundalL = new THREE.Mesh(kundalGeo, goldMat);
    kundalL.position.set(-0.235, 0.175, 0.01);
    const kundalR = kundalL.clone();
    kundalR.position.x = 0.235;

    // Sacred Forehead Tilak (saffron/vermilion mark)
    const tilakMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      roughness: 0.35,
      emissive: '#ef4444',
      emissiveIntensity: 0.25,
    });
    const tilak = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.058, 4, 8), tilakMat);
    tilak.position.set(0, 0.355, -0.22);
    head.add(kundalL, kundalR, tilak);
  } else if (charDef.accessory === 'glasses_beard') {
    // Full sculpted silver-white beard wrapping lower jaw & chin
    const beardJaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 20, 14, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
      hairMat
    );
    beardJaw.scale.set(0.96, 1.08, 0.98);
    beardJaw.position.set(0, 0.22, -0.025);
    head.add(beardJaw);

    const chinBeard = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 16, 14),
      hairMat
    );
    chinBeard.scale.set(0.95, 1.05, 0.85);
    chinBeard.position.set(0, 0.1, -0.09);
    head.add(chinBeard);

    // Sculpted white mustache
    const stacheGeo = new THREE.CapsuleGeometry(0.024, 0.08, 6, 10);
    const stacheL = new THREE.Mesh(stacheGeo, hairMat);
    stacheL.rotation.z = Math.PI / 2 - 0.25;
    stacheL.position.set(-0.05, 0.185, -0.215);
    const stacheR = new THREE.Mesh(stacheGeo, hairMat);
    stacheR.rotation.z = Math.PI / 2 + 0.25;
    stacheR.position.set(0.05, 0.185, -0.215);
    head.add(stacheL, stacheR);

    // Sleek rimless glasses
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.18,
      metalness: 0.9,
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      metalness: 0.2,
    });
    const rimGeo = new THREE.TorusGeometry(0.062, 0.008, 8, 20);
    const rimL = new THREE.Mesh(rimGeo, frameMat);
    rimL.scale.set(1.15, 0.85, 1);
    rimL.position.set(-0.085, 0.28, -0.235);
    const rimR = rimL.clone();
    rimR.position.x = 0.085;

    const glassGeo = new THREE.CircleGeometry(0.058, 18);
    const glassL = new THREE.Mesh(glassGeo, lensMat);
    glassL.scale.set(1.15, 0.85, 1);
    glassL.position.set(-0.085, 0.28, -0.234);
    const glassR = glassL.clone();
    glassR.position.x = 0.085;

    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.04, 8), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.285, -0.235);

    const templeGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6);
    const templeL = new THREE.Mesh(templeGeo, frameMat);
    templeL.rotation.x = Math.PI / 2;
    templeL.position.set(-0.16, 0.285, -0.13);
    const templeR = templeL.clone();
    templeR.position.x = 0.16;

    head.add(rimL, rimR, glassL, glassR, bridge, templeL, templeR);
  } else if (charDef.accessory === 'short_beard') {
    // Rahul Gandhi: Neatly trimmed close-cropped dark beard
    const trimBeard = new THREE.Mesh(
      new THREE.SphereGeometry(0.223, 20, 14, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      hairMat
    );
    trimBeard.scale.set(0.95, 1.04, 0.96);
    trimBeard.position.set(0, 0.23, -0.01);
    head.add(trimBeard);

    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.075, 4, 8), hairMat);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, 0.195, -0.215);
    head.add(stache);
  } else if (charDef.accessory === 'golden_swoosh') {
    // Donald Trump: Signature sculpted golden-blonde side-swept hair swoosh + Vice City dark sunglasses
    const swooshMain = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.26, 8, 14),
      hairMat
    );
    swooshMain.rotation.z = Math.PI / 2 - 0.16;
    swooshMain.rotation.y = 0.18;
    swooshMain.scale.set(0.85, 1, 1.12);
    swooshMain.position.set(0.02, 0.455, -0.09);

    const waveFront = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), hairMat);
    waveFront.scale.set(1.45, 0.65, 1.05);
    waveFront.position.set(-0.04, 0.435, -0.155);

    const shadeFrameMat = new THREE.MeshStandardMaterial({
      color: '#0b0f19',
      roughness: 0.25,
      metalness: 0.65,
    });
    const shadeLensMat = new THREE.MeshStandardMaterial({
      color: '#06080f',
      roughness: 0.08,
      metalness: 0.9,
    });
    const lensGeo = new THREE.CapsuleGeometry(0.056, 0.03, 6, 12);
    const shadeL = new THREE.Mesh(lensGeo, shadeLensMat);
    shadeL.rotation.z = Math.PI / 2;
    shadeL.scale.set(0.95, 1.08, 0.35);
    shadeL.position.set(-0.082, 0.285, -0.228);
    const shadeR = shadeL.clone();
    shadeR.position.x = 0.082;

    const shadeBrow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.015, 0.24, 4, 8),
      shadeFrameMat
    );
    shadeBrow.rotation.z = Math.PI / 2;
    shadeBrow.position.set(0, 0.328, -0.232);

    const armGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6);
    const templeL = new THREE.Mesh(armGeo, shadeFrameMat);
    templeL.rotation.x = Math.PI / 2;
    templeL.position.set(-0.165, 0.3, -0.13);
    const templeR = templeL.clone();
    templeR.position.x = 0.165;

    head.add(swooshMain, waveFront, shadeL, shadeR, shadeBrow, templeL, templeR);
  }

  // 3. Sleek Back Thruster Collar (flames appear only during Speed Boost)
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.36, 0.2);
  torso.add(backpack);

  const subtlePack = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.14, 6, 10),
    accentMat
  );
  subtlePack.rotation.z = Math.PI / 2;
  subtlePack.position.set(0, 0.18, 0.01);
  backpack.add(subtlePack);

  // Jetpack flames
  const jetpackFlames = new THREE.Group();
  jetpackFlames.position.set(0, -0.24, 0.08);
  jetpackFlames.visible = false;
  const flameMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });
  const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 12), flameMat);
  flameL.rotation.x = Math.PI;
  flameL.position.x = -0.12;
  const flameR = flameL.clone();
  flameR.position.x = 0.12;
  jetpackFlames.add(flameL, flameR);
  backpack.add(jetpackFlames);

  // 4. Sculpted Curved Arms & Hands
  function createArm(side: -1 | 1): THREE.Group {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.34, 0.62, 0);
    const sleeveMat = primaryMat;
    const armLimb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.34, 8, 12),
      sleeveMat
    );
    armLimb.position.y = -0.2;
    armLimb.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), skinMat);
    hand.position.y = -0.44;
    armPivot.add(armLimb, hand);
    return armPivot;
  }
  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torso.add(leftArm, rightArm);

  // 5. Sculpted Curved Legs & Footwear
  const sneakerGlows: THREE.Mesh[] = [];
  function createLeg(side: -1 | 1): THREE.Group {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.15, 0.86, 0);

    const trouser = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.092, 0.5, 8, 14),
      secondaryMat
    );
    trouser.position.y = -0.34;
    trouser.castShadow = true;

    const shoe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.095, 0.18, 8, 14),
      shoeMat
    );
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.05, 1, 0.78);
    shoe.position.set(0, -0.76, -0.05);
    shoe.castShadow = true;

    const soleGlow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.2, 6, 12),
      new THREE.MeshBasicMaterial({ color: '#22c55e' })
    );
    soleGlow.rotation.x = Math.PI / 2;
    soleGlow.scale.set(1.1, 1, 0.4);
    soleGlow.position.set(0, -0.82, -0.05);
    soleGlow.visible = false;
    sneakerGlows.push(soleGlow);

    legPivot.add(trouser, shoe, soleGlow);
    return legPivot;
  }
  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);
  root.add(leftLeg, rightLeg);

  // 6. Kinetic Shield energy bubble
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 24, 18),
    new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  shieldBubble.position.set(0, 1.05, 0);
  shieldBubble.visible = false;
  root.add(shieldBubble);

  return {
    group,
    root,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backpack,
    jetpackFlames,
    shieldBubble,
    sneakerGlows,
  };
}

export function animateCharacterRig(rig: CharacterRig, input: CharacterAnimInput): void {
  rig.jetpackFlames.visible = input.hasJetpack;
  rig.shieldBubble.visible = input.hasShield;
  if (input.hasShield) {
    rig.shieldBubble.rotation.y = input.elapsed * 2.2;
  }
  for (const s of rig.sneakerGlows) {
    s.visible = input.hasSneakers;
  }

  // Compute target joint pose, then blend smoothly so transitions never snap stiffly
  let rootY = 0;
  let rootRx = 0;
  let rootRy = 0;
  let rootRz = 0;
  let torsoRx = 0;
  let torsoRy = 0;
  let torsoRz = 0;
  let headRx = 0;
  let headRy = 0;
  let headRz = 0;
  let lArmRx = 0;
  let lArmRz = 0;
  let rArmRx = 0;
  let rArmRz = 0;
  let lLegRx = 0;
  let lLegRz = 0;
  let rLegRx = 0;
  let rLegRz = 0;
  let blendRate = 18;

  if (input.isCrashed) {
    rootRx = -1.25;
    rootY = 0.45;
    lArmRx = -2.2;
    lArmRz = -0.35;
    rArmRx = -1.8;
    rArmRz = 0.35;
    lLegRx = 0.5;
    rLegRx = -0.4;
    blendRate = 24;
  } else if (input.isIdle) {
    const t = input.elapsed * 2.4;
    rootY = Math.abs(Math.sin(t)) * 0.045;
    torsoRx = 0.02;
    headRy = Math.sin(input.elapsed * 1.1) * 0.12;
    headRz = Math.sin(input.elapsed * 0.9) * 0.04;
    lArmRx = Math.sin(t) * 0.14;
    lArmRz = -0.06;
    rArmRx = -Math.sin(t) * 0.14;
    rArmRz = 0.06;
    lLegRx = Math.sin(t) * 0.07;
    rLegRx = -Math.sin(t) * 0.07;
    blendRate = 14;
  } else if (input.hasJetpack) {
    rootRx = -0.45;
    rootY = Math.sin(input.elapsed * 8) * 0.12;
    torsoRx = -0.15;
    lArmRx = -2.5;
    lArmRz = -0.2;
    rArmRx = -2.5;
    rArmRz = 0.2;
    lLegRx = 0.35;
    rLegRx = 0.15;
    const pulse = 0.85 + Math.sin(input.elapsed * 32) * 0.25;
    rig.jetpackFlames.scale.set(1, pulse, 1);
    blendRate = 16;
  } else if (input.isSliding) {
    // Dramatic 3/4 diagonal baseball/parkour rail-slide:
    // Crisp drop-in -> extended lead leg + tucked trailing knee -> snappy stand-up recovery
    const p = THREE.MathUtils.clamp(input.slideProgress ?? 0.5, 0, 1);
    let env = 1;
    if (p < 0.16) {
      const k = p / 0.16;
      env = 1 - Math.pow(1 - k, 3); // Snappy ease-out drop-in
    } else if (p > 0.78) {
      const k = (1 - p) / 0.22;
      env = k * k * (3 - 2 * k); // Smooth stand-up recovery
    }
    const microGlide = Math.sin(input.elapsed * 26) * 0.03 * env;

    rootY = 0.24 * env;
    rootRx = 0.94 * env; // Deep athletic lean-back below overhead barriers
    rootRy = 0.64 * env; // 3/4 diagonal turn so rear camera sees full extended-leg silhouette
    rootRz = -0.18 * env; // Dynamic side hip cant

    torsoRx = -0.2 * env; // Counter-angle chest up
    torsoRy = -0.26 * env; // Twist shoulders back toward track direction
    torsoRz = -0.12 * env;

    headRx = -0.48 * env; // Lock gaze forward down the rails
    headRy = -0.4 * env;
    headRz = 0.1 * env;

    lLegRx = (0.86 + microGlide) * env; // Lead leg extended cleanly forward along rail
    lLegRz = -0.14 * env;
    rLegRx = (-0.62 - microGlide) * env; // Trailing knee bent & tucked clearly out to the side
    rLegRz = 0.44 * env;

    lArmRx = (-1.28 - microGlide) * env; // Trailing arm sweeping behind for balance
    lArmRz = -0.52 * env;
    rArmRx = (0.84 + microGlide) * env; // Lead arm thrust forward-outward
    rArmRz = 0.42 * env;
    blendRate = 28;
  } else if (!input.isGrounded) {
    rootRx = THREE.MathUtils.clamp(-input.vy * 0.014, -0.25, 0.22);
    torsoRx = 0.16;
    lArmRx = -1.65;
    lArmRz = -0.22;
    rArmRx = -1.25;
    rArmRz = 0.22;
    lLegRx = 0.65;
    rLegRx = -0.45;
    blendRate = 18;
  } else {
    const stride = input.runDistance * 0.55;
    const swing = Math.sin(stride);
    const bob = Math.abs(Math.cos(stride)) * 0.12;

    rootY = bob;
    torsoRx = 0.16;
    torsoRy = swing * 0.12;
    lLegRx = swing * 1.05;
    rLegRx = -swing * 1.05;
    lArmRx = -swing * 0.95;
    lArmRz = -0.08;
    rArmRx = swing * 0.95;
    rArmRz = 0.08;
    blendRate = 22;
  }

  const alpha =
    input.dt && input.dt > 0 ? 1 - Math.exp(-blendRate * Math.min(input.dt, 0.05)) : 1;

  rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, rootY, alpha);
  rig.root.rotation.x = THREE.MathUtils.lerp(rig.root.rotation.x, rootRx, alpha);
  rig.root.rotation.y = THREE.MathUtils.lerp(rig.root.rotation.y, rootRy, alpha);
  rig.root.rotation.z = THREE.MathUtils.lerp(rig.root.rotation.z, rootRz, alpha);

  rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, torsoRx, alpha);
  rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, torsoRy, alpha);
  rig.torso.rotation.z = THREE.MathUtils.lerp(rig.torso.rotation.z, torsoRz, alpha);

  rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, headRx, alpha);
  rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, headRy, alpha);
  rig.head.rotation.z = THREE.MathUtils.lerp(rig.head.rotation.z, headRz, alpha);

  rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, lArmRx, alpha);
  rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, lArmRz, alpha);
  rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, rArmRx, alpha);
  rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, rArmRz, alpha);

  rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, lLegRx, alpha);
  rig.leftLeg.rotation.z = THREE.MathUtils.lerp(rig.leftLeg.rotation.z, lLegRz, alpha);
  rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, rLegRx, alpha);
  rig.rightLeg.rotation.z = THREE.MathUtils.lerp(rig.rightLeg.rotation.z, rLegRz, alpha);
}

export function buildTrainMesh(
  variant: 'commuter' | 'express' | 'freight',
  hasRamp: boolean = false
): THREE.Group {
  const group = new THREE.Group();

  const bodyColor =
    variant === 'express' ? '#f1f5f9' : variant === 'freight' ? '#d97706' : '#2563eb';
  const stripeColor =
    variant === 'express' ? '#ec4899' : variant === 'freight' ? '#1e293b' : '#38bdf8';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.45,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.42,
    metalness: 0.4,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.68,
    metalness: 0.65,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: stripeColor,
    roughness: 0.28,
    metalness: 0.3,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.1,
    metalness: 0.88,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 1.4,
  });

  // Rounded cross-section carriage hull using beveled ExtrudeGeometry
  const hullProfile = createRoundedRectShape(2.42, 2.35, 0.42);
  const hullGeo = new THREE.ExtrudeGeometry(hullProfile, {
    depth: 11.4,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.12,
    bevelSegments: 4,
  });
  hullGeo.translate(0, 1.88, -5.7);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Aerodynamic curved nose cap (+Z facing player)
  const noseDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    bodyMat
  );
  noseDome.rotation.x = Math.PI / 2;
  noseDome.scale.set(0.98, 1.1, 0.98);
  noseDome.position.set(0, 1.75, 5.75);
  group.add(noseDome);

  // Curved arched roof spine
  const archRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 11.6, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    roofMat
  );
  archRoof.rotation.x = -Math.PI / 2;
  archRoof.scale.set(1.05, 1, 0.45);
  archRoof.position.set(0, 2.86, 0);
  archRoof.receiveShadow = true;
  group.add(archRoof);

  // Streamlined roof HVAC pods
  for (const rz of [-3.4, 0, 3.4]) {
    const pod = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.45, 1.1, 6, 12),
      darkSteelMat
    );
    pod.rotation.x = Math.PI / 2;
    pod.scale.set(1.3, 1, 0.35);
    pod.position.set(0, 3.3, rz);
    group.add(pod);
  }

  // Curved livery stripe band
  const stripeGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.68, 0.26, 0.08), {
    depth: 11.4,
    bevelEnabled: false,
  });
  stripeGeo.translate(0, 1.45, -5.7);
  group.add(new THREE.Mesh(stripeGeo, stripeMat));

  // Panoramic curved front windshield
  const windshield = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.24, 0.78, 16, 1, false, -Math.PI * 0.28, Math.PI * 0.56),
    glassMat
  );
  windshield.position.set(0, 2.25, 5.72);
  group.add(windshield);

  // Side recessed passenger windows (rounded capsule openings)
  const sideWinGeo = new THREE.CapsuleGeometry(0.32, 0.95, 6, 10);
  for (const wz of [-4.1, -2.1, 0, 2.1, 4.1]) {
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(sideWinGeo, glassMat);
      win.rotation.x = Math.PI / 2;
      win.scale.set(0.25, 1, 1);
      win.position.set(side * 1.26, 2.22, wz);
      group.add(win);
    }
  }

  // Dual circular chrome-bezel LED headlights
  const bezelGeo = new THREE.TorusGeometry(0.18, 0.035, 8, 16);
  const hlGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16);
  for (const hx of [-0.68, 0.68]) {
    const bezel = new THREE.Mesh(bezelGeo, roofMat);
    bezel.position.set(hx, 1.18, 6.52);
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 1.18, 6.48);
    group.add(bezel, hl);
  }

  // Undercarriage & 4 cylindrical wheel bogies
  const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 10.8, 6, 12), darkSteelMat);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.3, 1, 0.35);
  chassis.position.set(0, 0.45, 0);
  group.add(chassis);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 2.48, 16);
  for (const wz of [-4.6, -3.2, 3.2, 4.6]) {
    const axle = new THREE.Mesh(wheelGeo, darkSteelMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.34, wz);
    group.add(axle);
  }

  if (hasRamp) {
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(6.0, 0);
    rampShape.lineTo(0, 3.3);
    rampShape.closePath();

    const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
      depth: 2.34,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    rampGeo.rotateY(-Math.PI / 2);
    rampGeo.translate(1.17, 0, 6.75);

    const rampMesh = new THREE.Mesh(rampGeo, stripeMat);
    rampMesh.receiveShadow = true;
    rampMesh.castShadow = true;
    group.add(rampMesh);
  }

  return group;
}

export function buildObstacleMesh(
  type: ObstacleType,
  hazardTex: THREE.Texture,
  crateTex: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.4,
    metalness: 0.7,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hazardTex,
    roughness: 0.45,
    metalness: 0.15,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  if (type === 'barrier_low') {
    const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.18, 12);
    const capGeo = new THREE.SphereGeometry(0.13, 12, 10);
    const baseGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12);
    for (const sx of [-1.08, 1.08]) {
      const post = new THREE.Mesh(postGeo, steelMat);
      post.position.set(sx, 0.59, 0);
      const cap = new THREE.Mesh(capGeo, beaconMat);
      cap.position.set(sx, 1.2, 0);
      const base = new THREE.Mesh(baseGeo, steelMat);
      base.position.set(sx, 0.07, 0);
      group.add(post, cap, base);
    }

    const beamGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.35, 0.46, 0.12), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    beamGeo.translate(0, 0.85, -0.07);
    const beam = new THREE.Mesh(beamGeo, hazardMat);
    beam.castShadow = true;
    group.add(beam);
    return group;
  }

  if (type === 'barrier_high') {
    // Smooth tubular arch gantry with high clearance for sliding
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.2, 0, 0),
      new THREE.Vector3(-1.2, 2.55, 0),
      new THREE.Vector3(-0.9, 2.85, 0),
      new THREE.Vector3(0.9, 2.85, 0),
      new THREE.Vector3(1.2, 2.55, 0),
      new THREE.Vector3(1.2, 0, 0),
    ]);
    const archTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.11, 10, false), steelMat);
    archTube.castShadow = true;
    group.add(archTube);

    const boardGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.26, 1.05, 0.18), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    boardGeo.translate(0, 2.02, -0.09);
    const board = new THREE.Mesh(boardGeo, hazardMat);
    board.castShadow = true;

    const cautionTube = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.08, 2.1, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 })
    );
    cautionTube.rotation.z = Math.PI / 2;
    cautionTube.position.set(0, 1.42, 0);

    const lampL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), beaconMat);
    lampL.position.set(-0.92, 2.75, 0.12);
    const lampR = lampL.clone();
    lampR.position.x = 0.92;

    group.add(board, cautionTube, lampL, lampR);
    return group;
  }

  if (type === 'crate_stack') {
    // Cylindrical ribbed industrial cargo drums + beveled supply chest (no plain cubes)
    const drumMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      roughness: 0.45,
      metalness: 0.35,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: crateTex,
      roughness: 0.78,
      metalness: 0.05,
    });

    const drumGeo = new THREE.CylinderGeometry(0.46, 0.46, 1.1, 18);
    const hoopGeo = new THREE.TorusGeometry(0.47, 0.03, 8, 18);
    for (const [dx, dz] of [
      [-0.54, 0.22],
      [0.54, -0.18],
    ]) {
      const drum = new THREE.Mesh(drumGeo, drumMat);
      drum.position.set(dx, 0.55, dz);
      drum.castShadow = true;
      const h1 = new THREE.Mesh(hoopGeo, steelMat);
      h1.rotation.x = Math.PI / 2;
      h1.position.set(dx, 0.35, dz);
      const h2 = h1.clone();
      h2.position.y = 0.78;
      group.add(drum, h1, h2);
    }

    const topGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.88, 0.62, 0.14), {
      depth: 0.8,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    topGeo.translate(0, 1.38, -0.4);
    const topDrum = new THREE.Mesh(topGeo, crateMat);
    topDrum.rotation.y = 0.28;
    topDrum.castShadow = true;
    group.add(topDrum);
    return group;
  }

  if (type === 'roadblock') {
    // Curved tapered Jersey barrier + orange traffic cones
    const jerseyShape = new THREE.Shape();
    jerseyShape.moveTo(-0.36, 0);
    jerseyShape.lineTo(0.36, 0);
    jerseyShape.lineTo(0.24, 0.25);
    jerseyShape.lineTo(0.14, 0.85);
    jerseyShape.quadraticCurveTo(0, 0.96, -0.14, 0.85);
    jerseyShape.lineTo(-0.24, 0.25);
    jerseyShape.closePath();

    const jerseyGeo = new THREE.ExtrudeGeometry(jerseyShape, {
      depth: 2.1,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    jerseyGeo.rotateY(Math.PI / 2);
    jerseyGeo.translate(-1.05, 0, 0);
    const jersey = new THREE.Mesh(
      jerseyGeo,
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 })
    );
    jersey.castShadow = true;
    group.add(jersey);

    const coneGeo = new THREE.ConeGeometry(0.22, 0.68, 14);
    const coneBaseGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.08, 12);
    const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
    for (const cx of [-0.95, 0.95]) {
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(cx, 0.38, 0.5);
      const cBase = new THREE.Mesh(coneBaseGeo, steelMat);
      cBase.position.set(cx, 0.04, 0.5);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), beaconMat);
      beacon.position.set(cx * 0.78, 1.04, 0);
      group.add(cone, cBase, beacon);
    }
    return group;
  }

  if (type === 'moving_cart') {
    const cartMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.35,
      metalness: 0.45,
    });
    const bed = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 2.2, 8, 14), steelMat);
    bed.rotation.x = Math.PI / 2;
    bed.scale.set(1.35, 1, 0.35);
    bed.position.y = 0.48;

    const cabDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      cartMat
    );
    cabDome.scale.set(1.05, 0.95, 1.15);
    cabDome.position.set(0, 0.68, -0.2);
    cabDome.castShadow = true;

    const bumper = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 18, Math.PI), hazardMat);
    bumper.rotation.x = Math.PI / 2;
    bumper.position.set(0, 0.48, 0.95);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), beaconMat);
    beacon.position.set(0, 1.54, -0.2);

    const wGeo = new THREE.CylinderGeometry(0.28, 0.28, 2.2, 14);
    for (const wz of [-0.95, 0.95]) {
      const axle = new THREE.Mesh(wGeo, steelMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.28, wz);
      group.add(axle);
    }

    group.add(bed, cabDome, bumper, beacon);
    return group;
  }

  if (type === 'tunnel_pillar') {
    const concMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.8 });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 3.6, 14), concMat);
    col.position.y = 1.8;
    col.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.72, 14), hazardMat);
    collar.position.y = 0.45;
    group.add(col, collar);
    return group;
  }

  return group;
}

let _voteStarGeo: THREE.ExtrudeGeometry | null = null;
let _voteRimGeo: THREE.TorusGeometry | null = null;
let _voteGoldMat: THREE.MeshStandardMaterial | null = null;
let _voteRimMat: THREE.MeshStandardMaterial | null = null;

export function buildVoteMesh(): THREE.Group {
  if (!_voteStarGeo) {
    const starShape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.44;
    const innerR = 0.21;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    _voteStarGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    _voteStarGeo.center();

    _voteRimGeo = new THREE.TorusGeometry(0.46, 0.045, 8, 22);
    _voteGoldMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.85,
    });
    _voteRimMat = new THREE.MeshStandardMaterial({
      color: '#1e3a8a',
      roughness: 0.25,
      metalness: 0.65,
    });
  }

  const group = new THREE.Group();
  const star = new THREE.Mesh(_voteStarGeo!, _voteGoldMat!);
  const rim = new THREE.Mesh(_voteRimGeo!, _voteRimMat!);
  group.add(rim, star);
  return group;
}

export function buildPowerUpMesh(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();

  const colorMap: Record<PowerUpType, string> = {
    magnet: '#ef4444',
    jetpack: '#f97316',
    sneakers: '#22c55e',
    multiplier: '#3b82f6',
    shield: '#06b6d4',
  };
  const accent = colorMap[type];

  const coreMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.55,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.18,
    metalness: 0.85,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.065, 12, 26), coreMat);
  group.add(ring);

  if (type === 'magnet') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.095, 12, 20, Math.PI), coreMat);
    arc.position.y = -0.04;
    const tipL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), metalMat);
    tipL.position.set(-0.3, -0.15, 0);
    const tipR = tipL.clone();
    tipR.position.x = 0.3;
    group.add(arc, tipL, tipR);
  } else if (type === 'jetpack') {
    const tankL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 8, 12), coreMat);
    tankL.position.x = -0.14;
    const tankR = tankL.clone();
    tankR.position.x = 0.14;
    const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 6, 10), metalMat);
    strap.rotation.z = Math.PI / 2;
    group.add(tankL, tankR, strap);
  } else if (type === 'sneakers') {
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 8, 12), coreMat);
    boot.rotation.x = Math.PI / 2;
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 8), metalMat);
    wing.rotation.z = Math.PI / 2;
    wing.position.set(-0.18, 0.12, 0.05);
    const wingR = wing.clone();
    wingR.rotation.z = -Math.PI / 2;
    wingR.position.x = 0.18;
    group.add(boot, wing, wingR);
  } else if (type === 'multiplier') {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), coreMat);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), metalMat);
    orbit.rotation.x = Math.PI / 3;
    group.add(gem, orbit);
  } else {
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.12, 12), coreMat);
    shield.rotation.x = Math.PI / 2;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), metalMat);
    group.add(shield, boss);
  }

  return group;
}

export function buildStreetLamp(): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.4,
    metalness: 0.78,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fde047',
    emissiveIntensity: 0.95,
  });

  // Curved gooseneck street lamp
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 5.4, 0),
    new THREE.Vector3(0.35, 6.25, 0),
    new THREE.Vector3(1.15, 6.3, 0),
    new THREE.Vector3(1.45, 6.0, 0),
  ]);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.095, 10, false), poleMat);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 12), poleMat);
  plinth.position.y = 0.22;

  const shade = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    poleMat
  );
  shade.position.set(1.45, 5.95, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
  bulb.scale.set(1.1, 0.65, 1.1);
  bulb.position.set(1.45, 5.88, 0);

  group.add(plinth, pole, shade, bulb);
  return group;
}

export function buildTree(): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.88 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.82 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.78 });
  const leafMat3 = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.75 });

  // Tapered organic trunk + root flare
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.5, 10), trunkMat);
  trunk.position.y = 1.25;

  // Overlapping rounded organic foliage clusters (zero cones or boxes)
  const canopyCenter = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 2), leafMat1);
  canopyCenter.position.set(0, 3.25, 0);

  const canopyLeft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 2), leafMat2);
  canopyLeft.position.set(-0.75, 2.85, 0.3);

  const canopyRight = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 2), leafMat2);
  canopyRight.position.set(0.75, 2.95, -0.25);

  const canopyTop = new THREE.Mesh(new THREE.IcosahedronGeometry(0.86, 2), leafMat3);
  canopyTop.position.set(0.05, 4.15, 0.1);

  group.add(trunk, canopyCenter, canopyLeft, canopyRight, canopyTop);
  return group;
}

export function buildPalmTree(): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.85 });
  const frondMat1 = new THREE.MeshStandardMaterial({ color: '#2e7d32', roughness: 0.62 });
  const frondMat2 = new THREE.MeshStandardMaterial({ color: '#43a047', roughness: 0.58 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.78 });

  // Gently curving segmented tropical palm trunk
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 10), trunkMat);
  seg1.position.set(0, 1.1, 0);
  seg1.rotation.z = 0.04;
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.3, 10), trunkMat);
  seg2.position.set(-0.08, 3.2, 0.04);
  seg2.rotation.z = 0.07;
  const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 10), trunkMat);
  seg3.position.set(-0.22, 5.25, 0.08);
  seg3.rotation.z = 0.11;
  group.add(seg1, seg2, seg3);

  const crown = new THREE.Group();
  crown.position.set(-0.32, 6.25, 0.1);
  group.add(crown);

  for (const [cx, cz] of [
    [-0.18, 0.14],
    [0.18, 0.12],
    [0, -0.18],
  ]) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), coconutMat);
    nut.position.set(cx, -0.12, cz);
    crown.add(nut);
  }

  // 7 arching lush palm fronds radiating outward
  const frondGeo = new THREE.CapsuleGeometry(0.18, 1.9, 4, 8);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.y = angle;

    const inner = new THREE.Mesh(frondGeo, i % 2 === 0 ? frondMat1 : frondMat2);
    inner.rotation.z = Math.PI / 2 - 0.32;
    inner.scale.set(0.32, 1.0, 2.1);
    inner.position.set(1.05, 0.25, 0);

    const outer = new THREE.Mesh(frondGeo, i % 2 === 0 ? frondMat2 : frondMat1);
    outer.rotation.z = Math.PI / 2 + 0.36;
    outer.scale.set(0.24, 0.9, 1.85);
    outer.position.set(2.35, -0.08, 0);

    arm.add(inner, outer);
    crown.add(arm);
  }

  return group;
}

export function buildSportsCar(colorHex = '#dc2626'): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.18,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.08,
    metalness: 0.9,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 1.5,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 1.3,
  });

  // Low aerodynamic Vice City coupe hull
  const hullGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.92, 0.62, 0.18), {
    depth: 4.1,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  hullGeo.translate(0, 0.56, -2.05);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.castShadow = true;
  group.add(hull);

  // Sloped tinted cabin canopy
  const cabin = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glassMat
  );
  cabin.scale.set(0.86, 0.52, 1.35);
  cabin.position.set(0, 0.86, -0.1);
  group.add(cabin);

  // Rear spoiler wing
  const spoiler = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.68, 4, 8), bodyMat);
  spoiler.rotation.z = Math.PI / 2;
  spoiler.position.set(0, 1.02, -1.88);
  group.add(spoiler);

  // Headlights & Taillights
  const hlGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12);
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(hlGeo, headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.58, 2.18);
    const tl = new THREE.Mesh(hlGeo, tailMat);
    tl.rotation.x = Math.PI / 2;
    tl.position.set(sx, 0.62, -2.18);
    group.add(hl, tl);
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12);
  for (const [wx, wz] of [
    [-0.95, 1.25],
    [0.95, 1.25],
    [-0.95, -1.25],
    [0.95, -1.25],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.34, wz);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.34, wz);
    group.add(wheel, hub);
  }

  return group;
}

export function buildHelicopter(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.26,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#1e3a8a',
    roughness: 0.35,
    metalness: 0.5,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.08,
    metalness: 0.88,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.35,
    metalness: 0.8,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 14), hullMat);
  body.scale.set(0.95, 0.88, 1.55);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.84, 16, 12), glassMat);
  cockpit.scale.set(0.92, 0.78, 1.15);
  cockpit.position.set(0, 0.06, 0.45);
  const bellyStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.4, 6, 10), trimMat);
  bellyStripe.rotation.x = Math.PI / 2;
  bellyStripe.position.set(0, -0.35, 0);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 3.0, 10), hullMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.12, -2.2);

  const fin = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.75, 4, 8), trimMat);
  fin.position.set(0, 0.5, -3.5);
  fin.rotation.x = -0.35;

  // Skids
  for (const sx of [-0.65, 0.65]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), steelMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -0.95, 0.1);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6), steelMat);
    strut.position.set(sx, -0.7, 0);
    group.add(skid, strut);
  }

  // Spinning main rotor assembly
  const rotorGroup = new THREE.Group();
  rotorGroup.position.set(0, 0.98, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 10), steelMat);
  const bladeA = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 4.4, 4, 8), steelMat);
  bladeA.rotation.z = Math.PI / 2;
  bladeA.scale.set(0.35, 1, 1.4);
  bladeA.position.y = 0.16;
  const bladeB = bladeA.clone();
  bladeB.rotation.y = Math.PI / 2;
  rotorGroup.add(mast, bladeA, bladeB);

  group.userData.rotor = rotorGroup;
  group.add(body, cockpit, bellyStripe, boom, fin, rotorGroup);
  return group;
}

