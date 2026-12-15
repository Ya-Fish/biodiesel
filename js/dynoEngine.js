import * as THREE from 'three';
import { createSoftSmokeTexture } from './textures.js';

/**
 * Detailed Multi-Part Animated 3D Diesel Engine & Eddy-Current Dynamometer (Station C)
 * - Transparent cylindrical fuel tank + animated golden fuel line
 * - Cutaway 4-cylinder block with 4 reciprocating Pistons & Connecting Rods
 * - Spinning Crankshaft, Flywheel, Serpentine Pulley & Cooling Fan
 * - Overhead Exhaust Extraction Hood + Particle Plume (clean white vapor vs black soot)
 */
export class DieselDynoBay {
  constructor(scene) {
    this.scene = scene;
    this.interactables = [];
    this.pistons = [];
    this.particles = [];
    this.fuelPulses = [];
    this.crankAngle = 0;
    this.fuelPourAnim = null;
    this.time = 0;

    this._buildTestBed();
    this._buildFuelSystem();
    this._buildDieselEngine();
    this._buildDynamometer();
    this._buildExhaustSystem();
  }

  _register(obj, meta) {
    obj.traverse((c) => {
      if (c.isMesh) c.userData.interact = meta;
    });
    obj.userData.interact = meta;
    this.interactables.push(obj);
  }

