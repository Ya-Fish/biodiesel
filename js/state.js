/**
 * Central Simulation State & Chemical Engineering Kinetics Model
 * Models 2-stage Biodiesel production:
 *  1) Acid-catalyzed Esterification (H2SO4, 60°C) reducing High-FFA WCO (12.5% -> < 1.5%)
 *  2) Base-catalyzed Transesterification (NaOH, 60°C, 6:1 molar ratio) -> FAME (B100) + Glycerol
 *  3) Liquid-Liquid Separation, Warm-Water Washing & Drying -> SNI 7182 B100
 *  4) Diesel Engine Dynamometer performance & emissions evaluation
 */

export const REAGENT_CATALOG = {
  wco: {
    id: 'wco',
    name: 'Minyak Jelantah (WCO)',
    formula: 'RCOOH + TG (FFA 12.5%)',
    pourMl: 250,
    massPerMl: 0.91,
    color: 0x713f12,
    hex: '#713f12',
    badge: 'High-FFA Feedstock'
  },
  methanol: {
    id: 'methanol',
    name: 'Metanol (CH₃OH)',
    formula: 'CH₃OH (99.8%)',
    pourMl: 60,
    massPerMl: 0.792,
    color: 0xe0f2fe,
    hex: '#bae6fd',
    badge: 'Reaktan Alkohol'
  },
  h2so4: {
    id: 'h2so4',
    name: 'Katalis Asam (H₂SO₄)',
    formula: 'H₂SO₄ 98%',
    pourMl: 5,
    massPerMl: 1.84,
    color: 0xfef9c3,
    hex: '#fef08a',
    badge: 'Katalis Esterifikasi'
  },
  naoh: {
    id: 'naoh',
    name: 'Katalis Basa (NaOH)',
    formula: 'NaOH / Metoksida',
    pourMl: 10,
    massPerMl: 1.05,
    color: 0xf1f5f9,
    hex: '#e2e8f0',
    badge: 'Katalis Transesterifikasi'
  },
  water: {
    id: 'water',
    name: 'Akuades Hangat (H₂O)',
    formula: 'H₂O (55 °C)',
    pourMl: 80,
    massPerMl: 0.985,
    color: 0xbae6fd,
    hex: '#7dd3fc',
    badge: 'Pencucian B100'
  }
};

export const PPE_ITEMS = [
  {
    id: 'labCoat',
    name: 'Jas Lab Putih',
    short: 'Jas Lab',
    desc: 'Melindungi tubuh & lengan dari percikan asam sulfat dan minyak panas.',
    icon: '🥼'
  },
  {
    id: 'goggles',
    name: 'Kacamata Safety Transparan',
    short: 'Goggles',
    desc: 'Pelindung mata polikarbonat anti-embun terhadap uap metanol & NaOH.',
    icon: '🥽'
  },
  {
    id: 'respirator',
    name: 'Masker Respirator Kimia',
    short: 'Respirator',
    desc: 'Filter karbon aktif ganda untuk uap organik metanol & gas buang diesel.',
    icon: '😷'
  },
  {
    id: 'gloves',
    name: 'Sarung Tangan Nitril Biru',
    short: 'Sarung Nitril',
    desc: 'Tahan bahan kimia korosif & pelarut organik saat menuang reagen.',
    icon: '🧤'
  },
  {
    id: 'earmuffs',
    name: 'Pelindung Telinga (Earmuff)',
    short: 'Earmuff',
    desc: 'Redam kebisingan ruang uji mesin diesel dynamometer (> 85 dB).',
    icon: '🎧'
  }
];

