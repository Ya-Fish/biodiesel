import * as THREE from 'three';
import { REAGENT_CATALOG, getFlaskTotalMl, getFlaskMassG } from './state.js';
import {
  createBottleLabelTexture,
  createHotplateDisplayCanvas,
  updateHotplateDisplay,
  createDigitalLcdCanvas
} from './textures.js';

/**
 * Authentic Biodiesel Chemistry Apparatus & Volumetric Fluid Physics:
 * - Heating Hotplate Magnetic Stirrer + Rear Retort Rod + Bosshead + 3-Prong Clamp
 * - 3-Neck Round-Bottom Flask with Frosted 24/40 Ground-Glass Joints & Keck Clips
 * - Left Neck: Submerged Thermocouple Probe | Center Neck: Allihn 5-Bulb Reflux Condenser + Drip Animation
 * - Analytical Digital Balance + 250 mL Graduated Cylinder + 5 GL45 Reagent Bottles
 * - Separatory Funnel with Ground Stopper, Winged PTFE Stopcock, Dual-Layer Liquids & Shake Animation
 * - Digital pH & SNI 7182 QC Meter + Graduated B100 Beaker
 */
export class ChemistryGlassware {
  constructor(scene) {
    this.scene = scene;
    this.interactables = [];
    this.bottles = {};
    this.time = 0;

    // Borosilicate glass & frosted 24/40 ground-glass joint materials
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      transmission: 0.90,
      opacity: 1.0,
      transparent: true,
      roughness: 0.05,
      ior: 1.5,
      thickness: 0.075,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.35,
      depthWrite: false
    });

    // Fast glossy glass for secondary bottles/shields (avoids extra GPU transmission passes!)
    this.fastGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.30,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.6,
      depthWrite: false
    });

    this.frostedGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.58,
      transparent: true,
      opacity: 0.85
    });

    this.chromeMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.2,
      metalness: 0.88
    });

    this.pourStreamMesh = null;
    this.pourState = null;
    this.shakeAnim = null;
    this.drainStreamMesh = null;
    this.coolantPulses = [];
    this.refluxDroplets = [];
    this.reactionBubbles = [];
    this.lcdAccum = 0;
    this.streamAccum = 0;

    this._buildHotplateAndReactor();
    this._buildCondenserAndChiller();
    this._buildPrepInstruments();
    this._buildSeparatoryFunnelRig();
    this._buildPHMeterQC();
    this._buildReagentBottles();
    this._buildPouringStream();
  }

  _register(obj, meta) {
    obj.traverse((c) => {
      if (c.isMesh) c.userData.interact = meta;
    });
    obj.userData.interact = meta;
    this.interactables.push(obj);
  }

  _buildHotplateAndReactor() {
    // Hotplate Magnetic Stirrer at x = 0.30, z = -0.72
    this.hotplateGroup = new THREE.Group();
    this.hotplateGroup.position.set(0.30, 0.91, -0.72);
    this.scene.add(this.hotplateGroup);

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.32, metalness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65 });
    const darkFrontMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.3 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.095, 0.36), chassisMat);
    body.position.y = 0.0475;
    body.castShadow = true;
    body.receiveShadow = true;
    this.hotplateGroup.add(body);

    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.012, 0.37), trimMat);
    topFrame.position.y = 0.098;
    this.hotplateGroup.add(topFrame);

    // Slanted control bezel
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.068, 0.085), darkFrontMat);
    bezel.position.set(0, 0.036, 0.172);
    bezel.rotation.x = -0.38;
    this.hotplateGroup.add(bezel);

    this.hotplateDisp = createHotplateDisplayCanvas();
    const dispPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.05),
      new THREE.MeshBasicMaterial({ map: this.hotplateDisp.texture })
    );
    dispPlane.position.set(0, 0.047, 0.211);
    dispPlane.rotation.x = -0.38;
    this.hotplateGroup.add(dispPlane);

    // Temp & Stir Knobs
    this.tempKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.02, 0.024, 18).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.4 })
    );
    this.tempKnob.position.set(-0.11, 0.04, 0.208);
    this.tempKnob.rotation.x = -0.38;
    this._register(this.tempKnob, { kind: 'tempKnob', label: 'Knob Suhu Hotplate (Klik untuk Set 60°C)' });
    this.hotplateGroup.add(this.tempKnob);

    this.stirKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.02, 0.024, 18).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3, metalness: 0.4 })
    );
    this.stirKnob.position.set(0.11, 0.04, 0.208);
    this.stirKnob.rotation.x = -0.38;
    this._register(this.stirKnob, { kind: 'stirKnob', label: 'Knob Pengaduk Magnetik (Klik untuk Toggle 550 RPM)' });
    this.hotplateGroup.add(this.stirKnob);

    // Ceramic Heating Plate
    this.ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0
    });
    const ceramicPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.014, 30), this.ceramicMat);
    ceramicPlate.position.set(0, 0.106, -0.02);
    this.hotplateGroup.add(ceramicPlate);

    // Vertical Retort Rod screwed into rear of Hotplate + Bosshead & 3-Prong Clamp!
    const retortRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.88, 14), this.chromeMat);
    retortRod.position.set(0, 0.50, -0.17);
    this.hotplateGroup.add(retortRod);

    [0.42, 0.72].forEach((cy) => {
      const boss = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.032, 0.032),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
      );
      boss.position.set(0, cy, -0.17);
      this.hotplateGroup.add(boss);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 10).rotateX(Math.PI / 2), this.chromeMat);
      arm.position.set(0, cy, -0.095);
      this.hotplateGroup.add(arm);
      const clampArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.028, 0.005, 8, 18, Math.PI * 1.4).rotateX(Math.PI / 2),
        this.chromeMat
      );
      clampArc.rotation.z = 0.7;
      clampArc.position.set(0, cy, -0.02);
      this.hotplateGroup.add(clampArc);
    });

    // 3-Neck Round-Bottom Flask Assembly
    this.flaskGroup = new THREE.Group();
    this.flaskGroup.position.set(0, 0.242, -0.02);
    this.hotplateGroup.add(this.flaskGroup);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.128, 34, 26), this.glassMat);
    belly.castShadow = true;
    belly.renderOrder = 3;
    this.flaskGroup.add(belly);

    // 3 Necks with Frosted Ground-Glass 24/40 Joints & Blue Keck Clips
    const keckMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32 });
    const neckSpecs = [
      { pos: [0, 0.142, 0], rotZ: 0, h: 0.095, r: 0.024 },
      { pos: [-0.075, 0.125, 0], rotZ: 0.44, h: 0.082, r: 0.019 },
      { pos: [0.075, 0.125, 0], rotZ: -0.44, h: 0.082, r: 0.019 }
    ];
    neckSpecs.forEach((n, idx) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(n.r, n.r, n.h, 20, 1, true), this.glassMat);
      tube.position.set(...n.pos);
      tube.rotation.z = n.rotZ;
      tube.renderOrder = 3;
      this.flaskGroup.add(tube);

      // Frosted sandblasted joint collar
      const frosted = new THREE.Mesh(
        new THREE.CylinderGeometry(n.r + 0.0025, n.r + 0.001, 0.026, 20),
        this.frostedGlassMat
      );
      frosted.position.set(
        n.pos[0] - Math.sin(n.rotZ) * (n.h * 0.36),
        n.pos[1] + Math.cos(n.rotZ) * (n.h * 0.36),
        0
      );
      frosted.rotation.z = n.rotZ;
      this.flaskGroup.add(frosted);

      if (idx === 0) {
        const keck = new THREE.Mesh(new THREE.TorusGeometry(n.r + 0.004, 0.005, 8, 20).rotateX(Math.PI / 2), keckMat);
        keck.position.set(0, n.pos[1] + 0.045, 0);
        this.flaskGroup.add(keck);
      }
    });

    // Left Neck: Rubber Septum + Stainless Thermocouple Probe dipping into the liquid!
    const septum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.017, 0.024, 16),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 })
    );
    septum.position.set(-0.092, 0.162, 0);
    septum.rotation.z = 0.44;
    this.flaskGroup.add(septum);

    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.25, 10), this.chromeMat);
    probe.position.set(-0.052, 0.08, 0);
    probe.rotation.z = 0.44;
    this.flaskGroup.add(probe);

    const sensorCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.108, 0.195, 0),
      new THREE.Vector3(-0.17, 0.22, -0.06),
      new THREE.Vector3(-0.15, 0.02, -0.16),
      new THREE.Vector3(-0.08, -0.14, -0.16)
    ]);
    const cableMesh = new THREE.Mesh(
      new THREE.TubeGeometry(sensorCable, 18, 0.0035, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
    );
    this.flaskGroup.add(cableMesh);

    // Pour Anchor on Right Neck
    this.flaskPourAnchor = new THREE.Object3D();
    this.flaskPourAnchor.position.set(0.095, 0.168, 0);
    this.flaskGroup.add(this.flaskPourAnchor);

    // Volumetric Liquid + Meniscus + Vortex + Effervescence Bubbles
    this.flaskLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x713f12,
      roughness: 0.14,
      metalness: 0.02,
      transmission: 0.35,
      transparent: true,
      opacity: 0.9,
      ior: 1.45,
      side: THREE.DoubleSide
    });
    this.flaskLiquidMesh = new THREE.Mesh(new THREE.SphereGeometry(0.119, 28, 20), this.flaskLiquidMat);
    this.flaskLiquidMesh.visible = false;
    this.flaskLiquidMesh.renderOrder = 1;
    this.flaskGroup.add(this.flaskLiquidMesh);

    this.flaskMeniscusMat = new THREE.MeshPhysicalMaterial({
      color: 0x854d0e,
      roughness: 0.08,
      transparent: true,
      opacity: 0.94,
      clearcoat: 1.0
    });
    this.flaskMeniscus = new THREE.Mesh(new THREE.CircleGeometry(0.108, 28).rotateX(-Math.PI / 2), this.flaskMeniscusMat);
    this.flaskMeniscus.visible = false;
    this.flaskMeniscus.renderOrder = 2;
    this.flaskGroup.add(this.flaskMeniscus);

    this.vortexRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.038, 0.005, 8, 24).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.45 })
    );
    this.vortexRing.visible = false;
    this.flaskGroup.add(this.vortexRing);

    this.stirBar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.028, 6, 10).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
    );
    this.stirBar.position.set(0, -0.105, 0);
    this.flaskGroup.add(this.stirBar);

    for (let i = 0; i < 12; i++) {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.0032, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0.65 })
      );
      b.visible = false;
      this.flaskGroup.add(b);
      this.reactionBubbles.push({
        mesh: b,
        age: Math.random(),
        rx: (Math.random() - 0.5) * 0.11,
        rz: (Math.random() - 0.5) * 0.11
      });
    }

    this._register(this.flaskGroup, { kind: 'flask', label: 'Labu Leher Tiga + Termokopel + Refluks' });
  }

  _buildCondenserAndChiller() {
    this.condenserGroup = new THREE.Group();
    this.condenserGroup.position.set(0, 0.61, -0.02);
    this.hotplateGroup.add(this.condenserGroup);

    const outerJacket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.033, 0.42, 22, 1, true),
      this.glassMat
    );
    outerJacket.renderOrder = 3;
    this.condenserGroup.add(outerJacket);

    // 5 Allihn condensation bulbs inside jacket
    const innerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.48, 16), this.glassMat);
    this.condenserGroup.add(innerTube);
    for (let y = -0.15; y <= 0.15; y += 0.075) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 10), this.glassMat);
      bulb.position.y = y;
      this.condenserGroup.add(bulb);
    }

    // Top & bottom glass hose barbs
    [-0.17, 0.17].forEach((hy) => {
      const barb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.032, 10).rotateZ(Math.PI / 2), this.glassMat);
      barb.position.set(-0.042, hy, 0);
      this.condenserGroup.add(barb);
    });

    this.jacketWaterMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      roughness: 0.08
    });
    const jacketWater = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.40, 18), this.jacketWaterMat);
    this.condenserGroup.add(jacketWater);

    // Animated falling reflux condensate droplets inside inner bulbs
    for (let i = 0; i < 4; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.0045, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 })
      );
      drop.visible = false;
      this.condenserGroup.add(drop);
      this.refluxDroplets.push({ mesh: drop, phase: i / 4 });
    }

    // Mini Recirculating Water Chiller
    this.chillerGroup = new THREE.Group();
    this.chillerGroup.position.set(-0.26, 0, -0.28);
    this.hotplateGroup.add(this.chillerGroup);

    const chillerBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.19, 0.17),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 })
    );
    chillerBox.position.y = 0.095;
    chillerBox.castShadow = true;
    this.chillerGroup.add(chillerBox);

    this.chillerLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x64748b })
    );
    this.chillerLed.position.set(0, 0.14, 0.088);
    this.chillerGroup.add(this.chillerLed);

    this._register(this.chillerGroup, { kind: 'condenser', label: 'Pompa Chiller Air Pendingin' });
    this._register(this.condenserGroup, { kind: 'condenser', label: 'Kondensor Refluks Allihn (Klik untuk Aktifkan)' });

    const hoseMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.65,
      roughness: 0.25
    });

    const hoseCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.23, 0.16, -0.20),
      new THREE.Vector3(-0.18, 0.28, -0.08),
      new THREE.Vector3(-0.05, 0.44, -0.02)
    ]);
    this.hotplateGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve1, 20, 0.007, 8, false), hoseMat));

    const hoseCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05, 0.78, -0.02),
      new THREE.Vector3(-0.20, 0.68, -0.18),
      new THREE.Vector3(-0.28, 0.17, -0.22)
    ]);
    this.hotplateGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve2, 20, 0.007, 8, false), hoseMat));

    [hoseCurve1, hoseCurve2].forEach((curve) => {
      for (let i = 0; i < 4; i++) {
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(0.0055, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
        );
        bead.visible = false;
        this.hotplateGroup.add(bead);
        this.coolantPulses.push({ mesh: bead, curve, offset: i / 4 });
      }
    });
  }

  _buildPrepInstruments() {
    // 1. Digital Analytical Balance (x = -0.18, y = 0.91, z = -0.46)
    const balGroup = new THREE.Group();
    balGroup.position.set(-0.18, 0.91, -0.46);
    this.scene.add(balGroup);

    const balBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.055, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
    );
    balBase.position.y = 0.0275;
    balBase.castShadow = true;
    balGroup.add(balBase);

    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.008, 20), this.chromeMat);
    pan.position.set(0, 0.06, -0.01);
    balGroup.add(pan);

    // Glass draft shield around pan
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.14, 0.16),
      this.fastGlassMat
    );
    shield.position.set(0, 0.125, -0.015);
    balGroup.add(shield);

    // Erlenmeyer weighing flask inside balance
    const erl = new THREE.Mesh(
      new THREE.ConeGeometry(0.036, 0.085, 18, 1, true),
      this.glassMat
    );
    erl.position.set(0, 0.105, -0.01);
    balGroup.add(erl);

    this.balLcd = createDigitalLcdCanvas('#041f2a');
    const balScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.032),
      new THREE.MeshBasicMaterial({ map: this.balLcd.texture })
    );
    balScreen.position.set(0, 0.04, 0.122);
    balScreen.rotation.x = -0.45;
    balGroup.add(balScreen);

    // 2. 250 mL Graduated Measuring Cylinder (x = -0.16, y = 0.91, z = -0.96)
    const cylGroup = new THREE.Group();
    cylGroup.position.set(-0.16, 0.91, -0.96);
    this.scene.add(cylGroup);
    const hexBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.012, 6),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    hexBase.position.y = 0.006;
    cylGroup.add(hexBase);
    const cylTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 20, 1, true), this.glassMat);
    cylTube.position.y = 0.13;
    cylGroup.add(cylTube);
    for (let gy = 0.05; gy <= 0.22; gy += 0.035) {
      const tick = new THREE.Mesh(
        new THREE.TorusGeometry(0.0225, 0.0012, 6, 16).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      tick.position.y = gy;
      cylGroup.add(tick);
    }
  }

  _buildSeparatoryFunnelRig() {
    this.sepStandGroup = new THREE.Group();
    this.sepStandGroup.position.set(1.38, 0.91, -0.72);
    this.scene.add(this.sepStandGroup);

    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.024, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.55 })
    );
    basePlate.position.set(0, 0.012, -0.04);
    basePlate.castShadow = true;
    this.sepStandGroup.add(basePlate);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.88, 14), this.chromeMat);
    rod.position.set(0, 0.45, -0.12);
    this.sepStandGroup.add(rod);

    const bosshead = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.032, 0.032),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
    );
    bosshead.position.set(0, 0.54, -0.12);
    this.sepStandGroup.add(bosshead);

    const ringArm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 10).rotateX(Math.PI / 2), this.chromeMat);
    ringArm.position.set(0, 0.54, -0.06);
    this.sepStandGroup.add(ringArm);

    // Open-front coated ring clamp
    const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.007, 10, 24, Math.PI * 1.65).rotateX(Math.PI / 2), this.chromeMat);
    clampRing.rotation.z = 2.1;
    clampRing.position.set(0, 0.54, 0);
    this.sepStandGroup.add(clampRing);

    this.sepFunnelGroup = new THREE.Group();
    this.sepFunnelGroup.position.set(0, 0.55, 0);
    this.sepStandGroup.add(this.sepFunnelGroup);

    const pts = [
      new THREE.Vector2(0.009, -0.26),
      new THREE.Vector2(0.011, -0.17),
      new THREE.Vector2(0.028, -0.10),
      new THREE.Vector2(0.088, 0.02),
      new THREE.Vector2(0.096, 0.08),
      new THREE.Vector2(0.068, 0.14),
      new THREE.Vector2(0.022, 0.18),
      new THREE.Vector2(0.022, 0.23)
    ];
    const funnelGlass = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), this.glassMat);
    funnelGlass.renderOrder = 3;
    funnelGlass.castShadow = true;
    this.sepFunnelGroup.add(funnelGlass);

    // Frosted top joint & Penn-style glass stopper + Keck clip
    const topFrosted = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.023, 0.024, 18), this.frostedGlassMat);
    topFrosted.position.y = 0.22;
    this.sepFunnelGroup.add(topFrosted);

    const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.044, 16), this.glassMat);
    stopper.position.y = 0.248;
    this.sepFunnelGroup.add(stopper);

    // Winged PTFE Stopcock Valve
    this.stopcockGroup = new THREE.Group();
    this.stopcockGroup.position.set(0, -0.19, 0);
    const valveBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.044, 14).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 })
    );
    this.stopcockGroup.add(valveBody);
    this.stopcockHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.062, 0.014, 0.014),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 })
    );
    this.stopcockHandle.position.set(0.024, 0, 0);
    this.stopcockGroup.add(this.stopcockHandle);
    this._register(this.stopcockGroup, { kind: 'stopcock', label: 'Keran Stopcock PTFE Corong Pisah' });
    this.sepFunnelGroup.add(this.stopcockGroup);

    // Dual-layer volumetric phases
    this.sepBottomMat = new THREE.MeshPhysicalMaterial({
      color: 0x2a180c,
      roughness: 0.2,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide
    });
    this.sepBottomMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.018, 0.14, 24), this.sepBottomMat);
    this.sepBottomMesh.position.y = -0.05;
    this.sepBottomMesh.visible = false;
    this.sepBottomMesh.renderOrder = 1;
    this.sepFunnelGroup.add(this.sepBottomMesh);

    this.sepTopMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      roughness: 0.08,
      transmission: 0.42,
      transparent: true,
      opacity: 0.9,
      ior: 1.45,
      side: THREE.DoubleSide
    });
    this.sepTopMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.072, 0.12, 24), this.sepTopMat);
    this.sepTopMesh.position.y = 0.06;
    this.sepTopMesh.visible = false;
    this.sepTopMesh.renderOrder = 2;
    this.sepFunnelGroup.add(this.sepTopMesh);

    this._register(funnelGlass, { kind: 'sepFunnel', label: 'Corong Pisah (Klik untuk Transfer / Kocok)' });

    // Waste Beaker
    this.wasteBeakerGroup = new THREE.Group();
    this.wasteBeakerGroup.position.set(0, 0.025, 0.02);
    this.sepStandGroup.add(this.wasteBeakerGroup);
    const wGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.062, 0.15, 24, 1, true), this.glassMat);
    wGlass.position.y = 0.075;
    wGlass.renderOrder = 3;
    this.wasteBeakerGroup.add(wGlass);
    this.wasteLiquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.058, 0.11, 22),
      new THREE.MeshStandardMaterial({ color: 0x2a180c, roughness: 0.25 })
    );
    this.wasteLiquidMesh.position.y = 0.055;
    this.wasteLiquidMesh.scale.y = 0.01;
    this.wasteLiquidMesh.visible = false;
    this.wasteBeakerGroup.add(this.wasteLiquidMesh);

    // Purified B100 Product Beaker
    this.b100BeakerGroup = new THREE.Group();
    this.b100BeakerGroup.position.set(1.85, 0.91, -0.60);
    this.scene.add(this.b100BeakerGroup);
    const bGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.17, 26, 1, true), this.glassMat);
    bGlass.position.y = 0.085;
    bGlass.renderOrder = 3;
    this.b100BeakerGroup.add(bGlass);
    const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.003, 8, 26).rotateX(Math.PI / 2), this.glassMat);
    bRim.position.y = 0.17;
    this.b100BeakerGroup.add(bRim);

    this.b100LiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.08,
      transmission: 0.55,
      transparent: true,
      opacity: 0.92,
      ior: 1.45
    });
    this.b100LiquidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.063, 0.13, 24), this.b100LiquidMat);
    this.b100LiquidMesh.position.y = 0.065;
    this.b100LiquidMesh.visible = false;
    this.b100BeakerGroup.add(this.b100LiquidMesh);
    this._register(this.b100BeakerGroup, { kind: 'b100Beaker', label: 'Gelas Kimia Produk B100 (Klik untuk Tampung)' });
  }

  _buildPHMeterQC() {
    // Benchtop Digital pH & SNI 7182 QC Meter at x = 2.28, y = 0.91, z = -0.78
    this.phGroup = new THREE.Group();
    this.phGroup.position.set(2.28, 0.91, -0.78);
    this.scene.add(this.phGroup);

    const meterBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.20, 0.09, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
    );
    meterBox.position.y = 0.045;
    meterBox.castShadow = true;
    this.phGroup.add(meterBox);

    this.phLcd = createDigitalLcdCanvas('#071d26');
    const phScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.07),
      new THREE.MeshBasicMaterial({ map: this.phLcd.texture })
    );
    phScreen.position.set(0, 0.095, 0.02);
    phScreen.rotation.x = -0.95;
    this.phGroup.add(phScreen);

    // Articulated pH electrode arm
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 10), this.chromeMat);
    arm.position.set(-0.08, 0.16, -0.05);
    this.phGroup.add(arm);
    const probe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.007, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
    );
    probe.position.set(-0.14, 0.16, 0.04);
    this.phGroup.add(probe);

    this._register(this.phGroup, { kind: 'phMeter', label: 'Alat Uji pH Digital & Kualitas SNI 7182 (Klik untuk Cek pH B100)' });
  }

  _buildReagentBottles() {
    const specs = [
      { id: 'wco', x: -1.04, z: -0.50, glassColor: 0x78350f, liqColor: 0x713f12, accent: '#b45309', hazard: 'FEEDSTOCK', label: 'Minyak Jelantah', formula: 'WCO (FFA 12.5%)' },
      { id: 'methanol', x: -0.76, z: -0.50, glassColor: 0xf8fafc, liqColor: 0xe0f2fe, accent: '#0284c7', hazard: 'FLAMMABLE', label: 'Metanol', formula: 'CH₃OH 99.8%' },
      { id: 'h2so4', x: -0.48, z: -0.50, glassColor: 0x92400e, liqColor: 0xfef9c3, accent: '#dc2626', hazard: 'CORROSIVE', label: 'Asam Sulfat', formula: 'H₂SO₄ 98%' },
      { id: 'naoh', x: -0.90, z: -0.82, glassColor: 0xf8fafc, liqColor: 0xf1f5f9, accent: '#7c3aed', hazard: 'CAUSTIC', label: 'Natrium Hidroksida', formula: 'NaOH / MeO⁻' },
      { id: 'water', x: -0.60, z: -0.82, glassColor: 0xe0f2fe, liqColor: 0xbae6fd, accent: '#0ea5e9', hazard: 'PURIFICATION', label: 'Akuades Hangat', formula: 'H₂O (55°C)' }
    ];

    specs.forEach((b) => {
      const group = new THREE.Group();
      group.position.set(b.x, 0.91, b.z);
      const basePos = group.position.clone();

      const bGlassMat = new THREE.MeshPhysicalMaterial({
        color: b.glassColor,
        transparent: true,
        opacity: b.id === 'wco' || b.id === 'h2so4' ? 0.52 : 0.30,
        roughness: 0.07,
        clearcoat: 1.0,
        envMapIntensity: 1.55,
        depthWrite: false
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.165, 22), bGlassMat);
      body.position.y = 0.082;
      body.castShadow = true;
      group.add(body);

      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.056, 0.045, 22), bGlassMat);
      shoulder.position.y = 0.185;
      group.add(shoulder);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.032, 18), bGlassMat);
      neck.position.y = 0.218;
      group.add(neck);

      // GL45 Polypropylene pouring ring & ribbed screw cap
      const pourRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.023, 0.0035, 8, 18).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.35 })
      );
      pourRing.position.y = 0.228;
      group.add(pourRing);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.028, 18),
        new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.35 })
      );
      cap.position.y = 0.244;
      group.add(cap);

      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.051, 0.053, 0.115, 20),
        new THREE.MeshStandardMaterial({ color: b.liqColor, roughness: 0.15, transparent: true, opacity: 0.88 })
      );
      liq.position.y = 0.062;
      group.add(liq);

      const labelTex = createBottleLabelTexture(b.label, b.formula, b.accent, b.hazard);
      const labelMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0585, 0.0585, 0.095, 24, 1, true, -0.95, 1.9),
        new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.45 })
      );
      labelMesh.position.y = 0.084;
      group.add(labelMesh);

      this._register(group, { kind: 'reagent', id: b.id, label: `Tuang ${b.label} (${b.formula})` });
      this.bottles[b.id] = { group, basePos, cap, color: b.liqColor };
      this.scene.add(group);
    });
  }

  _buildPouringStream() {
    this.pourStreamMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      roughness: 0.08,
      transmission: 0.45,
      transparent: true,
      opacity: 0.88
    });
    this.pourStreamMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.pourStreamMat);
    this.pourStreamMesh.visible = false;
    this.scene.add(this.pourStreamMesh);

    this.drainStreamMat = new THREE.MeshPhysicalMaterial({
      color: 0x2a180c,
      roughness: 0.15,
      transparent: true,
      opacity: 0.92
    });
    this.drainStreamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.007, 0.28, 12),
      this.drainStreamMat
    );
    this.drainStreamMesh.position.set(1.38, 1.15, -0.72);
    this.drainStreamMesh.visible = false;
    this.scene.add(this.drainStreamMesh);
  }

  getFlaskPourWorldPos() {
    const p = new THREE.Vector3();
    this.flaskPourAnchor.getWorldPosition(p);
    return p;
  }

  getFlaskWorldPos() {
    const p = new THREE.Vector3();
    this.flaskGroup.getWorldPosition(p);
    return p;
  }

  getTempKnobWorldPos() {
    const p = new THREE.Vector3();
    this.tempKnob.getWorldPosition(p);
    return p;
  }

  getStirKnobWorldPos() {
    const p = new THREE.Vector3();
    this.stirKnob.getWorldPosition(p);
    return p;
  }

  getCondenserWorldPos() {
    const p = new THREE.Vector3();
    this.condenserGroup.getWorldPosition(p);
    return p;
  }

  getStopcockWorldPos() {
    const p = new THREE.Vector3();
    this.stopcockGroup.getWorldPosition(p);
    return p;
  }

  getB100BeakerWorldPos() {
    const p = new THREE.Vector3();
    this.b100BeakerGroup.getWorldPosition(p);
    return p.add(new THREE.Vector3(0, 0.14, 0));
  }

  getPhMeterWorldPos() {
    const p = new THREE.Vector3();
    this.phGroup.getWorldPosition(p);
    return p.add(new THREE.Vector3(0, 0.14, 0));
  }

  getBottleWorldPos(id) {
    const b = this.bottles[id];
    return b ? b.basePos.clone().add(new THREE.Vector3(0, 0.14, 0)) : new THREE.Vector3(0, 1.1, -0.7);
  }

  getSepFunnelTopWorldPos() {
    return new THREE.Vector3(1.38, 1.69, -0.72);
  }

  getActivePourBottleWorldPos() {
    if (!this.pourState) return null;
    const p = new THREE.Vector3();
    this.pourState.bottle.group.getWorldPosition(p);
    return p.add(new THREE.Vector3(0, 0.13, 0));
  }

  startPourAnimation(reagentId, targetType = 'flask') {
    const b = this.bottles[reagentId];
    if (!b) return;
    const reagent = REAGENT_CATALOG[reagentId];
    const targetNeck = targetType === 'sep'
      ? this.getSepFunnelTopWorldPos()
      : this.getFlaskPourWorldPos();

    this.pourStreamMat.color.setHex(reagent.color);
    this.pourState = {
      reagentId,
      bottle: b,
      targetNeck,
      elapsed: 0,
      duration: 1.35
    };
  }

  triggerShakeAnimation() {
    this.shakeAnim = { elapsed: 0, duration: 1.3 };
  }

  _updateAnalyticalDisplays(state) {
    // Balance LCD shows live reactor mass
    const mass = getFlaskMassG(state.flask);
    const { ctx: bCtx, texture: bTex } = this.balLcd;
    bCtx.fillStyle = '#041f2a';
    bCtx.fillRect(0, 0, 256, 128);
    bCtx.fillStyle = '#38bdf8';
    bCtx.font = 'bold 42px "Consolas", monospace';
    bCtx.fillText(`${mass.toFixed(1)} g`, 18, 72);
    bCtx.fillStyle = '#94a3b8';
    bCtx.font = '18px "Segoe UI", sans-serif';
    bCtx.fillText('ANALYTICAL BALANCE', 18, 108);
    bTex.needsUpdate = true;

    // pH Meter LCD
    const s = state.sepFunnel;
    const phVal = !s.hasMixture ? '---' : (s.washDrained ? '7.0' : (s.washed ? '8.1' : '9.4'));
    const { ctx: pCtx, texture: pTex } = this.phLcd;
    pCtx.fillStyle = '#071d26';
    pCtx.fillRect(0, 0, 256, 128);
    pCtx.fillStyle = phVal === '7.0' ? '#34d399' : '#fbbf24';
    pCtx.font = 'bold 44px "Consolas", monospace';
    pCtx.fillText(`pH ${phVal}`, 22, 66);
    pCtx.fillStyle = '#cbd5e1';
    pCtx.font = '18px "Segoe UI", sans-serif';
    pCtx.fillText(s.qcVerified ? 'SNI 7182: PASS ✓' : 'QC METER READY', 22, 106);
    pTex.needsUpdate = true;
  }

  update(dt, state) {
    this.time += dt;
    this.lcdAccum += dt;
    this.streamAccum += dt;

    const f = state.flask;
    if (this.lcdAccum >= 0.12) {
      this.lcdAccum = 0;
      updateHotplateDisplay(this.hotplateDisp, f.tempC, f.targetTempC, f.stirRpm);
      this._updateAnalyticalDisplays(state);
    }

    this.ceramicMat.emissiveIntensity = Math.max(0, (f.tempC - 30) / 50) * 0.85;
    this.tempKnob.rotation.z = -((f.targetTempC - 25) / 60) * 2.2;
    this.stirKnob.rotation.z = -(f.stirRpm / 800) * 2.2;

    const totalMl = getFlaskTotalMl(f);
    if (f.stirRpm > 20) {
      this.stirBar.rotation.y += dt * (f.stirRpm / 60) * Math.PI * 2;
    }

    if (totalMl > 2) {
      this.flaskLiquidMesh.visible = true;
      this.flaskMeniscus.visible = true;
      const fillFrac = THREE.MathUtils.clamp(totalMl / 460, 0.08, 0.88);
      this.flaskLiquidMesh.scale.set(0.98, fillFrac, 0.98);
      this.flaskLiquidMesh.position.y = -0.115 + fillFrac * 0.115;

      const meniscusY = -0.112 + fillFrac * 0.22;
      const radiusAtY = Math.sqrt(Math.max(0.002, 0.118 * 0.118 - meniscusY * meniscusY));
      this.flaskMeniscus.position.y = meniscusY;
      this.flaskMeniscus.scale.setScalar(radiusAtY / 0.108);

      const cDark = new THREE.Color(0x713f12);
      const cEster = new THREE.Color(0xb45309);
      const cGolden = new THREE.Color(0xf59e0b);
      const cSoap = new THREE.Color(0xfde68a);

      let targetColor = cDark.clone().lerp(cEster, f.esterificationProgress);
      targetColor.lerp(cGolden, f.transesterificationProgress);
      if (f.saponified) targetColor.lerp(cSoap, 0.65);

      this.flaskLiquidMat.color.lerp(targetColor, Math.min(1, dt * 3));
      this.flaskMeniscusMat.color.copy(this.flaskLiquidMat.color).offsetHSL(0, 0, 0.05);

      if (f.stirRpm > 120) {
        this.vortexRing.visible = true;
        this.vortexRing.position.y = meniscusY + 0.002;
        this.vortexRing.rotation.z = this.time * 12;
        const vortexScale = (radiusAtY / 0.108) * (0.85 + Math.sin(this.time * 9) * 0.08);
        this.vortexRing.scale.setScalar(vortexScale);
      } else {
        this.vortexRing.visible = false;
      }

      // Effervescence bubbles when heated > 48°C
      const showBubbles = f.tempC > 48;
      this.reactionBubbles.forEach((b) => {
        b.mesh.visible = showBubbles;
        if (showBubbles) {
          b.age = (b.age + dt * 0.85) % 1;
          b.mesh.position.set(b.rx * 0.65, -0.09 + b.age * (meniscusY + 0.09), b.rz * 0.65);
        }
      });
    } else {
      this.flaskLiquidMesh.visible = false;
      this.flaskMeniscus.visible = false;
      this.vortexRing.visible = false;
      this.reactionBubbles.forEach((b) => { b.mesh.visible = false; });
    }

    // Condenser coolant & falling reflux droplets
    this.jacketWaterMat.opacity = f.condenserOn ? 0.38 : 0.10;
    this.chillerLed.material.color.setHex(f.condenserOn ? 0x10b981 : 0x64748b);
    this.coolantPulses.forEach((p) => {
      p.mesh.visible = f.condenserOn;
      if (f.condenserOn) {
        const t = (this.time * 0.65 + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPoint(t));
      }
    });

    const refluxing = f.condenserOn && f.tempC >= 52 && totalMl > 20;
    this.refluxDroplets.forEach((d) => {
      d.mesh.visible = refluxing;
      if (refluxing) {
        const t = (this.time * 0.9 + d.phase) % 1;
        d.mesh.position.set(0, 0.18 - t * 0.38, 0);
      }
    });

    // Bottle Pouring Animation
    if (this.pourState) {
      const ps = this.pourState;
      ps.elapsed += dt;
      const p = Math.min(1, ps.elapsed / ps.duration);
      const b = ps.bottle;
      const pourOrigin = ps.targetNeck.clone().add(new THREE.Vector3(-0.11, 0.16, 0.02));

      if (p < 0.25) {
        const k = p / 0.25;
        b.group.position.lerpVectors(b.basePos, pourOrigin, k);
        b.group.rotation.z = THREE.MathUtils.lerp(0, -0.35, k);
        b.cap.visible = false;
        this.pourStreamMesh.visible = false;
      } else if (p < 0.78) {
        b.group.position.copy(pourOrigin);
        b.group.rotation.z = -1.22;
        b.cap.visible = false;

        if (this.streamAccum >= 0.05 || !this.pourStreamMesh.visible) {
          this.streamAccum = 0;
          const mouth = pourOrigin.clone().add(new THREE.Vector3(0.085, -0.055, 0));
          const end = ps.targetNeck.clone().add(new THREE.Vector3(0, -0.04, 0));
          const mid = new THREE.Vector3((mouth.x + end.x) * 0.5 + 0.015, mouth.y - 0.015, (mouth.z + end.z) * 0.5);
          const curve = new THREE.QuadraticBezierCurve3(mouth, mid, end);
          const newGeo = new THREE.TubeGeometry(curve, 14, 0.0055 + Math.sin(this.time * 24) * 0.001, 7, false);
          this.pourStreamMesh.geometry.dispose();
          this.pourStreamMesh.geometry = newGeo;
        }
        this.pourStreamMesh.visible = true;
      } else {
        const k = (p - 0.78) / 0.22;
        b.group.position.lerpVectors(pourOrigin, b.basePos, k);
        b.group.rotation.z = THREE.MathUtils.lerp(-1.22, 0, k);
        this.pourStreamMesh.visible = false;
      }

      if (p >= 1) {
        b.group.position.copy(b.basePos);
        b.group.rotation.set(0, 0, 0);
        b.cap.visible = true;
        this.pourStreamMesh.visible = false;
        this.pourState = null;
      }
    }

    // Separatory Funnel Shake Extraction Animation
    if (this.shakeAnim) {
      this.shakeAnim.elapsed += dt;
      const p = Math.min(1, this.shakeAnim.elapsed / this.shakeAnim.duration);
      this.sepFunnelGroup.rotation.z = Math.sin(p * Math.PI * 6) * 0.22 * Math.sin(p * Math.PI);
      if (p >= 1) {
        this.sepFunnelGroup.rotation.z = 0;
        this.shakeAnim = null;
      }
    }

    // Separatory Funnel Dual-Layer Liquids & Stopcock
    const s = state.sepFunnel;
    const targetHandleRot = s.stopcockOpen ? Math.PI / 2 : 0;
    this.stopcockHandle.rotation.z += (targetHandleRot - this.stopcockHandle.rotation.z) * Math.min(1, dt * 12);

    if (s.hasMixture && s.totalMl > 2) {
      const bottomMl = s.glycerolMl + s.waterMl;
      if (bottomMl > 1) {
        this.sepBottomMesh.visible = true;
        const bFrac = THREE.MathUtils.clamp(bottomMl / 220, 0.08, 1.0);
        this.sepBottomMesh.scale.y = bFrac;
        this.sepBottomMesh.position.y = -0.115 + bFrac * 0.068;
        const targetBotColor = s.glycerolDrained ? new THREE.Color(0xcbd5e1) : new THREE.Color(0x2a180c);
        this.sepBottomMat.color.lerp(targetBotColor, Math.min(1, dt * 4));
      } else {
        this.sepBottomMesh.visible = false;
      }

      if (s.fameMl > 1) {
        this.sepTopMesh.visible = true;
        const tFrac = THREE.MathUtils.clamp(s.fameMl / 280, 0.15, 1.05);
        this.sepTopMesh.scale.y = tFrac;
        const botTopY = bottomMl > 1 ? (-0.115 + THREE.MathUtils.clamp(bottomMl / 220, 0.08, 1.0) * 0.136) : -0.105;
        this.sepTopMesh.position.y = botTopY + tFrac * 0.058;
        this.sepTopMat.color.setHex(s.saponified ? 0xd97706 : 0xf59e0b);
      } else {
        this.sepTopMesh.visible = false;
      }
    } else {
      this.sepBottomMesh.visible = false;
      this.sepTopMesh.visible = false;
    }

    this.drainStreamMesh.visible = s.stopcockOpen && (s.glycerolMl > 1 || s.waterMl > 1);
    if (this.drainStreamMesh.visible) {
      this.drainStreamMat.color.setHex(s.glycerolDrained ? 0xcbd5e1 : 0x2a180c);
    }
    if (s.glycerolDrained || (s.stopcockOpen && !s.glycerolDrained)) {
      this.wasteLiquidMesh.visible = true;
      const wasteFill = s.washDrained ? 0.92 : (s.glycerolDrained ? 0.48 : 0.25);
      this.wasteLiquidMesh.scale.y += (wasteFill - this.wasteLiquidMesh.scale.y) * Math.min(1, dt * 3);
      this.wasteLiquidMesh.position.y = this.wasteLiquidMesh.scale.y * 0.055;
    }

    if (s.b100CollectedMl > 5) {
      this.b100LiquidMesh.visible = true;
      const fill = THREE.MathUtils.clamp(s.b100CollectedMl / 260, 0.1, 1.0);
      this.b100LiquidMesh.scale.y = fill;
      this.b100LiquidMesh.position.y = fill * 0.065;
      this.b100LiquidMat.color.setHex(s.b100Purity >= 85 ? 0xfbbf24 : 0x92400e);
    } else {
      this.b100LiquidMesh.visible = false;
    }
  }
}
