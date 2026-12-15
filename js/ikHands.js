import * as THREE from 'three';

/**
 * Sleek First-Person GTA-Style Dual-Hand IK Rig
 * - Hands rest naturally tucked just below the viewport when walking/exploring (unobstructed view!)
 * - Reach smoothly upward into frame ONLY during active interactions (pouring, turning dials,
 *   opening stopcocks, fueling dyno, or equipping PPE)
 * - Slender sculpted metacarpal palm & natural C-curled fingers (no chunky pancake shapes)
 */
function buildSleekHand(side = 1) {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe8ba98,
    roughness: 0.54,
    metalness: 0.02
  });
  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.20
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.36
  });
  const casualSleeveMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72
  });
  const labCoatSleeveMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.65
  });

  const shoulderAnchor = new THREE.Vector3(side * 0.34, -0.48, 0.14);
  const forearmGroup = new THREE.Group();
  root.add(forearmGroup);

  // Slim tailored forearm sleeve
  const sleeveGeo = new THREE.CylinderGeometry(0.028, 0.040, 0.38, 18);
  sleeveGeo.rotateX(Math.PI / 2);
  const sleeveMesh = new THREE.Mesh(sleeveGeo, casualSleeveMat);
  sleeveMesh.position.set(0, 0, 0.25);
  sleeveMesh.castShadow = true;
  forearmGroup.add(sleeveMesh);

  const sleeveHem = new THREE.Mesh(
    new THREE.TorusGeometry(0.029, 0.0045, 10, 22),
    labCoatSleeveMat
  );
  sleeveHem.position.set(0, 0, 0.065);
  sleeveHem.visible = false;
  forearmGroup.add(sleeveHem);

  const cuffRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.004, 10, 22),
    cuffMat
  );
  cuffRing.position.set(0, 0, 0.056);
  cuffRing.visible = false;
  forearmGroup.add(cuffRing);

  const handGroup = new THREE.Group();
  forearmGroup.add(handGroup);

  const skinMeshes = [];

  // Slender tapered wrist
  const wrist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.026, 0.062, 16).rotateX(Math.PI / 2),
    skinMat
  );
  wrist.position.set(0, -0.002, 0.032);
  handGroup.add(wrist);
  skinMeshes.push(wrist);

  // Sleek sculpted organic metacarpal palm (streamlined flattened ellipsoid, thin & natural)
  const palmGeo = new THREE.SphereGeometry(0.036, 22, 16);
  palmGeo.scale(0.92, 0.32, 1.18);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, 0, -0.020);
  palm.castShadow = true;
  handGroup.add(palm);
  skinMeshes.push(palm);

  // Tapered finger specs
  const fingerSpecs = [
    { x: -side * 0.024, z: -0.052, l1: 0.030, l2: 0.021, l3: 0.015, r: 0.0066, restBias: 0.45 },
    { x: -side * 0.008, z: -0.056, l1: 0.034, l2: 0.024, l3: 0.016, r: 0.0069, restBias: 0.56 },
    { x: side * 0.008,  z: -0.053, l1: 0.031, l2: 0.022, l3: 0.015, r: 0.0065, restBias: 0.68 },
    { x: side * 0.023,  z: -0.047, l1: 0.025, l2: 0.017, l3: 0.013, r: 0.0056, restBias: 0.80 }
  ];

  const fingers = fingerSpecs.map((spec) => {
    const basePivot = new THREE.Group();
    basePivot.position.set(spec.x, 0.0, spec.z);

    const k1 = new THREE.Mesh(new THREE.SphereGeometry(spec.r * 0.90, 10, 10), skinMat);
    basePivot.add(k1);
    skinMeshes.push(k1);

    const p1 = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r * 0.84, spec.r * 0.94, spec.l1, 12).rotateX(Math.PI / 2),
      skinMat
    );
    p1.position.z = -spec.l1 * 0.5;
    basePivot.add(p1);
    skinMeshes.push(p1);

    const midPivot = new THREE.Group();
    midPivot.position.set(0, 0, -spec.l1);
    basePivot.add(midPivot);

    const k2 = new THREE.Mesh(new THREE.SphereGeometry(spec.r * 0.78, 10, 10), skinMat);
    midPivot.add(k2);
    skinMeshes.push(k2);

    const p2 = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r * 0.72, spec.r * 0.82, spec.l2, 12).rotateX(Math.PI / 2),
      skinMat
    );
    p2.position.z = -spec.l2 * 0.5;
    midPivot.add(p2);
    skinMeshes.push(p2);

    const tipPivot = new THREE.Group();
    tipPivot.position.set(0, 0, -spec.l2);
    midPivot.add(tipPivot);

    const p3 = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r * 0.56, spec.r * 0.70, spec.l3, 12).rotateX(Math.PI / 2),
      skinMat
    );
    p3.position.z = -spec.l3 * 0.5;
    tipPivot.add(p3);
    skinMeshes.push(p3);

    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(spec.r * 0.56, 10, 10), skinMat);
    tipCap.position.z = -spec.l3;
    tipPivot.add(tipCap);
    skinMeshes.push(tipCap);

    handGroup.add(basePivot);
    return { basePivot, midPivot, tipPivot, restBias: spec.restBias };
  });

  // Slender Opposable Thumb
  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-side * 0.030, -0.004, -0.015);
  thumbPivot.rotation.set(0.28, side * 0.55, side * 0.45);

  const t1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0072, 0.0086, 0.025, 12).rotateX(Math.PI / 2),
    skinMat
  );
  t1.position.z = -0.0125;
  thumbPivot.add(t1);
  skinMeshes.push(t1);

  const thumbTipPivot = new THREE.Group();
  thumbTipPivot.position.set(0, 0, -0.025);
  thumbPivot.add(thumbTipPivot);

  const t2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0058, 0.0072, 0.019, 12).rotateX(Math.PI / 2),
    skinMat
  );
  t2.position.z = -0.0095;
  thumbTipPivot.add(t2);
  skinMeshes.push(t2);

  const tCap = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 10, 10), skinMat);
  tCap.position.z = -0.019;
  thumbTipPivot.add(tCap);
  skinMeshes.push(tCap);

  handGroup.add(thumbPivot);

  const gripSocket = new THREE.Group();
  gripSocket.position.set(0, -0.014, -0.036);
  handGroup.add(gripSocket);

  return {
    side,
    root,
    shoulderAnchor,
    forearmGroup,
    handGroup,
    sleeveMesh,
    sleeveHem,
    cuffRing,
    skinMeshes,
    fingers,
    thumbPivot,
    thumbTipPivot,
    gripSocket,
    skinMat,
    gloveMat,
    casualSleeveMat,
    labCoatSleeveMat
  };
}

