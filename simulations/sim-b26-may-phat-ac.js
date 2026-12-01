/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 26: DÒNG ĐIỆN XOAY CHIỀU – THỦY ĐIỆN PELTON & KHUNG QUAY
 * Mã bài: B7ec10a73d785
 *   1. Trạm thủy điện mô hình VLXT (Bồn chứa cao áp, Máng dẫn mica nghiêng, Tua-bin gáo Pelton màu ngọc lam
 *      quay rô-to nam châm N-VLXT-S, Cuộn dây stato, Đèn LED phân cực xoay chiều I(+)/I(-), Mili-Vôn kế, La bàn đồng)
 *   2. Khung dây quay, Vành khuyên & Đồ thị hình sin e(t) = E₀cos(ωt), f = n·p
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB26MayPhatAC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB26MayPhatAC extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Màn 1: Trạm thủy điện Pelton VLXT
      this.waterFlow = 70; // 0..100 %
      this.s1Turns = 2;
      this.s1Indicator = 'bulb'; // 'bulb' | 'meter'
      this.s1ShowField = true;
      this.s1ShowCompass = true;
      this.wheelAngle = 0;

      // Màn 2: Khung dây quay SGK Lý 12
      this.rps = 1.0;
      this.polePairs = 1;
      this.rotorAngle = 0;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'hydro-gen', label: '🌊 Thủy điện Pelton & Máy phát AC', cameraPos: [0.85, 1.30, 8.6], cameraTarget: [0.65, -0.05, 0] },
        { id: 'ac-frame', label: '⚙️ Khung dây quay & Đồ thị hình sin', cameraPos: [1.6, 2.75, 7.2], cameraTarget: [0.55, -0.15, 0] }
      ];
    }

    buildScenes() {
      // ── MÀN 1: TRẠM THỦY ĐIỆN PELTON VLXT ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.42 }));

      this.s1Grid = this.createVLXTVectorFieldGrid({ cols: 13, rows: 9, layers: 1, spanX: 8.6, spanY: 4.5 });
      this.s1Grid.position.set(-0.35, 0.05, 0);
      g1.add(this.s1Grid);

      // Bồn chứa nước cao áp + Van điều tiết VLXT lệch sang trái để vòi phun thẳng vào mép cánh gáo ngoài
      const tankGroup = new THREE.Group();
      tankGroup.position.set(-3.70, 1.24, 0);
      const tankShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.78, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, roughness: 0.15 })
      );
      const tankWater = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.58, 24),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.2 })
      );
      tankWater.position.y = -0.06;
      const tankCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.08, 24),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
      );
      tankCap.position.y = 0.40;

      this.valveLever = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.08, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 })
      );
      this.valveLever.position.set(0.45, -0.22, 0.15);

      tankGroup.add(tankShell, tankWater, tankCap, this.valveLever);
      g1.add(tankGroup);

      // Vòi phun mica nghiêng ngắn nhắm chuẩn vào mép cánh gáo bên trái (x = -3.40) — KHÔNG chạm nam châm bên trong
      const chute = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.09, 0.32),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, roughness: 0.15 })
      );
      chute.position.set(-3.55, 0.72, 0);
      chute.rotation.z = -0.68;
      const chuteEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.68, 0.09, 0.32)),
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 })
      );
      chuteEdge.position.copy(chute.position);
      chuteEdge.rotation.copy(chute.rotation);
      g1.add(chute, chuteEdge);

      // Dòng nước xanh lam chảy dọc máng nghiêng vào gáo tua-bin Pelton
      this.waterDrops = [];
      const dropGeo = new THREE.SphereGeometry(0.082, 10, 10);
      const dropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let i = 0; i < 16; i++) {
        const d = new THREE.Mesh(dropGeo, dropMat);
        d.userData.phase = i / 16;
        g1.add(d);
        this.waterDrops.push(d);
      }

      // Khung chân đế thép chữ A đỡ trục tua-bin xuống mặt bàn
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.35 });
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.22), steelMat);
      legL.position.set(-2.65, -1.35, -0.22);
      legL.rotation.z = -0.18;
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.22), steelMat);
      legR.position.set(-1.75, -1.35, -0.22);
      legR.rotation.z = 0.18;
      g1.add(legL, legR);

      // Bánh xe Tua-bin gáo Pelton màu ngọc lam (Teal #0d9488) + Rô-to nam châm N-VLXT-S
      this.turbineGroup = new THREE.Group();
      this.turbineGroup.position.set(-2.2, -0.3, 0);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.34, 20),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.6, roughness: 0.28 })
      );
      hub.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.16, 0.06, 12, 36),
        new THREE.MeshStandardMaterial({ color: 0x14b8a6, metalness: 0.55, roughness: 0.3 })
      );
      this.turbineGroup.add(hub, rim);

      const cupMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, metalness: 0.45, roughness: 0.32 });
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const cup = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.32), cupMat);
        cup.position.set(Math.cos(ang) * 1.24, Math.sin(ang) * 1.24, 0);
        cup.rotation.z = ang + 0.28;
        this.turbineGroup.add(cup);
      }
      this.s1RotorMagnet = this.createVLXTBarMagnet(1.95, 0.48, 0.44);
      this.turbineGroup.add(this.s1RotorMagnet);
      g1.add(this.turbineGroup);

      // Cuộn dây stato trên bệ cách điện
      const coilBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.26, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
      );
      coilBase.position.set(0.25, -1.25, 0);
      g1.add(coilBase);

      this.s1CoilRig = new THREE.Group();
      this.s1CoilRig.position.set(0.25, -0.3, 0);
      g1.add(this.s1CoilRig);
      this.rebuildS1Coil();

      this.s1Bulb = this.createVLXTLedLampStand3D();
      this.s1Bulb.position.set(0.25, 1.55, 0);
      this.s1Meter = this.createVLXTBenchMeter3D('Điện áp AC (mV)');
      this.s1Meter.position.set(0.25, 1.55, 0);
      this.s1Meter.visible = false;
      g1.add(this.s1Bulb, this.s1Meter);

      // La bàn đồng thau kéo thả kiểm tra từ trường quay
      this.s1Compass = this.createVLXTTableCompass3D(0.48);
      this.s1Compass.position.set(-0.9, -1.72, 0.25);
      g1.add(this.s1Compass);
      this.registerDraggable(this.s1Compass, {
        bounds: { minX: -3.8, maxX: 2.0, minY: -2.0, maxY: 2.0, minZ: 0.25, maxZ: 0.25 }
      });

      // ── MÀN 2: KHUNG DÂY QUAY, 2 VÀNH KHUYÊN, 2 CHỔI QUÉT & MẠCH NGOÀI NỐI BÓNG ĐÈN ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.35 }));

      this.s2StatorGroup = new THREE.Group();
      g2.add(this.s2StatorGroup);
      this.rebuildS2Poles();

      const wireMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.74, roughness: 0.24 });
      const brushMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
      const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.22 });
      const addSeg = (parent, pA, pB, r = 0.036, mat = wireMat) => {
        const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
        const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
        const diff = vB.clone().sub(vA);
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, diff.length(), 10), mat);
        mesh.position.copy(vA).add(vB).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        parent.add(mesh);
      };

      this.s2Rotor = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.08), wireMat); s1.position.z = 0.72;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.08), wireMat); s2.position.z = -0.72;
      const tB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.48), wireMat); tB.position.y = 0.72;
      // Tách hở giữa đáy khung dây thành 2 đầu dây dẫn riêng xuống hàn vào 2 vành khuyên
      const bB1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.58), wireMat); bB1.position.set(0, -0.72, 0.45);
      const bB2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.58), wireMat); bB2.position.set(0, -0.72, -0.45);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 1.38, 14),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
      );
      shaft.position.y = -1.38;

      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 12, 28), wireMat);
      ring1.rotation.x = Math.PI / 2; ring1.position.y = -1.32;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 12, 28), wireMat);
      ring2.rotation.x = Math.PI / 2; ring2.position.y = -1.70;

      // 2 nhánh dây đồng quay nối chặt 2 đầu khung dây vào vành khuyên 1 & vành khuyên 2
      addSeg(this.s2Rotor, [0, -0.72, 0.18], [0, -1.32, 0.24], 0.032);
      addSeg(this.s2Rotor, [0, -0.72, -0.18], [0, -1.32, -0.10], 0.032);
      addSeg(this.s2Rotor, [0, -1.32, -0.10], [0, -1.70, -0.24], 0.032);

      this.s2Rotor.add(s1, s2, tB, bB1, bB2, shaft, ring1, ring2);
      g2.add(this.s2Rotor);

      // 2 chổi quét than đứng yên ép sát vào mặt ngoài vành khuyên 1 & vành khuyên 2
      const brush1 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.14), brushMat);
      brush1.position.set(0.32, -1.32, 0);
      const brush2 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.14), brushMat);
      brush2.position.set(0.32, -1.70, 0);
      g2.add(brush1, brush2);

      const lblRings = this.createLabelSprite('Chổi quét & Vành', '#fde68a', 'rgba(15,23,42,0.88)');
      lblRings.position.set(0.05, -2.14, 0.35);
      lblRings.scale.set(1.42, 0.32, 1);
      g2.add(lblRings);

      // Bóng đèn đặt tại (1.85, -1.62, 0.25) gọn dưới cực S, 2 cực I(+) trái (1.43, -1.92) & I(-) phải (2.27, -1.92)
      this.s2Bulb = this.createVLXTLedLampStand3D();
      this.s2Bulb.position.set(1.85, -1.62, 0.25);
      g2.add(this.s2Bulb);

      [[1.43, -1.92, 0.25], [2.27, -1.92, 0.25]].forEach(([px, py, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12), postMat);
        post.rotation.z = Math.PI / 2;
        post.position.set(px, py, pz);
        g2.add(post);
      });

      // Dây mạch ngoài: Chổi 1 -> Cực I(+) đèn ; Chổi 2 -> Cực I(-) đèn
      addSeg(g2, [0.42, -1.32, 0], [1.22, -1.32, 0.25], 0.036);
      addSeg(g2, [1.22, -1.32, 0.25], [1.22, -1.92, 0.25], 0.036);
      addSeg(g2, [1.22, -1.92, 0.25], [1.43, -1.92, 0.25], 0.036);

      addSeg(g2, [0.42, -1.70, 0], [0.42, -2.18, 0], 0.036);
      addSeg(g2, [0.42, -2.18, 0], [2.42, -2.18, 0.25], 0.036);
      addSeg(g2, [2.42, -2.18, 0.25], [2.42, -1.92, 0.25], 0.036);
      addSeg(g2, [2.42, -1.92, 0.25], [2.27, -1.92, 0.25], 0.036);

      // Hạt dòng xoay chiều trên 2 nhánh dây từ chổi quét ra bóng đèn (mật độ & tốc độ dài đồng nhất)
      const buildPolyline = (pts) => {
        const segs = [];
        let totalLen = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = new THREE.Vector3(pts[i][0], pts[i][1], pts[i][2]);
          const b = new THREE.Vector3(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]);
          const len = a.distanceTo(b);
          segs.push({ a, b, len, start: totalLen, end: totalLen + len });
          totalLen += len;
        }
        return { segs, totalLen };
      };
      this.s2Path1 = buildPolyline([[0.42, -1.32, 0], [1.22, -1.32, 0.25], [1.22, -1.92, 0.25], [1.43, -1.92, 0.25]]);
      this.s2Path2 = buildPolyline([[0.42, -1.70, 0], [0.42, -2.18, 0], [2.42, -2.18, 0.25], [2.42, -1.92, 0.25], [2.27, -1.92, 0.25]]);

      this.s2ACDots = [];
      const acDotGeo = new THREE.SphereGeometry(0.052, 8, 8);
      const acDotMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const DS = 0.26;
      const n1 = Math.max(4, Math.round(this.s2Path1.totalLen / DS));
      for (let i = 0; i < n1; i++) {
        const d = new THREE.Mesh(acDotGeo, acDotMat);
        d.userData = { branch: 1, s: (i / n1) * this.s2Path1.totalLen };
        g2.add(d);
        this.s2ACDots.push(d);
      }
      const n2 = Math.max(4, Math.round(this.s2Path2.totalLen / DS));
      for (let i = 0; i < n2; i++) {
        const d = new THREE.Mesh(acDotGeo, acDotMat);
        d.userData = { branch: 2, s: (i / n2) * this.s2Path2.totalLen };
        g2.add(d);
        this.s2ACDots.push(d);
      }
    }

    rebuildS2Poles() {
      if (!this.s2StatorGroup) return;
      while (this.s2StatorGroup.children.length) this.s2StatorGroup.remove(this.s2StatorGroup.children[0]);

      const nMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
      const sMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });

      if (this.polePairs <= 1) {
        const nPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.7), nMat);
        nPole.position.x = -2.0;
        const sPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.7), sMat);
        sPole.position.x = 2.0;
        this.s2StatorGroup.add(nPole, sPole);

        const lN = this.createLabelSprite('N', '#fecaca', 'rgba(127,29,29,0.9)');
        lN.position.set(-2.0, 1.25, 0); lN.scale.set(0.5, 0.28, 1);
        const lS = this.createLabelSprite('S', '#bfdbfe', 'rgba(30,58,138,0.9)');
        lS.position.set(2.0, 1.25, 0); lS.scale.set(0.5, 0.28, 1);
        this.s2StatorGroup.add(lN, lS);

        for (let y = -0.5; y <= 0.5; y += 0.5) {
          this.s2StatorGroup.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.65, y, 0), 3.3, 0x38bdf8, y === 0.5 ? 'B' : null, 0.016));
        }
        return;
      }

      const totalPoles = this.polePairs * 2;
      const radius = 2.02;
      const arcW = Math.min(1.08, (2 * Math.PI * 1.62) / totalPoles * 0.62);

      // Gông từ nối các cặp cực stato xung quanh khung dây quay
      const yoke = new THREE.Mesh(
        new THREE.TorusGeometry(2.34, 0.12, 12, 56),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32 })
      );
      yoke.rotation.x = Math.PI / 2;
      this.s2StatorGroup.add(yoke);

      for (let k = 0; k < totalPoles; k++) {
        const theta = Math.PI + (k * Math.PI) / this.polePairs;
        const isNorth = (k % 2 === 0);
        const px = Math.cos(theta) * radius;
        const pz = Math.sin(theta) * radius;

        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.28, arcW), isNorth ? nMat : sMat);
        pole.position.set(px, 0, pz);
        pole.rotation.y = -theta;
        this.s2StatorGroup.add(pole);

        const lbl = this.createLabelSprite(
          isNorth ? 'N' : 'S',
          isNorth ? '#fecaca' : '#bfdbfe',
          isNorth ? 'rgba(127,29,29,0.9)' : 'rgba(30,58,138,0.9)'
        );
        lbl.position.set(px, 0.90, pz);
        lbl.scale.set(0.42, 0.25, 1);
        this.s2StatorGroup.add(lbl);

        // Đường sức từ hướng vào tâm từ cực N, hoặc đi từ tâm ra cực S
        const dirInward = new THREE.Vector3(-Math.cos(theta), 0, -Math.sin(theta));
        const bDir = isNorth ? dirInward : dirInward.clone().negate();
        const origin = isNorth
          ? new THREE.Vector3(Math.cos(theta) * 1.72, 0.12, Math.sin(theta) * 1.72)
          : new THREE.Vector3(Math.cos(theta) * 1.02, 0.12, Math.sin(theta) * 1.02);
        this.s2StatorGroup.add(this.createArrow3D(bDir, origin, 0.72, 0x38bdf8, k === 0 ? 'B' : null, 0.015));
      }
    }

    rebuildS1Coil() {
      if (!this.s1CoilRig) return;
      while (this.s1CoilRig.children.length) this.s1CoilRig.remove(this.s1CoilRig.children[0]);
      this.s1Coil = this.createCopperCoil3D({ radius: 0.68, turns: this.s1Turns, pitch: 0.25, wireRadius: 0.05 });
      this.s1CoilRig.add(this.s1Coil);

      // 2 dây dẫn đồng nối 2 đầu cuộn dây stato lên 2 cực I(+) & I(-) của Đèn / Vôn kế
      const wireMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.74, roughness: 0.24 });
      const addLead = (pA, pB, r = 0.035) => {
        const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
        const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
        const diff = vB.clone().sub(vA);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, diff.length(), 10), wireMat);
        m.position.copy(vA).add(vB).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        this.s1CoilRig.add(m);
      };
      const xHalf = Math.max(0.14, (this.s1Turns * 0.25) / 2);
      addLead([-xHalf, 0.68, 0], [-0.42, 1.12, 0]);
      addLead([-0.42, 1.12, 0], [-0.42, 1.45, 0]);
      addLead([xHalf, 0.68, 0], [0.42, 1.12, 0]);
      addLead([0.42, 1.12, 0], [0.42, 1.45, 0]);

      // Chốt đồng tại 2 cực dưới đế Đèn/Vôn kế
      const postRed = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
      postRed.position.set(-0.42, 1.45, 0);
      const postGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }));
      postGreen.position.set(0.42, 1.45, 0);
      this.s1CoilRig.add(postRed, postGreen);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Trạm thủy điện Pelton');
        c1.appendChild(this.makeVLXTStepperSlider('Lưu lượng nước', 0, 100, 10, this.waterFlow, '%', (v) => {
          this.waterFlow = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Số vòng cuộn stato', 1, 3, 1, this.s1Turns, ' vòng', (v) => {
          this.s1Turns = v;
          this.rebuildS1Coil();
        }));
        c1.appendChild(this.makeVLXTActionBtn(
          this.s1Indicator === 'bulb' ? '💡 Đèn LED AC (Đổi Vôn kế)' : '📟 Vôn kế AC (Đổi Đèn LED)',
          () => {
            this.s1Indicator = this.s1Indicator === 'bulb' ? 'meter' : 'bulb';
            this.s1Bulb.visible = (this.s1Indicator === 'bulb');
            this.s1Meter.visible = (this.s1Indicator === 'meter');
            this.refreshControls();
          }
        ));
        dock.appendChild(c1);

        const c2 = this.makeVLXTCard('Quan sát');
        c2.appendChild(this.makeVLXTCheckbox('Lưới vectơ từ trường quay', this.s1ShowField, (chk) => { this.s1ShowField = chk; }));
        c2.appendChild(this.makeVLXTCheckbox('La bàn đồng thau', this.s1ShowCompass, (chk) => { this.s1Compass.visible = chk; this.s1ShowCompass = chk; }));
        dock.appendChild(c2);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Máy phát 1 pha (f = n·p)');
        c1.appendChild(this.makeVLXTStepperSlider('Tốc độ quay n', 0.5, 3.0, 0.5, this.rps, ' v/s', (v) => {
          this.rps = v; this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Số cặp cực p', 1, 4, 1, this.polePairs, '', (v) => {
          this.polePairs = v;
          this.rebuildS2Poles();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Quay tiếp' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawSinePlot();
      }
    }

    drawSinePlot() {
      if (this.currentSceneIdx !== 1) { this.hidePlot(); return; }
      this.showPlot((ctx, w, h) => {
        const freq = this.rps * this.polePairs;
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'e(V)', `f = ${freq.toFixed(1)} Hz`);
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const amp = Math.min(0.42, 0.14 * freq) * plotH;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const x = padL + (i / 72) * plotW;
          const ph = this.rotorAngle * this.polePairs + (i / 72) * Math.PI * 2 * this.polePairs;
          const y = midY - Math.sin(ph) * amp;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    onResetAll() {
      if (this.currentSceneIdx === 0) {
        this.waterFlow = 70; this.s1Turns = 2; this.s1Indicator = 'bulb';
        this.s1ShowField = true; this.s1ShowCompass = true;
        this.s1Bulb.visible = true; this.s1Meter.visible = false;
        this.s1Compass.position.set(-0.9, -1.72, 0.25);
        this.rebuildS1Coil();
      } else {
        this.rps = 1.0; this.polePairs = 1; this.isPaused = false;
        this.rebuildS2Poles();
      }
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const rpm = Math.round(this.waterFlow);
        return `<strong style="color:#38bdf8">MÁY PHÁT ĐIỆN PELTON (VLXT 3D LAB)</strong>
          <div>• Tốc độ tua-bin Pelton: <b style="color:#fbbf24">${rpm} RPM</b></div>
          <div>• Đèn LED <b>Đỏ I(+) &amp; Xanh I(−)</b> nhấp nháy luân phiên → <b>Dòng xoay chiều AC</b></div>`;
      }
      const freq = this.rps * this.polePairs;
      return `<strong style="color:#fbbf24">MÁY PHÁT ĐIỆN XOAY CHIỀU (f = n·p)</strong>
        <div>• n = <b>${this.rps.toFixed(1)} vòng/s</b> | p = <b>${this.polePairs}</b> → f = <b style="color:#34d399">${freq.toFixed(1)} Hz</b></div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        const omega = (this.waterFlow / 100) * 5.2;
        // Nước đập vào các gáo bên trái đi xuống => bánh xe quay ngược chiều kim đồng hồ (+Z)
        this.wheelAngle += dt * omega;
        this.turbineGroup.rotation.z = this.wheelAngle;
        this.valveLever.rotation.z = (this.waterFlow / 100) * 0.65;

        // Tia nước chảy dọc vòi phun (-3.65, 0.88) tới (-3.38, 0.54) rồi rơi thẳng vào các gáo ngoài bên trái (x ~ -3.42), tuyệt đối không chạm nam châm
        this.waterDrops.forEach(d => {
          d.visible = this.waterFlow > 3;
          if (!d.visible) return;
          d.userData.phase = (d.userData.phase + dt * (0.65 + (this.waterFlow / 100) * 1.45)) % 1;
          const u = d.userData.phase;
          if (u < 0.28) {
            const k = u / 0.28;
            d.position.set(-3.65 + k * 0.27, 0.88 - k * 0.34, 0);
          } else {
            const k = (u - 0.28) / 0.72;
            d.position.set(-3.38 - k * 0.14, 0.54 - k * 2.75, 0);
          }
        });

        const mDir = new THREE.Vector3(Math.cos(this.wheelAngle), Math.sin(this.wheelAngle), 0);
        const evalSpin = (pt) => this.evalDipoleField(pt, this.turbineGroup.position, mDir, 0.95, 0.25, 0.24, 1.0);
        this.s1Grid.updateField(evalSpin, this.s1ShowField ? 0.85 : 0, false);
        if (this.s1ShowCompass) this.s1Compass.updateNeedle(evalSpin(this.s1Compass.position));

        const emfNorm = (this.waterFlow / 100) * Math.sin(this.wheelAngle) * (this.s1Turns / 2.2);
        this.s1Bulb.setCurrentSigned(emfNorm);
        this.s1Meter.setVoltage(emfNorm);
        this.s1Coil.stepElectrons(dt, emfNorm * 0.55);
      } else {
        this.rotorAngle += dt * this.rps * Math.PI * 2 * 0.65;
        this.s2Rotor.rotation.y = this.rotorAngle;
        const acSignal = Math.sin(this.rotorAngle * this.polePairs);
        this.s2Bulb.setCurrentSigned(acSignal);
        if (this.s2ACDots) {
          const samplePolyline = (path, sPos) => {
            const sMod = ((sPos % path.totalLen) + path.totalLen) % path.totalLen;
            for (let i = 0; i < path.segs.length; i++) {
              const seg = path.segs[i];
              if (sMod <= seg.end || i === path.segs.length - 1) {
                const t = seg.len > 1e-6 ? (sMod - seg.start) / seg.len : 0;
                return new THREE.Vector3().lerpVectors(seg.a, seg.b, t);
              }
            }
            return new THREE.Vector3();
          };
          const linSpeed = acSignal * 1.45;
          for (const d of this.s2ACDots) {
            const path = d.userData.branch === 1 ? this.s2Path1 : this.s2Path2;
            const sign = d.userData.branch === 1 ? 1 : -1;
            d.userData.s = (((d.userData.s + dt * linSpeed * sign) % path.totalLen) + path.totalLen) % path.totalLen;
            d.position.copy(samplePolyline(path, d.userData.s));
          }
        }
        this.drawSinePlot();
      }
    }
  }

  return SimB26MayPhatAC;
});