export function createInitialState() {
  return {
    student: {
      name: '',
      nim: '',
      loggedIn: false
    },
    station: 'A', // 'A' = PPE, 'B' = Chemical Bench, 'C' = Dyno Bay
    ppe: {
      labCoat: false,
      goggles: false,
      respirator: false,
      gloves: false,
      earmuffs: false
    },
    activePour: null,
    flask: {
      wcoMl: 0,
      methanolMl: 0,
      h2so4Ml: 0,
      naohMl: 0,
      tempC: 25.0,
      targetTempC: 25.0,
      stirRpm: 0,
      condenserOn: false,
      ffa: 12.5,
      fameConversion: 0.0,
      esterificationProgress: 0.0,
      transesterificationProgress: 0.0,
      saponified: false,
      saponificationSeverity: 0.0,
      reactionTimeSec: 0,
      evaporationLossMl: 0
    },
    sepFunnel: {
      hasMixture: false,
      totalMl: 0,
      fameMl: 0,
      glycerolMl: 0,
      waterMl: 0,
      settlingProgress: 0.0,
      stopcockOpen: false,
      glycerolDrained: false,
      washed: false,
      shaken: false,
      washDrained: false,
      dried: false,
      qcVerified: false,
      b100CollectedMl: 0,
      b100Purity: 0.0,
      b100FFA: 12.5,
      saponified: false
    },
    dyno: {
      fuelMode: 'B100', // 'B100' or 'B0' (Fossil Diesel comparison)
      fuelTankMl: 0,
      fuelLoaded: false,
      fuelQualityOk: false,
      diagnosticMsg: '',
      running: false,
      stalled: false,
      throttle: 0.28,
      loadNm: 45,
      rpm: 0,
      torqueNm: 0,
      powerHp: 0,
      exhaustTempC: 30.0,
      coPercent: 0.0,
      sootMgM3: 0.0,
      peakPowerHp: 0,
      peakTorqueNm: 0,
      testTimeSec: 0,
      testPassed: false
    },
    qcLab: {
      viscometerDone: false,
      flashDone: false,
      calorimeterDone: false,
      gcmsDone: false,
      viscosityCst: null,
      flashPointC: null,
      calorificMjKg: null,
      fameGcPercent: null
    },
    score: 0,
    mentorCollapsed: false,
    alerts: [],
    settings: {
      theme: 'cozy',
      exposure: 0.92,
      lightLevel: 0.95,
      shadows: true,
      highDpi: true,
      fov: 56,
      lookSens: 1.0,
      walkSpeed: 2.6,
      goggleVignette: true,
      masterVolume: 1.0,
      reactionSpeed: 1
    }
  };
}

export function getPPECount(state) {
  return Object.values(state.ppe).filter(Boolean).length;
}

export function isPPEComplete(state) {
  return getPPECount(state) === PPE_ITEMS.length;
}

export function getFlaskTotalMl(flask) {
  return Math.max(0, flask.wcoMl + flask.methanolMl + flask.h2so4Ml + flask.naohMl - flask.evaporationLossMl);
}

export function getFlaskMassG(flask) {
  const mWco = flask.wcoMl * REAGENT_CATALOG.wco.massPerMl;
  const mMeoh = Math.max(0, flask.methanolMl - flask.evaporationLossMl) * REAGENT_CATALOG.methanol.massPerMl;
  const mH2so4 = flask.h2so4Ml * REAGENT_CATALOG.h2so4.massPerMl;
  const mNaoh = flask.naohMl * REAGENT_CATALOG.naoh.massPerMl;
  return mWco + mMeoh + mH2so4 + mNaoh;
}

/**
 * Computes molar ratio of Methanol : Triglyceride/FFA oil phase
 */
export function getMolarRatio(flask) {
  if (flask.wcoMl <= 1) return 0;
  // WCO ~ 860 g/mol avg, Methanol 32.04 g/mol
  const oilMol = (flask.wcoMl * 0.91) / 860;
  const meohMol = (Math.max(0, flask.methanolMl - flask.evaporationLossMl) * 0.792) / 32.04;
  return oilMol > 0 ? meohMol / oilMol : 0;
}

/**
 * Advances chemical reaction physics & thermodynamics in real-time
 */