export class FirstPersonIKHands {
  constructor(camera) {
    this.camera = camera;
    this.rigGroup = new THREE.Group();
    this.rigGroup.name = 'FirstPersonIKHands';
    this.camera.add(this.rigGroup);

    this.left = buildSleekHand(-1);
    this.right = buildSleekHand(1);
    this.rigGroup.add(this.left.root);
    this.rigGroup.add(this.right.root);

    // GTA-style rest pose: hands tucked comfortably below viewport edge so view is 100% clear!
    // Palms face downward/inward naturally instead of staring straight at flat palms
    this.leftRestPos = new THREE.Vector3(-0.30, -0.44, -0.34);
    this.rightRestPos = new THREE.Vector3(0.30, -0.44, -0.34);
    this.leftRestRot = new THREE.Euler(-0.35, 0.25, -0.42);
    this.rightRestRot = new THREE.Euler(-0.35, -0.25, 0.42);

    this.leftCurrPos = this.leftRestPos.clone();
    this.rightCurrPos = this.rightRestPos.clone();
    this.leftCurrQuat = new THREE.Quaternion().setFromEuler(this.leftRestRot);
    this.rightCurrQuat = new THREE.Quaternion().setFromEuler(this.rightRestRot);

    this.rightTargetPos = this.rightRestPos.clone();
    this.rightTargetQuat = this.rightCurrQuat.clone();
    this.leftTargetPos = this.leftRestPos.clone();
    this.leftTargetQuat = this.leftCurrQuat.clone();

    this.rightGrip = 0.0;
    this.rightTargetGrip = 0.0;
    this.leftGrip = 0.0;
    this.leftTargetGrip = 0.0;

    this.actionState = null;
    this.hoverWorldPos = null;
    this.visible = false;
    this.time = 0;
    this.equipVisualProp = null;
  }

  setVisible(v) {
    this.visible = v;
    this.rigGroup.visible = v;
  }

  setGearAppearance({ gloves, labCoat }) {
    [this.left, this.right].forEach((h) => {
      const mat = gloves ? h.gloveMat : h.skinMat;
      h.skinMeshes.forEach((m) => {
        m.material = mat;
      });
      h.cuffRing.visible = gloves;
      h.sleeveMesh.material = labCoat ? h.labCoatSleeveMat : h.casualSleeveMat;
      h.sleeveHem.visible = labCoat;
    });
  }

  setHoverWorldPoint(worldVec) {
    this.hoverWorldPos = worldVec ? worldVec.clone() : null;
  }

