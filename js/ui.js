import * as THREE from 'three';
import {
  PPE_ITEMS,
  REAGENT_CATALOG,
  getPPECount,
  isPPEComplete,
  getFlaskTotalMl,
  getFlaskMassG,
  getMolarRatio,
  computeScore
} from './state.js';

/**
 * UI Controller:
 * - Glassmorphic Login Overlay & Top Bar HUD
 * - Station A PPE Gear Inspection Cards + Goggle Lens Vignette
 * - Station B Chemical Bench Controls & Reactor Telemetry
 * - Station C Diesel Engine Dyno Gauges & Controls
 * - Collapsible Interactive Indonesian Mentor ("Panduan Belajar Cerdas")
 * - THIX-style 3D-to-2D Projected Floating Chemical Equations & Telemetry Tags
 * - Downloadable / Printable Certificate Generator (Canvas PNG + Print)
 */
export class UIController {
  constructor(state, callbacks) {
    this.state = state;
    this.cb = callbacks;
    this.lastRenderKey = '';

    this.els = {
      canvas: document.getElementById('webgl-canvas'),
      loginOverlay: document.getElementById('login-overlay'),
      loginForm: document.getElementById('login-form'),
      inputName: document.getElementById('input-name'),
      inputNim: document.getElementById('input-nim'),
      goggleOverlay: document.getElementById('goggle-vignette'),
      respiratorBadge: document.getElementById('respirator-hud-badge'),
      studentPill: document.getElementById('hud-student-pill'),
      scorePill: document.getElementById('hud-score-pill'),
      stationBtns: [...document.querySelectorAll('.station-btn')],
      zoomBtns: [...document.querySelectorAll('.zoom-btn')],
      mentorCard: document.getElementById('mentor-panel'),
      mentorToggle: document.getElementById('btn-mentor-toggle'),
      mentorPhase: document.getElementById('mentor-phase'),
      mentorTitle: document.getElementById('mentor-title'),
      mentorInstruction: document.getElementById('mentor-instruction'),
      mentorScience: document.getElementById('mentor-science'),
      mentorEq: document.getElementById('mentor-eq'),
      mentorProgress: document.getElementById('mentor-progress-fill'),
      mentorActionBox: document.getElementById('mentor-action-box'),

      // Station Subpanels
      panelA: document.getElementById('station-panel-A'),
      panelB: document.getElementById('station-panel-B'),
      panelC: document.getElementById('station-panel-C'),
      panelD: document.getElementById('station-panel-D'),
      qcRunBtns: [...document.querySelectorAll('.qc-run-btn')],
      qcValVisc: document.getElementById('qc-val-visc'),
      qcValFlash: document.getElementById('qc-val-flash'),
      qcValCal: document.getElementById('qc-val-cal'),
      qcValGcms: document.getElementById('qc-val-gcms'),
      ppeGrid: document.getElementById('ppe-cards'),
      ppeCounter: document.getElementById('ppe-counter'),
      btnGoLab: document.getElementById('btn-go-station-b'),

      // Station B controls
      reagentBtns: document.getElementById('reagent-buttons'),
      sliderTemp: document.getElementById('slider-temp'),
      valTemp: document.getElementById('val-temp'),
      sliderRpm: document.getElementById('slider-rpm'),
      valRpm: document.getElementById('val-rpm'),
      btnCondenser: document.getElementById('btn-condenser'),
      btnTransferSep: document.getElementById('btn-transfer-sep'),
      btnShakeSep: document.getElementById('btn-shake-sep'),
      btnStopcock: document.getElementById('btn-stopcock'),
      btnCheckPh: document.getElementById('btn-check-ph'),
      btnCollectB100: document.getElementById('btn-collect-b100'),
      btnResetBatch: document.getElementById('btn-reset-batch'),
      chemFfa: document.getElementById('chem-ffa'),
      chemRatio: document.getElementById('chem-ratio'),
      chemConv: document.getElementById('chem-conv'),
      chemPurity: document.getElementById('chem-purity'),

      // Station C Dyno controls & gauges
      btnFuelDyno: document.getElementById('btn-fuel-dyno'),
      btnFuelMode: document.getElementById('btn-toggle-fuel-mode'),
      btnStartEngine: document.getElementById('btn-start-engine'),
      sliderThrottle: document.getElementById('slider-throttle'),
      valThrottle: document.getElementById('val-throttle'),
      sliderLoad: document.getElementById('slider-load'),
      valLoad: document.getElementById('val-load'),
      gaugeRpm: document.getElementById('gauge-rpm'),
      gaugeTorque: document.getElementById('gauge-torque'),
      gaugePower: document.getElementById('gauge-power'),
      gaugeTemp: document.getElementById('gauge-exh-temp'),
      gaugeCo: document.getElementById('gauge-co'),
      gaugeSoot: document.getElementById('gauge-soot'),
      dynoDiagBox: document.getElementById('dyno-diagnostic'),
      btnCert: document.getElementById('btn-open-cert'),

      // Floating THIX Callouts & Tooltip
      calloutEq: document.getElementById('callout-eq'),
      calloutFlask: document.getElementById('callout-flask'),
      calloutSep: document.getElementById('callout-sep'),
      calloutDyno: document.getElementById('callout-dyno'),
      minimapWrap: document.getElementById('gta-minimap-wrap'),
      minimapCanvas: document.getElementById('gta-minimap'),
      minimapZone: document.getElementById('minimap-zone'),
      hoverTooltip: document.getElementById('hover-tooltip'),

      // Top utilities
      btnMolecule: document.getElementById('btn-toggle-molecule'),
      btnFocus3d: document.getElementById('btn-focus-3d'),
      btnOpenSettings: document.getElementById('btn-open-settings'),
      btnMute: document.getElementById('btn-mute'),
      btnResetAll: document.getElementById('btn-reset-all'),

      // Settings Modal
      settingsModal: document.getElementById('settings-modal'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      btnResetSettings: document.getElementById('btn-reset-settings'),
      themeBtns: [...document.querySelectorAll('.preset-btn')],
      speedBtns: [...document.querySelectorAll('.speed-btn')],
      setExposure: document.getElementById('set-exposure'),
      valSetExposure: document.getElementById('val-set-exposure'),
      setLight: document.getElementById('set-light'),
      valSetLight: document.getElementById('val-set-light'),
      setShadows: document.getElementById('set-shadows'),
      setHighDpi: document.getElementById('set-highdpi'),
      setFov: document.getElementById('set-fov'),
      valSetFov: document.getElementById('val-set-fov'),
      setSens: document.getElementById('set-sens'),
      valSetSens: document.getElementById('val-set-sens'),
      setWalk: document.getElementById('set-walk'),
      valSetWalk: document.getElementById('val-set-walk'),
      setGoggle: document.getElementById('set-goggle'),
      setVolume: document.getElementById('set-volume'),
      valSetVolume: document.getElementById('val-set-volume'),

      // Certificate Modal
      certModal: document.getElementById('cert-modal'),
      certCanvas: document.getElementById('cert-canvas'),
      btnDownloadCert: document.getElementById('btn-download-cert'),
      btnPrintCert: document.getElementById('btn-print-cert'),
      btnCloseCert: document.getElementById('btn-close-cert')
    };

    this._buildStaticButtons();
    this._bindEvents();
  }

  _buildStaticButtons() {
    // PPE Inspection Cards
    this.els.ppeGrid.innerHTML = '';
    PPE_ITEMS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ppe-card';
      btn.dataset.ppe = item.id;
      btn.innerHTML = `
        <span class="ppe-icon">${item.icon}</span>
        <div class="ppe-info">
          <strong>${item.name}</strong>
          <small>${item.desc}</small>
        </div>
        <span class="ppe-status">Pasang</span>
      `;
      btn.addEventListener('click', () => this.cb.onEquipPPE(item.id));
      this.els.ppeGrid.appendChild(btn);
    });