export function stepChemistry(state, dt) {
  const f = state.flask;

  // Thermal inertia toward hotplate target temperature
  const heatRate = f.targetTempC > f.tempC ? 5.5 : 2.2;
  f.tempC += (f.targetTempC - f.tempC) * Math.min(1, dt * heatRate * 0.35);

  // Methanol evaporation hazard if heated > 64°C without condenser
  if (f.methanolMl > 5 && f.tempC > 64 && !f.condenserOn) {
    const loss = dt * 1.4 * ((f.tempC - 62) / 10);
    f.evaporationLossMl = Math.min(f.methanolMl * 0.75, f.evaporationLossMl + loss);
  }

  const hasOil = f.wcoMl >= 100;
  const hasMeoh = (f.methanolMl - f.evaporationLossMl) >= 30;
  const hasH2SO4 = f.h2so4Ml >= 2;
  const hasNaOH = f.naohMl >= 4;
  const stirFactor = f.stirRpm >= 250 ? Math.min(1.25, f.stirRpm / 500) : 0.12;

  // Saponification check: adding NaOH while FFA >= 2.0% causes soap formation!
  if (hasOil && hasNaOH && f.ffa >= 2.0) {
    f.saponified = true;
    f.saponificationSeverity = Math.min(1.0, f.saponificationSeverity + dt * 0.35 * stirFactor);
  }

  const speedMult = state.settings?.reactionSpeed || 1;
  // Stage 1: Acid Esterification (FFA 12.5% -> ~1.1%)
  // Optimal: 55-64°C, condenser on, H2SO4 + Methanol + WCO
  if (hasOil && hasMeoh && hasH2SO4 && !f.saponified && f.esterificationProgress < 1.0) {
    const tempWindow = f.tempC >= 52 && f.tempC <= 68 ? 1.0 : Math.max(0.08, (f.tempC - 25) / 55);
    const rate = 0.095 * tempWindow * stirFactor * (f.condenserOn ? 1.0 : 0.65) * speedMult;
    f.esterificationProgress = Math.min(1.0, f.esterificationProgress + dt * rate);
    // Smooth exponential drop of FFA from 12.5% down to 1.05%
    f.ffa = 12.5 - (12.5 - 1.05) * Math.pow(f.esterificationProgress, 0.82);
    f.reactionTimeSec += dt;
  }

  // Stage 2: Base Transesterification (TG + 3 CH3OH -> 3 FAME + Glycerol)
  // Requires FFA < 2.0%, NaOH, enough total Methanol (ideally >= 100 mL total or molar ratio >= 5.5)
  if (hasOil && hasMeoh && hasNaOH && !f.saponified && f.ffa < 2.0 && f.transesterificationProgress < 1.0) {
    const molarRatio = getMolarRatio(f);
    const ratioBoost = molarRatio >= 5.0 ? 1.0 : Math.max(0.35, molarRatio / 5.5);
    const tempWindow = f.tempC >= 54 && f.tempC <= 66 ? 1.0 : Math.max(0.1, (f.tempC - 25) / 55);
    const rate = 0.092 * tempWindow * stirFactor * ratioBoost * (f.condenserOn ? 1.0 : 0.7) * speedMult;
    f.transesterificationProgress = Math.min(1.0, f.transesterificationProgress + dt * rate);
    f.fameConversion = Math.min(98.4, f.transesterificationProgress * 98.4);
    f.reactionTimeSec += dt;
  }
}

/**
 * Transfers reacted mixture from 3-Neck Flask to Separatory Funnel
 */
export function transferToSeparatoryFunnel(state) {
  const f = state.flask;
  const s = state.sepFunnel;
  const total = getFlaskTotalMl(f);
  if (total < 50) return false;

  s.hasMixture = true;
  s.totalMl = total;
  s.saponified = f.saponified;
  s.b100FFA = f.ffa;

  const convRatio = f.fameConversion / 100;
  if (f.saponified) {
    // Emulsified soap-gel mixture
    s.fameMl = total * 0.32;
    s.glycerolMl = total * 0.68;
  } else {
    // Realistic FAME (~84% of reacted volume) + Glycerol (~16% of volume)
    const fameFraction = 0.45 + 0.39 * convRatio;
    s.fameMl = total * fameFraction;
    s.glycerolMl = total - s.fameMl;
  }

  s.waterMl = 0;
  s.settlingProgress = 0;
  s.stopcockOpen = false;
  s.glycerolDrained = false;
  s.washed = false;
  s.washDrained = false;
  s.dried = false;
  s.b100Purity = f.saponified ? 22 : Math.round(52 + convRatio * 34);
  return true;
}

