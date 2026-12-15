import * as THREE from 'three';
import {
  createEpoxyFloorTexture,
  createWallPanelTexture,
  createWindowBackdropTexture,
  createHazardStripeTexture,
  createSignageTexture,
  createSNIPosterTexture,
  createMirrorInspectionTexture,
  updateMirrorInspectionCanvas
} from './textures.js';

/**
 * Rich Architectural Clinical/Industrial Laboratory Environment:
 * - Satin Slate Epoxy Grid Floor (comfortable contrast, zero eye strain)
 * - Two-tone Architectural Walls, Panoramic Campus Windows, Coffered Ceiling & Spiral HVAC Ducts
 * - Utility Pipes, Glass-Door Reagent Cabinet, Safety Shower/Eyewash, Fire Extinguisher, Lab Stools
 * - Station A: 5 High-Detail 3D PPE Models + Smart Inspection Mirror
 * - Station B: Phenolic Resin Workbench with Sink, Overhead Steel Reagent Riser, Fume Hood, SNI Poster
 * - Partition Glass & Yellow Safety Railings separating Station C (Dyno Bay)
 * - 3D Pulsing Floor Waypoints, Mentor Target Beacon & Toggleable 3D Molecular Hologram
 */
export class LabEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.interactables = [];
    this.waypoints = [];
    this.ppeModels = {};
    this.mirrorObj = null;
    this.targetRing = null;
    this.targetArrow = null;
    this.activeTargetPos = null;
    this.moleculeGroup = null;
    this.showMolecule = false;
    this.time = 0;

    this._buildFacilityArchitecture();
    this._buildLabFurnitureAndSafety();
    this._buildStationA_PPE();
    this._buildStationB_Bench();
    this._buildPartitionAndSignage();
    this._buildWaypoints();
    this._buildTargetBeacon();
    this._buildMolecularHologram();
  }

  _registerInteractable(meshOrGroup, meta) {
    meshOrGroup.traverse((child) => {
      if (child.isMesh) {
        child.userData.interact = meta;
      }
    });
    meshOrGroup.userData.interact = meta;
    this.interactables.push(meshOrGroup);
  }

  _buildFacilityArchitecture() {
    // Satin Cool-Slate Epoxy Floor
    const floorTex = createEpoxyFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.34,
      metalness: 0.06,
      envMapIntensity: 0.65
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 7.8), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(4.2, 0.01, 0.98);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle colored walkway guide strips on floor (through all 4 stations + doorway)
    const laneMatCyan = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.32 });
    const laneWalk = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 0.08), laneMatCyan);
    laneWalk.rotation.x = -Math.PI / 2;
    laneWalk.position.set(3.8, 0.014, 1.55);
    this.scene.add(laneWalk);

    // Two-Tone Architectural Walls (with REAL cut-out window openings & open entrance doorway!)
    const wallTex = createWallPanelTexture();
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.62, metalness: 0.04 });

    // Segmented Back Wall (z = -2.92) around Window 1 (x:-0.925..1.625) & Window 2 (x:4.55..7.85)
    [
      { x: 4.2,     y: 0.815, w: 24.0,  h: 1.63 },
      { x: 4.2,     y: 3.36,  w: 24.0,  h: 0.98 },
      { x: -4.3625, y: 2.25,  w: 6.875, h: 1.24 },
      { x: 3.0875,  y: 2.25,  w: 2.925, h: 1.24 },
      { x: 12.025,  y: 2.25,  w: 8.35,  h: 1.24 }
    ].forEach((seg) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(seg.w, seg.h, 0.18), wallMat);
      m.position.set(seg.x, seg.y, -2.92);
      m.receiveShadow = true;
      this.scene.add(m);
    });

    // Segmented Rear Wall (z = 4.88) leaving open walkable doorway at x = -5.2..-3.2, y = 0..2.38
    [
      { x: -6.5, y: 1.925, w: 2.6,  h: 3.85 },
      { x: -4.2, y: 3.115, w: 2.0,  h: 1.47 },
      { x: 6.5,  y: 1.925, w: 19.4, h: 3.85 }
    ].forEach((seg) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(seg.w, seg.h, 0.18), wallMat);
      m.position.set(seg.x, seg.y, 4.88);
      m.receiveShadow = true;
      this.scene.add(m);
    });

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.85, 7.98), wallMat);
    leftWall.position.set(-7.8, 1.925, 0.98);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.85, 7.98), wallMat);
    rightWall.position.set(16.2, 1.925, 0.98);
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);

    // Architectural Wall Pilasters / Columns for rich structural detail
    const colMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.25 });
    [-6.8, -2.9, 3.25, 10.6, 15.8].forEach((cx) => {
      [-2.80, 4.74].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.82, 0.16), colMat);
        col.position.set(cx, 1.91, cz);
        this.scene.add(col);
      });
    });

    // Panoramic Observation Windows on Back Wall (True transparent glass looking outside to 3D campus!)
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 });
    const glassPaneMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
      depthWrite: false
    });

    [
      { x: 0.35, w: 2.55, h: 1.24 },
      { x: 6.2, w: 3.3, h: 1.24 }
    ].forEach((win) => {
      const wg = new THREE.Group();
      wg.position.set(win.x, 2.25, -2.92);

      const glass = new THREE.Mesh(new THREE.PlaneGeometry(win.w, win.h), glassPaneMat);
      wg.add(glass);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(win.w + 0.12, 0.07, 0.22), mullionMat);
      topBar.position.y = win.h / 2;
      wg.add(topBar);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(win.w + 0.14, 0.08, 0.24), mullionMat);
      sill.position.y = -win.h / 2;
      wg.add(sill);

      for (let mx = -win.w / 2; mx <= win.w / 2; mx += win.w / 3) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, win.h, 0.22), mullionMat);
        post.position.x = mx;
        wg.add(post);
      }
      this.scene.add(wg);
    });

    // Coffered Dark-Slate Ceiling & Warm-Neutral Recessed Light Strips
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 7.8), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(4.2, 3.82, 0.98);
    this.scene.add(ceiling);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
    for (let bx = -6.0; bx <= 15.0; bx += 3.0) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 7.8), beamMat);
      beam.position.set(bx, 3.74, 0.98);
      this.scene.add(beam);
    }

    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const ledFrameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.3 });
    [-4.3, -0.5, 1.6, 5.7, 7.8, 12.6, 14.6].forEach((lx) => {
      [-0.65, 1.65, 3.65].forEach((lz) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.05, 0.4), ledFrameMat);
        housing.position.set(lx, 3.78, lz);
        this.scene.add(housing);
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.28), ledMat);
        strip.rotation.x = Math.PI / 2;
        strip.position.set(lx, 3.75, lz);
        this.scene.add(strip);
      });
    });

    // Rear wall utility conduit
    const rearDuct = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 23, 18).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 }));
    rearDuct.position.set(4.2, 3.45, 4.45);
    this.scene.add(rearDuct);

    // Galvanized Overhead HVAC Spiral Exhaust Ducts + Color-Coded Lab Utility Pipes
    const ductMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.32 });
    const mainDuct = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 23, 20).rotateZ(Math.PI / 2), ductMat);
    mainDuct.position.set(4.2, 3.42, -2.35);
    this.scene.add(mainDuct);

    // Utility Pipes (Cold Water Blue, Gas Yellow, Fire Line Red) running along back wall
    [
      { y: 3.16, color: 0x0284c7 },
      { y: 3.06, color: 0xeab308 },
      { y: 2.96, color: 0xdc2626 }
    ].forEach((pipe) => {
      const pMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 24, 12).rotateZ(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: pipe.color, roughness: 0.35, metalness: 0.45 })
      );
      pMesh.position.set(4.2, pipe.y, -2.78);
      this.scene.add(pMesh);
    });
    // Baseboard trim along all 4 walls (split cleanly around entrance doorway)
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
    const trimBack = new THREE.Mesh(new THREE.BoxGeometry(24, 0.11, 0.04), trimMat);
    trimBack.position.set(4.2, 0.055, -2.81);
    this.scene.add(trimBack);
    const trimRearL = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.11, 0.04), trimMat);
    trimRearL.position.set(-6.5, 0.055, 4.77);
    this.scene.add(trimRearL);
    const trimRearR = new THREE.Mesh(new THREE.BoxGeometry(19.3, 0.11, 0.04), trimMat);
    trimRearR.position.set(6.5, 0.055, 4.77);
    this.scene.add(trimRearR);
    const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 7.8), trimMat);
    trimLeft.position.set(-7.69, 0.055, 0.98);
    this.scene.add(trimLeft);
    const trimRight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 7.8), trimMat);
    trimRight.position.set(16.09, 0.055, 0.98);
    this.scene.add(trimRight);

    // Anti-Fatigue Rubber Lab Floor Mats at Stations A & B
    const matRubber = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
    [
      { x: -4.05, z: -0.65, w: 2.8, d: 0.72 },
      { x: 0.55, z: 0.28, w: 3.8, d: 0.78 }
    ].forEach((m) => {
      const rubber = new THREE.Mesh(new THREE.BoxGeometry(m.w, 0.012, m.d), matRubber);
      rubber.position.set(m.x, 0.006, m.z);
      rubber.receiveShadow = true;
      this.scene.add(rubber);
      const border = new THREE.Mesh(new THREE.BoxGeometry(m.w + 0.03, 0.008, m.d + 0.03), matTrim);
      border.position.set(m.x, 0.004, m.z);
      this.scene.add(border);
    });
  }

  _buildLabFurnitureAndSafety() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.32 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
    const cabinetMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });

    // 1. Glass-Door Reagent Storage Cabinet cleanly beside Station A (x = -6.05, z = -2.35)
    const cabGroup = new THREE.Group();
    cabGroup.position.set(-6.05, 0, -2.35);
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.56), cabinetMat);
    cabBody.position.y = 1.025;
    cabBody.castShadow = true;
    cabGroup.add(cabBody);

    const cabInterior = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.25, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    cabInterior.position.set(0, 1.35, 0.07);
    cabGroup.add(cabInterior);

    // Shelves & Spare Reagent Bottles inside cabinet
    [0.92, 1.32, 1.68].forEach((sy) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.42), chromeMat);
      shelf.position.set(0, sy, 0.07);
      cabGroup.add(shelf);
      for (let bx = -0.34; bx <= 0.34; bx += 0.22) {
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.16, 14),
          new THREE.MeshPhysicalMaterial({
            color: bx < 0 ? 0x92400e : 0xe0f2fe,
            transmission: 0.72,
            roughness: 0.1,
            transparent: true
          })
        );
        b.position.set(bx, sy + 0.09, 0.10);
        cabGroup.add(b);
      }
    });

    const cabDoorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 1.28, 0.02),
      new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.25, roughness: 0.05, clearcoat: 1.0, depthWrite: false })
    );
    cabDoorGlass.position.set(0, 1.35, 0.29);
    cabGroup.add(cabDoorGlass);
    this.scene.add(cabGroup);

    // 2. Emergency Green Safety Shower & Eyewash Station (x = -7.05, z = -2.1)
    const showerGroup = new THREE.Group();
    showerGroup.position.set(-7.05, 0, -2.1);
    const greenPipeMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.32, metalness: 0.45 });
    const mainPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.45, 14), greenPipeMat);
    mainPole.position.y = 1.225;
    mainPole.castShadow = true;
    showerGroup.add(mainPole);

    const topArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.55, 12).rotateX(Math.PI / 2), greenPipeMat);
    topArm.position.set(0, 2.38, 0.25);
    showerGroup.add(topArm);

    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.12, 18), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }));
    showerHead.position.set(0, 2.28, 0.48);
    showerGroup.add(showerHead);

    const eyeBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.10, 18), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 }));
    eyeBowl.position.set(0, 1.05, 0.24);
    showerGroup.add(eyeBowl);
    this.scene.add(showerGroup);

    // 3. Wall-Mounted Red CO2 Fire Extinguisher (x = 2.88, z = -2.72)
    const extGroup = new THREE.Group();
    extGroup.position.set(2.88, 1.15, -2.72);
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.54, 18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.35 })
    );
    tank.castShadow = true;
    extGroup.add(tank);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), chromeMat);
    valve.position.y = 0.30;
    extGroup.add(valve);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    horn.position.set(0.08, 0.16, 0.06);
    horn.rotation.z = 0.4;
    extGroup.add(horn);
    this.scene.add(extGroup);

    // 4. Ergonomic Rolling Laboratory Stools
    [-3.1, 1.6].forEach((sx, idx) => {
      const stool = new THREE.Group();
      stool.position.set(sx, 0, idx === 0 ? 0.55 : 0.45);
      const seat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.065, 22),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
      );
      seat.position.y = 0.56;
      seat.castShadow = true;
      stool.add(seat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.45, 14), chromeMat);
      stem.position.y = 0.32;
      stool.add(stem);
      for (let l = 0; l < 5; l++) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.03), steelMat);
        leg.position.set(Math.cos((l / 5) * Math.PI * 2) * 0.12, 0.06, Math.sin((l / 5) * Math.PI * 2) * 0.12);
        leg.rotation.y = -(l / 5) * Math.PI * 2;
        stool.add(leg);
      }
      this.scene.add(stool);
    });

    // 5. Wall-Mounted SNI 7182:2015 Standard Specification Board (cleanly beside Window 1)
    const sniBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 1.26),
      new THREE.MeshBasicMaterial({ map: createSNIPosterTexture() })
    );
    sniBoard.position.set(2.38, 2.02, -2.81);
    this.scene.add(sniBoard);

    // 6. Rear Wall Lab Fixtures (Entrance Doors, Whiteboard, GC-MS PC Desk, Lockers & Waste Drums)
    this._buildRearLabFixtures(steelMat, chromeMat);
  }

  _buildRearLabFixtures(steelMat, chromeMat) {
    // A) Entrance Double Glass Doors at x = -4.2, z = 4.74 (facing -Z into lab)
    const doorGroup = new THREE.Group();
    doorGroup.position.set(-4.2, 0, 4.74);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const doorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      clearcoat: 1.0,
      depthWrite: false
    });
    // Outer doorway frame
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.22), frameMat);
    frameTop.position.y = 2.38;
    doorGroup.add(frameTop);
    [-1.02, 1.02].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.22), frameMat);
      post.position.set(px, 1.2, 0);
      doorGroup.add(post);
    });
    // Double glass leaves swung wide open outward onto hinges so player walks out freely!
    [-1, 1].forEach((side) => {
      const hinge = new THREE.Group();
      hinge.position.set(side * 0.98, 0, 0.08);
      hinge.rotation.y = side * -1.25; // swung open outward toward campus plaza
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.28, 0.04), doorGlassMat);
      leaf.position.set(-side * 0.46, 1.16, 0);
      hinge.add(leaf);
      const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.05), steelMat);
      kickPlate.position.set(-side * 0.46, 0.18, 0);
      hinge.add(kickPlate);
      const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.68, 10).rotateZ(Math.PI / 2), chromeMat);
      pushBar.position.set(-side * 0.46, 1.08, -0.05);
      hinge.add(pushBar);
      doorGroup.add(hinge);
    });
    // Glowing green EXIT sign above entrance
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.24),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture('PINTU KELUAR / EXIT', 'Laboratorium Proses Biodiesel', '#10b981', 'AKSES LAB')
      })
    );
    exitSign.rotation.y = Math.PI;
    exitSign.position.set(0, 2.66, -0.04);
    doorGroup.add(exitSign);
    this.scene.add(doorGroup);

    // B) Lab Whiteboard & Sop Notes on Rear Wall (x = -1.45, z = 4.76)
    const wbCanvas = document.createElement('canvas');
    wbCanvas.width = 512;
    wbCanvas.height = 288;
    const wctx = wbCanvas.getContext('2d');
    wctx.fillStyle = '#f1f5f9';
    wctx.fillRect(0, 0, 512, 288);
    wctx.strokeStyle = '#334155';
    wctx.lineWidth = 8;
    wctx.strokeRect(4, 4, 504, 280);
    wctx.fillStyle = '#0f172a';
    wctx.font = 'bold 24px "Segoe UI", sans-serif';
    wctx.fillText('CATATAN REAKSI BIODIESEL (B100)', 26, 46);
    wctx.fillStyle = '#0284c7';
    wctx.font = 'bold 19px "Consolas", monospace';
    wctx.fillText('1. Esterifikasi : RCOOH + CH3OH <-> RCOOCH3 + H2O', 26, 98);
    wctx.fillStyle = '#059669';
    wctx.fillText('2. Transesterif : TG + 3 CH3OH <-> 3 FAME + Gliserol', 26, 138);
    wctx.fillStyle = '#334155';
    wctx.font = '18px "Segoe UI", sans-serif';
    wctx.fillText('• Suhu optimal: 60°C (Refluks aktif < 64.7°C)', 26, 188);
    wctx.fillText('• Target FFA < 2.0% sebelum katalis NaOH', 26, 222);
    wctx.fillText('• Pencucian Akuades hangat hingga pH = 7.0', 26, 256);
    const wbTex = new THREE.CanvasTexture(wbCanvas);
    wbTex.colorSpace = THREE.SRGBColorSpace;
    const whiteboard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.06),
      new THREE.MeshBasicMaterial({ map: wbTex })
    );
    whiteboard.rotation.y = Math.PI;
    whiteboard.position.set(-1.45, 1.72, 4.76);
    this.scene.add(whiteboard);

    // C) Analytical GC-MS & Data Workstation Desk (x = 0.85, z = 4.25)
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0.85, 0, 4.25);
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.05, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28 })
    );
    deskTop.position.y = 0.76;
    deskTop.castShadow = true;
    deskGroup.add(deskTop);
    [-0.95, 0.95].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.75), steelMat);
      leg.position.set(lx, 0.375, 0);
      deskGroup.add(leg);
    });

    // Dual Monitor showing GC-MS FAME Chromatogram
    const monCanvas = document.createElement('canvas');
    monCanvas.width = 512;
    monCanvas.height = 256;
    const mctx = monCanvas.getContext('2d');
    mctx.fillStyle = '#090d16';
    mctx.fillRect(0, 0, 512, 256);
    mctx.fillStyle = '#38bdf8';
    mctx.font = 'bold 20px "Consolas", monospace';
    mctx.fillText('GC-MS FAME CHROMATOGRAM · B100 = 98.4%', 20, 34);
    mctx.strokeStyle = '#10b981';
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(20, 210);
    [60, 120, 180, 240, 310, 380, 450].forEach((px, idx) => {
      const peakH = idx === 2 ? 150 : idx === 4 ? 120 : 25 + (idx % 2) * 35;
      mctx.lineTo(px - 10, 210);
      mctx.lineTo(px, 210 - peakH);
      mctx.lineTo(px + 10, 210);
    });
    mctx.lineTo(492, 210);
    mctx.stroke();
    const monTex = new THREE.CanvasTexture(monCanvas);
    monTex.colorSpace = THREE.SRGBColorSpace;

    const monitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.46, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
    );
    monitor.position.set(-0.35, 1.08, 0.22);
    deskGroup.add(monitor);
    const monScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.42),
      new THREE.MeshBasicMaterial({ map: monTex })
    );
    monScreen.rotation.y = Math.PI;
    monScreen.position.set(-0.35, 1.08, 0.203);
    deskGroup.add(monScreen);

    // Benchtop GC-MS Instrument Module on right side of desk
    const gcms = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.44, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.25 })
    );
    gcms.position.set(0.55, 1.005, 0.05);
    gcms.castShadow = true;
    deskGroup.add(gcms);
    const gcmsBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.63, 0.08, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
    );
    gcmsBand.position.set(0.55, 1.15, -0.21);
    deskGroup.add(gcmsBand);

    // Ergonomic Desk Chair in front of GC-MS workstation
    const chairSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.06, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    chairSeat.position.set(-0.35, 0.48, -0.58);
    deskGroup.add(chairSeat);
    const chairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.46, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    chairBack.position.set(-0.35, 0.76, -0.79);
    deskGroup.add(chairBack);
    const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 12), chromeMat);
    chairStem.position.set(-0.35, 0.24, -0.58);
    deskGroup.add(chairStem);
    this.scene.add(deskGroup);

    // D) Detailed Storage Lockers, Double-Door Flammable Cabinet & Waste Drums
    for (let i = 0; i < 3; i++) {
      const lx = 4.55 + i * 0.58;
      const locker = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 2.05, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.25 })
      );
      locker.position.set(lx, 1.025, 4.45);
      locker.castShadow = true;
      this.scene.add(locker);
      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.47, 1.90, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.3 })
      );
      doorPanel.position.set(lx, 1.025, 4.185);
      this.scene.add(doorPanel);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.03), chromeMat);
      handle.position.set(lx + 0.16, 1.05, 4.165);
      this.scene.add(handle);
      [1.76, 1.71, 1.66].forEach((vy) => {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.01), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        louver.position.set(lx, vy, 4.172);
        this.scene.add(louver);
      });
    }

    // Yellow Double-Door Flammable Safety Cabinet
    const flamCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.58, 0.54),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.25 })
    );
    flamCab.position.set(6.75, 0.79, 4.44);
    flamCab.castShadow = true;
    this.scene.add(flamCab);
    [-0.26, 0.26].forEach((dx) => {
      const fDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.49, 1.42, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.2 })
      );
      fDoor.position.set(6.75 + dx, 0.79, 4.165);
      this.scene.add(fDoor);
      const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), chromeMat);
      fHandle.position.set(6.75 + (dx < 0 ? -0.05 : 0.05), 0.79, 4.145);
      this.scene.add(fHandle);
    });
    const flamSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.34),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture('FLAMMABLE STORAGE', 'Metanol & Pelarut Organik', '#ef4444', 'AWAS API')
      })
    );
    flamSign.rotation.y = Math.PI;
    flamSign.position.set(6.75, 1.24, 4.148);
    this.scene.add(flamSign);

    // Chemical Waste Drums with ribs (Glycerol & Spent Methanol)
    [
      { x: 7.85, color: 0x0284c7 },
      { x: 8.55, color: 0xd97706 }
    ].forEach((dr) => {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.88, 20),
        new THREE.MeshStandardMaterial({ color: dr.color, roughness: 0.38, metalness: 0.4 })
      );
      drum.position.set(dr.x, 0.44, 4.38);
      drum.castShadow = true;
      this.scene.add(drum);
      [0.24, 0.64, 0.87].forEach((ry) => {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.012, 8, 22).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        rib.position.set(dr.x, ry, 4.38);
        this.scene.add(rib);
      });
    });

    // Multi-Drawer Red Mechanic Tool Chest with Chrome Pulls & Casters in Dyno Bay
    const toolChest = new THREE.Group();
    toolChest.position.set(9.45, 0, 2.45);
    const chestBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.90, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.30, metalness: 0.45 })
    );
    chestBody.position.y = 0.53;
    chestBody.castShadow = true;
    toolChest.add(chestBody);
    for (let d = 0; d < 5; d++) {
      const dy = 0.20 + d * 0.16;
      const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 }));
      drawer.position.set(0, dy, -0.265);
      toolChest.add(drawer);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.018, 0.025), chromeMat);
      pull.position.set(0, dy + 0.03, -0.28);
      toolChest.add(pull);
    }
    [[-0.35, -0.18], [0.35, -0.18], [-0.35, 0.18], [0.35, 0.18]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      wheel.position.set(wx, 0.04, wz);
      toolChest.add(wheel);
    });
    this.scene.add(toolChest);

    // ROOM 4 (Station D): Analytical & Quality Control Lab (x = 10.6..16.1)
    this._buildStationD_QCRoom(steelMat, chromeMat);
  }

  _buildStationD_QCRoom(steelMat, chromeMat) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      clearcoat: 1.0,
      depthWrite: false
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });

    const wallBackHalf = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.55, 3.35), glassMat);
    wallBackHalf.position.set(10.6, 1.275, -1.12);
    this.scene.add(wallBackHalf);

    const wallFrontHalf = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.55, 2.15), glassMat);
    wallFrontHalf.position.set(10.6, 1.275, 3.72);
    this.scene.add(wallFrontHalf);

    [-2.78, -1.1, 0.55, 2.65, 4.74].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.58, 14), postMat);
      post.position.set(10.6, 1.29, pz);
      this.scene.add(post);
    });

    const qcBench = new THREE.Group();
    qcBench.position.set(13.4, 0, -1.65);
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.86, 1.1), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 }));
    body.position.y = 0.43;
    body.castShadow = true;
    qcBench.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.05, 1.18), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));
    top.position.y = 0.885;
    top.receiveShadow = true;
    qcBench.add(top);
    const led = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.018, 0.018), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
    led.position.set(0, 0.85, 0.56);
    qcBench.add(led);

    // 1. Kinematic Viscometer Bath (40°C)
    const viscGroup = new THREE.Group();
    viscGroup.position.set(-1.45, 0.91, 0.05);
    const bathBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 }));
    bathBase.position.y = 0.04;
    viscGroup.add(bathBase);
    const bathGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.28, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1.0 })
    );
    bathGlass.position.y = 0.22;
    viscGroup.add(bathGlass);
    const bathTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24), chromeMat);
    bathTop.position.y = 0.37;
    viscGroup.add(bathTop);
    const heaterHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.10), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
    heaterHead.position.set(0, 0.45, -0.06);
    viscGroup.add(heaterHead);
    this._registerInteractable(viscGroup, { kind: 'qcInstrument', id: 'viscometer', label: 'Viskometer Kinematik 40°C (Klik untuk Uji Viskositas)' });
    qcBench.add(viscGroup);

    // 2. Pensky-Martens Flash Point Tester
    const flashGroup = new THREE.Group();
    flashGroup.position.set(-0.45, 0.91, 0.05);
    const fpBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.30), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }));
    fpBox.position.y = 0.09;
    flashGroup.add(fpBox);
    const brassCup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 }));
    brassCup.position.set(0, 0.21, 0.02);
    flashGroup.add(brassCup);
    const motorArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 12), chromeMat);
    motorArm.position.set(0.08, 0.26, -0.04);
    flashGroup.add(motorArm);
    this._registerInteractable(flashGroup, { kind: 'qcInstrument', id: 'flashpoint', label: 'Pensky-Martens Flash Point Tester (Klik untuk Uji Titik Nyala)' });
    qcBench.add(flashGroup);

    // 3. Oxygen Bomb Calorimeter
    const calGroup = new THREE.Group();
    calGroup.position.set(0.55, 0.91, 0.05);
    const calBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.38), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.25 }));
    calBody.position.y = 0.14;
    calGroup.add(calBody);
    const bombWell = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 20), steelMat);
    bombWell.position.set(-0.06, 0.32, 0);
    calGroup.add(bombWell);
    const calScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
    calScreen.position.set(0.11, 0.21, 0.192);
    calGroup.add(calScreen);
    this._registerInteractable(calGroup, { kind: 'qcInstrument', id: 'calorimeter', label: 'Bomb Calorimeter (Klik untuk Uji Nilai Kalor MJ/kg)' });
    qcBench.add(calGroup);

    // 4. GC-MS FAME Purity Analyzer
    const gcGroup = new THREE.Group();
    gcGroup.position.set(1.55, 0.91, 0.02);
    const gcChassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.48), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 }));
    gcChassis.position.y = 0.21;
    gcGroup.add(gcChassis);
    const gcAccent = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.06, 0.49), new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.3 }));
    gcAccent.position.y = 0.37;
    gcGroup.add(gcAccent);
    this._registerInteractable(gcGroup, { kind: 'qcInstrument', id: 'gcms', label: 'GC-MS FAME Purity Analyzer (Klik untuk Scan Kadar Ester %)' });
    qcBench.add(gcGroup);

    this.scene.add(qcBench);

    const signD = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture(
          'STASIUN D · RUANG ANALISIS QC',
          'Uji Viskositas, Flash Point, Kalor & GC-MS\nVerifikasi Standar Nasional SNI 7182:2015',
          '#a855f7',
          'QUALITY CONTROL LAB'
        )
      })
    );
    signD.position.set(13.4, 2.42, -2.81);
    this.scene.add(signD);
  }

  _buildStationA_PPE() {
    const stationGroup = new THREE.Group();
    stationGroup.position.set(-4.45, 0, -1.65);
    this.scene.add(stationGroup);

    const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.15 });
    const topMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.24, metalness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 });

    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.86, 0.74), cabinetMat);
    cabinet.position.set(0.45, 0.43, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    stationGroup.add(cabinet);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.05, 0.80), topMat);
    counterTop.position.set(0.45, 0.885, 0);
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;
    stationGroup.add(counterTop);

    const accentGlow = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 0.025, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    accentGlow.position.set(0.45, 0.85, 0.40);
    stationGroup.add(accentGlow);

    // Smart Inspection Mirror
    const mirrorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.56, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.7 })
    );
    mirrorFrame.position.set(-0.78, 1.72, -0.32);
    mirrorFrame.castShadow = true;
    stationGroup.add(mirrorFrame);

    const mirrorRim = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.52, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    mirrorRim.position.set(-0.78, 1.72, -0.295);
    stationGroup.add(mirrorRim);

    this.mirrorObj = createMirrorInspectionTexture();
    const mirrorSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.44),
      new THREE.MeshBasicMaterial({ map: this.mirrorObj.texture })
    );
    mirrorSurface.position.set(-0.78, 1.72, -0.282);
    stationGroup.add(mirrorSurface);

    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
      depthWrite: false
    });

    // 1) Jas Lab Putih on Chrome Valet Stand
    const coatGroup = new THREE.Group();
    coatGroup.position.set(0.05, 0.91, 0.02);
    const valetPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.96, 12), chromeMat);
    valetPole.position.y = 0.48;
    coatGroup.add(valetPole);
    const hangerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 10).rotateZ(Math.PI / 2), chromeMat);
    hangerBar.position.y = 0.94;
    coatGroup.add(hangerBar);
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const coatTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.66, 20), coatMat);
    coatTorso.scale.set(1.25, 1, 0.52);
    coatTorso.position.y = 0.58;
    coatTorso.castShadow = true;
    coatGroup.add(coatTorso);
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.025), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
    lapelL.position.set(-0.045, 0.78, 0.092);
    lapelL.rotation.z = 0.22;
    coatGroup.add(lapelL);
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.045;
    lapelR.rotation.z = -0.22;
    coatGroup.add(lapelR);
    [-1, 1].forEach((s) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.46, 14), coatMat);
      sleeve.position.set(s * 0.23, 0.68, 0);
      sleeve.rotation.z = s * 0.16;
      sleeve.castShadow = true;
      coatGroup.add(sleeve);
    });
    this._registerInteractable(coatGroup, { kind: 'ppe', id: 'labCoat', label: 'Jas Lab Putih' });
    this.ppeModels.labCoat = coatGroup;
    stationGroup.add(coatGroup);

    // 2) Kacamata Safety Transparan
    const gogglesGroup = new THREE.Group();
    gogglesGroup.position.set(0.62, 0.91, 0.06);
    const gPed = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 20), pedestalMat);
    gPed.position.y = 0.025;
    gogglesGroup.add(gPed);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transmission: 0.88,
      roughness: 0.04,
      ior: 1.52,
      thickness: 0.02
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.2 });
    const gBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.065, 20, 1, true, -0.9, 1.8), lensMat);
    gBridge.rotation.y = Math.PI;
    gBridge.position.set(0, 0.11, 0.02);
    gogglesGroup.add(gBridge);
    const gRimTop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.008, 8, 20, 1.8), frameMat);
    gRimTop.rotation.set(Math.PI / 2, 0, Math.PI + 0.67);
    gRimTop.position.set(0, 0.145, 0.02);
    gogglesGroup.add(gRimTop);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.009, 8, 22, 3.8), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
    strap.rotation.set(Math.PI / 2, 0, -0.35);
    strap.position.set(0, 0.11, 0.02);
    gogglesGroup.add(strap);
    this._registerInteractable(gogglesGroup, { kind: 'ppe', id: 'goggles', label: 'Kacamata Safety Transparan' });
    this.ppeModels.goggles = gogglesGroup;
    stationGroup.add(gogglesGroup);

    // 3) Masker Respirator Kimia
    const respGroup = new THREE.Group();
    respGroup.position.set(1.04, 0.91, 0.06);
    respGroup.add(gPed.clone());
    const maskBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
    const cartMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const noseCup = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), maskBodyMat);
    noseCup.rotation.x = Math.PI / 2;
    noseCup.scale.set(0.85, 1.1, 0.9);
    noseCup.position.set(0, 0.12, 0.02);
    respGroup.add(noseCup);
    [-1, 1].forEach((s) => {
      const cart = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.034, 16), cartMat);
      cart.rotation.set(Math.PI / 2, 0, s * 0.42);
      cart.position.set(s * 0.056, 0.11, 0.048);
      respGroup.add(cart);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.009, 16), bandMat);
      stripe.rotation.copy(cart.rotation);
      stripe.position.copy(cart.position);
      respGroup.add(stripe);
    });
    this._registerInteractable(respGroup, { kind: 'ppe', id: 'respirator', label: 'Masker Respirator Kimia' });
    this.ppeModels.respirator = respGroup;
    stationGroup.add(respGroup);

    // 4) Sarung Tangan Nitril Biru
    const glovesGroup = new THREE.Group();
    glovesGroup.position.set(1.46, 0.91, 0.06);
    glovesGroup.add(gPed.clone());
    const nitrileMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.32, clearcoat: 0.4 });
    [-0.048, 0.048].forEach((gx) => {
      const gHand = new THREE.Group();
      gHand.position.set(gx, 0.14, 0.01);
      gHand.rotation.x = -0.25;
      const gPalm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), nitrileMat);
      gPalm.scale.set(0.9, 1.15, 0.42);
      gHand.add(gPalm);
      for (let f = -1.5; f <= 1.5; f += 1) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.032, 4, 8), nitrileMat);
        finger.position.set(f * 0.016, 0.042, 0);
        gHand.add(finger);
      }
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.055, 14), nitrileMat);
      cuff.position.y = -0.055;
      gHand.add(cuff);
      glovesGroup.add(gHand);
    });
    this._registerInteractable(glovesGroup, { kind: 'ppe', id: 'gloves', label: 'Sarung Tangan Nitril Biru' });
    this.ppeModels.gloves = glovesGroup;
    stationGroup.add(glovesGroup);

    // 5) Pelindung Telinga (Earmuffs)
    const earGroup = new THREE.Group();
    earGroup.position.set(1.88, 0.91, 0.06);
    earGroup.add(gPed.clone());
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.15 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const arcBand = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.009, 10, 24, Math.PI), chromeMat);
    arcBand.position.set(0, 0.14, 0);
    earGroup.add(arcBand);
    [-1, 1].forEach((s) => {
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), cupMat);
      cup.scale.set(0.58, 1.12, 0.92);
      cup.position.set(s * 0.085, 0.13, 0);
      earGroup.add(cup);
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 16), padMat);
      pad.rotation.y = Math.PI / 2;
      pad.position.set(s * 0.072, 0.13, 0);
      earGroup.add(pad);
    });
    this._registerInteractable(earGroup, { kind: 'ppe', id: 'earmuffs', label: 'Pelindung Telinga (Earmuff)' });
    this.ppeModels.earmuffs = earGroup;
    stationGroup.add(earGroup);

    // Signage above Station A
    const signA = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture(
          'STASIUN A · LOKET APD',
          'Wajib kenakan 5 APD lengkap\nsebelum memasuki Meja Reaksi.',
          '#38bdf8',
          'KESELAMATAN K3'
        )
      })
    );
    signA.position.set(0.65, 2.38, -1.16);
    stationGroup.add(signA);
  }

  _buildStationB_Bench() {
    // Rich Laboratory Workbench (Dark Slate Cabinets + Phenolic Resin Top + Back Riser Shelf + Lab Sink)
    const benchBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.12 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 });
    const phenolicTopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.24, metalness: 0.2 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 });

    const benchBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.86, 1.24), benchBodyMat);
    benchBase.position.set(0.55, 0.43, -0.78);
    benchBase.castShadow = true;
    benchBase.receiveShadow = true;
    this.scene.add(benchBase);

    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.05, 1.32), phenolicTopMat);
    benchTop.position.set(0.55, 0.885, -0.78);
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    this.scene.add(benchTop);

    // Rear backsplash lip & under-lip LED accent
    const backsplash = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.14, 0.05), phenolicTopMat);
    backsplash.position.set(0.55, 0.97, -1.41);
    this.scene.add(backsplash);

    const benchLed = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.018, 0.018),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    benchLed.position.set(0.55, 0.85, -0.13);
    this.scene.add(benchLed);

    // Cabinet doors & brushed steel handles
    for (let dx = -1.2; dx <= 2.3; dx += 0.7) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.02), doorMat);
      door.position.set(dx, 0.42, -0.155);
      this.scene.add(door);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.03), steelMat);
      handle.position.set(dx, 0.60, -0.135);
      this.scene.add(handle);
    }

    // Stainless Lab Sink & Gooseneck Faucet on far left of bench (x = -1.35, z = -1.12)
    const sinkBasin = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.03, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 })
    );
    sinkBasin.position.set(-1.35, 0.912, -1.12);
    this.scene.add(sinkBasin);
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.24, 12), steelMat);
    faucetStem.position.set(-1.35, 1.03, -1.28);
    this.scene.add(faucetStem);
    const faucetArc = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.01, 8, 16, Math.PI), steelMat);
    faucetArc.rotation.y = Math.PI / 2;
    faucetArc.position.set(-1.35, 1.15, -1.22);
    this.scene.add(faucetArc);

    // Overhead Stainless Reagent Riser Shelf behind Reagent Rack
    [-1.12, -0.42].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 12), steelMat);
      post.position.set(px, 1.19, -1.28);
      this.scene.add(post);
    });
    const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.022, 0.22), steelMat);
    upperShelf.position.set(-0.77, 1.46, -1.24);
    this.scene.add(upperShelf);

    // Decorative Erlenmeyer flasks & wash bottle on upper riser shelf
    [-0.95, -0.60].forEach((fx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.048, 0.12, 18, 1, true),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transmission: 0.88, roughness: 0.05, transparent: true })
      );
      cone.position.set(fx, 1.53, -1.24);
      this.scene.add(cone);
    });

    // Fume Hood (Lemari Asam) cleanly to the left of Station B workbench (x = -2.28, z = -2.28)
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(-2.28, 0, -2.28);
    const hoodBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.38, 0.90), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42 }));
    hoodBody.position.y = 1.19;
    hoodBody.castShadow = true;
    hoodGroup.add(hoodBody);
    const hoodInterior = new THREE.Mesh(new THREE.BoxGeometry(1.00, 1.05, 0.72), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
    hoodInterior.position.set(0, 1.48, 0.11);
    hoodGroup.add(hoodInterior);
    const hoodSash = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.65, 0.02),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.24, roughness: 0.06, clearcoat: 1.0, depthWrite: false })
    );
    hoodSash.position.set(0, 1.62, 0.46);
    hoodGroup.add(hoodSash);
    const hoodLight = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.1), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    hoodLight.position.set(0, 1.98, 0.1);
    hoodGroup.add(hoodLight);
    // Exhaust collar connecting Fume Hood up into overhead HVAC spiral duct
    const hoodDuct = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 1.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.32 })
    );
    hoodDuct.position.set(0, 2.90, -0.05);
    hoodGroup.add(hoodDuct);
    this.scene.add(hoodGroup);

    // Signage above Station B (centered cleanly beneath Window 1)
    const signB = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.56),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture(
          'STASIUN B · REAKTOR B100',
          'Esterifikasi H₂SO₄ (60°C) · Transesterifikasi & QC',
          '#10b981',
          'PROSES KIMIA'
        )
      })
    );
    signB.position.set(0.35, 1.32, -2.81);
    this.scene.add(signB);
  }

  _buildPartitionAndSignage() {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      clearcoat: 1.0,
      depthWrite: false
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.25 });

    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.55, 3.35), glassMat);
    glassWall.position.set(3.25, 1.275, -1.12);
    this.scene.add(glassWall);

    [-2.78, -1.1, 0.55].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.58, 14), postMat);
      post.position.set(3.25, 1.29, pz);
      post.castShadow = true;
      this.scene.add(post);
    });

    [2.7, 4.1].forEach((rz) => {
      const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.05, 12), yellowMat);
      rPost.position.set(3.25, 0.525, rz);
      rPost.castShadow = true;
      this.scene.add(rPost);
    });
    [0.52, 0.98].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.45, 12).rotateX(Math.PI / 2), yellowMat);
      rail.position.set(3.25, ry, 3.4);
      this.scene.add(rail);
    });

    const hazardTex = createHazardStripeTexture();
    const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45 });
    const tapeFront = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.14), hazardMat);
    tapeFront.rotation.x = -Math.PI / 2;
    tapeFront.position.set(6.4, 0.005, 0.85);
    this.scene.add(tapeFront);
    const tapeLeft = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.14), hazardMat);
    tapeLeft.rotation.x = -Math.PI / 2;
    tapeLeft.rotation.z = Math.PI / 2;
    tapeLeft.position.set(3.67, 0.005, -0.75);
    this.scene.add(tapeLeft);
    const tapeRight = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.14), hazardMat);
    tapeRight.rotation.x = -Math.PI / 2;
    tapeRight.rotation.z = Math.PI / 2;
    tapeRight.position.set(9.13, 0.005, -0.75);
    this.scene.add(tapeRight);

    const signC = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.84),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture(
          'STASIUN C · ENGINE DYNO BAY',
          'Wajib Earmuff · Uji B100 vs Solar B0\nPantau RPM, Torsi, Daya & Emisi',
          '#f59e0b',
          'UJI PERFORMA DIESEL'
        )
      })
    );
    signC.position.set(8.9, 2.38, -2.81);
    this.scene.add(signC);
  }

  _buildWaypoints() {
    const specs = [
      { id: 'A', label: 'Stasiun A: Loket APD', pos: new THREE.Vector3(-4.05, 0.025, 1.55), color: 0x38bdf8 },
      { id: 'B', label: 'Stasiun B: Meja Reaksi', pos: new THREE.Vector3(0.45, 0.025, 1.42), color: 0x10b981 },
      { id: 'C', label: 'Stasiun C: Dyno Bay', pos: new THREE.Vector3(6.0, 0.025, 1.75), color: 0xf59e0b },
      { id: 'D', label: 'Stasiun D: Ruang Analisis QC', pos: new THREE.Vector3(12.8, 0.025, 1.55), color: 0xa855f7 },
      { id: 'E', label: 'Area Luar: Halaman Kampus & Tangki B100', pos: new THREE.Vector3(-4.2, 0.035, 7.6), color: 0x22d3ee }
    ];

    specs.forEach((wp) => {
      const group = new THREE.Group();
      group.position.copy(wp.pos);

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.36, 0.44, 36).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: wp.color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      group.add(outerRing);

      const innerDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.34, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: wp.color, transparent: true, opacity: 0.18 })
      );
      group.add(innerDisc);

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.08, 24),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      group.add(hitMesh);

      this._registerInteractable(group, { kind: 'waypoint', station: wp.id, label: wp.label });
      this.waypoints.push({ ...wp, group, outerRing, innerDisc });
      this.scene.add(group);
    });
  }

  _buildTargetBeacon() {
    const ringGeo = new THREE.TorusGeometry(0.16, 0.012, 12, 36);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.92 });
    this.targetRing = new THREE.Mesh(ringGeo, ringMat);
    this.targetRing.rotation.x = Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    const arrowGeo = new THREE.ConeGeometry(0.055, 0.11, 16);
    arrowGeo.rotateX(Math.PI);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
    this.targetArrow = new THREE.Mesh(arrowGeo, arrowMat);
    this.targetArrow.visible = false;
    this.scene.add(this.targetArrow);
  }

  _buildMolecularHologram() {
    // Interactive 3D Ball-and-Stick Molecule Hologram floating above reactor
    this.moleculeGroup = new THREE.Group();
    this.moleculeGroup.position.set(0.25, 2.08, -0.72);
    this.moleculeGroup.visible = false;
    this.scene.add(this.moleculeGroup);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.004, 8, 32).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
    );
    halo.position.y = -0.12;
    this.moleculeGroup.add(halo);

    this.atomMeshes = [];
    this.bondMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 });
    const cMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.2 });
    const oMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.55, roughness: 0.2 });
    const hMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x94a3b8, emissiveIntensity: 0.35, roughness: 0.2 });

    // Methyl Ester (R-COO-CH3) zig-zag chain + ester group
    const chainGroup = new THREE.Group();
    this.moleculeGroup.add(chainGroup);
    this.molChain = chainGroup;

    const pts = [];
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Vector3(-0.18 + i * 0.045, (i % 2 === 0 ? 0.018 : -0.018), 0);
      pts.push(p);
      const atom = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), i === 5 || i === 6 ? oMat : cMat);
      atom.position.copy(p);
      chainGroup.add(atom);
      this.atomMeshes.push(atom);

      if (i > 0) {
        const prev = pts[i - 1];
        const mid = prev.clone().add(p).multiplyScalar(0.5);
        const len = prev.distanceTo(p);
        const bond = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, len, 8), this.bondMat);
        bond.position.copy(mid);
        bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().sub(prev).normalize());
        chainGroup.add(bond);
      }
    }
    // Carbonyl =O sticking up at i=5
    const oTop = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), oMat);
    oTop.position.set(pts[5].x, pts[5].y + 0.055, 0);
    chainGroup.add(oTop);
    const oBond = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.055, 8), this.bondMat);
    oBond.position.set(pts[5].x, pts[5].y + 0.027, 0);
    chainGroup.add(oBond);

    // Hydrogen accent spheres
    [0, 2, 4, 7].forEach((idx) => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), hMat);
      h.position.set(pts[idx].x, pts[idx].y + (idx % 2 === 0 ? 0.036 : -0.036), 0.02);
      chainGroup.add(h);
    });
  }

  setMoleculeVisible(vis) {
    this.showMolecule = vis;
    if (this.moleculeGroup) this.moleculeGroup.visible = vis;
  }

  setTargetBeacon(worldPos, radius = 0.15) {
    if (!worldPos) {
      this.activeTargetPos = null;
      this.targetRing.visible = false;
      this.targetArrow.visible = false;
      return;
    }
    this.activeTargetPos = worldPos.clone();
    this.targetRing.visible = true;
    this.targetArrow.visible = true;
    this.targetRing.scale.setScalar(radius / 0.16);
  }

  updateMirror(state) {
    if (this.mirrorObj) {
      updateMirrorInspectionCanvas(this.mirrorObj, state);
    }
  }

  update(dt, activeStation, state = null) {
    this.time += dt;

    this.waypoints.forEach((wp) => {
      const isActive = wp.id === activeStation;
      const pulse = 1 + Math.sin(this.time * 3.2) * 0.08;
      wp.outerRing.scale.setScalar(isActive ? 1.05 : pulse);
      wp.innerDisc.material.opacity = isActive ? 0.08 : 0.22 + Math.sin(this.time * 3.2) * 0.08;
    });

    if (this.activeTargetPos) {
      this.targetRing.position.copy(this.activeTargetPos);
      const s = 1 + Math.sin(this.time * 5.2) * 0.16;
      this.targetRing.scale.x = s;
      this.targetRing.scale.y = s;
      this.targetRing.material.opacity = 0.55 + Math.sin(this.time * 5.2) * 0.35;

      this.targetArrow.position.set(
        this.activeTargetPos.x,
        this.activeTargetPos.y + 0.28 + Math.sin(this.time * 4.5) * 0.045,
        this.activeTargetPos.z
      );
      this.targetArrow.rotation.y = this.time * 2.4;
    }

    if (this.showMolecule && this.moleculeGroup) {
      this.molChain.rotation.y += dt * 1.1;
      this.molChain.position.y = Math.sin(this.time * 2.2) * 0.022;
      if (state && state.flask.fameConversion > 50) {
        this.bondMat.color.setHex(0xfbbf24);
      } else {
        this.bondMat.color.setHex(0x7dd3fc);
      }
    }
  }
}