    // Reagent Quick-Pour Buttons
    this.els.reagentBtns.innerHTML = '';
    Object.values(REAGENT_CATALOG).forEach((r) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reagent-btn';
      btn.dataset.reagent = r.id;
      btn.innerHTML = `
        <span class="r-dot" style="background:${r.hex}"></span>
        <div>
          <strong>${r.name}</strong>
          <small>${r.formula} · +${r.pourMl} mL</small>
        </div>
      `;
      btn.addEventListener('click', () => this.cb.onPourReagent(r.id));
      this.els.reagentBtns.appendChild(btn);
    });
  }

  _bindEvents() {
    this.els.loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = this.els.inputName.value.trim() || 'Praktikan Kimia';
      const nim = this.els.inputNim.value.trim() || 'T. Kimia 01';
      this.cb.onLogin(name, nim);
    });

    this.els.stationBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onSelectStation(btn.dataset.station);
      });
    });

    this.els.zoomBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onZoomSubView(btn.dataset.zoom);
      });
    });

    this.els.mentorToggle.addEventListener('click', () => {
      this.state.mentorCollapsed = !this.state.mentorCollapsed;
      this.els.mentorCard.classList.toggle('collapsed', this.state.mentorCollapsed);
      this.els.mentorToggle.textContent = this.state.mentorCollapsed ? 'Buka Panduan' : 'Tutup';
    });

    this.els.btnGoLab.addEventListener('click', () => this.cb.onSelectStation('B'));

    this.els.sliderTemp.addEventListener('input', (e) => {
      this.cb.onSetTemp(Number(e.target.value));
    });
    this.els.sliderRpm.addEventListener('input', (e) => {
      this.cb.onSetRpm(Number(e.target.value));
    });
    this.els.btnCondenser.addEventListener('click', () => this.cb.onToggleCondenser());
    this.els.btnTransferSep.addEventListener('click', () => this.cb.onTransferToSep());
    this.els.btnShakeSep.addEventListener('click', () => this.cb.onShakeSep());
    this.els.btnStopcock.addEventListener('click', () => this.cb.onToggleStopcock());
    this.els.btnCheckPh.addEventListener('click', () => this.cb.onCheckPh());
    this.els.btnCollectB100.addEventListener('click', () => this.cb.onCollectB100());
    this.els.btnResetBatch.addEventListener('click', () => this.cb.onResetBatch());

    this.els.btnFuelDyno.addEventListener('click', () => this.cb.onFuelDyno());
    this.els.btnFuelMode.addEventListener('click', () => this.cb.onToggleFuelMode());
    this.els.btnStartEngine.addEventListener('click', () => this.cb.onToggleEngine());
    this.els.sliderThrottle.addEventListener('input', (e) => {
      this.cb.onSetThrottle(Number(e.target.value) / 100);
    });
    this.els.sliderLoad.addEventListener('input', (e) => {
      this.cb.onSetLoad(Number(e.target.value));
    });

    this.els.btnMolecule.addEventListener('click', () => {
      const active = this.cb.onToggleMolecule();
      this.els.btnMolecule.classList.toggle('active', active);
    });
    this.els.btnFocus3d.addEventListener('click', () => {
      const focused = document.body.classList.toggle('focus-3d');
      this.els.btnFocus3d.classList.toggle('active', focused);
    });
    this.els.btnOpenSettings.addEventListener('click', () => {
      this.syncSettingsUI();
      this.els.settingsModal.classList.remove('hidden');
    });
    this.els.btnCloseSettings.addEventListener('click', () => {
      this.els.settingsModal.classList.add('hidden');
    });
    this.els.btnResetSettings.addEventListener('click', () => {
      this.cb.onResetSettings();
      this.syncSettingsUI();
    });

    this.els.themeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.theme;
        const presets = {
          cozy: { exposure: 0.92, lightLevel: 0.95 },
          bright: { exposure: 1.12, lightLevel: 1.2 },
          focus: { exposure: 0.72, lightLevel: 0.65 }
        };
        const p = presets[t] || presets.cozy;
        this.cb.onUpdateSetting({ theme: t, exposure: p.exposure, lightLevel: p.lightLevel });
        this.syncSettingsUI();
      });
    });

    this.els.speedBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onUpdateSetting({ reactionSpeed: Number(btn.dataset.speed) });
        this.syncSettingsUI();
      });
    });

    this.els.setExposure.addEventListener('input', (e) => {
      this.cb.onUpdateSetting({ exposure: Number(e.target.value) });
      this.syncSettingsUI();
    });
    this.els.setLight.addEventListener('input', (e) => {
      this.cb.onUpdateSetting({ lightLevel: Number(e.target.value) / 100 });
      this.syncSettingsUI();
    });
    this.els.setShadows.addEventListener('change', (e) => {
      this.cb.onUpdateSetting({ shadows: e.target.checked });
    });
    this.els.setHighDpi.addEventListener('change', (e) => {
      this.cb.onUpdateSetting({ highDpi: e.target.checked });
    });
    this.els.setFov.addEventListener('input', (e) => {
      this.cb.onUpdateSetting({ fov: Number(e.target.value) });
      this.syncSettingsUI();
    });
    this.els.setSens.addEventListener('input', (e) => {
      this.cb.onUpdateSetting({ lookSens: Number(e.target.value) });
      this.syncSettingsUI();
    });
    this.els.setWalk.addEventListener('input', (e) => {
      this.cb.onUpdateSetting({ walkSpeed: Number(e.target.value) });
      this.syncSettingsUI();
    });
    this.els.setGoggle.addEventListener('change', (e) => {
      this.cb.onUpdateSetting({ goggleVignette: e.target.checked });
    });
    this.els.setVolume.addEventListener('input', (e) => {
      this.cb.onUpdateSetting({ masterVolume: Number(e.target.value) / 100 });
      this.syncSettingsUI();
    });

    this.els.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.els.btnResetAll.addEventListener('click', () => this.cb.onResetAll());

    this.els.qcRunBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onRunQCInstrument(btn.dataset.qc));
    });

    this.els.btnCert.addEventListener('click', () => this.openCertificate());
    this.els.btnCloseCert.addEventListener('click', () => this.els.certModal.classList.add('hidden'));
    this.els.btnDownloadCert.addEventListener('click', () => this._downloadCertificate());
    this.els.btnPrintCert.addEventListener('click', () => window.print());
  }

  hideLogin() {
    this.els.loginOverlay.classList.add('fade-out');
    this.els.canvas.classList.remove('blurred');
    setTimeout(() => {
      this.els.loginOverlay.classList.add('hidden');
    }, 550);
  }

  showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.classList.add('show'), 15);
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 3400);
  }

  setTooltip(text, x, y) {
    if (!text) {
      this.els.hoverTooltip.classList.add('hidden');
      return;
    }
    this.els.hoverTooltip.textContent = text;
    this.els.hoverTooltip.style.left = `${x + 14}px`;
    this.els.hoverTooltip.style.top = `${y + 14}px`;
    this.els.hoverTooltip.classList.remove('hidden');
  }

  updateHUD(mentorInfo, muted) {
    const st = this.state;
    const score = computeScore(st);
    const ppeCount = getPPECount(st);
    const ppeOk = isPPEComplete(st);

    // Top bar
    this.els.studentPill.textContent = st.student.loggedIn
      ? `${st.student.name} · ${st.student.nim}`
      : 'Menunggu Login Praktikan';
    this.els.scorePill.textContent = `SKOR: ${score}/100 (${score}%)`;
    this.els.btnMute.textContent = muted ? '🔇' : '🔊';

    // Goggle optical vignette & respirator HUD badge
    this.els.goggleOverlay.classList.toggle('active', st.ppe.goggles && st.student.loggedIn && st.settings.goggleVignette);
    this.els.respiratorBadge.classList.toggle('hidden', !st.ppe.respirator || !st.student.loggedIn);

    // Station tabs (Station A and Outdoor E are always unlocked)
    this.els.stationBtns.forEach((btn) => {
      const sId = btn.dataset.station;
      btn.classList.toggle('active', st.station === sId);
      btn.classList.toggle('locked', sId !== 'A' && sId !== 'E' && !ppeOk);
    });

    // Show context panel for current station
    this.els.panelA.classList.toggle('hidden', st.station !== 'A');
    this.els.panelB.classList.toggle('hidden', st.station !== 'B');
    this.els.panelC.classList.toggle('hidden', st.station !== 'C');
    this.els.panelD.classList.toggle('hidden', st.station !== 'D');

    // Station D QC readouts
    const q = st.qcLab;
    this.els.qcValVisc.textContent = q.viscosityCst !== null ? `${q.viscosityCst} cSt` : '—';
    this.els.qcValFlash.textContent = q.flashPointC !== null ? `${q.flashPointC} °C` : '—';
    this.els.qcValCal.textContent = q.calorificMjKg !== null ? `${q.calorificMjKg} MJ/kg` : '—';
    this.els.qcValGcms.textContent = q.fameGcPercent !== null ? `${q.fameGcPercent}%` : '—';

    // PPE cards
    this.els.ppeCounter.textContent = `${ppeCount} / 5 APD`;
    this.els.ppeCounter.className = `badge ${ppeOk ? 'ok' : 'warn'}`;
    this.els.btnGoLab.disabled = !ppeOk;
    this.els.ppeGrid.querySelectorAll('.ppe-card').forEach((card) => {
      const eq = st.ppe[card.dataset.ppe];
      card.classList.toggle('equipped', eq);
      card.querySelector('.ppe-status').textContent = eq ? 'Terpasang ✓' : 'Pasang';
    });

    // Station B controls & readouts
    const f = st.flask;
    const s = st.sepFunnel;
    this.els.sliderTemp.value = Math.round(f.targetTempC);
    this.els.valTemp.textContent = `${Math.round(f.targetTempC)} °C`;
    this.els.sliderRpm.value = Math.round(f.stirRpm);
    this.els.valRpm.textContent = `${Math.round(f.stirRpm)} RPM`;
    this.els.btnCondenser.textContent = f.condenserOn ? '💧 Kondensor: AKTIF' : '💧 Nyalakan Kondensor';
    this.els.btnCondenser.classList.toggle('active-green', f.condenserOn);

    this.els.chemFfa.textContent = `${f.ffa.toFixed(2)}%`;
    this.els.chemFfa.className = f.ffa < 2.0 ? 'val ok' : 'val warn';
    this.els.chemRatio.textContent = `${getMolarRatio(f).toFixed(1)} : 1`;
    this.els.chemConv.textContent = `${f.fameConversion.toFixed(1)}%`;
    this.els.chemPurity.textContent = s.hasMixture ? `${s.b100Purity.toFixed(1)}%` : '—';

    this.els.btnTransferSep.disabled = getFlaskTotalMl(f) < 50 || s.hasMixture;
    this.els.btnShakeSep.disabled = !s.washed || s.shaken;
    this.els.btnStopcock.disabled = !s.hasMixture || (s.glycerolDrained && (!s.washed || s.washDrained));
    this.els.btnStopcock.textContent = s.stopcockOpen ? '🚰 Tutup Keran Stopcock' : '🚰 Buka Keran Stopcock';
    this.els.btnCheckPh.disabled = !s.washDrained || s.qcVerified;
    this.els.btnCollectB100.disabled = !s.washDrained || s.b100CollectedMl >= 50;

    // Station C Dyno gauges
    const d = st.dyno;
    this.els.btnFuelDyno.disabled = s.b100CollectedMl < 50 || d.fuelLoaded;
    this.els.btnFuelMode.textContent = d.fuelMode === 'B0'
      ? '⚖️ Mode Uji: Solar Fosil (B0)'
      : '⚖️ Mode Uji: Biodiesel (B100)';
    this.els.btnFuelMode.classList.toggle('active-green', d.fuelMode === 'B100');
    this.els.btnStartEngine.disabled = !d.fuelLoaded && d.fuelMode !== 'B0';
    this.els.btnStartEngine.textContent = d.running ? '⏹ MATIKAN MESIN' : '▶ START ENGINE';
    this.els.btnStartEngine.classList.toggle('danger', d.running);

    this.els.valThrottle.textContent = `${Math.round(d.throttle * 100)}%`;
    this.els.valLoad.textContent = `${Math.round(d.loadNm)} Nm`;
    this.els.gaugeRpm.textContent = Math.round(d.rpm);
    this.els.gaugeTorque.textContent = d.torqueNm.toFixed(1);
    this.els.gaugePower.textContent = d.powerHp.toFixed(1);
    this.els.gaugeTemp.textContent = `${Math.round(d.exhaustTempC)} °C`;
    this.els.gaugeCo.textContent = `${d.coPercent.toFixed(2)}%`;
    this.els.gaugeSoot.textContent = `${d.sootMgM3.toFixed(1)} mg/m³`;

    if (d.stalled) {
      this.els.dynoDiagBox.classList.remove('hidden');
      this.els.dynoDiagBox.textContent = `⚠ DIAGNOSIS MESIN: ${d.diagnosticMsg}`;
    } else {
      this.els.dynoDiagBox.classList.add('hidden');
    }

    this.els.btnCert.classList.toggle('hidden', !d.testPassed);

    // Mentor Panel
    if (mentorInfo) {
      this.els.mentorPhase.textContent = mentorInfo.phase;
      this.els.mentorTitle.textContent = mentorInfo.title;
      this.els.mentorInstruction.textContent = mentorInfo.instruction;
      this.els.mentorScience.textContent = mentorInfo.science;
      this.els.mentorEq.textContent = mentorInfo.equation;
      this.els.mentorCard.classList.toggle('warning', Boolean(mentorInfo.isWarning));
      this.els.mentorProgress.style.width = `${score}%`;

      if (f.saponified) {
        this.els.mentorActionBox.innerHTML = `<button class="btn-warn-full" id="mentor-quick-reset">↺ Bilas Reaktor &amp; Ulangi Batch</button>`;
        document.getElementById('mentor-quick-reset')?.addEventListener('click', () => this.cb.onResetBatch());
      } else if (mentorInfo.recommendedStation && mentorInfo.recommendedStation !== st.station && isPPEComplete(st)) {
        this.els.mentorActionBox.innerHTML = `<button class="btn-go-station" id="mentor-quick-walk">🚶 Jalan ke Stasiun ${mentorInfo.recommendedStation}</button>`;
        document.getElementById('mentor-quick-walk')?.addEventListener('click', () => this.cb.onSelectStation(mentorInfo.recommendedStation));
      } else {
        this.els.mentorActionBox.innerHTML = '';
      }
    }
  }

  /**
   * Projects THIX-style floating telemetry tags & balanced chemical equations into 2D screen space
   */
  updateFloatingCallouts(camera) {
    const st = this.state;
    if (!st.student.loggedIn) {
      this.els.calloutEq.classList.add('hidden');
      this.els.calloutFlask.classList.add('hidden');
      this.els.calloutSep.classList.add('hidden');
      this.els.calloutDyno.classList.add('hidden');
      return;
    }

    const projectToScreen = (worldPos) => {
      const v = worldPos.clone().project(camera);
      if (v.z > 1) return null;
      return {
        x: (v.x * 0.5 + 0.5) * window.innerWidth,
        y: (-v.y * 0.5 + 0.5) * window.innerHeight
      };
    };

    const f = st.flask;
    const totalMl = getFlaskTotalMl(f);

    // 1. Floating Equation above 3-Neck Flask (when in Station B)
    if (st.station === 'B' && totalMl > 10) {
      const pEq = projectToScreen(new THREE.Vector3(0.25, 1.72, -0.72));
      if (pEq) {
        this.els.calloutEq.classList.remove('hidden');
        this.els.calloutEq.style.left = `${pEq.x}px`;
        this.els.calloutEq.style.top = `${pEq.y}px`;
        if (f.saponified) {
          this.els.calloutEq.textContent = '⚠ RCOOH + NaOH → RCOONa (Sabun) + H₂O';
        } else if (f.ffa >= 2.0) {
          this.els.calloutEq.textContent = 'RCOOH + CH₃OH ⇌ RCOOCH₃ + H₂O  (H₂SO₄, 60°C)';
        } else {
          this.els.calloutEq.textContent = 'TG + 3 CH₃OH ⇌ 3 RCOOCH₃ (FAME) + Gliserol';
        }
      }
    } else {
      this.els.calloutEq.classList.add('hidden');
    }

    // 2. Numeric Telemetry Tag beside 3-Neck Flask
    if (st.station === 'B') {
      const pFlask = projectToScreen(new THREE.Vector3(-0.08, 1.24, -0.68));
      if (pFlask) {
        this.els.calloutFlask.classList.remove('hidden');
        this.els.calloutFlask.style.left = `${pFlask.x}px`;
        this.els.calloutFlask.style.top = `${pFlask.y}px`;
        this.els.calloutFlask.innerHTML = `
          <div><strong>Labu Reaktor</strong></div>
          <div>Suhu: <b>${f.tempC.toFixed(1)} °C</b> · Vol: <b>${Math.round(totalMl)} mL</b></div>
          <div>Massa: <b>${getFlaskMassG(f).toFixed(1)} g</b> · FFA: <b class="${f.ffa < 2 ? 'ok' : 'warn'}">${f.ffa.toFixed(1)}%</b></div>
        `;
      }
    } else {
      this.els.calloutFlask.classList.add('hidden');
    }

    // 3. Telemetry Tag beside Separatory Funnel
    const s = st.sepFunnel;
    if (st.station === 'B' && s.hasMixture) {
      const pSep = projectToScreen(new THREE.Vector3(1.68, 1.48, -0.72));
      if (pSep) {
        this.els.calloutSep.classList.remove('hidden');
        this.els.calloutSep.style.left = `${pSep.x}px`;
        this.els.calloutSep.style.top = `${pSep.y}px`;
        this.els.calloutSep.innerHTML = `
          <div><strong>Corong Pisah</strong></div>
          <div>FAME Atas: <b>${Math.round(s.fameMl)} mL</b></div>
          <div>Bawah: <b>${Math.round(s.glycerolMl + s.waterMl)} mL</b> · Kemurnian: <b>${s.b100Purity.toFixed(0)}%</b></div>
        `;
      }
    } else {
      this.els.calloutSep.classList.add('hidden');
    }

    // 4. Floating Telemetry beside Diesel Engine at Station C
    const d = st.dyno;
    if (st.station === 'C') {
      const pDyno = projectToScreen(new THREE.Vector3(6.05, 1.85, -0.72));
      if (pDyno) {
        this.els.calloutDyno.classList.remove('hidden');
        this.els.calloutDyno.style.left = `${pDyno.x}px`;
        this.els.calloutDyno.style.top = `${pDyno.y}px`;
        this.els.calloutDyno.innerHTML = `
          <div><strong>Mesin Diesel B100</strong></div>
          <div><b>${Math.round(d.rpm)} RPM</b> · <b>${d.powerHp.toFixed(1)} HP</b></div>
          <div>Gas Buang: <b>${Math.round(d.exhaustTempC)} °C</b> · Jelaga: <b>${d.sootMgM3.toFixed(1)} mg/m³</b></div>
        `;
      }
    } else {
      this.els.calloutDyno.classList.add('hidden');
    }
  }

  syncSettingsUI() {
    const cfg = this.state.settings;
    this.els.setExposure.value = cfg.exposure;
    this.els.valSetExposure.textContent = cfg.exposure.toFixed(2);
    this.els.setLight.value = Math.round(cfg.lightLevel * 100);
    this.els.valSetLight.textContent = `${Math.round(cfg.lightLevel * 100)}%`;
    this.els.setShadows.checked = cfg.shadows;
    this.els.setHighDpi.checked = cfg.highDpi;
    this.els.setFov.value = cfg.fov;
    this.els.valSetFov.textContent = `${cfg.fov}°`;
    this.els.setSens.value = cfg.lookSens;
    this.els.valSetSens.textContent = `${cfg.lookSens.toFixed(1)}x`;
    this.els.setWalk.value = cfg.walkSpeed;
    this.els.valSetWalk.textContent = `${cfg.walkSpeed.toFixed(1)} m/s`;
    this.els.setGoggle.checked = cfg.goggleVignette;
    this.els.setVolume.value = Math.round(cfg.masterVolume * 100);
    this.els.valSetVolume.textContent = `${Math.round(cfg.masterVolume * 100)}%`;

    this.els.themeBtns.forEach((b) => b.classList.toggle('active', b.dataset.theme === cfg.theme));
    this.els.speedBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === cfg.reactionSpeed));
  }

  updateMinimap(playerPos, yaw) {
    if (!this.state.student.loggedIn) {
      this.els.minimapWrap.classList.add('hidden');
      return;
    }
    this.els.minimapWrap.classList.remove('hidden');

    const canvas = this.els.minimapCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, W, H);

    // Map world bounds (x: -14..26, z: -6..22) -> canvas
    const toMapX = (wx) => ((wx + 14) / 40) * W;
    const toMapY = (wz) => ((wz + 6) / 28) * H;

    // Campus grass & road
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, W, H);

    // Asphalt Road (z: 11.2..18.4)
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, toMapY(11.2), W, toMapY(18.4) - toMapY(11.2));
    ctx.strokeStyle = '#eab308';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(0, toMapY(14.8));
    ctx.lineTo(W, toMapY(14.8));
    ctx.stroke();
    ctx.setLineDash([]);

    // Lab Building Footprint (x: -7.8..16.2, z: -2.9..4.9)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(toMapX(-7.8), toMapY(-2.9), toMapX(16.2) - toMapX(-7.8), toMapY(4.9) - toMapY(-2.9));
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(toMapX(-7.8), toMapY(-2.9), toMapX(16.2) - toMapX(-7.8), toMapY(4.9) - toMapY(-2.9));

    // Room dividers
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.beginPath();
    ctx.moveTo(toMapX(3.25), toMapY(-2.9)); ctx.lineTo(toMapX(3.25), toMapY(4.9));
    ctx.moveTo(toMapX(10.6), toMapY(-2.9)); ctx.lineTo(toMapX(10.6), toMapY(4.9));
    ctx.stroke();

    // Outdoor B100 Tanker & Silos
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(toMapX(0.5), toMapY(11.6), 16, 7);
    ctx.fillStyle = '#f59e0b';
    [0.5, 3.5, 6.5].forEach((sz) => {
      ctx.beginPath();
      ctx.arc(toMapX(22), toMapY(sz), 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Station markers
    [
      { x: -4.05, z: 1.55, c: '#38bdf8', t: 'A' },
      { x: 0.45, z: 1.42, c: '#10b981', t: 'B' },
      { x: 6.0, z: 1.75, c: '#f59e0b', t: 'C' },
      { x: 12.8, z: 1.55, c: '#a855f7', t: 'D' },
      { x: -4.2, z: 7.6, c: '#22d3ee', t: 'E' }
    ].forEach((m) => {
      ctx.fillStyle = m.c;
      ctx.beginPath();
      ctx.arc(toMapX(m.x), toMapY(m.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player Directional Arrow (GTA blip)
    const px = toMapX(playerPos.x);
    const py = toMapY(playerPos.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const zoneNames = {
      A: 'Stasiun A · Loket APD',
      B: 'Stasiun B · Meja Reaksi',
      C: 'Stasiun C · Dyno Bay',
      D: 'Stasiun D · Lab QC',
      E: 'Open World · Kampus'
    };
    this.els.minimapZone.textContent = zoneNames[this.state.station] || 'Kampus';
  }

  openCertificate() {
    this._renderCertificateCanvas();
    this.els.certModal.classList.remove('hidden');
  }

  _renderCertificateCanvas() {
    const canvas = this.els.certCanvas;
    const ctx = canvas.getContext('2d');
    const st = this.state;

    // Clean academic gold/navy certificate background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1200, 820);

    // Double ornamental border
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, 1152, 772);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 1112, 732);

    // Top Header Band
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(44, 44, 1112, 136);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIRTUAL CHEMICAL & AUTOMOTIVE ENGINEERING LABORATORY', 600, 96);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px "Segoe UI", sans-serif';
    ctx.fillText('SERTIFIKAT HASIL PRAKTIKUM BIODIESEL B100', 600, 148);

    ctx.fillStyle = '#475569';
    ctx.font = '22px "Segoe UI", sans-serif';
    ctx.fillText('Diberikan sebagai bukti kelulusan praktikum Esterifikasi, Transesterifikasi & Uji Dynamometer kepada:', 600, 238);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 46px "Segoe UI", sans-serif';
    ctx.fillText(st.student.name || 'Praktikan', 600, 306);

    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 24px "Consolas", monospace';
    ctx.fillText(`NIM / Kelas: ${st.student.nim || '-'}`, 600, 348);

    // Results Grid
    const boxY = 400;
    const qcExtra = st.qcLab.viscometerDone
      ? `${st.qcLab.viscosityCst} cSt / ${st.qcLab.flashPointC || '164'}°C`
      : `${st.dyno.coPercent.toFixed(2)}% / ${st.dyno.sootMgM3.toFixed(1)} mg/m³`;
    const qcLabel = st.qcLab.viscometerDone ? 'Viskositas / Flash Pt' : 'Emisi CO / Jelaga';
    const metrics = [
      { label: 'Kadar FFA Akhir', val: `${st.sepFunnel.b100FFA.toFixed(2)}% (SNI < 2%)` },
      { label: 'Kemurnian FAME B100', val: `${(st.qcLab.fameGcPercent || st.sepFunnel.b100Purity.toFixed(1))}%` },
      { label: 'Daya Puncak Dyno', val: `${st.dyno.peakPowerHp.toFixed(1)} HP` },
      { label: 'Torsi Puncak Dyno', val: `${st.dyno.peakTorqueNm.toFixed(1)} Nm` },
      { label: qcLabel, val: qcExtra },
      { label: 'Skor Praktikum', val: `${st.score} / 100 (LULUS)` }
    ];

    metrics.forEach((m, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 110 + col * 340;
      const y = boxY + row * 110;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 300, 88, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748b';
      ctx.font = '18px "Segoe UI", sans-serif';
      ctx.fillText(m.label, x + 18, y + 32);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.fillText(m.val, x + 18, y + 66);
    });

    // Verification Stamp
    ctx.save();
    ctx.translate(970, 680);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#059669';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText('SNI 7182:2015', 0, -6);
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.fillText('VERIFIED', 0, 22);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '18px "Segoe UI", sans-serif';
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    ctx.fillText(`Tanggal Pengesahan: ${dateStr}`, 110, 695);
    ctx.fillText('BioDiesel Lab 3D Simulator · Esterification & B100 Dyno System', 110, 725);
  }

  _downloadCertificate() {
    const link = document.createElement('a');
    const safeName = (this.state.student.name || 'Praktikan').replace(/[^a-z0-9]/gi, '_');
    link.download = `Sertifikat_B100_${safeName}.png`;
    link.href = this.els.certCanvas.toDataURL('image/png');
    link.click();
  }
}
