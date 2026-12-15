import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import {
  createInitialState,
  REAGENT_CATALOG,
  isPPEComplete,
  getFlaskTotalMl,
  stepChemistry,
  transferToSeparatoryFunnel,
  stepSeparation,
  stepDynoEngine
} from './state.js';
import { soundEngine } from './audio.js';
import { FirstPersonIKHands } from './ikHands.js';
import { LabEnvironment } from './environment.js';
import { OpenWorldCampus } from './openWorld.js';
import { ChemistryGlassware } from './glassware.js';
import { DieselDynoBay } from './dynoEngine.js';
import { evaluateMentorStep } from './mentor.js';
import { UIController } from './ui.js';

/**
 * Main Application Entry: BioDiesel Lab 3D Simulator
 * - PBR WebGLRenderer with ACESFilmicToneMapping + RoomEnvironment PMREM IBL
 * - Smooth First-Person Camera: WASD/Arrow movement + Drag-to-Look + Click-to-Move Waypoints
 * - Collision clamping around benches & safety glass partition doorway
 * - 3D Raycasting interacting seamlessly with Dual IK Gloved Hands
 */
class BioDieselLabApp {
  constructor() {
    this.canvas = document.getElementById('webgl-canvas');
    this.state = createInitialState();

    // Station First-Person Camera Viewpoints + Sub-Focus Presets
    this.stationViews = {
      A: { pos: new THREE.Vector3(-4.05, 1.54, 1.48), yaw: 0.12, pitch: -0.10 },
      B: { pos: new THREE.Vector3(0.45, 1.54, 1.38), yaw: 0.0, pitch: -0.17 },
      C: { pos: new THREE.Vector3(6.0, 1.54, 1.75), yaw: 0.0, pitch: -0.12 },
      D: { pos: new THREE.Vector3(13.1, 1.54, 1.45), yaw: -0.05, pitch: -0.14 },
      E: { pos: new THREE.Vector3(-4.2, 1.60, 7.6), yaw: Math.PI, pitch: -0.06 }
    };
    this.subViews = {
      reactor: { pos: new THREE.Vector3(0.28, 1.42, 0.32), yaw: 0.0, pitch: -0.14 },
      funnel:  { pos: new THREE.Vector3(1.52, 1.46, 0.38), yaw: 0.05, pitch: -0.14 },
      engine:  { pos: new THREE.Vector3(5.85, 1.42, 0.72), yaw: -0.05, pitch: -0.12 }
    };

    // Player First-Person Kinematics
    this.playerPos = new THREE.Vector3(-0.6, 1.62, 2.2);
    this.playerVel = new THREE.Vector3();
    this.yaw = -0.25;
    this.pitch = -0.08;
    this.glideGoal = null; // { pos, yaw, pitch }

    this.keys = new Set();
    this.isDraggingLook = false;
    this.dragMoved = false;
    this.lastPointer = { x: 0, y: 0 };

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.lastFrameTime = performance.now();
    this.uiAccum = 0;

    this._initThree();
    this._initModules();
    this._loadSavedSettings();
    this._bindInputEvents();

    this.env.updateMirror(this.state);
    this._animate();
  }