/**
 * Advances density settling & stopcock draining in Separatory Funnel
 */
export function stepSeparation(state, dt) {
  const s = state.sepFunnel;
  if (!s.hasMixture) return;

  // Settling into two distinct density layers (FAME 0.88 vs Glycerol 1.26 / Water 1.00)
  if (s.settlingProgress < 1.0 && !s.saponified) {
    s.settlingProgress = Math.min(1.0, s.settlingProgress + dt * 0.28);
  } else if (s.saponified) {
    s.settlingProgress = Math.min(0.35, s.settlingProgress + dt * 0.08);
  }

  // Draining bottom layer when stopcock is open
  if (s.stopcockOpen) {
    if (!s.glycerolDrained && s.glycerolMl > 0) {
      const drain = Math.min(s.glycerolMl, dt * 28);
      s.glycerolMl -= drain;
      s.totalMl = Math.max(0, s.totalMl - drain);
      if (s.glycerolMl <= 0.5) {
        s.glycerolMl = 0;
        s.glycerolDrained = true;
        s.stopcockOpen = false;
        s.b100Purity = s.saponified ? 28 : Math.min(95, s.b100Purity + 8);
      }
    } else if (s.washed && !s.washDrained && s.waterMl > 0) {
      const drain = Math.min(s.waterMl, dt * 32);
      s.waterMl -= drain;
      s.totalMl = Math.max(0, s.totalMl - drain);
      if (s.waterMl <= 0.5) {
        s.waterMl = 0;
        s.washDrained = true;
        s.dried = true;
        s.stopcockOpen = false;
        s.b100Purity = s.saponified ? 32 : Math.min(99.2, 92 + (state.flask.fameConversion / 100) * 7.2);
      }
    }
  }
}

/**
 * Advances Diesel Engine Dynamometer physics, torque/HP curves, and exhaust emissions
 */
