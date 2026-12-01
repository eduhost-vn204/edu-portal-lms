/**
 * MÔ HÌNH 3D BÀI 27: ỨNG DỤNG HIỆN TƯỢNG CẢM ỨNG ĐIỆN TỪ
 * Mã bài: Bbce17157c399
 *   1. Máy biến áp (Lõi thép ghép lá, Cuộn N₁/N₂ thay đổi theo slider, Dòng AC & Từ thông Φ, Dao động ký u₁/u₂)
 *   2. Bếp từ & Dòng xoáy Foucault (Mặt cắt Đáy nồi - Kính - Cuộn xoắn - Ferrite, Sôi nước, So sánh Nồi sắt từ/Thủy tinh)
 *   3. Đàn ghi-ta điện (Dây thép dao động nhiễu từ trường nam châm Pick-up, Cuộn cảm ứng, Màng loa & Sóng âm)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB27UngDungCU = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GUITAR_NOTES = [
    { id: 'E2', label: 'Mi 82 Hz', freqHz: 82, simOmega: 16 },
    { id: 'A2', label: 'La 110 Hz', freqHz: 110, simOmega: 22 },
    { id: 'D3', label: 'Rê 147 Hz', freqHz: 147, simOmega: 29 }
  ];

  class SimB27UngDungCU extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Máy biến áp (đúng số vòng thực 1:1 với số vòng hiển thị)
      this.n1 = 4;
      this.n2 = 8;
      this.u1 = 12;
      this.s1ShowFlux = true;

      // Cảnh 2: Bếp từ & Dòng Foucault
      this.stovePower = 1800; // W
      this.potType = 'ferro'; // 'ferro' | 'glass'
      this.potTemp = 68; // °C
      this.potTempHistory = [];

      // Cảnh 3: Ghi-ta điện
      this.noteIdx = 1; // A2 = 110 Hz
      this.stringType = 'steel'; // 'steel' | 'nylon'
      this.guitarPluck = 0.95;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'transformer', label: '1. Máy biến áp', cameraPos: [0.35, 1.9, 7.6], cameraTarget: [0.25, -0.1, 0] },
        { id: 'induction-stove', label: '2. Bếp từ & Dòng Foucault', cameraPos: [1.2, 2.35, 6.2], cameraTarget: [0.25, -0.15, 0] },
        { id: 'guitar-pickup', label: '3. Đàn ghi-ta điện', cameraPos: [0.45, 2.05, 7.4], cameraTarget: [0.35, -0.1, 0] }
      ];
    }

    _addSeg(parent, pA, pB, r, mat) {
      const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
      const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
      const diff = vB.clone().sub(vA);
      const len = Math.max(0.001, diff.length());
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
      m.position.copy(vA).add(vB).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
      parent.add(m);
      return m;
    }

    _buildPolyline(pts) {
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
    }

    _samplePolyline(path, sPos) {
      const sMod = ((sPos % path.totalLen) + path.totalLen) % path.totalLen;
      for (let i = 0; i < path.segs.length; i++) {
        const seg = path.segs[i];
        if (sMod <= seg.end || i === path.segs.length - 1) {
          const t = seg.len > 1e-6 ? (sMod - seg.start) / seg.len : 0;
          return new THREE.Vector3().lerpVectors(seg.a, seg.b, t);
        }
      }
      return new THREE.Vector3();
    }

    _createDotsAlongPath(parent, path, spacing, color, radius = 0.048) {
      const geo = new THREE.SphereGeometry(radius, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color });
      const count = Math.max(4, Math.round(path.totalLen / spacing));
      const dots = [];
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.userData = { s: (i / count) * path.totalLen, path };
        parent.add(m);
        dots.push(m);
      }
      return dots;
    }

    _stepDots(dots, dt, linSpeed) {
      for (const d of dots) {
        const p = d.userData.path;
        d.userData.s = (((d.userData.s + dt * linSpeed) % p.totalLen) + p.totalLen) % p.totalLen;
        d.position.copy(this._samplePolyline(p, d.userData.s));
      }
    }

    buildScenes() {
      this._buildTransformerScene();
      this._buildStoveScene();
      this._buildGuitarScene();
    }

    // ── CẢNH 1: MÁY BIẾN ÁP LÕI LÁ THÉP KỸ THUẬT ──
    _buildTransformerScene() {
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.1 }));

      // Lõi thép kỹ thuật ghép 6 lá mỏng cách điện
      const plateMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.32 });
      const insulMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.3, roughness: 0.7 });
      for (let i = 0; i < 6; i++) {
        const z = -0.25 + i * 0.10;
        const m = i % 2 === 0 ? plateMat : insulMat;
        const top = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.42, 0.075), m); top.position.set(0, 1.18, z);
        const bot = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.42, 0.075), m); bot.position.set(0, -1.18, z);
        const left = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.78, 0.075), m); left.position.set(-1.46, 0, z);
        const right = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.78, 0.075), m); right.position.set(1.46, 0, z);
        g1.add(top, bot, left, right);
      }

      const lblCore = this.createLabelSprite('Lõi thép ghép lá', '#cbd5e1', 'rgba(15,23,42,0.88)');
      lblCore.position.set(0, 1.62, 0); lblCore.scale.set(1.35, 0.30, 1);
      g1.add(lblCore);

      // Nguồn xoay chiều U1 = 220V bên trái
      const srcBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.05, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.4 })
      );
      srcBox.position.set(-3.25, -0.35, 0);
      const srcPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.78, 0.48),
        new THREE.MeshBasicMaterial({ color: 0x0284c7 })
      );
      srcPanel.position.set(-3.25, -0.18, 0.37);
      g1.add(srcBox, srcPanel);

      const lblSrc = this.createLabelSprite('Nguồn AC 12V', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblSrc.position.set(-3.25, 0.46, 0); lblSrc.scale.set(1.35, 0.30, 1);
      g1.add(lblSrc);

      // Bóng đèn tải bên phải nối với cuộn thứ cấp N2
      this.s1Bulb = this.createVLXTLedLampStand3D();
      this.s1Bulb.position.set(3.25, -0.58, 0);
      g1.add(this.s1Bulb);
      const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.24 });
      [[2.83, -0.88, 0], [3.67, -0.88, 0]].forEach(([px, py, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), postMat);
        post.rotation.z = Math.PI / 2;
        post.position.set(px, py, pz);
        g1.add(post);
      });

      // Nhóm cuộn dây + dây nối động theo N1 & N2
      this.s1CoilRig = new THREE.Group();
      g1.add(this.s1CoilRig);
      this.s1PrimDots = [];
      this.s1SecDots = [];

      // Các mũi tên từ thông xoay chiều Φ(t) chạy khép kín trong lõi thép
      this.s1FluxGroup = new THREE.Group();
      this.s1FluxArrows = [];
      const fluxLoop = this._buildPolyline([
        [-1.46, -1.18, 0.33], [-1.46, 1.18, 0.33], [1.46, 1.18, 0.33], [1.46, -1.18, 0.33], [-1.46, -1.18, 0.33]
      ]);
      this.s1FluxPath = fluxLoop;
      const coneGeo = new THREE.ConeGeometry(0.085, 0.24, 10);
      for (let i = 0; i < 16; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.9 });
        const cone = new THREE.Mesh(coneGeo, mat);
        cone.userData = { s: (i / 16) * fluxLoop.totalLen };
        this.s1FluxGroup.add(cone);
        this.s1FluxArrows.push(cone);
      }
      g1.add(this.s1FluxGroup);

      this.rebuildTransformerCoils();
    }

    rebuildTransformerCoils() {
      if (!this.s1CoilRig) return;
      while (this.s1CoilRig.children.length) this.s1CoilRig.remove(this.s1CoilRig.children[0]);
      this.s1PrimDots = [];
      this.s1SecDots = [];

      const mat1 = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.26 });
      const mat2 = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.68, roughness: 0.24 });

      const turns1 = this.n1;
      const turns2 = this.n2;
      const span = 1.65;

      const buildHelix = (cx, turns, mat) => {
        const y0 = span / 2;
        const y1 = -span / 2;
        const pts = [];
        const steps = turns * 18;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const ang = u * turns * Math.PI * 2;
          pts.push(new THREE.Vector3(cx + Math.cos(ang) * 0.42, y0 - u * span, Math.sin(ang) * 0.42));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(48, turns * 14), 0.042, 8, false), mat);
        this.s1CoilRig.add(mesh);
        return { topEnd: [cx + 0.42, y0, 0], botEnd: [cx + 0.42, y1, 0] };
      };

      const p1 = buildHelix(-1.46, turns1, mat1);
      const p2 = buildHelix(1.46, turns2, mat2);

      // Dây dẫn từ Nguồn AC (-3.25) nối 2 đầu cuộn sơ cấp
      const wirePts1Top = [[-2.78, -0.10, 0.22], [-2.25, 0.825, 0.22], p1.topEnd];
      const wirePts1Bot = [[-2.78, -0.60, 0.22], [-2.25, -0.825, 0.22], p1.botEnd];
      [wirePts1Top, wirePts1Bot].forEach((pts) => {
        for (let i = 0; i < pts.length - 1; i++) this._addSeg(this.s1CoilRig, pts[i], pts[i + 1], 0.032, mat1);
      });
      this.s1PrimDots.push(
        ...this._createDotsAlongPath(this.s1CoilRig, this._buildPolyline(wirePts1Top), 0.28, 0x7dd3fc, 0.048),
        ...this._createDotsAlongPath(this.s1CoilRig, this._buildPolyline(wirePts1Bot), 0.28, 0x7dd3fc, 0.048)
      );

      // Dây dẫn từ 2 đầu cuộn thứ cấp nối ra Bóng đèn (3.25)
      const wirePts2Top = [p2.topEnd, [2.35, 0.825, 0], [2.35, -0.88, 0], [2.83, -0.88, 0]];
      const wirePts2Bot = [p2.botEnd, [2.25, -0.825, 0], [2.25, -1.30, 0], [3.67, -1.30, 0], [3.67, -0.88, 0]];
      [wirePts2Top, wirePts2Bot].forEach((pts) => {
        for (let i = 0; i < pts.length - 1; i++) this._addSeg(this.s1CoilRig, pts[i], pts[i + 1], 0.032, mat2);
      });
      this.s1SecDots.push(
        ...this._createDotsAlongPath(this.s1CoilRig, this._buildPolyline(wirePts2Top), 0.28, 0xfde047, 0.048),
        ...this._createDotsAlongPath(this.s1CoilRig, this._buildPolyline(wirePts2Bot), 0.28, 0xfde047, 0.048)
      );

      const lN1 = this.createLabelSprite(`N₁ = ${this.n1} vòng`, '#bae6fd', 'rgba(12,74,110,0.9)');
      lN1.position.set(-1.46, -1.78, 0.25); lN1.scale.set(1.22, 0.30, 1);
      const lN2 = this.createLabelSprite(`N₂ = ${this.n2} vòng`, '#fde68a', 'rgba(120,53,15,0.9)');
      lN2.position.set(1.46, -1.78, 0.25); lN2.scale.set(1.22, 0.30, 1);
      this.s1CoilRig.add(lN1, lN2);
    }

    // ── CẢNH 2: BẾP TỪ & DÒNG XOÁY FOUCAULT ──
    _buildStoveScene() {
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -1.65 }));

      // Đế bếp + Bộ nghịch lưu tần số cao (Inverter) bên trái
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.42, 4.0),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.5 })
      );
      base.position.set(0, -1.36, 0);
      g2.add(base);

      // Các thanh Ferrite dẫn từ đặt dưới mâm đồng
      const ferriteMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 });
      for (let k = 0; k < 4; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.24), ferriteMat);
        bar.position.set(0, -1.12, 0);
        bar.rotation.y = (k * Math.PI) / 4;
        g2.add(bar);
      }

      // Cuộn dây xoắn đồng phẳng (Work coil ~25kHz)
      const coilMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.22 });
      const spiralPts = [];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180;
        const r = 0.25 + u * 1.25;
        const ang = u * 6.5 * Math.PI * 2;
        spiralPts.push(new THREE.Vector3(Math.cos(ang) * r, -0.92, Math.sin(ang) * r));
      }
      const spiralMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 160, 0.042, 8, false),
        coilMat
      );
      g2.add(spiralMesh);

      const invBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.72, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
      );
      invBox.position.set(-2.95, -0.92, 0);
      g2.add(invBox);
      const lblInv = this.createLabelSprite('Mạch ~ 25 kHz', '#fde68a', 'rgba(120,53,15,0.9)');
      lblInv.position.set(-2.95, -0.35, 0); lblInv.scale.set(1.25, 0.28, 1);
      g2.add(lblInv);

      this._addSeg(g2, [-2.48, -0.85, 0], [-1.50, -0.92, 0], 0.032, coilMat);
      this._addSeg(g2, [-2.48, -1.02, 0.12], [-0.25, -0.98, 0.12], 0.032, coilMat);
      this.s2CoilDots = this._createDotsAlongPath(g2, this._buildPolyline(spiralPts.map(p => [p.x, p.y, p.z])), 0.55, 0xfef08a, 0.044);

      // Mặt kính Ceramic cách nhiệt trong suốt
      const glassPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 2.05, 0.10, 40),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, transparent: true, opacity: 0.46, roughness: 0.15, metalness: 0.1 })
      );
      glassPlate.position.y = -0.62;
      const zoneRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.02, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
      );
      zoneRing.rotation.x = Math.PI / 2;
      zoneRing.position.y = -0.56;
      g2.add(glassPlate, zoneRing);

      // Nồi mặt cắt bán trong suốt thấy nước sôi và đáy nồi nóng đỏ
      this.s2PotBottomMat = new THREE.MeshStandardMaterial({
        color: 0x64748b, emissive: 0xef4444, emissiveIntensity: 0.35, metalness: 0.72, roughness: 0.3
      });
      this.s2PotBottom = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.12, 36), this.s2PotBottomMat);
      this.s2PotBottom.position.y = -0.44;
      this.s2PotWallMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8, metalness: 0.55, roughness: 0.25, transparent: true, opacity: 0.38, side: THREE.DoubleSide
      });
      const potWall = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 1.20, 36, 1, true), this.s2PotWallMat);
      potWall.position.y = 0.20;
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(1.36, 1.36, 0.78, 32),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.26 })
      );
      water.position.y = 0.02;
      g2.add(this.s2PotBottom, potWall, water);

      // Bọt khí nước sôi trong nồi
      this.s2Bubbles = [];
      const bGeo = new THREE.SphereGeometry(0.05, 8, 8);
      const bMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 });
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 * 2.3;
        const rad = 0.25 + ((i * 0.37) % 1) * 0.92;
        const b = new THREE.Mesh(bGeo, bMat);
        b.userData = { x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, phase: (i / 24) };
        g2.add(b);
        this.s2Bubbles.push(b);
      }

      // 8 vòng đường sức từ B(t) xuyên từ mâm đồng qua kính lên đáy nồi
      this.s2BArrows = [];
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const rx = Math.cos(ang), rz = Math.sin(ang);
        const pts = [
          new THREE.Vector3(rx * 0.55, -0.92, rz * 0.55),
          new THREE.Vector3(rx * 0.65, -0.30, rz * 0.65),
          new THREE.Vector3(rx * 1.15, -0.22, rz * 1.15),
          new THREE.Vector3(rx * 1.25, -0.92, rz * 1.25),
          new THREE.Vector3(rx * 0.55, -0.92, rz * 0.55)
        ];
        const loop = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
        );
        g2.add(loop);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        cone.position.set(rx * 0.62, -0.58, rz * 0.62);
        g2.add(cone);
        this.s2BArrows.push(cone);
      }

      // Các dòng điện xoáy Foucault xoáy tròn ngay trên đáy nồi sắt từ
      this.s2EddyGroup = new THREE.Group();
      this.s2EddyDots = [];
      [0.48, 0.85, 1.18].forEach((r, ri) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.025, 8, 40),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.36;
        this.s2EddyGroup.add(ring);
        const nDots = 6 + ri * 3;
        for (let i = 0; i < nDots; i++) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          d.userData = { r, angle: (i / nDots) * Math.PI * 2, dir: ri % 2 === 0 ? 1 : -1 };
          d.position.set(Math.cos(d.userData.angle) * r, -0.36, Math.sin(d.userData.angle) * r);
          this.s2EddyGroup.add(d);
          this.s2EddyDots.push(d);
        }
      });
      g2.add(this.s2EddyGroup);

      const lblEddy = this.createLabelSprite('Dòng Foucault', '#fde68a', 'rgba(120,53,15,0.9)');
      lblEddy.position.set(1.88, -0.10, 0.25); lblEddy.scale.set(1.22, 0.28, 1);
      g2.add(lblEddy);
    }

    // ── CẢNH 3: ĐÀN GHI-TA ĐIỆN (CẢM ỨNG PICK-UP & ÂM LY) ──
    _buildGuitarScene() {
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -1.85 }));

      // Khối Pick-up đơn (Bobbin + 3 lõi nam châm vĩnh cửu + Cuộn dây cảm ứng đồng)
      const bobbinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 1.38), bobbinMat); topPlate.position.set(-0.45, -0.10, 0);
      const botPlate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 1.38), bobbinMat); botPlate.position.set(-0.45, -0.92, 0);
      g3.add(topPlate, botPlate);

      const nMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
      const sMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      [-0.36, 0, 0.36].forEach((zp) => {
        const magTop = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.48, 16), nMat);
        magTop.position.set(-0.45, -0.26, zp);
        const magBot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.48, 16), sMat);
        magBot.position.set(-0.45, -0.74, zp);
        g3.add(magTop, magBot);
      });

      const pickupCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.28 });
      for (let i = 0; i < 6; i++) {
        const turn = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 1.18), pickupCopper);
        turn.position.set(-0.45, -0.82 + i * 0.125, 0);
        g3.add(turn);
      }

      const lblPickup = this.createLabelSprite('Cuộn Pick-up', '#fde68a', 'rgba(15,23,42,0.88)');
      lblPickup.position.set(-0.45, -1.32, 0.25); lblPickup.scale.set(1.25, 0.30, 1);
      g3.add(lblPickup);

      // Lược đàn (Nut) bên trái & Ngựa đàn (Bridge) bên phải giữ căng 3 dây đàn
      const fretMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.3 });
      const nut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.15), fretMat); nut.position.set(-2.95, 0.15, 0);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 1.15), fretMat); bridge.position.set(1.42, 0.15, 0);
      g3.add(nut, bridge);

      this.s3StringMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
      [-0.36, 0.36].forEach((zp) => {
        this._addSeg(g3, [-2.95, 0.58, zp], [1.42, 0.58, zp], 0.022, this.s3StringMat);
      });

      // Dây đàn chính ở giữa z = 0 dựng bằng 24 đoạn trụ 3D biến dạng mượt 60 FPS
      this.s3StringSegs = [];
      for (let i = 0; i < 24; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 8), this.s3StringMat);
        g3.add(seg);
        this.s3StringSegs.push(seg);
      }

      // 4 vòng đường sức từ động quanh nam châm & dây đàn giữa
      this.s3FluxLines = [];
      for (let k = 0; k < 4; k++) {
        const line = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
        );
        g3.add(line);
        this.s3FluxLines.push({ line, side: k < 2 ? -1 : 1, tier: (k % 2) + 1 });
      }

      // Âm ly (Guitar Amp) & Màng loa dao động phát sóng âm bên phải
      const ampBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.10, 1.50, 1.10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.25 })
      );
      ampBody.position.set(2.38, -0.45, 0);
      const speakerRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.40, 0.06, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
      );
      speakerRim.position.set(2.38, -0.42, 0.56);
      this.s3SpeakerCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.14, 0.16, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
      );
      this.s3SpeakerCone.rotation.x = Math.PI / 2;
      this.s3SpeakerCone.position.set(2.38, -0.42, 0.52);
      g3.add(ampBody, speakerRim, this.s3SpeakerCone);

      const lblAmp = this.createLabelSprite('Âm ly & Loa', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblAmp.position.set(2.12, 0.62, 0); lblAmp.scale.set(1.15, 0.28, 1);
      g3.add(lblAmp);

      // Vòng sóng âm lan tỏa từ loa
      this.s3SoundRings = [];
      for (let i = 0; i < 4; i++) {
        const rg = new THREE.Mesh(
          new THREE.TorusGeometry(0.30, 0.022, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.7 })
        );
        rg.position.set(2.38, -0.42, 0.60);
        rg.userData = { phase: i / 4 };
        g3.add(rg);
        this.s3SoundRings.push(rg);
      }

      // Dây dẫn tín hiệu từ cuộn dây Pick-up ra Âm ly kèm các hạt dòng AC
      const wire1 = [[-0.09, -0.45, 0.25], [0.95, -0.45, 0.25], [0.95, -0.82, 0.25], [1.82, -0.82, 0.25]];
      const wire2 = [[-0.09, -0.78, -0.15], [0.85, -0.78, -0.15], [0.85, -1.05, -0.15], [1.82, -1.05, -0.15]];
      [wire1, wire2].forEach((pts) => {
        for (let i = 0; i < pts.length - 1; i++) this._addSeg(g3, pts[i], pts[i + 1], 0.028, pickupCopper);
      });
      this.s3CableDots = [
        ...this._createDotsAlongPath(g3, this._buildPolyline(wire1), 0.30, 0x38bdf8, 0.044),
        ...this._createDotsAlongPath(g3, this._buildPolyline(wire2), 0.30, 0x38bdf8, 0.044)
      ];
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Cuộn dây & Tỉ số biến áp');
        c1.appendChild(this.makeVLXTStepperSlider('Cuộn sơ cấp N₁', 2, 12, 1, this.n1, ' vòng', (v) => {
          this.n1 = v;
          this.rebuildTransformerCoils();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Cuộn thứ cấp N₂', 2, 12, 1, this.n2, ' vòng', (v) => {
          this.n2 = v;
          this.rebuildTransformerCoils();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Hiện mũi tên từ thông Φ(t)', this.s1ShowFlux, (chk) => {
          this.s1ShowFlux = chk;
          if (this.s1FluxGroup) this.s1FluxGroup.visible = chk;
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawTransformerPlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Điều khiển bếp từ');
        c1.appendChild(this.makeVLXTStepperSlider('Công suất bếp P', 600, 2400, 200, this.stovePower, ' W', (v) => {
          this.stovePower = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(
          this.potType === 'ferro' ? '🧲 Nồi đáy sắt từ (Đổi Thủy tinh)' : '🫙 Nồi thủy tinh (Đổi Sắt từ)',
          () => {
            this.potType = this.potType === 'ferro' ? 'glass' : 'ferro';
            this.refreshControls();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Bật bếp' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawStovePlot();
      } else {
        const c1 = this.makeVLXTCard('Pick-up Đàn ghi-ta điện');
        c1.appendChild(this.makeVLXTActionBtn('🎸 Gảy dây đàn mạnh', () => {
          this.guitarPluck = 1.0;
          this.updateLegend();
        }));
        GUITAR_NOTES.forEach((n, idx) => {
          c1.appendChild(this.makeVLXTActionBtn(`Nốt ${n.label}`, () => {
            this.noteIdx = idx;
            this.guitarPluck = 0.9;
            this.refreshControls();
            this.updateLegend();
          }, this.noteIdx === idx));
        });
        c1.appendChild(this.makeVLXTActionBtn(
          this.stringType === 'steel' ? '🧲 Dây thép từ tính (Đổi Ni-lông)' : '🧵 Dây ni-lông (Đổi Dây thép)',
          () => {
            this.stringType = this.stringType === 'steel' ? 'nylon' : 'steel';
            this.refreshControls();
            this.updateLegend();
          }
        ));
        dock.appendChild(c1);
        this.drawGuitarPlot();
      }
    }

    drawTransformerPlot() {
      if (this.currentSceneIdx !== 0) return;
      this.showPlot((ctx, w, h) => {
        const u2 = (this.u1 * this.n2) / this.n1;
        const u2Str = Number.isInteger(u2) ? u2.toFixed(0) : u2.toFixed(1);
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'u(V)', `U₂=${u2Str}V`);
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const maxV = Math.max(36, u2, this.u1);
        const s1 = (this.u1 / maxV) * plotH * 0.42;
        const s2 = (u2 / maxV) * plotH * 0.42;

        const plotWave = (amp, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          for (let i = 0; i <= 72; i++) {
            const x = padL + (i / 72) * plotW;
            const ph = this.time * 4.5 + (i / 72) * Math.PI * 4;
            const y = midY - Math.sin(ph) * amp;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };
        plotWave(s1, '#38bdf8');
        plotWave(s2, '#fbbf24');
      });
    }

    drawStovePlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'T(°C)', `T=${this.potTemp.toFixed(0)}°C`);
        const pts = this.potTempHistory;
        if (pts.length < 2) return;
        ctx.strokeStyle = this.potType === 'ferro' ? '#f97316' : '#94a3b8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const x = padL + (i / (pts.length - 1)) * plotW;
          const norm = THREE.MathUtils.clamp((pts[i] - 20) / 85, 0, 1);
          const y = padT + plotH - norm * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    drawGuitarPlot() {
      if (this.currentSceneIdx !== 2) return;
      this.showPlot((ctx, w, h) => {
        const note = GUITAR_NOTES[this.noteIdx];
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'e(mV)', `${note.freqHz} Hz`);
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const isSteel = this.stringType === 'steel';
        const amp = isSteel ? this.guitarPluck * plotH * 0.40 : 0;
        ctx.strokeStyle = isSteel ? '#34d399' : '#64748b';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = padL + (i / 80) * plotW;
          const ph = this.time * note.simOmega + (i / 80) * (note.freqHz / 22) * Math.PI;
          const y = midY - Math.sin(ph) * amp;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    onResetAll() {
      this.n1 = 4; this.n2 = 8; this.s1ShowFlux = true;
      this.stovePower = 1800; this.potType = 'ferro'; this.potTemp = 68; this.potTempHistory = [];
      this.noteIdx = 1; this.stringType = 'steel'; this.guitarPluck = 0.95;
      this.isPaused = false;
      this.rebuildTransformerCoils();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const u2 = (this.u1 * this.n2) / this.n1;
        const u2Str = Number.isInteger(u2) ? u2.toFixed(0) : u2.toFixed(1);
        const type = this.n2 > this.n1 ? 'MÁY TĂNG ÁP' : (this.n2 < this.n1 ? 'MÁY HẠ ÁP' : 'BIẾN ÁP 1:1');
        return `<strong style="color:#38bdf8">MÁY BIẾN ÁP: U₂/U₁ = N₂/N₁</strong>
          <div>• Sơ cấp U₁ = ${this.u1}V (${this.n1} vòng) → Thứ cấp U₂ = <b style="color:#fbbf24">${u2Str}V</b> (${this.n2} vòng)</div>
          <div>• Chế độ: <b>${type}</b> — Đảo chiều Φ(t) trong lõi ghép lá</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const isFerro = this.potType === 'ferro';
        return `<strong style="color:#f59e0b">BẾP TỪ &amp; DÒNG FOUCAULT (${isFerro ? 'Đáy sắt từ' : 'Thủy tinh'})</strong>
          <div>• Công suất ${this.stovePower}W | Nhiệt độ đáy nồi: <b style="color:#f87171">${this.potTemp.toFixed(0)}°C</b></div>
          <div>• ${isFerro ? 'Từ trường ~25kHz sinh dòng xoáy Foucault nung nóng đáy nồi' : 'Nồi thủy tinh không từ tính → Không sinh dòng Foucault'}</div>`;
      }
      const note = GUITAR_NOTES[this.noteIdx];
      return `<strong style="color:#34d399">ĐÀN GHI-TA ĐIỆN (PICK-UP ${note.label})</strong>
        <div>• ${this.stringType === 'steel' ? 'Dây thép nhiễm từ rung động làm biến thiên Φ qua cuộn Pick-up' : 'Dây ni-lông không nhiễm từ → Không tạo suất điện động cảm ứng'}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        const acPhase = Math.sin(this.time * 4.5);
        const ratio = this.n2 / this.n1;
        this._stepDots(this.s1PrimDots, dt, acPhase * 1.65);
        this._stepDots(this.s1SecDots, dt, -acPhase * Math.min(2.6, 1.35 * Math.sqrt(ratio)));

        const signedNorm = THREE.MathUtils.clamp((ratio / 2.2) * acPhase, -1, 1);
        this.s1Bulb.setCurrentSigned(signedNorm);

        const fluxVal = Math.cos(this.time * 4.5);
        const dirSign = fluxVal >= 0 ? 1 : -1;
        if (this.s1FluxGroup) this.s1FluxGroup.visible = this.s1ShowFlux;
        if (this.s1ShowFlux && this.s1FluxArrows) {
          for (const cone of this.s1FluxArrows) {
            cone.userData.s = (((cone.userData.s + dt * fluxVal * 1.9) % this.s1FluxPath.totalLen) + this.s1FluxPath.totalLen) % this.s1FluxPath.totalLen;
            const p0 = this._samplePolyline(this.s1FluxPath, cone.userData.s);
            const p1 = this._samplePolyline(this.s1FluxPath, cone.userData.s + dirSign * 0.08);
            cone.position.copy(p0);
            const dir = p1.sub(p0).normalize();
            cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            cone.material.opacity = 0.25 + 0.72 * Math.abs(fluxVal);
          }
        }
        this.drawTransformerPlot();
      } else if (this.currentSceneIdx === 1) {
        const isFerro = this.potType === 'ferro';
        const heatScale = (this.stovePower - 400) / 2000;
        const targetTemp = isFerro ? (38 + heatScale * 62) : 25;
        this.potTemp += (targetTemp - this.potTemp) * Math.min(1, dt * 0.65);

        if (this.potTempHistory.length === 0 || Math.floor(this.time * 4) > Math.floor((this.time - dt) * 4)) {
          this.potTempHistory.push(this.potTemp);
          if (this.potTempHistory.length > 60) this.potTempHistory.shift();
        }

        const hf = Math.sin(this.time * 12);
        this._stepDots(this.s2CoilDots, dt, hf * (2.2 + heatScale * 1.8));
        this.s2BArrows.forEach((cone, i) => {
          const ang = (i / 8) * Math.PI * 2;
          const up = hf >= 0;
          cone.position.set(Math.cos(ang) * 0.62, -0.58 + hf * 0.14, Math.sin(ang) * 0.62);
          cone.rotation.x = up ? 0 : Math.PI;
        });

        this.s2EddyGroup.visible = isFerro;
        if (isFerro) {
          this.s2EddyDots.forEach((d) => {
            d.userData.angle += dt * (2.4 + heatScale * 3.5) * d.userData.dir * (hf >= 0 ? 1 : -0.6);
            d.position.set(Math.cos(d.userData.angle) * d.userData.r, -0.36, Math.sin(d.userData.angle) * d.userData.r);
          });
          this.s2PotBottomMat.color.setHex(0x64748b);
          this.s2PotBottomMat.emissiveIntensity = Math.max(0, (this.potTemp - 25) / 75) * 1.25;
        } else {
          this.s2PotBottomMat.color.setHex(0x93c5fd);
          this.s2PotBottomMat.emissiveIntensity = 0.0;
        }

        const boil = isFerro ? THREE.MathUtils.clamp((this.potTemp - 55) / 45, 0, 1) : 0;
        this.s2Bubbles.forEach((b) => {
          b.visible = boil > 0.08;
          if (!b.visible) return;
          b.userData.phase = (b.userData.phase + dt * (0.4 + boil * 1.5)) % 1;
          b.position.set(b.userData.x, -0.34 + b.userData.phase * 0.72, b.userData.z);
          b.scale.setScalar(0.5 + b.userData.phase * 0.8);
        });
        this.drawStovePlot();
      } else {
        const note = GUITAR_NOTES[this.noteIdx];
        const isSteel = this.stringType === 'steel';
        this.guitarPluck = Math.max(0.18, this.guitarPluck - dt * 0.16);
        this.s3StringMat.color.setHex(isSteel ? 0xe2e8f0 : 0x93c5fd);

        // Cập nhật hình dạng dây đàn rung động 24 đoạn
        const x0 = -2.95, x1 = 1.42;
        const nSeg = this.s3StringSegs.length;
        const midDisp = Math.sin(this.time * note.simOmega) * 0.24 * this.guitarPluck;
        const pts = [];
        for (let i = 0; i <= nSeg; i++) {
          const u = i / nSeg;
          const x = x0 + u * (x1 - x0);
          const y = 0.58 + Math.sin(u * Math.PI) * midDisp;
          pts.push(new THREE.Vector3(x, y, 0));
        }
        for (let i = 0; i < nSeg; i++) {
          const diff = pts[i + 1].clone().sub(pts[i]);
          const m = this.s3StringSegs[i];
          m.scale.set(1, diff.length() * 1.04, 1);
          m.position.copy(pts[i]).add(pts[i + 1]).multiplyScalar(0.5);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        }

        // Nhiễu loạn từ thông quanh dây thép (chỉ xảy ra khi dùng dây thép từ tính)
        const fluxShift = isSteel ? midDisp * 0.95 : 0;
        for (const item of this.s3FluxLines) {
          const w = 0.42 * item.tier * item.side;
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-0.45, -0.05, 0),
            new THREE.Vector3(-0.45 + w * 0.85, 0.72 + fluxShift, w * 0.25),
            new THREE.Vector3(-0.45 + w * 1.1, -0.78, 0)
          );
          item.line.geometry.setFromPoints(curve.getPoints(18));
        }

        const emf = isSteel ? Math.cos(this.time * note.simOmega) * this.guitarPluck : 0;
        this._stepDots(this.s3CableDots, dt, emf * 1.8);
        this.s3SpeakerCone.position.z = 0.54 + emf * 0.08;
        this.s3SoundRings.forEach((rg) => {
          rg.visible = isSteel && this.guitarPluck > 0.20;
          if (!rg.visible) return;
          rg.userData.phase = (rg.userData.phase + dt * 0.85) % 1;
          const sc = 0.7 + rg.userData.phase * 1.8;
          rg.scale.set(sc, sc, 1);
          rg.position.z = 0.65 + rg.userData.phase * 1.1;
          rg.material.opacity = (1 - rg.userData.phase) * 0.75 * this.guitarPluck;
        });
        this.drawGuitarPlot();
      }
    }
  }

  return SimB27UngDungCU;
});