  _initThree() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif;color:#fff"><h2>WebGL Tidak Aktif</h2><p>Browser Anda belum mendukung WebGL atau akselerasi perangkat keras dimatikan.</p></div>';
      throw err;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.transmissionResolutionScale = 0.5;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.0045);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.78;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.06, 150);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Balanced, Comfortable Modern Lab Lighting + Soft Directional Shadows
    this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 1.32);
    this.keyLight.position.set(1.5, 4.6, 3.4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 20;
    this.keyLight.shadow.camera.left = -9;
    this.keyLight.shadow.camera.right = 9;
    this.keyLight.shadow.camera.top = 5;
    this.keyLight.shadow.camera.bottom = -5;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    // Station accent fill lights
    this.ppeFill = new THREE.PointLight(0xe0f2fe, 4.2, 7, 1.5);
    this.ppeFill.position.set(-4.1, 2.8, -0.3);
    this.scene.add(this.ppeFill);

    this.dynoFill = new THREE.PointLight(0xfef3c7, 5.5, 8, 1.5);
    this.dynoFill.position.set(6.0, 2.9, 0.4);
    this.scene.add(this.dynoFill);

    this.rearFill = new THREE.PointLight(0xe2e8f0, 4.0, 9, 1.4);
    this.rearFill.position.set(0.8, 2.9, 3.2);
    this.scene.add(this.rearFill);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initModules() {
    this.ikHands = new FirstPersonIKHands(this.camera);
    this.env = new LabEnvironment(this.scene);
    this.openWorld = new OpenWorldCampus(this.scene);
    this.glassware = new ChemistryGlassware(this.scene);
    this.dyno = new DieselDynoBay(this.scene);

    this.allInteractables = [
      ...this.env.interactables,
      ...this.openWorld.interactables,
      ...this.glassware.interactables,
      ...this.dyno.interactables
    ];

    this.ui = new UIController(this.state, {
      onLogin: (name, nim) => this._handleLogin(name, nim),
      onSelectStation: (s) => this._moveToStation(s),
      onZoomSubView: (v) => this._glideToSubView(v),
      onEquipPPE: (id) => this._equipPPE(id),
      onPourReagent: (id) => this._pourReagent(id),
      onSetTemp: (t) => {
        this.state.flask.targetTempC = t;
      },
      onSetRpm: (r) => {
        this.state.flask.stirRpm = r;
      },
      onToggleCondenser: () => this._toggleCondenser(),
      onTransferToSep: () => this._transferToSep(),
      onShakeSep: () => this._shakeSep(),
      onToggleStopcock: () => this._toggleStopcock(),
      onCheckPh: () => this._checkPhQC(),
      onCollectB100: () => this._collectB100(),
      onResetBatch: () => this._resetBatch(),
      onFuelDyno: () => this._fuelDyno(),
      onToggleFuelMode: () => this._toggleFuelMode(),
      onToggleEngine: () => this._toggleEngine(),
      onRunQCInstrument: (id) => this._runQCInstrument(id),
      onSetThrottle: (v) => {
        this.state.dyno.throttle = v;
      },
      onSetLoad: (v) => {
        this.state.dyno.loadNm = v;
      },
      onToggleMolecule: () => {
        const next = !this.env.showMolecule;
        this.env.setMoleculeVisible(next);
        soundEngine.playClick(next ? 580 : 340);
        return next;
      },
      onUpdateSetting: (patch) => this._updateSettings(patch),
      onResetSettings: () => this._resetSettings(),
      onToggleMute: () => {
        soundEngine.setMuted(!soundEngine.muted);
      },
      onResetAll: () => this._resetAll()
    });
  }

  _loadSavedSettings() {
    try {
      const raw = localStorage.getItem('biodiesel_lab_settings_v1');
      if (raw) {
        Object.assign(this.state.settings, JSON.parse(raw));
      }
    } catch (_) {
      // ignore storage errors
    }
    this._applySettings();
  }

  _updateSettings(patch) {
    Object.assign(this.state.settings, patch);
    try {
      localStorage.setItem('biodiesel_lab_settings_v1', JSON.stringify(this.state.settings));
    } catch (_) {
      // ignore storage errors
    }
    this._applySettings();
  }

  _resetSettings() {
    const defaults = createInitialState().settings;
    Object.assign(this.state.settings, defaults);
    try {
      localStorage.removeItem('biodiesel_lab_settings_v1');
    } catch (_) {
      // ignore
    }
    this._applySettings();
    this.ui.showToast('Pengaturan dikembalikan ke standar nyaman.', 'info');
  }

  _applySettings() {
    const cfg = this.state.settings;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.renderer.shadowMap.enabled = cfg.shadows;
    this.renderer.setPixelRatio(cfg.highDpi ? Math.min(window.devicePixelRatio, 1.5) : 1);

    this.hemiLight.intensity = 0.72 * cfg.lightLevel;
    this.keyLight.intensity = 1.32 * cfg.lightLevel;
    this.ppeFill.intensity = 4.2 * cfg.lightLevel;
    this.dynoFill.intensity = 5.5 * cfg.lightLevel;
    this.rearFill.intensity = 4.0 * cfg.lightLevel;
    this.scene.environmentIntensity = 0.78 * cfg.lightLevel;

    if (this.camera.fov !== cfg.fov) {
      this.camera.fov = cfg.fov;
      this.camera.updateProjectionMatrix();
    }
    soundEngine.setMasterVolume(cfg.masterVolume);
  }

  _handleLogin(name, nim) {
    soundEngine.unlock();
    soundEngine.playAlert(false);
    this.state.student.name = name;
    this.state.student.nim = nim;
    this.state.student.loggedIn = true;
    this.env.updateMirror(this.state);
    this.ui.hideLogin();
    this.ikHands.setVisible(true);
    this.ikHands.setGearAppearance({ gloves: false, labCoat: false });
    this._moveToStation('A', true);
    this.ui.showToast(`Selamat datang, ${name}! Silakan lengkapi 5 APD di Loket A.`, 'success');
  }

  _moveToStation(stationId, force = false) {
    if (!force && stationId !== 'A' && stationId !== 'E' && !isPPEComplete(this.state)) {
      soundEngine.playAlert(true);
      this.ui.showToast('Harap kenakan seluruh 5 APD di Stasiun A terlebih dahulu!', 'warn');
      this._moveToStation('A', true);
      return;
    }
    const view = this.stationViews[stationId];
    if (!view) return;
    this.state.station = stationId;
    this.glideGoal = {
      pos: view.pos.clone(),
      yaw: view.yaw,
      pitch: view.pitch
    };
    soundEngine.playClick(420);
  }

  _glideToSubView(viewKey) {
    const view = this.subViews[viewKey];
    if (!view) return;
    this.glideGoal = {
      pos: view.pos.clone(),
      yaw: view.yaw,
      pitch: view.pitch
    };
    soundEngine.playClick(480);
  }

  _equipPPE(id) {
    if (this.state.ppe[id]) return;
    const model = this.env.ppeModels[id];
    const targetPos = new THREE.Vector3();
    if (model) model.getWorldPosition(targetPos);

    let actType = 'equip_face';
    let propClone = null;
    if (id === 'gloves') actType = 'equip_gloves';
    else if (id === 'labCoat') actType = 'equip_coat';
    else if (model) {
      // Remove pedestal base when picking up goggles/respirator/earmuffs
      propClone = model.clone();
      if (propClone.children.length > 0) propClone.children[0].visible = false;
      model.visible = false;
    }

    this.ikHands.triggerAction({
      type: actType,
      worldTarget: targetPos,
      duration: 0.85,
      equipProp: propClone,
      onMid: () => {
        this.state.ppe[id] = true;
        if (model) model.visible = false;
        soundEngine.playChime(620 + Object.values(this.state.ppe).filter(Boolean).length * 70);
        if (id === 'earmuffs') soundEngine.setEarmuffs(true);
        this.ikHands.setGearAppearance({
          gloves: this.state.ppe.gloves,
          labCoat: this.state.ppe.labCoat
        });
        this.env.updateMirror(this.state);
        if (isPPEComplete(this.state)) {
          soundEngine.playAlert(false);
          this.ui.showToast('Semua APD terpasang! Akses Meja Reaksi, Dyno Bay & Lab QC terbuka.', 'success');
        }
      }
    });
  }

  _pourReagent(id) {
    if (!isPPEComplete(this.state)) {
      soundEngine.playAlert(true);
      this.ui.showToast('Kenakan 5 APD lengkap sebelum menyentuh bahan kimia!', 'warn');
      return;
    }
    const r = REAGENT_CATALOG[id];
    if (!r) return;

    // Warm water washes inside Separatory Funnel; others go into 3-Neck Flask
    if (id === 'water') {
      if (!this.state.sepFunnel.hasMixture || !this.state.sepFunnel.glycerolDrained) {
        soundEngine.playAlert(true);
        this.ui.showToast('Pindahkan campuran ke Corong Pisah & buang Gliserol dulu sebelum mencuci!', 'warn');
        return;
      }
      if (this.state.sepFunnel.washed) {
        this.ui.showToast('Pencucian dengan Akuades Hangat sudah dilakukan.', 'info');
        return;
      }
      soundEngine.playPour(1.25);
      this.glassware.startPourAnimation('water', 'sep');
      this.ikHands.triggerAction({
        type: 'pour',
        worldTarget: this.glassware.getSepFunnelTopWorldPos(),
        duration: 1.35,
        onMid: () => {
          this.state.sepFunnel.waterMl += r.pourMl;
          this.state.sepFunnel.totalMl += r.pourMl;
          this.state.sepFunnel.washed = true;
          this.ui.showToast('Akuades hangat ditambahkan! Klik Stopcock untuk membuang air cucian.', 'success');
        }
      });
      return;
    }

    // Pouring into 3-Neck Flask
    if (this.state.sepFunnel.hasMixture) {
      this.ui.showToast('Campuran sudah dipindahkan ke Corong Pisah.', 'info');
      return;
    }

    soundEngine.playPour(1.25);
    this.glassware.startPourAnimation(id, 'flask');
    this.ikHands.triggerAction({
      type: 'pour',
      worldTarget: this.glassware.getFlaskPourWorldPos(),
      duration: 1.35,
      onMid: () => {
        const f = this.state.flask;
        if (id === 'wco') f.wcoMl += r.pourMl;
        if (id === 'methanol') f.methanolMl += r.pourMl;
        if (id === 'h2so4') f.h2so4Ml += r.pourMl;
        if (id === 'naoh') f.naohMl += r.pourMl;

        if (id === 'naoh' && f.ffa >= 2.0) {
          soundEngine.playAlert(true);
          this.ui.showToast('PERINGATAN: FFA masih ≥ 2%! Terjadi reaksi saponifikasi (pembentukan sabun).', 'warn');
        } else {
          this.ui.showToast(`+${r.pourMl} mL ${r.name} dituangkan ke Labu Leher Tiga.`, 'success');
        }
      }
    });
  }

  _toggleCondenser() {
    this.ikHands.triggerAction({
      type: 'reach',
      worldTarget: new THREE.Vector3(0.01, 1.05, -0.96),
      duration: 0.65,
      onMid: () => {
        this.state.flask.condenserOn = !this.state.flask.condenserOn;
        soundEngine.playClick(this.state.flask.condenserOn ? 560 : 280);
        this.ui.showToast(
          this.state.flask.condenserOn ? 'Kondensor refluks AKTIF (uap metanol aman).' : 'Kondensor dimatikan.',
          'info'
        );
      }
    });
  }

  _transferToSep() {
    if (getFlaskTotalMl(this.state.flask) < 50) return;
    this.ikHands.triggerAction({
      type: 'pour',
      worldTarget: this.glassware.getSepFunnelTopWorldPos(),
      duration: 1.15,
      onMid: () => {
        if (transferToSeparatoryFunnel(this.state)) {
          soundEngine.playPour(1.0);
          this.ui.showToast('Produk reaksi dipindahkan ke Corong Pisah. Tunggu fasa terpisah.', 'success');
        }
      }
    });
  }

  _shakeSep() {
    const s = this.state.sepFunnel;
    if (!s.washed || s.shaken) return;
    this.ikHands.triggerAction({
      type: 'reach',
      worldTarget: new THREE.Vector3(1.38, 1.50, -0.72),
      duration: 1.25,
      onMid: () => {
        s.shaken = true;
        s.b100Purity = Math.min(98.5, s.b100Purity + 4);
        this.glassware.triggerShakeAnimation();
        soundEngine.playPour(0.8);
        this.ui.showToast('Ekstraksi cair-cair selesai! Buka Stopcock untuk membuang air cucian.', 'success');
      }
    });
  }

  _checkPhQC() {
    const s = this.state.sepFunnel;
    if (!s.washDrained) {
      soundEngine.playAlert(true);
      this.ui.showToast('Buang air cucian terlebih dahulu sebelum uji pH!', 'warn');
      return;
    }
    this.ikHands.triggerAction({
      type: 'reach',
      worldTarget: new THREE.Vector3(2.28, 1.05, -0.78),
      duration: 0.75,
      onMid: () => {
        s.qcVerified = true;
        soundEngine.playAlert(false);
        this.ui.showToast('Uji QC SNI 7182: pH = 7.0 (Netral) & Kemurnian Lulus!', 'success');
      }
    });
  }

  _toggleStopcock() {
    const s = this.state.sepFunnel;
    if (!s.hasMixture) return;
    this.ikHands.triggerAction({
      type: 'stopcock',
      worldTarget: new THREE.Vector3(1.38, 1.26, -0.72),
      duration: 0.72,
      onMid: () => {
        s.stopcockOpen = !s.stopcockOpen;
        soundEngine.playClick(480);
      }
    });
  }

  _collectB100() {
    const s = this.state.sepFunnel;
    if (!s.washDrained) {
      soundEngine.playAlert(true);
      this.ui.showToast('Selesaikan pemisahan gliserol dan pencucian terlebih dahulu!', 'warn');
      return;
    }
    this.ikHands.triggerAction({
      type: 'reach',
      worldTarget: new THREE.Vector3(1.85, 1.05, -0.62),
      duration: 0.85,
      onMid: () => {
        s.b100CollectedMl = Math.round(s.fameMl);
        soundEngine.playAlert(false);
        this.ui.showToast(`B100 Murni (${s.b100CollectedMl} mL) tertampung di Gelas Kimia! Lanjut ke Stasiun C.`, 'success');
      }
    });
  }

  _resetBatch() {
    const prevStudent = this.state.student;
    const prevPPE = { ...this.state.ppe };
    const fresh = createInitialState();
    fresh.student = prevStudent;
    fresh.ppe = prevPPE;
    fresh.station = 'B';
    Object.assign(this.state, fresh);
    soundEngine.playClick(300);
    this.ui.showToast('Reaktor dibilas bersih. Siap memulai batch sintesis baru.', 'info');
  }

  _fuelDyno() {
    const s = this.state.sepFunnel;
    if (s.b100CollectedMl < 50) {
      soundEngine.playAlert(true);
      this.ui.showToast('Anda belum menampung B100 di Stasiun B!', 'warn');
      return;
    }

    const d = this.state.dyno;
    const qualityOk = !s.saponified && s.b100FFA < 2.0 && s.washDrained && s.b100Purity >= 82;
    let diag = '';
    if (!qualityOk) {
      if (s.saponified) {
        diag = 'Bahan bakar mengandung sabun (saponifikasi) akibat NaOH ditambahkan saat FFA ≥ 2%. Injektor tersumbat!';
      } else if (s.b100FFA >= 2.0) {
        diag = 'Kadar FFA terlalu tinggi (≥ 2%), viskositas berlebih menyebabkan atomisasi buruk dan jelaga tebal.';
      } else {
        diag = 'B100 belum dicuci tuntas dari gliserol/katalis sehingga pembakaran tidak stabil.';
      }
    }

    soundEngine.playPour(1.3);
    this.dyno.triggerFuelPourAnimation(qualityOk);
    this.ikHands.triggerAction({
      type: 'fuel',
      worldTarget: this.dyno.getFuelTankWorldPos(),
      duration: 1.4,
      onMid: () => {
        d.fuelTankMl = s.b100CollectedMl;
        d.fuelLoaded = true;
        d.fuelQualityOk = qualityOk;
        d.diagnosticMsg = diag;
        d.stalled = false;
        d.testTimeSec = 0;
        this.ui.showToast('Tangki bahan bakar mesin diesel terisi B100!', 'success');
      }
    });
  }

  _toggleFuelMode() {
    const d = this.state.dyno;
    d.fuelMode = d.fuelMode === 'B100' ? 'B0' : 'B100';
    soundEngine.playClick(460);
    if (d.fuelMode === 'B0') {
      d.fuelLoaded = true;
      this.ui.showToast('Mode Referensi: Solar Fosil (B0) aktif — bandingkan jelaga & emisi CO!', 'info');
    } else {
      d.fuelLoaded = d.fuelTankMl > 1;
      this.ui.showToast('Mode Uji: Biodiesel Murni (B100) hasil sintesis Anda.', 'success');
    }
  }

  _toggleEngine() {
    const d = this.state.dyno;
    if (!d.fuelLoaded && d.fuelMode !== 'B0') {
      soundEngine.playAlert(true);
      this.ui.showToast('Isi tangki bahan bakar dengan B100 terlebih dahulu!', 'warn');
      return;
    }
    this.ikHands.triggerAction({
      type: 'reach',
      worldTarget: this.dyno.getEngineWorldPos(),
      duration: 0.65,
      onMid: () => {
        if (d.running) {
          d.running = false;
          soundEngine.playClick(240);
        } else {
          d.stalled = false;
          d.testTimeSec = 0;
          d.running = true;
          soundEngine.startDieselEngine();
          soundEngine.playClick(620);
          this.ui.showToast('Mesin Diesel dinyalakan! Naikkan throttle untuk uji beban dyno.', 'info');
        }
      }
    });
  }

  _runQCInstrument(id) {
    const q = this.state.qcLab;
    const s = this.state.sepFunnel;
    const purity = s.b100CollectedMl >= 50 ? s.b100Purity : 97.6;
    const ok = !s.saponified && purity >= 85;

    this.ikHands.triggerAction({
      type: 'reach',
      worldTarget: new THREE.Vector3(13.4, 1.15, -1.6),
      duration: 0.75,
      onMid: () => {
        soundEngine.playChime(740);
        if (id === 'viscometer') {
          q.viscometerDone = true;
          q.viscosityCst = ok ? '4.12' : '11.80';
          this.ui.showToast(`Uji Viskositas (40°C): ${q.viscosityCst} cSt (SNI: 2.3–6.0 cSt)`, ok ? 'success' : 'warn');
        } else if (id === 'flashpoint') {
          q.flashDone = true;
          q.flashPointC = ok ? '164' : '58';
          this.ui.showToast(`Uji Flash Point: ${q.flashPointC} °C (SNI: > 100 °C)`, ok ? 'success' : 'warn');
        } else if (id === 'calorimeter') {
          q.calorimeterDone = true;
          q.calorificMjKg = ok ? '40.4' : '34.1';
          this.ui.showToast(`Uji Nilai Kalor: ${q.calorificMjKg} MJ/kg`, 'success');
        } else if (id === 'gcms') {
          q.gcmsDone = true;
          q.fameGcPercent = ok ? Math.max(96.8, purity).toFixed(1) : '48.2';
          this.ui.showToast(`Scan GC-MS FAME: ${q.fameGcPercent}% (SNI: ≥ 96.5%)`, ok ? 'success' : 'warn');
        }
      }
    });
  }

  _resetAll() {
    soundEngine.stopDieselEngine();
    const prevStudent = { ...this.state.student };
    const fresh = createInitialState();
    fresh.student = prevStudent;
    Object.assign(this.state, fresh);

    Object.values(this.env.ppeModels).forEach((m) => {
      m.visible = true;
    });
    soundEngine.setEarmuffs(false);
    this.ikHands.setGearAppearance({ gloves: false, labCoat: false });
    this.env.updateMirror(this.state);
    this._moveToStation('A', true);
    this.ui.showToast('Simulasi direset dari awal (Stasiun A).', 'info');
  }

  _bindInputEvents() {
    window.addEventListener('keydown', (e) => {
      if (!this.state.student.loggedIn) return;
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      this.keys.add(e.code);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.glideGoal = null;
      }
      if (e.code === 'KeyH') {
        const focused = document.body.classList.toggle('focus-3d');
        document.getElementById('btn-focus-3d')?.classList.toggle('active', focused);
      } else if (e.code === 'KeyM') {
        document.getElementById('gta-minimap-wrap')?.classList.toggle('user-hidden');
      } else if (e.code === 'Escape') {
        document.getElementById('settings-modal')?.classList.add('hidden');
        document.getElementById('cert-modal')?.classList.add('hidden');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.state.student.loggedIn) return;
      this.isDraggingLook = true;
      this.dragMoved = false;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.state.student.loggedIn) return;

      if (this.isDraggingLook) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        if (Math.hypot(dx, dy) > 3) {
          this.dragMoved = true;
          this.glideGoal = null;
          this.yaw -= dx * 0.0032 * this.state.settings.lookSens;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0028 * this.state.settings.lookSens, -0.75, 0.65);
        }
        this.lastPointer = { x: e.clientX, y: e.clientY };
      }

      // Raycast hover highlight & IK subtle reach
      this.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.allInteractables, true);
      if (hits.length > 0 && hits[0].distance < 7.5) {
        const hit = hits[0];
        const meta = hit.object.userData.interact;
        if (meta) {
          this.canvas.style.cursor = 'pointer';
          this.ui.setTooltip(meta.label, e.clientX, e.clientY);
          this.ikHands.setHoverWorldPoint(hit.point);
          return;
        }
      }
      this.canvas.style.cursor = this.isDraggingLook ? 'grabbing' : 'grab';
      this.ui.setTooltip(null);
      this.ikHands.setHoverWorldPoint(null);
    });

    window.addEventListener('pointerup', (e) => {
      const wasClick = this.isDraggingLook && !this.dragMoved;
      this.isDraggingLook = false;
      if (!wasClick || !this.state.student.loggedIn) return;

      this.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.allInteractables, true);
      if (hits.length === 0 || hits[0].distance > 8.5) return;

      const meta = hits[0].object.userData.interact;
      if (!meta) return;

      this._handle3DInteraction(meta);
    });
  }

  _handle3DInteraction(meta) {
    switch (meta.kind) {
      case 'waypoint':
        this._moveToStation(meta.station);
        break;
      case 'ppe':
        this._equipPPE(meta.id);
        break;
      case 'reagent':
        this._pourReagent(meta.id);
        break;
      case 'tempKnob':
        this.ikHands.triggerAction({
          type: 'knob',
          worldTarget: this.glassware.getTempKnobWorldPos(),
          duration: 0.6,
          onMid: () => {
            this.state.flask.targetTempC = this.state.flask.targetTempC >= 58 ? 25 : 60;
            soundEngine.playClick(500);
          }
        });
        break;
      case 'stirKnob':
        this.ikHands.triggerAction({
          type: 'knob',
          worldTarget: this.glassware.getStirKnobWorldPos(),
          duration: 0.6,
          onMid: () => {
            this.state.flask.stirRpm = this.state.flask.stirRpm >= 300 ? 0 : 550;
            soundEngine.playClick(520);
          }
        });
        break;
      case 'condenser':
        this._toggleCondenser();
        break;
      case 'sepFunnel':
        if (!this.state.sepFunnel.hasMixture) this._transferToSep();
        else if (this.state.sepFunnel.washed && !this.state.sepFunnel.shaken) this._shakeSep();
        break;
      case 'phMeter':
        this._checkPhQC();
        break;
      case 'stopcock':
        this._toggleStopcock();
        break;
      case 'b100Beaker':
        this._collectB100();
        break;
      case 'dynoTank':
        this._fuelDyno();
        break;
      case 'dynoEngine':
        this._toggleEngine();
        break;
      case 'qcInstrument':
        this._runQCInstrument(meta.id);
        break;
      case 'tankerTruck':
        soundEngine.playChime(660);
        this.ui.showToast('Truk Tangki B100 siap mendistribusikan biodiesel hasil sintesis Anda!', 'success');
        break;
      default:
        break;
    }
  }

  _updateFirstPersonMovement(dt) {
    if (!this.state.student.loggedIn) {
      // Gentle wide cinematic preview across the lit laboratory behind blurred Login card
      const t = performance.now() * 0.00018;
      this.camera.position.set(0.6 + Math.sin(t) * 3.4, 1.78, 2.55 + Math.cos(t) * 0.45);
      this.camera.lookAt(0.6 + Math.sin(t * 0.6) * 1.4, 1.25, -0.7);
      return;
    }

    if (this.glideGoal) {
      const k = Math.min(1, dt * 4.5);
      this.playerPos.lerp(this.glideGoal.pos, k);
      // Shortest angular interpolation for yaw
      let dyaw = ((this.glideGoal.yaw - this.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (dyaw < -Math.PI) dyaw += Math.PI * 2;
      this.yaw += dyaw * k;
      this.pitch += (this.glideGoal.pitch - this.pitch) * k;

      if (this.playerPos.distanceTo(this.glideGoal.pos) < 0.02 && Math.abs(dyaw) < 0.01) {
        this.glideGoal = null;
      }
    }

    // WASD / Arrow movement with smooth inertia
    const moveDir = new THREE.Vector3();
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveDir.add(forward);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveDir.sub(forward);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveDir.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveDir.sub(right);

    const isSprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const moveSpeed = this.state.settings.walkSpeed * (isSprinting ? 1.85 : 1.0);
    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
      this.playerVel.lerp(moveDir.multiplyScalar(moveSpeed), Math.min(1, dt * 10));
    } else {
      this.playerVel.multiplyScalar(Math.exp(-dt * 10));
    }

    const nextPos = this.playerPos.clone().addScaledVector(this.playerVel, dt);

    // Open-World GTA-style movement bounds (inside 4-room lab OR outside through open double doors!)
    nextPos.x = THREE.MathUtils.clamp(nextPos.x, -16.5, 25.5);
    nextPos.z = THREE.MathUtils.clamp(nextPos.z, -10.0, 21.0);

    const insideLabZ = nextPos.z < 4.9;
    const inDoorwayX = nextPos.x > -5.0 && nextPos.x < -3.4;

    // Building perimeter wall collisions (keep doorway x:-5.0..-3.4 at z:4.5..5.2 walkable!)
    const wasInside = this.playerPos.z < 4.88;
    if (wasInside) {
      // Trying to walk out: allow only through open entrance doorway
      if (nextPos.z >= 4.55 && !inDoorwayX) {
        nextPos.z = Math.min(nextPos.z, 4.55);
      }
      if (nextPos.z < 4.88) {
        nextPos.x = THREE.MathUtils.clamp(nextPos.x, -7.2, 15.6);
        nextPos.z = Math.max(nextPos.z, 0.35);
      }
      // Interior glass partitions (x = 3.25 and x = 10.6) passable via walkways z:0.7..2.6
      if (Math.abs(nextPos.x - 3.25) < 0.25 && (nextPos.z < 0.7 || nextPos.z > 2.6)) {
        nextPos.x = this.playerPos.x;
      }
      if (Math.abs(nextPos.x - 10.6) < 0.25 && (nextPos.z < 0.7 || nextPos.z > 2.6)) {
        nextPos.x = this.playerPos.x;
      }
      // Lock chemical bench entry if PPE incomplete
      if (!isPPEComplete(this.state) && nextPos.x > -1.8) {
        nextPos.x = -1.8;
      }
    } else {
      // Outdoors: prevent clipping through exterior building walls except re-entering doorway
      const insideBuildingBox = nextPos.x > -8.1 && nextPos.x < 16.5 && nextPos.z > -3.2 && nextPos.z < 5.15;
      if (insideBuildingBox && !(inDoorwayX && nextPos.z > 4.4)) {
        // Slide smoothly along exterior facade wall
        if (this.playerPos.z >= 5.15) nextPos.z = 5.15;
        else if (this.playerPos.z <= -3.2) nextPos.z = -3.2;
        else if (this.playerPos.x <= -8.1) nextPos.x = -8.1;
        else if (this.playerPos.x >= 16.5) nextPos.x = 16.5;
      }
    }

    this.playerPos.copy(nextPos);

    // Update logical station based on player coordinates when walking freely
    if (!this.glideGoal) {
      if (this.playerPos.z >= 5.0 || this.playerPos.z < -2.9 || this.playerPos.x < -7.8 || this.playerPos.x > 16.2) {
        this.state.station = 'E';
      } else if (this.playerPos.x < -2.1) this.state.station = 'A';
      else if (this.playerPos.x < 3.25) this.state.station = 'B';
      else if (this.playerPos.x < 10.6) this.state.station = 'C';
      else this.state.station = 'D';
    }

    const speed = this.playerVel.length();
    const bob = speed > 0.15 ? Math.sin(performance.now() * 0.009) * 0.014 * Math.min(1, speed / 2.2) : 0;

    this.camera.position.set(this.playerPos.x, this.playerPos.y + bob, this.playerPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    this.ikHands.update(dt, speed);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    // 1. Advance Chemistry, Separation, and Diesel Dyno Physics
    stepChemistry(this.state, dt);
    stepSeparation(this.state, dt);
    stepDynoEngine(this.state, dt);

    // 2. Audio synchronization
    if (this.state.student.loggedIn) {
      soundEngine.updateStirrerHum(this.state.flask.stirRpm);
      soundEngine.updateDieselEngine(this.state.dyno.rpm, this.state.dyno.running, this.state.dyno.fuelQualityOk);
    }

    // 3. First-person movement & IK hands
    this._updateFirstPersonMovement(dt);

    // 4. Update 3D Environment, Glassware, and Engine Animations
    const mentorInfo = evaluateMentorStep(this.state, this.env, this.glassware, this.dyno);
    this.env.setTargetBeacon(this.state.student.loggedIn ? mentorInfo.targetPos : null);
    this.env.update(dt, this.state.station, this.state);
    this.openWorld.update(dt);
    this.glassware.update(dt, this.state);
    this.dyno.update(dt, this.state);

    // Keep IK right hand physically locked onto moving reagent bottle during pour!
    const activeBottlePos = this.glassware.getActivePourBottleWorldPos();
    if (activeBottlePos && this.ikHands.actionState && this.ikHands.actionState.type === 'pour') {
      this.ikHands.actionState.worldTarget = activeBottlePos;
    }

    // 5. Render 3D Frame
    this.renderer.render(this.scene, this.camera);

    // 6. Update THIX Floating Callouts every frame for 60 FPS tracking & HUD at ~15 Hz
    this.ui.updateFloatingCallouts(this.camera);
    this.uiAccum += dt;
    if (this.uiAccum >= 0.065) {
      this.uiAccum = 0;
      this.ui.updateHUD(mentorInfo, soundEngine.muted);
      this.ui.updateMinimap(this.playerPos, this.yaw);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BioDieselLabApp();
});
