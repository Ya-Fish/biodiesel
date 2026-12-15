import * as THREE from 'three';
import { isPPEComplete, PPE_ITEMS, getMolarRatio } from './state.js';

/**
 * Interactive Indonesian Mentor ("Panduan Belajar Cerdas")
 * Determines the exact next scientific step, provides deep chemical explanations,
 * balanced equations, and places the 3D Pulsing Target Ring on the exact object needed next.
 */
export function evaluateMentorStep(state, env, glassware, dyno) {
  const f = state.flask;
  const s = state.sepFunnel;
  const d = state.dyno;

  // Step 1: Equip all 5 PPE items at Station A
  if (!isPPEComplete(state)) {
    const missing = PPE_ITEMS.find((item) => !state.ppe[item.id]);
    let targetPos = null;
    if (state.station !== 'A') {
      targetPos = new THREE.Vector3(-4.0, 0.08, 1.55);
    } else if (missing && env.ppeModels[missing.id]) {
      targetPos = new THREE.Vector3();
      env.ppeModels[missing.id].getWorldPosition(targetPos);
      targetPos.y += 0.18;
    }
    return {
      stepNum: 1,
      totalSteps: 10,
      phase: 'Keselamatan K3',
      title: `Kenakan ${missing ? missing.name : 'APD Wajib'}`,
      instruction: state.station !== 'A'
        ? 'Klik waypoint biru Stasiun A (Loket APD) atau tombol Stasiun A.'
        : `Klik model 3D "${missing.name}" di rak APD atau pilih pada panel kanan.`,
      science: 'K3 Laboratorium wajib dipatuhi: Metanol mudah terbakar & beracun, H₂SO₄ & NaOH sangat korosif, dan ruang uji mesin diesel menghasilkan kebisingan > 85 dB.',
      equation: 'APD Lengkap = Syarat Wajib Akses Meja Reaksi',
      recommendedStation: 'A',
      targetPos
    };
  }

  // Error recovery: Saponification occurred
  if (f.saponified) {
    return {
      stepNum: 4,
      totalSteps: 10,
      phase: 'Peringatan Saponifikasi',
      title: 'Terbentuk Sabun! (FFA Masih ≥ 2%)',
      instruction: 'Klik tombol "Bilas Reaktor & Ulangi Batch" untuk memulai ulang dengan Esterifikasi Asam (H₂SO₄) terlebih dahulu.',
      science: 'Anda menambahkan basa NaOH saat kadar asam lemak bebas (FFA) masih ≥ 2%. Akibatnya NaOH bereaksi dengan FFA membentuk sabun (emulsi gel) yang menggagalkan pemisahan biodiesel.',
      equation: 'RCOOH + NaOH → RCOONa (Sabun) + H₂O',
      recommendedStation: 'B',
      targetPos: glassware.getFlaskWorldPos(),
      isWarning: true
    };
  }

  // Step 2: Move to Station B
  if (state.station === 'A' && f.wcoMl < 100) {
    return {
      stepNum: 2,
      totalSteps: 10,
      phase: 'Persiapan Reaktor',
      title: 'Berjalan ke Meja Reaksi Kimia (Stasiun B)',
      instruction: 'Gunakan WASD / tombol panah atau klik waypoint hijau di lantai untuk menuju Stasiun B.',
      science: 'Semua 5 APD telah terverifikasi di Smart Mirror! Anda kini diizinkan mengoperasikan reaktor esterifikasi dan bahan kimia.',
      equation: 'Akses Zona Kimia Terbuka ✓',
      recommendedStation: 'B',
      targetPos: new THREE.Vector3(0.45, 0.08, 1.42)
    };
  }

  // Step 3: Pour WCO (Minyak Jelantah)
  if (f.wcoMl < 100) {
    return {
      stepNum: 3,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: 'Tuang Minyak Jelantah (WCO) ke Labu Leher Tiga',
      instruction: 'Klik botol cokelat "Minyak Jelantah" (kiri meja) untuk menuang 250 mL WCO (FFA 12.5%).',
      science: 'Minyak jelantah memiliki kadar Asam Lemak Bebas (FFA) tinggi (~12.5%). Kadar FFA > 2% harus diturunkan terlebih dahulu melalui reaksi Esterifikasi Asam sebelum transesterifikasi.',
      equation: 'Feedstock: Trigliserida + RCOOH (FFA 12.5%)',
      recommendedStation: 'B',
      targetPos: glassware.getBottleWorldPos('wco')
    };
  }

  // Step 4: Turn on Reflux Condenser & Magnetic Stirrer
  if (!f.condenserOn) {
    return {
      stepNum: 4,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: 'Nyalakan Kondensor Refluks Pendingin',
      instruction: 'Klik Kondensor Refluks / Pompa Pendingin di atas labu agar air pendingin bersirkulasi.',
      science: 'Titik didih Metanol adalah 64.7 °C. Saat reaktor dipanaskan hingga 60 °C, kondensor refluks mengembunkan uap metanol agar kembali menetes ke dalam labu tanpa menguap hilang.',
      equation: 'CH₃OH(g) —[Kondensor]→ CH₃OH(l) (Refluks Tertutup)',
      recommendedStation: 'B',
      targetPos: glassware.getCondenserWorldPos()
    };
  }

  if (f.stirRpm < 300) {
    return {
      stepNum: 4,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: 'Aktifkan Pengaduk Magnetik (~550 RPM)',
      instruction: 'Klik knob hijau pada Hotplate (kanan) atau atur slider RPM menjadi 550 RPM.',
      science: 'Minyak dan metanol bersifat tidak saling melarutkan (immiscible). Pengadukan 550 RPM menciptakan pusaran (vortex) untuk memperluas bidang kontak reaksi.',
      equation: 'Mass Transfer ↑ · Pengadukan 550 RPM',
      recommendedStation: 'B',
      targetPos: glassware.getStirKnobWorldPos()
    };
  }

  // Step 5: Acid Esterification (Methanol + H2SO4 + 60°C)
  if (f.methanolMl < 45) {
    return {
      stepNum: 5,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: 'Tuang Metanol (CH₃OH) Tahap Esterifikasi',
      instruction: 'Klik botol "Metanol (CH₃OH)" untuk menambahkan 60 mL reaktan alkohol.',
      science: 'Metanol berlebih diperlukan untuk menggeser kesetimbangan reaksi esterifikasi ke arah kanan membentuk Metil Ester (FAME) dan air.',
      equation: 'RCOOH + CH₃OH ⇌ RCOOCH₃ + H₂O',
      recommendedStation: 'B',
      targetPos: glassware.getBottleWorldPos('methanol')
    };
  }

  if (f.h2so4Ml < 3) {
    return {
      stepNum: 5,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: 'Tambahkan Katalis Asam (H₂SO₄)',
      instruction: 'Klik botol "Asam Sulfat (H₂SO₄)" untuk mengkatalisis konversi FFA.',
      science: 'Asam sulfat (H₂SO₄) memprotonasi gugus karbonil pada asam lemak bebas (RCOOH), mempercepat serangan nukleofilik oleh metanol pada suhu 60 °C.',
      equation: 'RCOOH + CH₃OH —[H₂SO₄, 60°C]→ RCOOCH₃ + H₂O',
      recommendedStation: 'B',
      targetPos: glassware.getBottleWorldPos('h2so4')
    };
  }

  if (f.targetTempC < 55) {
    return {
      stepNum: 5,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: 'Atur Suhu Hotplate ke 60 °C',
      instruction: 'Klik knob biru suhu pada Hotplate (kiri) atau geser slider Suhu ke 60 °C.',
      science: 'Suhu optimal esterifikasi & transesterifikasi metanol adalah 60 °C: cukup panas untuk energi aktivasi reaksi, namun aman di bawah titik didih metanol (64.7 °C).',
      equation: 'T_opt = 60 °C < T_didih(CH₃OH) = 64.7 °C',
      recommendedStation: 'B',
      targetPos: glassware.getTempKnobWorldPos()
    };
  }

  if (f.ffa >= 2.0) {
    return {
      stepNum: 5,
      totalSteps: 10,
      phase: 'Tahap 1 · Esterifikasi',
      title: `Reaksi Esterifikasi Berjalan (FFA: ${f.ffa.toFixed(1)}% → < 2%)`,
      instruction: 'Pertahankan suhu ~60 °C dan pengadukan hingga kadar FFA turun di bawah 2.0%.',
      science: 'Asam lemak bebas sedang dikonversi menjadi metil ester. Pantau angka FFA melayang di samping labu hingga < 2.0% agar aman menuju Tahap 2.',
      equation: `RCOOH + CH₃OH ⇌ RCOOCH₃ + H₂O · Progres ${Math.round(f.esterificationProgress * 100)}%`,
      recommendedStation: 'B',
      targetPos: glassware.getFlaskWorldPos()
    };
  }

  // Step 6: Base Transesterification (Methanol 6:1 + NaOH @ 60°C)
  const molarRatio = getMolarRatio(f);
  if (molarRatio < 4.5 && f.transesterificationProgress < 0.9) {
    return {
      stepNum: 6,
      totalSteps: 10,
      phase: 'Tahap 2 · Transesterifikasi',
      title: 'Tambahkan Metanol untuk Rasio Molar 6:1',
      instruction: 'Klik botol "Metanol (CH₃OH)" sekali lagi untuk memenuhi stoikiometri transesterifikasi (rasio molar ≥ 6:1).',
      science: 'Karena FFA sudah < 2%, kita siap melakukan Transesterifikasi trigliserida. Secara stoikiometri 1 mol Trigliserida butuh 3 mol Metanol; rasio 6:1 memastikan konversi B100 maksimal (>96%).',
      equation: 'Trigliserida + 3 CH₃OH ⇌ 3 FAME (B100) + Gliserol',
      recommendedStation: 'B',
      targetPos: glassware.getBottleWorldPos('methanol')
    };
  }

  if (f.naohMl < 5) {
    return {
      stepNum: 6,
      totalSteps: 10,
      phase: 'Tahap 2 · Transesterifikasi',
      title: 'Tambahkan Katalis Basa (NaOH / Metoksida)',
      instruction: 'Klik botol "Natrium Hidroksida (NaOH)" untuk memulai reaksi transesterifikasi menjadi FAME (B100).',
      science: 'Ion metoksida (CH₃O⁻) dari NaOH + metanol bekerja jauh lebih cepat daripada katalis asam untuk memecah Trigliserida menjadi Metil Ester (B100) dan Gliserol.',
      equation: 'TG + 3 CH₃OH —[NaOH, 60°C]→ 3 RCOOCH₃ + C₃H₅(OH)₃',
      recommendedStation: 'B',
      targetPos: glassware.getBottleWorldPos('naoh')
    };
  }

  if (f.transesterificationProgress < 0.92) {
    return {
      stepNum: 6,
      totalSteps: 10,
      phase: 'Tahap 2 · Transesterifikasi',
      title: `Transesterifikasi Menjadi B100 (${f.fameConversion.toFixed(1)}%)`,
      instruction: 'Amati perubahan warna cairan menjadi keemasan dan pantau Konversi FAME hingga ≥ 92%.',
      science: 'Ikatan ester pada trigliserida diputus secara bertahap (TG → DG → MG → FAME + Gliserol) pada 60 °C dengan pengadukan konstan.',
      equation: `TG + 3 CH₃OH ⇌ 3 FAME + Gliserol · Konversi ${f.fameConversion.toFixed(1)}%`,
      recommendedStation: 'B',
      targetPos: glassware.getFlaskWorldPos()
    };
  }

  // Step 7: Transfer to Separatory Funnel
  if (!s.hasMixture) {
    return {
      stepNum: 7,
      totalSteps: 10,
      phase: 'Tahap 3 · Pemisahan',
      title: 'Pindahkan Produk ke Corong Pisah',
      instruction: 'Klik Corong Pisah di kanan meja (atau tombol "Pindahkan ke Corong Pisah") untuk dekantasi.',
      science: 'FAME (B100, densitas 0.88 g/cm³) tidak larut dengan produk samping Gliserol (densitas 1.26 g/cm³). Dalam corong pisah, gliserol akan mengendap di lapisan bawah.',
      equation: 'ρ(FAME) = 0.88 g/cm³ < ρ(Gliserol) = 1.26 g/cm³',
      recommendedStation: 'B',
      targetPos: glassware.getSepFunnelTopWorldPos()
    };
  }

  // Step 8: Settle & Drain Glycerol
  if (!s.glycerolDrained) {
    if (s.settlingProgress < 0.72) {
      return {
        stepNum: 8,
        totalSteps: 10,
        phase: 'Tahap 3 · Pemisahan',
        title: 'Menunggu Pemisahan Dua Fasa (Dekantasi)',
        instruction: 'Diamkan beberapa detik hingga fasa FAME keemasan (atas) terpisah jelas dari fasa Gliserol gelap (bawah).',
        science: 'Perbedaan densitas dan polaritas memisahkan FAME nonpolar di lapisan atas dan Gliserol polar di lapisan bawah.',
        equation: `Pengendapan Gravitasi · ${Math.round(s.settlingProgress * 100)}%`,
        recommendedStation: 'B',
        targetPos: glassware.getSepFunnelTopWorldPos().add(new THREE.Vector3(0, -0.22, 0))
      };
    }
    return {
      stepNum: 8,
      totalSteps: 10,
      phase: 'Tahap 3 · Pemisahan',
      title: 'Buka Keran Stopcock untuk Membuang Gliserol',
      instruction: 'Klik keran Stopcock biru di bawah Corong Pisah untuk mengalirkan lapisan Gliserol gelap ke gelas limbah.',
      science: 'Gliserol harus dibuang tuntas karena viskositasnya sangat tinggi dan dapat menyumbat injektor serta membentuk kerak karbon di mesin diesel.',
      equation: 'Buang Lapisan Bawah: C₃H₅(OH)₃ (Gliserol)',
      recommendedStation: 'B',
      targetPos: glassware.getStopcockWorldPos()
    };
  }

  // Step 9: Warm Water Wash, Shake Extraction & Drain
  if (!s.washed) {
    return {
      stepNum: 9,
      totalSteps: 10,
      phase: 'Tahap 3 · Pencucian',
      title: 'Cuci B100 dengan Akuades Hangat (H₂O)',
      instruction: 'Klik botol "Akuades Hangat (H₂O)" untuk mencuci sisa metanol, katalis NaOH, dan residu sabun dari FAME.',
      science: 'Pencucian cair-cair dengan air hangat (55 °C) melarutkan pengotor polar (sisa NaOH, metanol, gliserol mikro) agar B100 memenuhi standar SNI 7182.',
      equation: 'FAME + Pengotor Polar —[H₂O 55°C]→ B100 Bersih + Air Cucian',
      recommendedStation: 'B',
      targetPos: glassware.getBottleWorldPos('water')
    };
  }

  if (!s.shaken) {
    return {
      stepNum: 9,
      totalSteps: 10,
      phase: 'Tahap 3 · Ekstraksi Pencucian',
      title: 'Kocok Corong Pisah (Ekstraksi Cair-Cair)',
      instruction: 'Klik Corong Pisah atau tombol "Kocok Corong Pisah (Ekstraksi)" agar air hangat mengikat seluruh residu basa.',
      science: 'Pengocokan perlahan memperluas kontak antarfasa antara FAME dan air hangat agar sisa NaOH serta metanol terekstraksi sempurna ke fasa air.',
      equation: 'Ekstraksi Cair-Cair · Residu Polar → Fasa Air',
      recommendedStation: 'B',
      targetPos: glassware.getSepFunnelTopWorldPos().add(new THREE.Vector3(0, -0.18, 0))
    };
  }

  if (!s.washDrained) {
    return {
      stepNum: 9,
      totalSteps: 10,
      phase: 'Tahap 3 · Pencucian',
      title: 'Buang Air Cucian Melalui Stopcock',
      instruction: 'Klik keran Stopcock biru lagi untuk membuang air cucian keruh di lapisan bawah dan mengeringkan B100.',
      science: 'Air dalam bahan bakar biodiesel dapat menyebabkan korosi tangki & pompa injeksi serta pertumbuhan mikroba.',
      equation: 'Pembuangan H₂O Cucian → FAME Kering (SNI 7182)',
      recommendedStation: 'B',
      targetPos: glassware.getStopcockWorldPos()
    };
  }

  if (!s.qcVerified) {
    return {
      stepNum: 9,
      totalSteps: 10,
      phase: 'Tahap 3 · Uji QC SNI 7182',
      title: 'Verifikasi pH Netral pada pH Meter Digital',
      instruction: 'Klik Alat Uji pH Digital di kanan meja (atau tombol "Uji pH & SNI 7182") untuk memastikan pH = 7.0.',
      science: 'Residu katalis basa NaOH membuat pH terlalu tinggi (korosif pada aluminium/kuningan injektor). Setelah dicuci tuntas, pH harus netral (~7.0).',
      equation: 'Uji QC: pH = 7.0 · Kemurnian ≥ 96.5% · SNI 7182',
      recommendedStation: 'B',
      targetPos: glassware.getPhMeterWorldPos()
    };
  }

  // Step 10: Collect Pure B100 Beaker
  if (s.b100CollectedMl < 50) {
    return {
      stepNum: 10,
      totalSteps: 10,
      phase: 'Tahap 3 · Panen B100',
      title: 'Tampung B100 Murni ke Gelas Kimia',
      instruction: 'Klik Gelas Kimia di kanan Corong Pisah (atau tombol "Tampung B100 Murni") untuk membawa bahan bakar ke Dyno Bay.',
      science: `Produk FAME B100 Anda memiliki kemurnian ${s.b100Purity.toFixed(1)}% dengan FFA ${s.b100FFA.toFixed(2)}% (Memenuhi SNI 7182: FFA < 0.8%–2.0% & Ester > 96.5%).`,
      equation: `Biodiesel B100 Siap Uji · Kemurnian ${s.b100Purity.toFixed(1)}%`,
      recommendedStation: 'B',
      targetPos: glassware.getB100BeakerWorldPos()
    };
  }

  // Step 11: Walk to Dyno Bay & Fuel Tank
  if (state.station !== 'C' && !d.fuelLoaded) {
    return {
      stepNum: 10,
      totalSteps: 10,
      phase: 'Tahap 4 · Engine Dyno Bay',
      title: 'Menuju Ruang Uji Mesin Diesel (Stasiun C)',
      instruction: 'Berjalanlah melewati partisi kaca menggunakan WASD atau klik waypoint oranye Stasiun C (Dyno Bay).',
      science: 'Kini saatnya menguji kualitas pembakaran B100 hasil sintesis pada mesin diesel 4-silinder yang terhubung dengan Eddy-Current Dynamometer.',
      equation: 'B100 + O₂ → CO₂ + H₂O + Energi Mekanik',
      recommendedStation: 'C',
      targetPos: new THREE.Vector3(6.0, 0.08, 1.75)
    };
  }

  if (!d.fuelLoaded) {
    return {
      stepNum: 10,
      totalSteps: 10,
      phase: 'Tahap 4 · Engine Dyno Bay',
      title: 'Tuang B100 ke Tangki Bahan Bakar Mesin Diesel',
      instruction: 'Klik Tangki Transparan di sisi kiri mesin diesel (atau tombol "Tuang B100 ke Tangki") untuk mengisi bahan bakar.',
      science: 'Perhatikan aliran B100 keemasan melalui selang transparan menuju pompa injektor bertekanan tinggi mesin diesel.',
      equation: 'Pengisian Tangki Uji B100',
      recommendedStation: 'C',
      targetPos: dyno.getFuelTankWorldPos()
    };
  }

  // Step 12: Start Engine & Run Dyno Load Test
  if (!d.running && !d.testPassed) {
    return {
      stepNum: 10,
      totalSteps: 10,
      phase: 'Tahap 4 · Engine Dyno Bay',
      title: d.stalled ? 'Mesin Mati (Stall) — Bahan Bakar Terkontaminasi!' : 'Nyalakan Mesin Diesel & Uji Beban Dyno',
      instruction: d.stalled
        ? 'Periksa diagnosis di panel Dyno, lalu ulangi sintesis B100 yang bersih.'
        : 'Klik blok Mesin Diesel atau tombol "START ENGINE" lalu naikkan Throttle ≥ 45% selama beberapa detik.',
      science: d.stalled
        ? d.diagnosticMsg
        : 'Biodiesel B100 memiliki angka setana tinggi (Cetane > 51) dan kandungan oksigen ~11%, sehingga pembakaran lebih sempurna dengan emisi jelaga & CO jauh lebih rendah daripada solar fosil.',
      equation: 'Daya (HP) = (Torsi Nm × RPM) / 7127',
      recommendedStation: 'C',
      targetPos: dyno.getEngineWorldPos(),
      isWarning: d.stalled
    };
  }

  if (d.running && !d.testPassed) {
    return {
      stepNum: 10,
      totalSteps: 10,
      phase: 'Tahap 4 · Pengujian Aktif',
      title: 'Naikkan Throttle & Amati Telemetri Dyno',
      instruction: 'Geser Throttle ≥ 45% (RPM ≥ 1400) selama ~4 detik untuk merekam puncak Torsi, Daya (HP), dan Emisi.',
      science: 'Uap knalpot tampak putih tipis dan bersih karena kandungan oksigen alami dalam gugus ester B100 menekan pembentukan partikulat karbon (jelaga).',
      equation: `RPM: ${Math.round(d.rpm)} · Daya: ${d.powerHp.toFixed(1)} HP · Jelaga: ${d.sootMgM3.toFixed(1)} mg/m³`,
      recommendedStation: 'C',
      targetPos: null
    };
  }

  // Completed!
  return {
    stepNum: 10,
    totalSteps: 10,
    phase: 'Praktikum Selesai ✓',
    title: 'Selamat! B100 Lulus Uji Standar SNI 7182 & Dyno',
    instruction: 'Klik "Cetak / Unduh Sertifikat Praktikum B100" untuk menyimpan bukti hasil praktikum Anda.',
    science: `Rekor Uji: Daya Puncak ${d.peakPowerHp.toFixed(1)} HP, Torsi Puncak ${d.peakTorqueNm.toFixed(1)} Nm, Emisi CO ${d.coPercent.toFixed(2)}%, Jelaga ${d.sootMgM3.toFixed(1)} mg/m³.`,
    equation: 'STATUS: LULUS UJI KUALITAS B100 (SNI 7182:2015)',
    recommendedStation: 'C',
    targetPos: null
  };
}