  triggerAction({
    type = 'reach',
    worldTarget,
    duration = 1.15,
    tiltRad = -1.15,
    equipProp = null,
    onMid = null,
    onDone = null
  }) {
    if (this.equipVisualProp && this.equipVisualProp.parent) {
      this.equipVisualProp.parent.remove(this.equipVisualProp);
      this.equipVisualProp = null;
    }

    if (equipProp) {
      equipProp.position.set(0, 0, 0);
      equipProp.rotation.set(0, 0, 0);
      equipProp.scale.setScalar(0.52);
      this.right.gripSocket.add(equipProp);
      this.equipVisualProp = equipProp;
    }

    this.actionState = {
      type,
      worldTarget: worldTarget ? worldTarget.clone() : null,
      duration,
      tiltRad,
      elapsed: 0,
      midFired: false,
      onMid,
      onDone
    };
  }

  _worldToHandLocal(worldPos, maxReach = 0.64) {
    const local = this.camera.worldToLocal(worldPos.clone());
    const len = local.length();
    if (len > maxReach && len > 0.001) {
      local.multiplyScalar(maxReach / len);
    }
    local.x = THREE.MathUtils.clamp(local.x, -0.42, 0.42);
    local.y = THREE.MathUtils.clamp(local.y, -0.34, 0.20);
    local.z = THREE.MathUtils.clamp(local.z, -0.64, -0.22);
    return local;
  }

  _applyFingers(hand, grip, dt) {
    const g = THREE.MathUtils.clamp(grip, 0, 1);
    hand.fingers.forEach((f) => {
      const baseAngle = THREE.MathUtils.lerp(f.restBias * 0.65, 0.96, g);
      const midAngle = THREE.MathUtils.lerp(f.restBias * 0.85, 1.18, g);
      const tipAngle = THREE.MathUtils.lerp(f.restBias * 0.55, 0.88, g);
      const rate = Math.min(1, dt * 15);
      f.basePivot.rotation.x += (baseAngle - f.basePivot.rotation.x) * rate;
      f.midPivot.rotation.x += (midAngle - f.midPivot.rotation.x) * rate;
      f.tipPivot.rotation.x += (tipAngle - f.tipPivot.rotation.x) * rate;
    });
    const tCurl = THREE.MathUtils.lerp(0.32, 0.82, g);
    hand.thumbTipPivot.rotation.x += (tCurl - hand.thumbTipPivot.rotation.x) * Math.min(1, dt * 15);
  }

  _positionArmIK(hand, wristLocalPos, wristQuat) {
    hand.forearmGroup.position.copy(wristLocalPos);
    const toShoulder = hand.shoulderAnchor.clone().sub(wristLocalPos).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const xAxis = new THREE.Vector3().crossVectors(up, toShoulder).normalize();
    const yAxis = new THREE.Vector3().crossVectors(toShoulder, xAxis).normalize();
    const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, toShoulder);
    const armQuat = new THREE.Quaternion().setFromRotationMatrix(m);
    hand.forearmGroup.quaternion.copy(armQuat);

