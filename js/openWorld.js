import * as THREE from 'three';
import { createSignageTexture } from './textures.js';

/**
 * 3D Open-World University & Industrial Biodiesel Campus Surrounding the Lab
 * - Real 3D outdoor trees, roads, crosswalks, sidewalks, and buildings visible through lab windows
 * - Walkable exterior courtyard, B100 Biodiesel Tanker Truck, Pilot Plant Storage Silos
 * - Animated ambient traffic vehicles cruising smoothly along the boulevard
 */
function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b3440';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Dashed yellow center line
  ctx.fillStyle = '#eab308';
  for (let x = 16; x < 512; x += 96) {
    ctx.fillRect(x, 250, 52, 12);
  }
  // Crisp white edge lines
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 18, 512, 8);
  ctx.fillRect(0, 486, 512, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class OpenWorldCampus {
  constructor(scene) {
    this.scene = scene;
    this.trafficCars = [];
    this.interactables = [];
    this.time = 0;

    this._buildSkyAndTerrain();
    this._buildLabExteriorShell();
    this._buildRoadAndCrosswalk();
    this._buildCampusBuildings();
    this._buildPilotPlantSilos();
    this._buildBiodieselTanker();
    this._buildTreesAndStreetProps();
    this._buildTraffic();
  }

  _buildSkyAndTerrain() {
    // Smooth gradient Sky Dome
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const grad = sctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.45, '#38bdf8');
    grad.addColorStop(0.75, '#bae6fd');
    grad.addColorStop(1, '#e2e8f0');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(85, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    // Manicured Campus Lawn Ground surrounding the Lab
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 120), lawnMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(4, -0.02, 4);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Concrete Entrance Plaza & Sidewalk outside Lab Front (z = 4.9..11.2)
    const plazaMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(27, 0.04, 6.2), plazaMat);
    plaza.position.set(4.2, 0.0, 8.0);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Walkway path right out of double doors
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    const path = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.045, 6.4), walkMat);
    path.position.set(-4.2, 0.005, 8.0);
    path.receiveShadow = true;
    this.scene.add(path);
  }

  _buildLabExteriorShell() {
    // Exterior Roof Slab & Overhang Canopy over Lab Entrance so building looks real from outside!
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.22, 8.2), roofMat);
    roof.position.set(4.2, 3.94, 0.98);
    roof.castShadow = true;
    this.scene.add(roof);

    // Modern Entrance Canopy & Rooftop Building Sign
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 })
    );
    canopy.position.set(-4.2, 2.82, 5.55);
    canopy.castShadow = true;
    this.scene.add(canopy);

    const extSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture(
          'LABORATORIUM PROSES BIODIESEL B100',
          'Esterifikasi · Engine Dyno · Analisis SNI 7182',
          '#38bdf8',
          'FAKULTAS TEKNIK KIMIA'
        )
      })
    );
    extSign.position.set(-4.2, 3.55, 5.02);
    this.scene.add(extSign);
  }

  _buildRoadAndCrosswalk() {
    const roadTex = createAsphaltTexture();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 7.2),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(4.0, 0.012, 14.8);
    road.receiveShadow = true;
    this.scene.add(road);

    // Zebra Crosswalk outside lab entrance
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let z = 11.7; z <= 17.8; z += 0.9) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(-4.2, 0.018, z);
      this.scene.add(stripe);
    }

    // Opposite sidewalk (z = 18.4..21.2)
    const oppWalk = new THREE.Mesh(
      new THREE.BoxGeometry(110, 0.06, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
    );
    oppWalk.position.set(4.0, 0.01, 19.8);
    this.scene.add(oppWalk);
  }

  _buildCampusBuildings() {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
    const glassWallMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.18,
      metalness: 0.65
    });

    // Engineering Faculty Building across the boulevard
    const engBuilding = new THREE.Group();
    engBuilding.position.set(2.0, 0, 27.5);
    const body = new THREE.Mesh(new THREE.BoxGeometry(28, 10.5, 9.5), concreteMat);
    body.position.y = 5.25;
    body.castShadow = true;
    engBuilding.add(body);
    [2.4, 5.2, 8.0].forEach((wy) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(26, 1.5, 9.6), glassWallMat);
      band.position.y = wy;
      engBuilding.add(band);
    });
    this.scene.add(engBuilding);

    // Energy Research Library on left flank
    const libBuilding = new THREE.Group();
    libBuilding.position.set(-20.0, 0, 12.0);
    const libBody = new THREE.Mesh(new THREE.BoxGeometry(10, 7.2, 18), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 }));
    libBody.position.y = 3.6;
    libBody.castShadow = true;
    libBuilding.add(libBody);
    [2.2, 4.8].forEach((wy) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(10.1, 1.3, 15.5), glassWallMat);
      band.position.y = wy;
      libBuilding.add(band);
    });
    this.scene.add(libBuilding);

    // Distant Campus Buildings behind the lab windows (-Z direction, visible straight through Station B/C windows!)
    [
      { x: -3.5, z: -14.5, w: 7.5, h: 6.5, d: 6.0, c: 0x475569 },
      { x: 6.8,  z: -16.0, w: 9.0, h: 8.5, d: 6.5, c: 0x334155 },
      { x: 17.5, z: -13.5, w: 6.5, h: 5.5, d: 5.5, c: 0x64748b }
    ].forEach((b) => {
      const bg = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.7 }));
      bg.position.set(b.x, b.h / 2, b.z);
      this.scene.add(bg);
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.1, 1.2, b.d + 0.1), glassWallMat);
      winBand.position.set(b.x, b.h * 0.58, b.z);
      this.scene.add(winBand);
    });
  }

  _buildPilotPlantSilos() {
    // Outdoor Biodiesel Feedstock & Storage Tank Farm (x = 19..26, z = 0..8)
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.12, 9.5),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 })
    );
    pad.position.set(22.0, 0.04, 3.5);
    pad.receiveShadow = true;
    this.scene.add(pad);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
    const tankSpecs = [
      { z: 0.5, color: 0x92400e },
      { z: 3.5, color: 0x0284c7 },
      { z: 6.5, color: 0xf59e0b }
    ];
    tankSpecs.forEach((ts) => {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.4, 24), steelMat);
      silo.position.set(22.0, 2.25, ts.z);
      silo.castShadow = true;
      this.scene.add(silo);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.12, 0.45, 24),
        new THREE.MeshStandardMaterial({ color: ts.color, roughness: 0.35 })
      );
      band.position.set(22.0, 3.2, ts.z);
      this.scene.add(band);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), steelMat);
      dome.position.set(22.0, 4.45, ts.z);
      this.scene.add(dome);
    });
  }

  _buildBiodieselTanker() {
    // Parked B100 Delivery Tanker Truck outside on street curb (x = 3.5, z = 12.6)
    const truck = new THREE.Group();
    truck.position.set(3.5, 0.02, 12.6);

    const cabMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

    // Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 2.1), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    chassis.position.y = 0.62;
    truck.add(chassis);

    // Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.05, 2.1), cabMat);
    cab.position.set(-2.35, 1.75, 0);
    cab.castShadow = true;
    truck.add(cab);
    const windshield = new THREE.Mesh(
      new THREE.PlaneGeometry(1.92, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.6 })
    );
    windshield.rotation.y = -Math.PI / 2;
    windshield.position.set(-3.31, 2.08, 0);
    truck.add(windshield);

    // Stainless Cylindrical Biodiesel Tank
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 4.4, 24).rotateZ(Math.PI / 2),
      chromeMat
    );
    tank.position.set(0.95, 1.85, 0);
    tank.castShadow = true;
    truck.add(tank);

    const b100Label = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.72),
      new THREE.MeshBasicMaterial({
        map: createSignageTexture('B100 BIO-ENERGY TANKER', '100% Biodiesel Ramah Lingkungan', '#10b981', 'SNI 7182')
      })
    );
    b100Label.position.set(0.95, 1.85, 1.03);
    truck.add(b100Label);

    // 6 Wheels
    [-2.4, 0.4, 2.2].forEach((wx) => {
      [-1.05, 1.05].forEach((wz) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 18).rotateX(Math.PI / 2), tireMat);
        wheel.position.set(wx, 0.46, wz);
        truck.add(wheel);
      });
    });

    truck.traverse((c) => {
      if (c.isMesh) {
        c.userData.interact = { kind: 'tankerTruck', label: 'Truk Tangki Pengangkut Biodiesel B100 (SNI 7182)' };
      }
    });
    this.interactables.push(truck);
    this.scene.add(truck);
  }

  _buildTreesAndStreetProps() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 });

    const treeCoords = [
      [-10.5, 6.8], [-10.5, 10.2], [-1.0, 9.6], [9.5, 9.6], [14.5, 9.6],
      [-7.2, -6.5], [-1.5, -7.2], [4.5, -6.8], [10.2, -7.2], [15.2, -6.5],
      [-12.0, 20.5], [-3.0, 20.5], [7.0, 20.5], [16.0, 20.5]
    ];

    treeCoords.forEach(([tx, tz], idx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 10), trunkMat);
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      tg.add(trunk);

      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), idx % 2 === 0 ? leafMat1 : leafMat2);
      c1.position.y = 2.85;
      c1.castShadow = true;
      tg.add(c1);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), leafMat2);
      c2.position.set(0.4, 3.65, -0.2);
      tg.add(c2);
      this.scene.add(tg);
    });

    // Streetlamps & Campus Park Benches outside Lab Entrance
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-11.0, -1.5, 8.5, 16.5].forEach((lx) => {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, 10.8);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 10), poleMat);
      pole.position.y = 2.3;
      lamp.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 1.1), poleMat);
      arm.position.set(0, 4.55, 0.5);
      lamp.add(arm);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.38), bulbMat);
      bulb.position.set(0, 4.49, 0.95);
      lamp.add(bulb);
      this.scene.add(lamp);
    });

    // Outdoor Benches flanking entrance path
    [-7.2, -1.2].forEach((bx) => {
      const bench = new THREE.Group();
      bench.position.set(bx, 0, 6.8);
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.48), woodMat);
      seat.position.y = 0.48;
      bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.06), woodMat);
      back.position.set(0, 0.74, -0.22);
      bench.add(back);
      [-0.6, 0.6].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.44), poleMat);
        leg.position.set(lx, 0.24, 0);
        bench.add(leg);
      });
      this.scene.add(bench);
    });
    // Renewable Campus Wind Turbine & Solar Array beside Pilot Plant
    const poleMat2 = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.4 });
    const wtPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 8.5, 14), poleMat2);
    wtPole.position.set(25.5, 4.25, -4.5);
    this.scene.add(wtPole);

    this.turbineRotor = new THREE.Group();
    this.turbineRotor.position.set(25.5, 8.45, -4.25);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), poleMat2);
    this.turbineRotor.add(hub);
    for (let b = 0; b < 3; b++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.z = (b / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.05), poleMat2);
      blade.position.y = 1.25;
      bladePivot.add(blade);
      this.turbineRotor.add(bladePivot);
    }
    this.scene.add(this.turbineRotor);
  }

  _buildTraffic() {
    const colors = [0xe11d48, 0xf59e0b];
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    colors.forEach((col, idx) => {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.85, 1.75),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.45 })
      );
      body.position.y = 0.65;
      body.castShadow = true;
      car.add(body);
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.65, 1.55),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
      );
      cabin.position.set(-0.1, 1.32, 0);
      car.add(cabin);
      // Headlights (-X front) & Taillights (+X rear)
      [-0.6, 0.6].forEach((lz) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.26), headMat);
        hl.position.set(-1.91, 0.62, lz);
        car.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.26), tailMat);
        tl.position.set(1.91, 0.62, lz);
        car.add(tl);
      });
      [-1.15, 1.15].forEach((wx) => {
        [-0.88, 0.88].forEach((wz) => {
          const w = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14).rotateX(Math.PI / 2),
            new THREE.MeshStandardMaterial({ color: 0x0f172a })
          );
          w.position.set(wx, 0.32, wz);
          car.add(w);
        });
      });

      const laneZ = idx === 0 ? 13.4 : 16.3;
      const dir = idx === 0 ? -1 : 1;
      car.position.set(idx === 0 ? 28 : -28, 0.02, laneZ);
      if (dir > 0) car.rotation.y = Math.PI;
      this.scene.add(car);
      this.trafficCars.push({ mesh: car, dir, speed: 6.5 + idx * 1.4 });
    });
  }

  update(dt) {
    this.time += dt;
    if (this.turbineRotor) {
      this.turbineRotor.rotation.z += dt * 1.35;
    }
    this.trafficCars.forEach((c) => {
      c.mesh.position.x += c.dir * c.speed * dt;
      if (c.dir < 0 && c.mesh.position.x < -38) c.mesh.position.x = 42;
      if (c.dir > 0 && c.mesh.position.x > 42) c.mesh.position.x = -38;
    });
  }
}