  _buildTestBed() {
    this.root = new THREE.Group();
    this.root.position.set(6.05, 0, -0.72);
    this.scene.add(this.root);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.65 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.55 });

    const basePedestal = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 1.45), frameMat);
    basePedestal.position.y = 0.36;
    basePedestal.castShadow = true;
    basePedestal.receiveShadow = true;
    this.root.add(basePedestal);

    const steelDeck = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.06, 1.52), deckMat);
    steelDeck.position.y = 0.75;
    steelDeck.receiveShadow = true;
    this.root.add(steelDeck);

    // Hollow Open-Bottom Stainless Exhaust Extraction Canopy Hood + Recessed Filter & Light
    const hoodMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.78,
      roughness: 0.28,
      side: THREE.DoubleSide
    });
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 1.02, 0.52, 4, 1, true).rotateY(Math.PI / 4),
      hoodMat
    );
    canopy.position.set(0.15, 3.06, -0.15);
    this.root.add(canopy);

    // Brushed rim flange around hood bottom
    const hoodRim = new THREE.Mesh(
      new THREE.BoxGeometry(1.46, 0.05, 1.46),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 })
    );
    hoodRim.position.set(0.15, 2.80, -0.15);
    // Cut out center illusion by placing recessed dark baffle & warm inspection light inside hood
    const hoodBaffle = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.04, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.4 })
    );
    hoodBaffle.position.set(0.15, 3.12, -0.15);
    this.root.add(hoodBaffle);
    const hoodLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.02, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hoodLamp.position.set(0.15, 3.09, 0.18);
    this.root.add(hoodLamp);

    // Exhaust riser duct going cleanly up to ceiling
    const duct = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.78, 20),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.28 })
    );
    duct.position.set(0.15, 3.55, -0.15);
    this.root.add(duct);

    // Transparent Glass Exhaust Smoke Inspection Chamber + Flexible Hose into Canopy Throat
    const chamberGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, 0.38, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1.0, depthWrite: false })
    );
    chamberGlass.position.set(0.20, 2.52, -0.20);
    this.root.add(chamberGlass);

    const upperFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.035, 18),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 })
    );
    upperFlange.position.set(0.20, 2.71, -0.20);
    this.root.add(upperFlange);

    const extractorCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 2.72, -0.20),
      new THREE.Vector3(0.17, 2.88, -0.17),
      new THREE.Vector3(0.15, 3.10, -0.15)
    ]);
    const extractorHose = new THREE.Mesh(
      new THREE.TubeGeometry(extractorCurve, 14, 0.062, 14, false),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.32 })
    );
    this.root.add(extractorHose);

    // Flanged coupling collar at stack-to-chamber joint
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.072, 0.06, 18),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    collar.position.set(0.20, 2.33, -0.20);
    this.root.add(collar);

    // Industrial Dyno Control Pedestal Stand with E-Stop & Start Button
    const pedStand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.34), frameMat);
    pedStand.position.set(-1.95, 0.525, 0.52);
    pedStand.castShadow = true;
    this.root.add(pedStand);
    const pedHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.38), deckMat);
    pedHead.position.set(-1.95, 1.07, 0.52);
    pedHead.rotation.x = 0.25;
    this.root.add(pedHead);
    const eStop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
    );
    eStop.position.set(-2.05, 1.12, 0.52);
    eStop.rotation.x = 0.25;
    this.root.add(eStop);
    const startBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4, roughness: 0.3 })
    );
    startBtn.position.set(-1.85, 1.12, 0.52);
    startBtn.rotation.x = 0.25;
    this._register(startBtn, { kind: 'dynoEngine', label: 'Tombol Start/Stop Mesin Diesel' });
    this.root.add(startBtn);
  }

  _buildFuelSystem() {
    // Transparent Cylindrical Fuel Tank on left end of test bed
    this.tankGroup = new THREE.Group();
    this.tankGroup.position.set(-1.32, 0.78, 0.15);
    this.root.add(this.tankGroup);

    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.08, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
    );
    stand.position.y = 0.17;
    this.tankGroup.add(stand);

    const tankGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.38, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        transmission: 0.9,
        roughness: 0.06,
        ior: 1.5,
        thickness: 0.04,
        transparent: true
      })
    );
    tankGlass.position.y = 0.52;
    tankGlass.renderOrder = 3;
    this.tankGroup.add(tankGlass);

    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 });
    const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.035, 28), capMat);
    tankCap.position.y = 0.71;
    this.tankGroup.add(tankCap);
    const tankBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.03, 28), capMat);
    tankBottom.position.y = 0.33;
    this.tankGroup.add(tankBottom);

    // Volumetric Fuel Mesh inside tank
    this.tankFuelMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.1,
      transmission: 0.45,
      transparent: true,
      opacity: 0.92
    });
    this.tankFuelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.136, 0.33, 24), this.tankFuelMat);
    this.tankFuelMesh.position.y = 0.35;
    this.tankFuelMesh.visible = false;
    this.tankGroup.add(this.tankFuelMesh);

    this._register(this.tankGroup, { kind: 'dynoTank', label: 'Tangki Bahan Bakar Transparan (Klik untuk Tuang B100)' });

    // Transparent Fuel Line flowing into Diesel Injector Rail
    this.fuelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.32, 1.13, 0.15),
      new THREE.Vector3(-1.05, 1.02, 0.16),
      new THREE.Vector3(-0.62, 1.15, 0.12),
      new THREE.Vector3(-0.34, 1.24, 0.05)
    ]);
    const lineTube = new THREE.Mesh(
      new THREE.TubeGeometry(this.fuelCurve, 24, 0.011, 8, false),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.32, roughness: 0.08, clearcoat: 1.0, depthWrite: false })
    );
    this.root.add(lineTube);

    for (let i = 0; i < 6; i++) {
      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.0085, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      pulse.visible = false;
      this.root.add(pulse);
      this.fuelPulses.push({ mesh: pulse, offset: i / 6 });
    }

    // Held B100 Beaker that animates tilting above tank when fueling
    this.fuelingBeaker = new THREE.Group();
    this.fuelingBeaker.visible = false;
    const bGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.064, 0.16, 22, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transmission: 0.9, roughness: 0.05, transparent: true })
    );
    this.fuelingBeaker.add(bGlass);
    const bLiq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.059, 0.11, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.15 })
    );
    bLiq.position.y = -0.02;
    this.fuelingBeaker.add(bLiq);
    this.fuelingBeaker.position.set(-1.55, 1.65, 0.15);
    this.root.add(this.fuelingBeaker);

    this.fuelPourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.009, 0.24, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.88 })
    );
    this.fuelPourStream.position.set(-1.32, 1.44, 0.15);
    this.fuelPourStream.visible = false;
    this.root.add(this.fuelPourStream);
  }

  _buildDieselEngine() {
    this.engineGroup = new THREE.Group();
    this.engineGroup.position.set(-0.08, 0.78, 0);
    this.root.add(this.engineGroup);

    const castIronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.75 });
    const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
    const valveCoverMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.4 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.85 });

    // Oil Sump / Crankcase
    const oilPan = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.42), castIronMat);
    oilPan.position.y = 0.12;
    oilPan.castShadow = true;
    this.engineGroup.add(oilPan);

    // Cutaway Block Frame (back + left/right walls so front cylinders & pistons are visibly pumping!)
    const blockBack = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.38, 0.14), castIronMat);
    blockBack.position.set(0, 0.39, -0.14);
    blockBack.castShadow = true;
    this.engineGroup.add(blockBack);

    [-0.42, 0.42].forEach((bx) => {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.38), castIronMat);
      sideWall.position.set(bx, 0.39, 0);
      this.engineGroup.add(sideWall);
    });

    // Transparent acrylic cutaway viewing plate in front of pistons
    const cutawayGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.80, 0.34),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, roughness: 0.04, clearcoat: 1.0, depthWrite: false })
    );
    cutawayGlass.position.set(0, 0.39, 0.19);
    cutawayGlass.renderOrder = 3;
    this.engineGroup.add(cutawayGlass);

    // Cylinder Head & Valve Cover
    const cylHead = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.40), aluminumMat);
    cylHead.position.y = 0.64;
    cylHead.castShadow = true;
    this.engineGroup.add(cylHead);

    const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.085, 0.30), valveCoverMat);
    valveCover.position.y = 0.74;
    valveCover.castShadow = true;
    this.engineGroup.add(valveCover);

    // 4 Fuel Injectors on top
    [-0.27, -0.09, 0.09, 0.27].forEach((ix) => {
      const inj = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.07, 12), brassMat);
      inj.position.set(ix, 0.80, 0.04);
      this.engineGroup.add(inj);
    });

    // Spinning Crankshaft
    this.crankshaft = new THREE.Group();
    this.crankshaft.position.set(0, 0.23, 0.02);
    const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.05, 16).rotateZ(Math.PI / 2), aluminumMat);
    this.crankshaft.add(mainShaft);
    this.engineGroup.add(this.crankshaft);

    // 4 Reciprocating Pistons & Connecting Rods (4-cylinder inline firing phase: 0, PI, PI, 0)
    const phases = [0, Math.PI, Math.PI, 0];
    [-0.27, -0.09, 0.09, 0.27].forEach((px, idx) => {
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.28, 20, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.32 })
      );
      sleeve.position.set(px, 0.44, 0.02);
      this.engineGroup.add(sleeve);

      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.08, 18), aluminumMat);
      piston.position.set(px, 0.44, 0.02);
      this.engineGroup.add(piston);

      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.19, 0.022), brassMat);
      rod.position.set(px, 0.34, 0.02);
      this.engineGroup.add(rod);

      this.pistons.push({ piston, rod, baseX: px, phase: phases[idx] });
    });

    // Front Cooling Fan & Belt Pulleys (at -X end)
    this.coolingFan = new THREE.Group();
    this.coolingFan.position.set(-0.54, 0.45, 0.02);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 16).rotateZ(Math.PI / 2), aluminumMat);
    this.coolingFan.add(hub);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    for (let i = 0; i < 6; i++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.x = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.045), bladeMat);
      blade.position.y = 0.095;
      blade.rotation.y = 0.35;
      bladePivot.add(blade);
      this.coolingFan.add(bladePivot);
    }
    this.engineGroup.add(this.coolingFan);

    // Exhaust Manifold & Vertical Exhaust Stack
    this.exhaustMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.45,
      metalness: 0.8,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0
    });
    const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 16).rotateZ(Math.PI / 2), this.exhaustMat);
    manifold.position.set(0, 0.62, -0.24);
    this.engineGroup.add(manifold);

    const stackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.26, 0.62, -0.24),
      new THREE.Vector3(0.32, 0.82, -0.24),
      new THREE.Vector3(0.28, 1.55, -0.20)
    ]);
    const stack = new THREE.Mesh(new THREE.TubeGeometry(stackCurve, 20, 0.042, 14, false), this.exhaustMat);
    this.engineGroup.add(stack);

    this._register(this.engineGroup, { kind: 'dynoEngine', label: 'Mesin Diesel 4-Silinder (Klik untuk Start/Stop)' });
  }

  _buildDynamometer() {
    // Eddy-Current Dynamometer Brake Drum coupled to Flywheel (+X end)
    const dynoGroup = new THREE.Group();
    dynoGroup.position.set(0.95, 0.78, 0.02);
    this.root.add(dynoGroup);

    const drumMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.75 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.3, metalness: 0.85 });

    this.flywheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.06, 28).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
    );
    this.flywheel.position.set(-0.42, 0.23, 0);
    dynoGroup.add(this.flywheel);

    this.driveShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.35, 16).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
    );
    this.driveShaft.position.set(-0.22, 0.23, 0);
    dynoGroup.add(this.driveShaft);

    const dynoHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 28).rotateZ(Math.PI / 2), drumMat);
    dynoHousing.position.set(0.12, 0.28, 0);
    dynoHousing.castShadow = true;
    dynoGroup.add(dynoHousing);

    const coilRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.018, 12, 28).rotateY(Math.PI / 2), copperMat);
    coilRing.position.set(0.12, 0.28, 0);
    dynoGroup.add(coilRing);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.44), drumMat);
    pedestal.position.set(0.12, 0.13, 0);
    dynoGroup.add(pedestal);
  }

  _buildExhaustSystem() {
    const smokeTex = createSoftSmokeTexture();
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xf8fafc,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(0.20, 2.34, -0.20);
      sp.scale.setScalar(0.18);
      this.root.add(sp);
      this.particles.push({
        sprite: sp,
        age: (i / 36) * 2.0,
        life: 1.8,
        vx: (Math.random() - 0.5) * 0.08,
        vz: (Math.random() - 0.5) * 0.08
      });
    }
  }

  getFuelTankWorldPos() {
    const p = new THREE.Vector3();
    this.tankGroup.getWorldPosition(p);
    return p.add(new THREE.Vector3(0, 0.65, 0));
  }

  getEngineWorldPos() {
    const p = new THREE.Vector3();
    this.engineGroup.getWorldPosition(p);
    return p.add(new THREE.Vector3(0, 0.55, 0.15));
  }

  triggerFuelPourAnimation(fuelQualityOk) {
    this.fuelingBeaker.children[1].material.color.setHex(fuelQualityOk ? 0xfbbf24 : 0x713f12);
    this.fuelPourStream.material.color.setHex(fuelQualityOk ? 0xfbbf24 : 0x713f12);
    this.fuelPourAnim = { elapsed: 0, duration: 1.4 };
  }

  update(dt, state) {
    this.time += dt;
    const d = state.dyno;

    // 1. Tank Fuel Level & Pouring Animation
    if (this.fuelPourAnim) {
      this.fuelPourAnim.elapsed += dt;
      const p = Math.min(1, this.fuelPourAnim.elapsed / this.fuelPourAnim.duration);
      this.fuelingBeaker.visible = true;
      if (p < 0.28) {
        const k = p / 0.28;
        this.fuelingBeaker.position.set(THREE.MathUtils.lerp(-1.62, -1.44, k), 1.66, 0.15);
        this.fuelingBeaker.rotation.z = THREE.MathUtils.lerp(0, -1.05, k);
        this.fuelPourStream.visible = false;
      } else if (p < 0.82) {
        this.fuelingBeaker.position.set(-1.44, 1.66, 0.15);
        this.fuelingBeaker.rotation.z = -1.15;
        this.fuelPourStream.visible = true;
      } else {
        this.fuelPourStream.visible = false;
        this.fuelingBeaker.rotation.z = THREE.MathUtils.lerp(-1.15, 0, (p - 0.82) / 0.18);
      }
      if (p >= 1) {
        this.fuelingBeaker.visible = false;
        this.fuelPourStream.visible = false;
        this.fuelPourAnim = null;
      }
    }

    if (d.fuelTankMl > 1 || d.fuelMode === 'B0') {
      this.tankFuelMesh.visible = true;
      const fill = d.fuelMode === 'B0' ? 0.78 : THREE.MathUtils.clamp(d.fuelTankMl / 220, 0.12, 0.94);
      this.tankFuelMesh.scale.y = fill;
      this.tankFuelMesh.position.y = 0.35 + fill * 0.165;
      const tColor = d.fuelMode === 'B0' ? 0xd97706 : (d.fuelQualityOk ? 0xfbbf24 : 0x713f12);
      this.tankFuelMat.color.setHex(tColor);
    } else {
      this.tankFuelMesh.visible = false;
    }

    // Fuel line flow pulses when engine running
    this.fuelPulses.forEach((fp) => {
      fp.mesh.visible = (d.fuelLoaded || d.fuelMode === 'B0') && d.running;
      if (fp.mesh.visible) {
        const speed = 0.35 + (d.rpm / 3200) * 0.9;
        const t = (this.time * speed + fp.offset) % 1;
        fp.mesh.position.copy(this.fuelCurve.getPoint(t));
        fp.mesh.material.color.setHex(d.fuelMode === 'B0' ? 0xd97706 : (d.fuelQualityOk ? 0xfbbf24 : 0x713f12));
      }
    });

    // 2. Engine Kinematics (Pistons, Crankshaft, Fan, Flywheel, Vibration)
    if (d.rpm > 5) {
      const radPerSec = (d.rpm / 60) * Math.PI * 2;
      // Scale visual rotation slightly above 900 RPM so individual piston strokes remain crisp at 60 FPS
      const visualRad = Math.min(radPerSec, 48) * dt;
      this.crankAngle += visualRad;

      this.crankshaft.rotation.x = this.crankAngle;
      this.coolingFan.rotation.x = this.crankAngle * 1.4;
      this.flywheel.rotation.x = this.crankAngle;
      this.driveShaft.rotation.x = this.crankAngle;

      this.pistons.forEach((p) => {
        const theta = this.crankAngle + p.phase;
        const strokeY = Math.sin(theta) * 0.075;
        p.piston.position.y = 0.44 + strokeY;
        p.rod.position.y = 0.335 + strokeY * 0.55;
        p.rod.rotation.x = Math.cos(theta) * 0.16;
      });

      // Subtle vibration (heavier stutter if contaminated fuel!)
      const vibAmp = d.fuelQualityOk ? 0.0022 : 0.0085;
      this.engineGroup.position.x = -0.08 + Math.sin(this.time * 55) * vibAmp;
      this.engineGroup.position.y = 0.78 + Math.cos(this.time * 47) * (vibAmp * 0.6);
    } else {
      this.engineGroup.position.set(-0.08, 0.78, 0);
    }

    // Exhaust manifold warm glow
    this.exhaustMat.emissiveIntensity = THREE.MathUtils.clamp((d.exhaustTempC - 180) / 300, 0, 0.65);

    // 3. Exhaust Particle Plume (Clean minimal white vapor vs Thick black soot)
    this.particles.forEach((pt) => {
      if (!d.running || d.rpm < 80) {
        pt.sprite.material.opacity *= Math.max(0, 1 - dt * 4);
        return;
      }
      pt.age += dt * (0.9 + (d.rpm / 3200) * 0.8);
      if (pt.age >= pt.life) {
        pt.age = 0;
        pt.sprite.position.set(0.20 + (Math.random() - 0.5) * 0.04, 2.34, -0.20 + (Math.random() - 0.5) * 0.04);
      }
      const lifeRatio = pt.age / pt.life;
      pt.sprite.position.y = 2.35 + lifeRatio * 0.44;
      pt.sprite.position.x = 0.20 + pt.vx * lifeRatio * 0.3;
      pt.sprite.position.z = -0.20 + pt.vz * lifeRatio * 0.3;

      if (d.fuelMode === 'B0') {
        // Fossil diesel B0: noticeable gray particulate exhaust
        pt.sprite.material.color.setHex(0x64748b);
        pt.sprite.material.opacity = Math.sin(lifeRatio * Math.PI) * 0.48;
        pt.sprite.scale.setScalar(0.18 + lifeRatio * 0.38);
      } else if (d.fuelQualityOk) {
        // Minimal clean white vapor
        pt.sprite.material.color.setHex(0xf8fafc);
        pt.sprite.material.opacity = Math.sin(lifeRatio * Math.PI) * 0.16;
        pt.sprite.scale.setScalar(0.14 + lifeRatio * 0.24);
      } else {
        // Heavy black soot smoke
        pt.sprite.material.color.setHex(0x1e293b);
        pt.sprite.material.opacity = Math.sin(lifeRatio * Math.PI) * 0.78;
        pt.sprite.scale.setScalar(0.22 + lifeRatio * 0.52);
      }
    });
  }
}
