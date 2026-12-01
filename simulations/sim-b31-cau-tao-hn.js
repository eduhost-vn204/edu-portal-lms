/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 31: CẤU TẠO HẠT NHÂN NGUYÊN TỬ
 * Mã bài: B394ede55a127
 *   1. Tạo hạt nhân (Z Proton + N Neutron khớp đúng 1:1 + Z Electron quay quanh lớp K/L)
 *   2. Thí nghiệm tán xạ hạt α (So sánh mô hình Hạt nhân Rutherford vs Bánh nhân nho Thomson)
 *   3. Bán kính hạt nhân R = r₀·A^(1/3) & Đồ thị R(A)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB31CauTaoHN = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ELEM_NAMES = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O'];
  const PRESETS = [
    { key: 'H1', label: '¹₁H', Z: 1, N: 0 },
    { key: 'H2', label: '²₁D', Z: 1, N: 1 },
    { key: 'H3', label: '³₁T', Z: 1, N: 2 },
    { key: 'He4', label: '⁴₂He', Z: 2, N: 2 },
    { key: 'C12', label: '¹²₆C', Z: 6, N: 6 },
    { key: 'C14', label: '¹⁴₆C', Z: 6, N: 8 },
    { key: 'O16', label: '¹⁶₈O', Z: 8, N: 8 }
  ];

  function isStableNuclide(Z, N) {
    if (Z === 1 && N <= 1) return true;
    if (Z === 2 && (N === 1 || N === 2)) return true;
    if (Z === 3 && (N === 3 || N === 4)) return true;
    if (Z === 4 && N === 5) return true;
    if (Z === 5 && (N === 5 || N === 6)) return true;
    if (Z === 6 && (N === 6 || N === 7)) return true;
    if (Z === 7 && (N === 7 || N === 8)) return true;
    if (Z === 8 && (N >= 8 && N <= 10)) return true;
    return false;
  }

  class SimB31CauTaoHN extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Tạo hạt nhân
      this.zCount = 2; // 1..8
      this.nCount = 2; // 0..10
      this.s1Orbits = null;
      this.s1Nucleus = null;
      this.s1Electrons = [];

      // Cảnh 2: Tán xạ hạt alpha
      this.scatterModel = 'rutherford'; // 'rutherford' | 'thomson'
      this.alphaEnergy = 7.0; // 4..10 MeV
      this.targetZ = 79; // 20..79 (Au = 79)
      this.s2Alphas = [];
      this.s2CoreGroup = null;

      // Cảnh 3: Bán kính hạt nhân
      this.massA = 16; // 1..238
      this.s3Sphere = null;
      this.s3Caliper = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'nucleons', label: '1. Tạo Hạt Nhân (Z, N)', cameraPos: [0.4, 2.0, 6.2], cameraTarget: [0.3, 0, 0] },
        { id: 'rutherford', label: '2. Tán xạ α (Rutherford)', cameraPos: [0.4, 2.1, 7.6], cameraTarget: [0.25, 0, 0] },
        { id: 'radius', label: '3. Bán kính R = r₀·A^(1/3)', cameraPos: [0.4, 1.9, 6.5], cameraTarget: [0.2, 0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: TẠO HẠT NHÂN (Z PROTON + N NEUTRON + Z ELECTRON) ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.25 }));

      this.s1Nucleus = new THREE.Group();
      this.s1Orbits = new THREE.Group();
      g1.add(this.s1Nucleus, this.s1Orbits);
      this.rebuildNuclide();

      // ── CẢNH 2: TÁN XẠ HẠT ALPHA (RUTHERFORD VS THOMSON) ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.25 }));

      // Súng bắn hạt alpha bên trái
      const gunBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.78, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
      );
      gunBody.position.set(-3.35, 0, 0);
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.55, 16),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 })
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(-2.75, 0, 0);
      g2.add(gunBody, barrel);

      const lblGun = this.createLabelSprite('Nguồn tia α', '#fde68a', 'rgba(120,53,15,0.9)');
      lblGun.position.set(-3.20, 0.72, 0); lblGun.scale.set(1.15, 0.28, 1);
      g2.add(lblGun);

      // Tâm nguyên tử mục tiêu (thay đổi giữa Rutherford & Thomson)
      this.s2CoreGroup = new THREE.Group();
      this.s2CoreGroup.position.set(0.55, 0, 0);
      g2.add(this.s2CoreGroup);
      this.rebuildScatterTarget();

      // Màn huỳnh quang chắn quanh mục tiêu
      const screenRing = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.45, 1.35, 40, 1, true, -Math.PI * 0.68, Math.PI * 1.36),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
      );
      screenRing.position.set(0.55, 0, 0);
      screenRing.rotation.y = Math.PI / 2;
      g2.add(screenRing);

      // 24 hạt alpha chuyển động theo lực đẩy Coulomb thực tế + vệt quỹ đạo
      const alphaGeo = new THREE.SphereGeometry(0.075, 10, 10);
      const alphaMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      for (let i = 0; i < 24; i++) {
        const mesh = new THREE.Mesh(alphaGeo, alphaMat);
        const trailPts = Array.from({ length: 14 }, () => new THREE.Vector3(-2.65, 0, 0));
        const trail = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(trailPts),
          new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.68 })
        );
        g2.add(mesh, trail);
        const impactY = -1.35 + ((i + 0.5) / 24) * 2.70;
        const xStart = -2.65 - (i % 6) * 0.92;
        this.s2Alphas.push({
          mesh, trail, impactY,
          pos: new THREE.Vector3(xStart, impactY, ((i % 3) - 1) * 0.12),
          vel: new THREE.Vector3(1, 0, 0),
          history: []
        });
      }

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
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2, 0.04, 0.04), calMat);
      bar.name = 'bar';
      const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), calMat);
      jawL.name = 'jawL';
      const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), calMat);
      jawR.name = 'jawR';
      this.s3Caliper.add(bar, jawL, jawR);

      this.s3Label = this.createLabelSprite('R ≈ 3,02 fm', '#bae6fd', 'rgba(12,74,110,0.9)');
      this.s3Label.position.set(0.2, 1.55, 0); this.s3Label.scale.set(1.22, 0.28, 1);
      g3.add(this.s3Label);

      this.rebuildRadiusVisual();
    }

    rebuildNuclide() {
      if (!this.s1Nucleus || !this.s1Orbits) return;
      while (this.s1Nucleus.children.length) this.s1Nucleus.remove(this.s1Nucleus.children[0]);
      while (this.s1Orbits.children.length) this.s1Orbits.remove(this.s1Orbits.children[0]);
      this.s1Electrons = [];

      const total = this.zCount + this.nCount;
      const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.15 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.15 });
      const nucGeo = new THREE.SphereGeometry(0.22, 16, 16);

      // Phân bố đều exact Z proton + exact N neutron bằng Fibonacci sphere packing
      const list = [];
      for (let i = 0; i < this.zCount; i++) list.push(true);
      for (let i = 0; i < this.nCount; i++) list.push(false);
      for (let i = 0; i < total; i++) {
        const idxSwap = (i * 5 + 3) % total;
        [list[i], list[idxSwap]] = [list[idxSwap], list[i]];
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

      // Quỹ đạo Bohr K (tối đa 2e) và L (còn lại) với đúng Z electron quay quanh
      const kCount = Math.min(2, this.zCount);
      const lCount = Math.max(0, this.zCount - 2);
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

    rebuildScatterTarget() {
      if (!this.s2CoreGroup) return;
      while (this.s2CoreGroup.children.length) this.s2CoreGroup.remove(this.s2CoreGroup.children[0]);

      if (this.scatterModel === 'rutherford') {
        const r = 0.16 + (this.targetZ / 79) * 0.16;
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(r, 24, 24),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.25 })
        );
        const field = new THREE.Mesh(
          new THREE.TorusGeometry(0.85, 0.014, 8, 40),
          new THREE.MeshBasicMaterial({ color: 0xfca5a5, transparent: true, opacity: 0.28 })
        );
        const lbl = this.createLabelSprite(`Hạt nhân Z=${this.targetZ}`, '#fecaca', 'rgba(127,29,29,0.9)');
        lbl.position.set(0, -1.65, 0); lbl.scale.set(1.22, 0.28, 1);
        this.s2CoreGroup.add(core, field, lbl);
      } else {
        const pudding = new THREE.Mesh(
          new THREE.SphereGeometry(1.35, 28, 28),
          new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.24, roughness: 0.4 })
        );
        this.s2CoreGroup.add(pudding);
        const eGeo = new THREE.SphereGeometry(0.08, 10, 10);
        const eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        [[-0.6, 0.5, 0.2], [0.4, 0.7, -0.3], [-0.3, -0.6, 0.4], [0.6, -0.4, -0.2], [0, 0.1, 0.7], [0.1, -0.2, -0.7]].forEach(([x, y, z]) => {
          const e = new THREE.Mesh(eGeo, eMat);
          e.position.set(x, y, z);
          this.s2CoreGroup.add(e);
        });
        const lbl = this.createLabelSprite('Bánh nhân nho', '#fecaca', 'rgba(127,29,29,0.9)');
        lbl.position.set(0, -1.65, 0); lbl.scale.set(1.22, 0.28, 1);
        this.s2CoreGroup.add(lbl);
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

      if (this.s3Label) {
        this.s3Label.parent.remove(this.s3Label);
      }
      this.s3Label = this.createLabelSprite(`R = ${radFm.toFixed(2)} fm`, '#bae6fd', 'rgba(12,74,110,0.9)');
      this.s3Label.position.set(0.2, rVis + 0.55, 0);
      this.s3Label.scale.set(1.22, 0.28, 1);
      this.sceneGroups[2].add(this.s3Label);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Thành phần hạt nhân');
        c1.appendChild(this.makeVLXTStepperSlider('Số Proton (Z)', 1, 8, 1, this.zCount, ' p', (v) => {
          this.zCount = v;
          this.rebuildNuclide();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Số Neutron (N)', 0, 10, 1, this.nCount, ' n', (v) => {
          this.nCount = v;
          this.rebuildNuclide();
          this.updateLegend();
        }));
        dock.appendChild(c1);

        const c2 = this.makeVLXTCard('Mẫu đồng vị nhanh');
        PRESETS.forEach((p) => {
          c2.appendChild(this.makeVLXTActionBtn(p.label, () => {
            this.zCount = p.Z;
            this.nCount = p.N;
            this.rebuildNuclide();
            this.refreshControls();
            this.updateLegend();
          }, this.zCount === p.Z && this.nCount === p.N));
        });
        dock.appendChild(c2);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Thí nghiệm Rutherford');
        c1.appendChild(this.makeVLXTActionBtn(
          this.scatterModel === 'rutherford' ? '⚛️ Mô hình Rutherford (Đổi Thomson)' : '🍩 Mô hình Thomson (Đổi Rutherford)',
          () => {
            this.scatterModel = this.scatterModel === 'rutherford' ? 'thomson' : 'rutherford';
            this.rebuildScatterTarget();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTStepperSlider('Năng lượng hạt α', 4, 10, 1, this.alphaEnergy, ' MeV', (v) => {
          this.alphaEnergy = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Điện tích bia Z', 20, 79, 5, this.targetZ, '', (v) => {
          this.targetZ = v;
          this.rebuildScatterTarget();
          this.updateLegend();
        }));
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
        [[1, '¹H'], [4, '⁴He'], [12, '¹²C'], [56, '⁵⁶Fe'], [238, '²³⁸U']].forEach(([aVal, lbl]) => {
          c1.appendChild(this.makeVLXTActionBtn(`${lbl} (A=${aVal})`, () => {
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
      this.zCount = 2; this.nCount = 2;
      this.scatterModel = 'rutherford'; this.alphaEnergy = 7.0; this.targetZ = 79;
      this.massA = 16; this.isPaused = false;
      this.rebuildNuclide();
      this.rebuildScatterTarget();
      this.rebuildRadiusVisual();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const A = this.zCount + this.nCount;
        const sym = ELEM_NAMES[this.zCount] || 'X';
        const stable = isStableNuclide(this.zCount, this.nCount);
        return `<strong style="color:#38bdf8">HẠT NHÂN ᴬ_Z X = <sup>${A}</sup><sub>${this.zCount}</sub>${sym}</strong>
          <div>• Đúng <b>${this.zCount} proton</b> (đỏ) + <b>${this.nCount} neutron</b> (xanh) | <b>${this.zCount} electron</b></div>
          <div>• Trạng thái: <b style="color:${stable ? '#34d399' : '#fbbf24'}">${stable ? 'Hạt nhân bền' : 'Không bền (Phóng xạ)'}</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const isRuth = this.scatterModel === 'rutherford';
        return `<strong style="color:#fbbf24">TÁN XẠ HẠT α (${isRuth ? 'RUTHERFORD' : 'THOMSON'})</strong>
          <div>• ${isRuth ? 'Đa số α đi thẳng (nguyên tử rỗng); một số lệch góc lớn gần hạt nhân Z=' + this.targetZ : 'Mô hình bánh nhân nho: điện tích dương loãng → tia α gần như đi thẳng!'}</div>`;
      }
      const r = 1.2 * Math.cbrt(this.massA);
      return `<strong style="color:#38bdf8">BÁN KÍNH HẠT NHÂN: R = 1,2·A^(1/3) fm</strong>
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
        const nucPos = new THREE.Vector3(0.55, 0, 0);
        const baseSpeed = 2.6 + (this.alphaEnergy - 4) * 0.35;
        const kCoulomb = this.scatterModel === 'rutherford' ? (this.targetZ / 79) * (7.0 / this.alphaEnergy) * 2.15 : 0.0;

        for (const a of this.s2Alphas) {
          const subDt = dt * 0.5;
          for (let step = 0; step < 2; step++) {
            const diff = a.pos.clone().sub(nucPos);
            const rSq = Math.max(0.055, diff.lengthSq());
            if (kCoulomb > 0 && a.pos.x > -2.3) {
              const acc = diff.normalize().multiplyScalar(kCoulomb / rSq);
              a.vel.addScaledVector(acc, subDt);
            }
            a.vel.normalize().multiplyScalar(baseSpeed);
            a.pos.addScaledVector(a.vel, subDt);
          }

          if (a.pos.x > 3.6 || a.pos.x < -4.2 || Math.abs(a.pos.y) > 2.55) {
            a.pos.set(-2.65, a.impactY, a.pos.z);
            a.vel.set(baseSpeed, 0, 0);
            a.history = [];
          } else if (a.pos.x >= -2.65) {
            a.history.push(a.pos.clone());
            if (a.history.length > 18) a.history.shift();
          }

          a.mesh.visible = a.pos.x >= -2.65;
          a.mesh.position.copy(a.pos);
          if (a.history.length >= 2) {
            a.trail.visible = true;
            a.trail.geometry.setFromPoints(a.history);
          } else {
            a.trail.visible = false;
          }
        }
      } else {
        this.s3Sphere.rotation.y += dt * 0.35;
      }
    }
  }

  return SimB31CauTaoHN;
});
