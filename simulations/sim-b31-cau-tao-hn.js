/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 31: CẤU TẠO HẠT NHÂN NGUYÊN TỬ & THÍ NGHIỆM RUTHERFORD
 * Mã bài: B394ede55a127
 *   1. Đồng vị & Cấu tạo hạt nhân (7 mẫu nguyên tử thật: H, D, T, He, C-12, C-14, O-16; đúng Zp + Nn + Ze)
 *   2. Thí nghiệm tán xạ hạt α của Rutherford (Vi mô lá vàng 3 lớp & Vĩ mô buồng chân không + kính hiển vi quay)
 *   3. Bán kính hạt nhân R = 1,2·10⁻¹⁵·A^(1/3) m & Đồ thị R(A)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB31CauTaoHN = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  const makeNucBtn = (sim, html, onClick, isActive = false) => {
    const b = sim.makeVLXTActionBtn('', onClick, isActive);
    b.innerHTML = html;
    return b;
  };

  const PRESETS = [
    { key: 'H1', A: 1, Z: 1, N: 0, sym: 'H', name: 'Proti', stable: true },
    { key: 'H2', A: 2, Z: 1, N: 1, sym: 'D', name: 'Đơteri', stable: true },
    { key: 'H3', A: 3, Z: 1, N: 2, sym: 'T', name: 'Triti', stable: false },
    { key: 'He4', A: 4, Z: 2, N: 2, sym: 'He', name: 'Heli', stable: true },
    { key: 'C12', A: 12, Z: 6, N: 6, sym: 'C', name: 'Cacbon-12', stable: true },
    { key: 'C14', A: 14, Z: 6, N: 8, sym: 'C', name: 'Cacbon-14', stable: false },
    { key: 'O16', A: 16, Z: 8, N: 8, sym: 'O', name: 'Oxi-16', stable: true }
  ];

  // 14 nguyên tử vàng xếp 3 lớp so le (giống Hình 21.3 SGK)
  const GOLD_POSITIONS = [
    [-0.55, -1.25], [-0.55, -0.42], [-0.55, 0.42], [-0.55, 1.25],
    [0.45, -1.55], [0.45, -0.78], [0.45, 0.0], [0.45, 0.78], [0.45, 1.55],
    [1.45, -1.25], [1.45, -0.42], [1.45, 0.42], [1.45, 1.25], [0.95, 0.0]
  ];

  class SimB31CauTaoHN extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Đồng vị
      this.presetIdx = 3; // 4-2 He mặc định
      this.s1Orbits = null;
      this.s1Nucleus = null;
      this.s1Electrons = [];

      // Cảnh 2: Tán xạ hạt alpha trên lá vàng
      this.s2View = 'micro'; // 'micro' | 'macro'
      this.scatterModel = 'rutherford'; // 'rutherford' | 'thomson'
      this.alphaEnergy = 7.0; // 4..10 MeV
      this.scopeAngleDeg = 15; // 0..165°
      this.s2Alphas = [];
      this.s2MicroGroup = null;
      this.s2GoldGroup = null;
      this.s2MacroGroup = null;
      this.s2ScopePivot = null;
      this.s2MacroRays = [];
      this.s2Flashes = [];

      // Cảnh 3: Bán kính hạt nhân
      this.massA = 16; // 1..238
      this.s3Sphere = null;
      this.s3Caliper = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'nucleons', label: '1. Đồng vị & Hạt nhân', cameraPos: [0.4, 2.0, 6.2], cameraTarget: [0.3, 0, 0] },
        { id: 'rutherford', label: '2. Tán xạ hạt α (Lá vàng)', cameraPos: [0.35, 2.15, 7.6], cameraTarget: [0.25, 0, 0] },
        { id: 'radius', label: '3. Bán kính R = r₀·A^(1/3)', cameraPos: [0.4, 1.9, 6.5], cameraTarget: [0.2, 0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: ĐỒNG VỊ & CẤU TẠO HẠT NHÂN ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.25 }));

      this.s1Nucleus = new THREE.Group();
      this.s1Orbits = new THREE.Group();
      g1.add(this.s1Nucleus, this.s1Orbits);
      this.rebuildNuclide();

      // ── CẢNH 2: TÁN XẠ HẠT ALPHA RUTHERFORD (VI MÔ LÁ VÀNG & VĨ MÔ BUỒNG CHÂN KHÔNG) ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.25 }));

      // 2A. Nhóm VI MÔ: 3 lớp nguyên tử vàng (14 hạt nhân vàng nhỏ ở tâm) + chùm 18 hạt α
      this.s2MicroGroup = new THREE.Group();
      const gunBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.15, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
      );
      gunBody.position.set(-3.35, 0, 0);
      const lblGun = this.createLabelSprite('Chùm hạt α', '#fde68a', 'rgba(120,53,15,0.9)');
      lblGun.position.set(-3.15, 0.92, 0); lblGun.scale.set(1.12, 0.28, 1);
      this.s2MicroGroup.add(gunBody, lblGun);

      this.s2GoldGroup = new THREE.Group();
      this.s2MicroGroup.add(this.s2GoldGroup);
      this.rebuildGoldLattice();

      // 18 tia hạt α: cố tình rải cả tia đi thẳng qua khoảng trống lẫn tia bay sát tâm hạt nhân vàng (bật ngược >90°)
      const impactList = [
        -1.52, -1.255, -1.02, -0.785, -0.58, -0.415, -0.22, -0.015, 0.19,
        0.415, 0.62, 0.775, 0.98, 1.245, 1.48, -1.68, 0.04, -0.76
      ];
      const alphaGeo = new THREE.SphereGeometry(0.068, 10, 10);
      const alphaMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      impactList.forEach((impactY, i) => {
        const mesh = new THREE.Mesh(alphaGeo, alphaMat);
        const trail = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.85 })
        );
        this.s2MicroGroup.add(mesh, trail);
        const xStart = -2.65 + (i % 6) * 0.55;
        this.s2Alphas.push({
          mesh, trail, impactY,
          pos: new THREE.Vector3(xStart, impactY, 0),
          vel: new THREE.Vector3(1, 0, 0),
          history: []
        });
      });
      g2.add(this.s2MicroGroup);

      // 2B. Nhóm VĨ MÔ: Bố trí thí nghiệm 1909 (Buồng chân không + Nguồn chì + Lá vàng + Màn ZnS + Kính hiển vi)
      this.s2MacroGroup = new THREE.Group();
      const chamberBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.55, 2.55, 0.16, 48),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.35 })
      );
      chamberBase.position.set(0.15, -1.35, 0);
      this.s2MacroGroup.add(chamberBase);

      // Màn huỳnh quang ZnS vòng cung 320° bao quanh lá vàng (chừa khe nguồn α bên trái)
      const znsScreen = new THREE.Mesh(
        new THREE.CylinderGeometry(2.08, 2.08, 1.35, 48, 1, true, -Math.PI * 0.42, Math.PI * 1.76),
        new THREE.MeshPhysicalMaterial({ color: 0x10b981, transparent: true, opacity: 0.24, side: THREE.DoubleSide, roughness: 0.3 })
      );
      znsScreen.position.set(0.15, -0.45, 0);
      znsScreen.rotation.y = Math.PI / 2;
      this.s2MacroGroup.add(znsScreen);

      // Hộp chì chứa nguồn Po-210 phát hạt α bên trái
      const leadSrc = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.68, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
      );
      leadSrc.position.set(-2.55, -0.45, 0);
      const slit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.42, 12),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 })
      );
      slit.rotation.z = Math.PI / 2;
      slit.position.set(-2.05, -0.45, 0);
      this.s2MacroGroup.add(leadSrc, slit);

      // Lá vàng mỏng 10⁻⁶ m dựng đứng ở tâm
      const goldFoil = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 1.25, 1.05),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 })
      );
      goldFoil.position.set(0.15, -0.45, 0);
      this.s2MacroGroup.add(goldFoil);

      // Kính hiển vi quay quanh buồng chân không theo góc θ
      this.s2ScopePivot = new THREE.Group();
      this.s2ScopePivot.position.set(0.15, -0.45, 0);
      const scopeTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 0.78, 16),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6, roughness: 0.3 })
      );
      scopeTube.rotation.z = Math.PI / 2;
      scopeTube.position.set(2.48, 0, 0);
      const scopeEye = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.12, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      scopeEye.rotation.z = Math.PI / 2;
      scopeEye.position.set(2.88, 0, 0);
      this.s2ScopePivot.add(scopeTube, scopeEye);
      this.s2MacroGroup.add(this.s2ScopePivot);

      // Các tia α trong mô hình vĩ mô: đa số đi thẳng (0°), ít lệch góc nhỏ, cực hiếm bật ngược (>90°)
      const macroSpecs = [
        { ang: 0, count: 6, col: 0xfacc15 },
        { ang: 0.38, count: 2, col: 0xf59e0b },
        { ang: -0.44, count: 2, col: 0xf59e0b },
        { ang: 1.15, count: 1, col: 0xf97316 },
        { ang: 2.35, count: 1, col: 0xef4444 }
      ];
      macroSpecs.forEach((sp, si) => {
        const pIn = [new THREE.Vector3(-1.95, -0.45, 0), new THREE.Vector3(0.15, -0.45, 0)];
        const pHit = new THREE.Vector3(0.15 + Math.cos(sp.ang) * 2.04, -0.45, Math.sin(sp.ang) * 2.04);
        const beamLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([pIn[0], pIn[1], pHit]),
          new THREE.LineBasicMaterial({ color: sp.col, transparent: true, opacity: si === 0 ? 0.85 : 0.48 })
        );
        this.s2MacroGroup.add(beamLine);

        const flash = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8 })
        );
        flash.position.copy(pHit);
        flash.userData = { phase: si * 0.21 };
        this.s2MacroGroup.add(flash);
        this.s2Flashes.push(flash);

        for (let k = 0; k < sp.count; k++) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), new THREE.MeshBasicMaterial({ color: sp.col }));
          d.userData = { p0: pIn[0], p1: pIn[1], p2: pHit, phase: k / sp.count };
          this.s2MacroGroup.add(d);
          this.s2MacroRays.push(d);
        }
      });

      const lblSrcM = this.createLabelSprite('Nguồn α (Po)', '#fde68a', 'rgba(120,53,15,0.9)');
      lblSrcM.position.set(-2.55, 0.25, 0); lblSrcM.scale.set(1.12, 0.28, 1);
      const lblFoil = this.createLabelSprite('Lá vàng 10⁻⁶m', '#fde047', 'rgba(120,53,15,0.9)');
      lblFoil.position.set(0.15, 0.55, 0); lblFoil.scale.set(1.22, 0.28, 1);
      const lblZnS = this.createLabelSprite('Màn ZnS + Kính', '#a7f3d0', 'rgba(6,78,59,0.9)');
      lblZnS.position.set(1.55, 1.15, 0); lblZnS.scale.set(1.22, 0.28, 1);
      this.s2MacroGroup.add(lblSrcM, lblFoil, lblZnS);
      g2.add(this.s2MacroGroup);
      this.syncS2View();

      // ── CẢNH 3: BÁN KÍNH HẠT NHÂN R = r0 * A^(1/3) ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.25 }));

      this.s3Sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.25 })
      );
      this.s3Sphere.position.set(0.2, 0.15, 0);
      g3.add(this.s3Sphere);

      this.s3Caliper = new THREE.Group();
      this.s3Caliper.position.set(0.2, 0.15, 0);
      g3.add(this.s3Caliper);

      const calMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2, 0.04, 0.04), calMat); bar.name = 'bar';
      const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), calMat); jawL.name = 'jawL';
      const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), calMat); jawR.name = 'jawR';
      this.s3Caliper.add(bar, jawL, jawR);

      this.s3Label = this.createLabelSprite('R ≈ 3,02 fm', '#bae6fd', 'rgba(12,74,110,0.9)');
      this.s3Label.position.set(0.2, 1.55, 0); this.s3Label.scale.set(1.22, 0.28, 1);
      g3.add(this.s3Label);
      this.rebuildRadiusVisual();
    }

    syncS2View() {
      if (this.s2MicroGroup) this.s2MicroGroup.visible = (this.s2View === 'micro');
      if (this.s2MacroGroup) this.s2MacroGroup.visible = (this.s2View === 'macro');
      if (this.s2ScopePivot) this.s2ScopePivot.rotation.y = -(this.scopeAngleDeg * Math.PI) / 180;
    }

    rebuildNuclide() {
      if (!this.s1Nucleus || !this.s1Orbits) return;
      while (this.s1Nucleus.children.length) this.s1Nucleus.remove(this.s1Nucleus.children[0]);
      while (this.s1Orbits.children.length) this.s1Orbits.remove(this.s1Orbits.children[0]);
      this.s1Electrons = [];

      const pre = PRESETS[this.presetIdx];
      const total = pre.Z + pre.N;
      const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.15 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.15 });
      const nucGeo = new THREE.SphereGeometry(0.22, 16, 16);

      const list = [];
      for (let i = 0; i < pre.Z; i++) list.push(true);
      for (let i = 0; i < pre.N; i++) list.push(false);
      for (let i = 0; i < total; i++) {
        const sw = (i * 5 + 3) % total;
        [list[i], list[sw]] = [list[sw], list[i]];
      }
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < total; i++) {
        const m = new THREE.Mesh(nucGeo, list[i] ? pMat : nMat);
        if (total === 1) {
          m.position.set(0, 0, 0);
        } else {
          const rShell = 0.22 * Math.cbrt(total) * 0.72;
          const y = 1 - (i / (total - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - y * y));
          const th = golden * i;
          m.position.set(Math.cos(th) * rad * rShell, y * rShell, Math.sin(th) * rad * rShell);
        }
        this.s1Nucleus.add(m);
      }

      const kCount = Math.min(2, pre.Z);
      const lCount = Math.max(0, pre.Z - 2);
      const addShell = (rad, count, tiltX, speed) => {
        if (count <= 0) return;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(rad, 0.016, 8, 56),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 })
        );
        ring.rotation.x = Math.PI / 2 + tiltX;
        this.s1Orbits.add(ring);

        const eGeo = new THREE.SphereGeometry(0.085, 12, 12);
        const eMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
        for (let i = 0; i < count; i++) {
          const e = new THREE.Mesh(eGeo, eMat);
          e.userData = { rad, tiltX, angle: (i / count) * Math.PI * 2, speed };
          this.s1Orbits.add(e);
          this.s1Electrons.push(e);
        }
      };
      addShell(1.55, kCount, 0.35, 2.2);
      addShell(2.25, lCount, -0.32, 1.45);
    }

    rebuildGoldLattice() {
      if (!this.s2GoldGroup) return;
      while (this.s2GoldGroup.children.length) this.s2GoldGroup.remove(this.s2GoldGroup.children[0]);

      if (this.scatterModel === 'rutherford') {
        const nucMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.35 });
        const nucGeo = new THREE.SphereGeometry(0.088, 16, 16);
        const shellMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.32 });
        const ringPts = [];
        for (let i = 0; i <= 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          ringPts.push(new THREE.Vector3(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0));
        }
        const shellGeo = new THREE.BufferGeometry().setFromPoints(ringPts);

        GOLD_POSITIONS.forEach(([gx, gy]) => {
          const nuc = new THREE.Mesh(nucGeo, nucMat);
          nuc.position.set(gx, gy, 0);
          const shell = new THREE.LineLoop(shellGeo, shellMat);
          shell.position.set(gx, gy, 0);
          this.s2GoldGroup.add(nuc, shell);
        });

        const lbl = this.createLabelSprite('Lá vàng (Au)', '#fde047', 'rgba(120,53,15,0.9)');
        lbl.position.set(0.45, -1.98, 0); lbl.scale.set(1.18, 0.28, 1);
        this.s2GoldGroup.add(lbl);
      } else {
        const pudMat = new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.24, roughness: 0.4 });
        const pudGeo = new THREE.SphereGeometry(0.44, 18, 18);
        const eGeo = new THREE.SphereGeometry(0.045, 8, 8);
        const eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        GOLD_POSITIONS.forEach(([gx, gy]) => {
          const ball = new THREE.Mesh(pudGeo, pudMat);
          ball.position.set(gx, gy, 0);
          this.s2GoldGroup.add(ball);
          [[-0.18, 0.14], [0.16, -0.15], [0.02, 0.22]].forEach(([dx, dy]) => {
            const e = new THREE.Mesh(eGeo, eMat);
            e.position.set(gx + dx, gy + dy, 0.28);
            this.s2GoldGroup.add(e);
          });
        });
        const lbl = this.createLabelSprite('Bánh mứt mận', '#fecaca', 'rgba(127,29,29,0.9)');
        lbl.position.set(0.45, -1.98, 0); lbl.scale.set(1.22, 0.28, 1);
        this.s2GoldGroup.add(lbl);
      }
    }

    rebuildRadiusVisual() {
      if (!this.s3Sphere || !this.s3Caliper) return;
      const radFm = 1.2 * Math.cbrt(this.massA);
      const rVis = 0.22 * Math.cbrt(this.massA);
      this.s3Sphere.scale.setScalar(rVis);

      const bar = this.s3Caliper.getObjectByName('bar');
      const jawL = this.s3Caliper.getObjectByName('jawL');
      const jawR = this.s3Caliper.getObjectByName('jawR');
      const yCal = -rVis - 0.35;
      bar.scale.set(rVis, 1, 1);
      bar.position.set(0, yCal, 0);
      jawL.position.set(-rVis, yCal + 0.18, 0);
      jawR.position.set(rVis, yCal + 0.18, 0);

      if (this.s3Label && this.s3Label.parent) this.s3Label.parent.remove(this.s3Label);
      this.s3Label = this.createLabelSprite(`R = ${radFm.toFixed(2)} fm`, '#bae6fd', 'rgba(12,74,110,0.9)');
      this.s3Label.position.set(0.2, rVis + 0.55, 0);
      this.s3Label.scale.set(1.22, 0.28, 1);
      this.sceneGroups[2].add(this.s3Label);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Chọn đồng vị hạt nhân');
        PRESETS.forEach((p, idx) => {
          c1.appendChild(makeNucBtn(this, `${nucHtml(p.A, p.Z, p.sym)} &nbsp;(${p.name})`, () => {
            this.presetIdx = idx;
            this.rebuildNuclide();
            this.refreshControls();
            this.updateLegend();
          }, this.presetIdx === idx));
        });
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Thí nghiệm Rutherford (1909)');
        c1.appendChild(this.makeVLXTActionBtn(
          this.s2View === 'micro' ? '🔬 Vi mô: Lá vàng (Đổi Buồng thí nghiệm)' : '🧪 Vĩ mô: Buồng 1909 (Đổi Vi mô)',
          () => {
            this.s2View = this.s2View === 'micro' ? 'macro' : 'micro';
            this.syncS2View();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        if (this.s2View === 'micro') {
          c1.appendChild(this.makeVLXTActionBtn(
            this.scatterModel === 'rutherford' ? '⚛️ Mô hình Rutherford (Đổi Thomson)' : '🍮 Mô hình Thomson (Đổi Rutherford)',
            () => {
              this.scatterModel = this.scatterModel === 'rutherford' ? 'thomson' : 'rutherford';
              this.rebuildGoldLattice();
              this.refreshControls();
              this.updateLegend();
            }
          ));
          c1.appendChild(this.makeVLXTStepperSlider('Năng lượng hạt α', 4, 10, 1, this.alphaEnergy, ' MeV', (v) => {
            this.alphaEnergy = v;
            this.updateLegend();
          }));
        } else {
          c1.appendChild(this.makeVLXTStepperSlider('Góc kính hiển vi θ', 0, 165, 15, this.scopeAngleDeg, '°', (v) => {
            this.scopeAngleDeg = v;
            this.syncS2View();
            this.updateLegend();
          }));
        }
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục bắn' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Bán kính R = r₀·A^(1/3)');
        c1.appendChild(this.makeVLXTStepperSlider('Số khối A', 1, 238, 1, this.massA, '', (v) => {
          this.massA = v;
          this.rebuildRadiusVisual();
          this.updateLegend();
          this.drawRadiusPlot();
        }));
        [[1, 1, 'H'], [4, 2, 'He'], [12, 6, 'C'], [56, 26, 'Fe'], [197, 79, 'Au'], [238, 92, 'U']].forEach(([aVal, zVal, sym]) => {
          c1.appendChild(makeNucBtn(this, `${nucHtml(aVal, zVal, sym)} &nbsp;(A=${aVal})`, () => {
            this.massA = aVal;
            this.rebuildRadiusVisual();
            this.refreshControls();
            this.updateLegend();
          }, this.massA === aVal));
        });
        dock.appendChild(c1);
        this.drawRadiusPlot();
      }
    }

    drawRadiusPlot() {
      if (this.currentSceneIdx !== 2) return;
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'A', 'R(fm)', 'R = 1,2·A^(1/3)');
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 1; i <= 60; i++) {
          const a = (i / 60) * 238;
          const r = 1.2 * Math.cbrt(a);
          const x = padL + (a / 245) * plotW;
          const y = padT + plotH - (r / 8.0) * plotH * 0.9;
          if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const rCur = 1.2 * Math.cbrt(this.massA);
        const cx = padL + (this.massA / 245) * plotW;
        const cy = padT + plotH - (rCur / 8.0) * plotH * 0.9;
        ctx.fillStyle = '#f87171';
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    onResetAll() {
      this.presetIdx = 3;
      this.s2View = 'micro';
      this.scatterModel = 'rutherford';
      this.alphaEnergy = 7.0;
      this.scopeAngleDeg = 15;
      this.massA = 16;
      this.isPaused = false;
      this.rebuildNuclide();
      this.rebuildGoldLattice();
      this.syncS2View();
      this.rebuildRadiusVisual();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const p = PRESETS[this.presetIdx];
        return `<strong style="color:#38bdf8">CẤU TẠO HẠT NHÂN ${nucHtml(p.A, p.Z, p.sym)} (${p.name})</strong>
          <div>• Gồm đúng <b>${p.Z} proton</b> (đỏ) + <b>${p.N} neutron</b> (xanh) | <b>${p.Z} electron</b> quay lớp K/L</div>
          <div>• Trạng thái: <b style="color:${p.stable ? '#34d399' : '#fbbf24'}">${p.stable ? 'Đồng vị bền' : 'Đồng vị phóng xạ'}</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        if (this.s2View === 'macro') {
          const relRate = this.scopeAngleDeg < 20 ? 'RẤT CAO (Chùm đi thẳng)' : (this.scopeAngleDeg < 85 ? 'ÍT (Lệch góc nhỏ)' : 'CỰC HIẾM (~1/10⁴ bật ngược >90°)');
          return `<strong style="color:#fbbf24">THÍ NGHIỆM 1909 — LÁ VÀNG MỎNG (10⁻⁶ m)</strong>
            <div>• Kính hiển vi tại góc θ = <b>${this.scopeAngleDeg}°</b> → Tần suất loé sáng ZnS: <b style="color:#34d399">${relRate}</b></div>
            <div>• Kết luận: Nguyên tử rỗng, điện tích dương dồn vào hạt nhân rất nhỏ (~10⁻¹⁴ m)</div>`;
        }
        const isRuth = this.scatterModel === 'rutherford';
        return `<strong style="color:#fbbf24">TÁN XẠ HẠT α TRÊN LÁ VÀNG (${isRuth ? 'RUTHERFORD' : 'THOMSON'})</strong>
          <div>• ${isRuth ? 'Phần lớn α đi thẳng qua khoảng trống; số ít lệch góc & bật ngược &gt;90° gần hạt nhân vàng ' + nucHtml(197, 79, 'Au') : 'Mô hình bánh mứt mận: điện tích (+) phân bố đều → tia α đi thẳng gần hết!'}</div>`;
      }
      const r = 1.2 * Math.cbrt(this.massA);
      return `<strong style="color:#38bdf8">BÁN KÍNH HẠT NHÂN: R = 1,2·A<sup>1/3</sup> fm</strong>
        <div>• Số khối A = <b>${this.massA}</b> → Bán kính R ≈ <b style="color:#fbbf24">${r.toFixed(2)} fm</b></div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        this.s1Nucleus.rotation.y += dt * 0.45;
        this.s1Electrons.forEach((e) => {
          e.userData.angle += dt * e.userData.speed;
          const a = e.userData.angle;
          const r = e.userData.rad;
          const tilt = e.userData.tiltX;
          const px = Math.cos(a) * r;
          const pz0 = Math.sin(a) * r;
          e.position.set(px, -Math.sin(tilt) * pz0, Math.cos(tilt) * pz0);
        });
      } else if (this.currentSceneIdx === 1) {
        if (this.s2View === 'micro') {
          const baseSpeed = 2.6 + (this.alphaEnergy - 4) * 0.35;
          const kCoulomb = this.scatterModel === 'rutherford' ? (7.0 / this.alphaEnergy) * 0.14 : 0.0;
          for (const a of this.s2Alphas) {
            const subSteps = 3;
            const subDt = dt / subSteps;
            for (let s = 0; s < subSteps; s++) {
              if (kCoulomb > 0 && a.pos.x > -2.4) {
                const totalAcc = new THREE.Vector3();
                for (let j = 0; j < GOLD_POSITIONS.length; j++) {
                  const dx = a.pos.x - GOLD_POSITIONS[j][0];
                  const dy = a.pos.y - GOLD_POSITIONS[j][1];
                  const dSq = Math.max(0.008, dx * dx + dy * dy);
                  if (dSq < 1.35) {
                    const invR3 = kCoulomb / (dSq * Math.sqrt(dSq));
                    totalAcc.x += dx * invR3;
                    totalAcc.y += dy * invR3;
                  }
                }
                a.vel.addScaledVector(totalAcc, subDt);
              }
              a.vel.normalize().multiplyScalar(baseSpeed);
              a.pos.addScaledVector(a.vel, subDt);
            }

            if (a.pos.x > 3.2 || a.pos.x < -3.6 || Math.abs(a.pos.y) > 2.35) {
              a.pos.set(-2.85, a.impactY, 0);
              a.vel.set(baseSpeed, 0, 0);
              a.history = [];
            } else if (a.pos.x >= -2.85) {
              a.history.push(a.pos.clone());
              if (a.history.length > 26) a.history.shift();
            }

            a.mesh.visible = a.pos.x >= -2.85;
            a.mesh.position.copy(a.pos);
            if (a.history.length >= 2) {
              a.trail.visible = true;
              a.trail.geometry.setFromPoints(a.history);
            } else {
              a.trail.visible = false;
            }
          }
        } else {
          for (const d of this.s2MacroRays) {
            d.userData.phase = (d.userData.phase + dt * 0.65) % 1;
            const u = d.userData.phase;
            if (u < 0.45) {
              d.position.lerpVectors(d.userData.p0, d.userData.p1, u / 0.45);
            } else {
              d.position.lerpVectors(d.userData.p1, d.userData.p2, (u - 0.45) / 0.55);
            }
          }
          this.s2Flashes.forEach((f, idx) => {
            const pulse = Math.abs(Math.sin(this.time * 4.5 + idx * 1.4));
            f.scale.setScalar(0.6 + pulse * 0.9);
            f.material.opacity = 0.25 + pulse * 0.72;
          });
        }
      } else {
        this.s3Sphere.rotation.y += dt * 0.35;
      }
    }
  }

  return SimB31CauTaoHN;
});