    const invArm = armQuat.clone().invert();
    hand.handGroup.quaternion.copy(invArm.multiply(wristQuat));
  }

  update(dt, walkSpeed = 0) {
    if (!this.visible) return;
    this.time += dt;

    // Rest below frame (clean GTA-style unobstructed FPS view)
    this.leftTargetPos.copy(this.leftRestPos);
    this.leftTargetQuat.setFromEuler(this.leftRestRot);
    this.leftTargetGrip = 0.0;

    this.rightTargetPos.copy(this.rightRestPos);
    this.rightTargetQuat.setFromEuler(this.rightRestRot);
    this.rightTargetGrip = 0.0;

    if (this.actionState) {
      const act = this.actionState;
      act.elapsed += dt;
      const p = Math.min(1, act.elapsed / act.duration);

      const dest = act.worldTarget
        ? this._worldToHandLocal(act.worldTarget, 0.62)
        : new THREE.Vector3(0.08, -0.05, -0.45);

      if (act.type === 'pour' || act.type === 'fuel') {
        if (p < 0.28) {
          const k = p / 0.28;
          this.rightTargetPos.lerpVectors(this.rightRestPos, dest.clone().add(new THREE.Vector3(0.07, 0.03, 0.05)), k);
          this.rightTargetQuat.setFromEuler(new THREE.Euler(-0.08, -0.22, 1.15));
          this.rightTargetGrip = 0.95;
        } else if (p < 0.78) {
          this.rightTargetPos.copy(dest).add(new THREE.Vector3(0.05, 0.09, 0.04));
          this.rightTargetQuat.setFromEuler(new THREE.Euler(-0.18, -0.16, 1.15 + act.tiltRad * 0.65));
          this.rightTargetGrip = 0.96;
          if (!act.midFired && act.onMid) {
            act.midFired = true;
            act.onMid();
          }
        } else {
          const k = (p - 0.78) / 0.22;
          this.rightTargetPos.lerpVectors(dest.clone().add(new THREE.Vector3(0.05, 0.09, 0.04)), this.rightRestPos, k);
          this.rightTargetQuat.setFromEuler(this.rightRestRot);
          this.rightTargetGrip = 0.0;
        }
      } else if (act.type === 'equip_face') {
        if (p < 0.45) {
          const k = p / 0.45;
          this.rightTargetPos.lerpVectors(this.rightRestPos, new THREE.Vector3(0.09, -0.10, -0.34), k);
          this.rightTargetQuat.setFromEuler(new THREE.Euler(-0.12, -0.25, 1.10));
          this.rightTargetGrip = 0.86;
        } else {
          const k = (p - 0.45) / 0.55;
          this.rightTargetPos.lerpVectors(new THREE.Vector3(0.09, -0.10, -0.34), new THREE.Vector3(0.14, 0.05, -0.10), Math.sin(k * Math.PI));
          if (!act.midFired && p >= 0.62 && act.onMid) {
            act.midFired = true;
            act.onMid();
            if (this.equipVisualProp && this.equipVisualProp.parent) {
              this.equipVisualProp.parent.remove(this.equipVisualProp);
              this.equipVisualProp = null;
            }
          }
        }
      } else if (act.type === 'equip_gloves' || act.type === 'equip_coat') {
        const wave = Math.sin(p * Math.PI);
        const slide = Math.sin(p * Math.PI * 2) * 0.04;
        this.rightTargetPos.set(0.10 - wave * 0.06, -0.24 + wave * 0.09, -0.33 + slide);
        this.leftTargetPos.set(-0.10 + wave * 0.06, -0.24 + wave * 0.09, -0.33 - slide);
        this.rightTargetQuat.setFromEuler(new THREE.Euler(-0.15, -0.35, 0.95));
        this.leftTargetQuat.setFromEuler(new THREE.Euler(-0.15, 0.35, -0.95));
        this.rightTargetGrip = 0.68;
        this.leftTargetGrip = 0.68;
        if (p >= 0.5 && !act.midFired && act.onMid) {
          act.midFired = true;
          act.onMid();
        }
      } else if (act.type === 'knob' || act.type === 'stopcock') {
        if (p < 0.48) {
          this.rightTargetPos.copy(dest);
          const twist = Math.sin(p * Math.PI * 2) * 0.65;
          this.rightTargetQuat.setFromEuler(new THREE.Euler(-0.12, -0.15, 0.75 + twist));
          this.rightTargetGrip = 0.88;
          if (p > 0.32 && !act.midFired && act.onMid) {
            act.midFired = true;
            act.onMid();
          }
        } else {
          const k = (p - 0.48) / 0.52;
          this.rightTargetPos.lerpVectors(dest, this.rightRestPos, k);
          this.rightTargetQuat.setFromEuler(this.rightRestRot);
          this.rightTargetGrip = 0.0;
        }
      } else {
        const arc = Math.sin(p * Math.PI);
        this.rightTargetPos.lerpVectors(this.rightRestPos, dest, arc);
        this.rightTargetQuat.setFromEuler(new THREE.Euler(-0.15, -0.18, 0.65));
        this.rightTargetGrip = 0.55;
        if (p >= 0.45 && !act.midFired && act.onMid) {
          act.midFired = true;
          act.onMid();
        }
      }

      if (p >= 1) {
        if (this.equipVisualProp && this.equipVisualProp.parent) {
          this.equipVisualProp.parent.remove(this.equipVisualProp);
          this.equipVisualProp = null;
        }
        const done = act.onDone;
        this.actionState = null;
        if (done) done();
      }
    }

    const damp = Math.min(1, dt * 13);
    this.leftCurrPos.lerp(this.leftTargetPos, damp);
    this.rightCurrPos.lerp(this.rightTargetPos, damp);
    this.leftCurrQuat.slerp(this.leftTargetQuat, damp);
    this.rightCurrQuat.slerp(this.rightTargetQuat, damp);
    this.leftGrip += (this.leftTargetGrip - this.leftGrip) * damp;
    this.rightGrip += (this.rightTargetGrip - this.rightGrip) * damp;

    this._positionArmIK(this.left, this.leftCurrPos, this.leftCurrQuat);
    this._positionArmIK(this.right, this.rightCurrPos, this.rightCurrQuat);
    this._applyFingers(this.left, this.leftGrip, dt);
    this._applyFingers(this.right, this.rightGrip, dt);
  }
}