export function stepDynoEngine(state, dt) {
  const d = state.dyno;
  if (!d.fuelLoaded) {
    d.rpm += (0 - d.rpm) * Math.min(1, dt * 4);
    d.torqueNm = 0;
    d.powerHp = 0;
    d.exhaustTempC += (30 - d.exhaustTempC) * Math.min(1, dt * 1.5);
    d.coPercent = 0;
    d.sootMgM3 = 0;
    return;
  }

  if (!d.running) {
    d.rpm += (0 - d.rpm) * Math.min(1, dt * 3.5);
    d.torqueNm *= Math.max(0, 1 - dt * 4);
    d.powerHp = (d.torqueNm * d.rpm) / 7127;
    d.exhaustTempC += (35 - d.exhaustTempC) * Math.min(1, dt * 0.8);
    d.coPercent *= Math.max(0, 1 - dt * 3);
    d.sootMgM3 *= Math.max(0, 1 - dt * 3);
    return;
  }

  if (d.fuelMode === 'B0') {
    // Fossil Diesel B0 comparison: slightly higher peak power but significantly higher CO & Soot
    const baseRpm = 780 + d.throttle * 2440;
    const loadDrag = d.loadNm * 1.8;
    const targetRpm = Math.max(720, baseRpm - loadDrag);
    d.rpm += (targetRpm - d.rpm) * Math.min(1, dt * 4.5);

    const normRpm = (d.rpm - 1900) / 1400;
    const curve = 1.0 - 0.23 * normRpm * normRpm;
    const targetTorque = (68 + d.throttle * 190 + d.loadNm * 0.56) * curve;
    d.torqueNm += (targetTorque - d.torqueNm) * Math.min(1, dt * 5);
    d.powerHp = (d.torqueNm * d.rpm) / 7127;

    const targetTemp = 185 + d.throttle * 260 + d.loadNm * 0.8;
    d.exhaustTempC += (targetTemp - d.exhaustTempC) * Math.min(1, dt * 1.6);

    d.coPercent = 0.34 + d.throttle * 0.42;
    d.sootMgM3 = 38.0 + d.throttle * 42.0 + (d.loadNm / 180) * 18.0;
    return;
  }

  if (d.fuelQualityOk) {
    // Pure SNI 7182 B100: Smooth combustion, high torque, clean low-soot exhaust
    const baseRpm = 780 + d.throttle * 2420; // 780 - 3200 RPM
    const loadDrag = d.loadNm * 1.85;
    const targetRpm = Math.max(720, baseRpm - loadDrag);
    d.rpm += (targetRpm - d.rpm) * Math.min(1, dt * 4.5);

    // Diesel torque curve peaks around 1800-2200 RPM
    const normRpm = (d.rpm - 1900) / 1400;
    const curve = 1.0 - 0.24 * normRpm * normRpm;
    const targetTorque = (65 + d.throttle * 185 + d.loadNm * 0.55) * curve;
    d.torqueNm += (targetTorque - d.torqueNm) * Math.min(1, dt * 5);
    d.powerHp = (d.torqueNm * d.rpm) / 7127;

    const targetTemp = 165 + d.throttle * 240 + d.loadNm * 0.75;
    d.exhaustTempC += (targetTemp - d.exhaustTempC) * Math.min(1, dt * 1.6);

    // B100 oxygenated clean burn -> ultra-low CO & soot
    d.coPercent = 0.04 + d.throttle * 0.05;
    d.sootMgM3 = 4.2 + d.throttle * 7.5 + (d.loadNm / 180) * 4.0;

    d.peakPowerHp = Math.max(d.peakPowerHp, d.powerHp);
    d.peakTorqueNm = Math.max(d.peakTorqueNm, d.torqueNm);
    d.testTimeSec += dt;
    if (d.testTimeSec >= 4.0 && d.rpm >= 1400) {
      d.testPassed = true;
    }
  } else {
    // Contaminated fuel (High FFA / Soap / Glycerol): coughs, sputters, heavy black soot, then stalls
    d.testTimeSec += dt;
    if (d.testTimeSec < 4.2) {
      const stutter = Math.sin(d.testTimeSec * 19) * 260 + Math.cos(d.testTimeSec * 31) * 140;
      const targetRpm = Math.max(250, 880 - d.testTimeSec * 130 + stutter);
      d.rpm += (targetRpm - d.rpm) * Math.min(1, dt * 8);
      d.torqueNm = Math.max(0, 38 + Math.sin(d.testTimeSec * 15) * 25);
      d.powerHp = (d.torqueNm * d.rpm) / 7127;
      d.exhaustTempC += (260 - d.exhaustTempC) * Math.min(1, dt * 2.0);
      d.coPercent = 1.85 + Math.abs(Math.sin(d.testTimeSec * 7)) * 0.9;
      d.sootMgM3 = 145 + Math.abs(Math.cos(d.testTimeSec * 11)) * 65;
    } else {
      d.running = false;
      d.stalled = true;
      d.rpm = 0;
      d.torqueNm = 0;
      d.powerHp = 0;
    }
  }
}

export function computeScore(state) {
  let score = 0;
  // PPE (20 pts)
  score += getPPECount(state) * 4;
  // Stage 1: Esterification (20 pts)
  if (state.flask.wcoMl >= 100) score += 4;
  if (state.flask.condenserOn) score += 4;
  if (state.flask.esterificationProgress >= 0.9) score += 12;
  else score += Math.round(state.flask.esterificationProgress * 12);
  // Stage 2: Transesterification (20 pts)
  if (state.flask.naohMl > 0 && !state.flask.saponified) score += 5;
  score += Math.round(state.flask.transesterificationProgress * 15);
  // Stage 3: Separation & Washing (20 pts)
  if (state.sepFunnel.hasMixture) score += 5;
  if (state.sepFunnel.glycerolDrained) score += 5;
  if (state.sepFunnel.washDrained) score += 5;
  if (state.sepFunnel.b100CollectedMl >= 50) score += 5;
  // Stage 4: Dyno Test (20 pts)
  if (state.dyno.fuelLoaded) score += 5;
  if (state.dyno.running || state.dyno.testPassed) score += 5;
  if (state.dyno.testPassed) score += 10;

  state.score = Math.min(100, score);
  return state.score;
}
