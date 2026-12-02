/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 15: ÁP SUẤT THEO MÔ HÌNH ĐHPT & ĐỘNG NĂNG PHÂN TỬ
 * Mã bài: Bf5228f7e1791
 *   1. Vi mô: Va chạm đàn hồi 1 phân tử truyền Δp = 2m₀vₓ → lực nén F⃗ & sóng xung kích thành phải
 *   2. Áp suất vĩ mô p = ⅓ μ m₀ v² = ⅔ μ W_đ phụ thuộc mật độ hạt N & nhiệt độ T
 *   3. Động năng trung bình W_đ = 3/2 k_B T & Đường cong phân bố tốc độ Maxwell-Boltzmann
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB15ApSuat = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB15ApSuat extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.options = Object.assign({ onCollision: null }, options);
      this.tempK = 300; // 100 .. 900 K
      this.numParticles = 36; // 15 .. 60
      this.heroOnly = false;
      this.collisionCount = 0;

      this.s1Particles = [];
      this.heroMesh = null;
      this.heroVel = new THREE.Vector3(2.4, 0.75, 0.55);
      this.heroArrow = null;
      this.forceArrow = null;
      this.wallMat = null;
      this.wallGlow = 0;
      this.shockwaves = [];

      this.s2Particles = [];
      this.s2NeedlePivot = null;
      this.pressHistory = [];

      this.s3Particles = [];
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'impulse', label: '1. Vi mô: Δp = 2m₀vₓ', cameraPos: [1.4, 1.9, 7.6], cameraTarget: [0.3, 0, 0] },
        { id: 'pressure', label: '2. Áp suất p = ⅓ μm₀v²', cameraPos: [1.2, 1.95, 7.0], cameraTarget: [0.3, 0, 0] },
        { id: 'kinetic', label: '3. Động năng Wđ = 3/2 kBT', cameraPos: [0.4, 1.95, 6.8], cameraTarget: [0.2, 0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: HẠT TIÊU ĐIỂM ĐỎ VA CHẠM THÀNH BÌNH SINH XUNG LỰC Δp = 2m₀vₓ ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -1.95 }));

      const boxW = 3.8, boxH = 2.5, boxD = 2.5;
      g1.add(new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(boxW, boxH, boxD)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
      ));

      this.wallMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b, roughness: 0.28, metalness: 0.75, emissive: 0x0f172a, emissiveIntensity: 0.4
      });
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, boxH, boxD), this.wallMat);
      rightWall.position.set(boxW / 2 + 0.09, 0, 0);
      rightWall.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.18, boxH, boxD)), new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
      g1.add(rightWall);

      this.forceArrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(boxW / 2 + 0.20, 0, 0), 1.05, 0xdc2626, 'F = Δp/Δt', 0.045);
      g1.add(this.forceArrow);

      const lblDp = this.createLabelSprite('Δp = 2m₀vₓ (Va chạm đàn hồi)', '#fde68a', 'rgba(120,53,15,0.92)');
      lblDp.position.set(0.65, 1.56, 0);
      g1.add(lblDp);

      const ringGeo = new THREE.RingGeometry(0.08, 0.24, 24);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0 }));
        ring.rotation.y = -Math.PI / 2;
        ring.position.x = boxW / 2 - 0.02;
        g1.add(ring);
        this.shockwaves.push({ mesh: ring, t: 0, active: false });
      }

      const pGeo = new THREE.SphereGeometry(0.085, 12, 12);
      for (let i = 0; i < 36; i++) {
        const m = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
        m.position.set((Math.random() - 0.5) * (boxW - 0.5), (Math.random() - 0.5) * (boxH - 0.5), (Math.random() - 0.5) * (boxD - 0.5));
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2.0);
        g1.add(m);
        this.s1Particles.push(m);
      }

      this.heroMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 })
      );
      this.heroMesh.position.set(-1.1, 0.25, 0);
      this.heroArrow = this.createArrow3D(this.heroVel, this.heroMesh.position, 0.72, 0xfca5a5, null, 0.03);
      g1.add(this.heroMesh, this.heroArrow);

      // ── CẢNH 2: ÁP SUẤT VĨ MÔ p = ⅓ μ m₀ v² + ĐỒNG HỒ ÁP KẾ THÀNH BÌNH ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -1.95 }));
      g2.add(new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 2.5, 2.4)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
      ));

      // Đồng hồ áp kế gắn trực tiếp thành phải buồng
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.52, 12), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7 }));
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(1.94, 0, 0);
      const dialCvs = document.createElement('canvas');
      dialCvs.width = 256; dialCvs.height = 256;
      const dCtx = dialCvs.getContext('2d');
      dCtx.fillStyle = '#0f172a';
      dCtx.beginPath(); dCtx.arc(128, 128, 118, 0, Math.PI * 2); dCtx.fill();
      dCtx.strokeStyle = '#38bdf8'; dCtx.lineWidth = 6;
      dCtx.beginPath(); dCtx.arc(128, 128, 108, Math.PI * 0.75, Math.PI * 2.25); dCtx.stroke();
      dCtx.fillStyle = '#fbbf24'; dCtx.font = 'bold 26px system-ui, sans-serif'; dCtx.textAlign = 'center';
      dCtx.fillText('p (atm)', 128, 194);
      const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.54, 28), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dialCvs) }));
      dialFace.position.set(2.38, 0.35, 0.06);
      const dialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.10, 28), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65 }));
      dialRim.rotation.x = Math.PI / 2;
      dialRim.position.set(2.38, 0.35, 0);
      this.s2NeedlePivot = new THREE.Group();
      this.s2NeedlePivot.position.set(2.38, 0.35, 0.08);
      const nBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.40, 0.02), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      nBar.position.y = 0.16;
      this.s2NeedlePivot.add(nBar);
      g2.add(pipe, dialRim, dialFace, this.s2NeedlePivot);

      for (let i = 0; i < 60; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        m.position.set((Math.random() - 0.5) * 3.0, (Math.random() - 0.5) * 2.1, (Math.random() - 0.5) * 2.0);
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2.0);
        g2.add(m);
        this.s2Particles.push(m);
      }

      // ── CẢNH 3: ĐỘNG NĂNG TRUNG BÌNH W_đ = 3/2 k_B T & PHÂN BỐ MAXWELL-BOLTZMANN ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -1.95 }));
      g3.add(new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 2.5, 2.4)),
        new THREE.LineBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.55 })
      ));
      for (let i = 0; i < 32; i++) {
        const speedMult = 0.45 + (i % 8) * 0.16;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        m.position.set((Math.random() - 0.5) * 3.0, (Math.random() - 0.5) * 2.1, (Math.random() - 0.5) * 2.0);
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2.0 * speedMult);
        g3.add(m);
        this.s3Particles.push(m);
      }
    }

    // Các phương thức tương thích ngược với baihoc.html
    toggleSlowMo() {
      return super.toggleSlowMo();
    }
    toggleTemp() {
      this.tempK = this.tempK >= 500 ? 300 : 600;
      this.refreshControls();
      this.updateLegend();
      return this.tempK >= 500;
    }
    toggleMode() {
      this.heroOnly = !this.heroOnly;
      this.s1Particles.forEach((p) => { p.visible = !this.heroOnly; });
      this.refreshControls();
      this.updateLegend();
      return this.heroOnly;
    }

    getMacroPressureAtm() {
      return (this.numParticles / 36) * (this.tempK / 300) * 1.0;
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Tương tác vi mô Δp = 2m₀vₓ');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 900, 50, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.heroOnly ? '🎯 Chỉ 1 hạt tiêu điểm (Hiện cả khối)' : '🔬 Hiện cả 37 hạt (Chọn 1 hạt)', () => this.toggleMode(), this.heroOnly));
        c1.appendChild(this.makeVLXTActionBtn(this.slowMo ? '▶ Tốc độ thực' : '⏱ Xem chậm (Slow-Mo)', () => {
          this.toggleSlowMo();
          this.refreshControls();
        }, this.slowMo));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Tham số áp suất p = ⅓ μm₀v²');
        c1.appendChild(this.makeVLXTStepperSlider('Mật độ số hạt N', 15, 60, 5, this.numParticles, ' hạt', (v) => {
          this.numParticles = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 900, 50, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawPressurePlot();
      } else {
        const c1 = this.makeVLXTCard('Động năng Wđ = 3/2 kBT');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 100, 900, 50, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.drawMaxwellPlot();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawMaxwellPlot();
      }
    }

    drawPressurePlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const pNow = this.getMacroPressureAtm();
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'p(atm)', `p = ${pNow.toFixed(2)} atm`);
        const arr = this.pressHistory;
        if (arr.length < 2) return;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        arr.forEach((v, i) => {
          const x = padL + (i / (arr.length - 1)) * plotW;
          const y = padT + plotH - (Math.min(v, 5.0) / 5.0) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    drawMaxwellPlot() {
      if (this.currentSceneIdx !== 2) return;
      this.showPlot((ctx, w, h) => {
        const wd_eV = (1.5 * 8.617e-5 * this.tempK * 1000).toFixed(1);
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'v', 'f(v)', `Wđ = ${wd_eV} meV`);
        const vp = Math.sqrt(this.tempK / 300) * 0.42; // đỉnh xác suất chuẩn hóa [0..1]
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        let maxF = 0.001;
        const pts = [];
        for (let i = 0; i <= 50; i++) {
          const u = i / 50; // 0..1.2
          const f = (u * u / (vp * vp * vp)) * Math.exp(-(u * u) / (vp * vp));
          if (f > maxF) maxF = f;
          pts.push([u, f]);
        }
        pts.forEach(([u, f], idx) => {
          const x = padL + u * plotW;
          const y = padT + plotH - (f / (maxF * 1.15)) * plotH * 0.9;
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    onResetAll() {
      this.tempK = 300;
      this.numParticles = 36;
      this.heroOnly = false;
      this.collisionCount = 0;
      this.pressHistory = [];
      this.isPaused = false;
      this.slowMo = false;
      this.s1Particles.forEach((p) => { p.visible = true; });
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#ef4444">VA CHẠM PHÂN TỬ &amp; XUNG LỰC: Δp = 2m₀vₓ</strong>
          <div>• <span style="color:#fca5a5">Hạt tiêu điểm đỏ</span> truyền xung lực khi đập thành bình, tạo lực đẩy <b style="color:#f87171">F</b></div>
          <div>• T = <b>${this.tempK} K</b> | Tổng va chạm thành phải: <b style="color:#fbbf24">${this.collisionCount}</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const pNow = this.getMacroPressureAtm();
        return `<strong style="color:#38bdf8">ÁP SUẤT KHÍ: p = ⅓ μ·m₀·v² = ⅔ μ·W<sub>đ</sub></strong>
          <div>• Mật độ N = <b>${this.numParticles} hạt</b> | Nhiệt độ T = <b>${this.tempK} K</b></div>
          <div>• Áp suất trên áp kế thành phải: <b style="color:#fbbf24">${pNow.toFixed(2)} atm</b></div>`;
      }
      const wd_1e21 = (1.5 * 1.38 * this.tempK * 0.01).toFixed(2); // 1.5 * 1.38e-23 * T = x * 1e-21 J
      return `<strong style="color:#a78bfa">ĐỘNG NĂNG TRUNG BÌNH: W<sub>đ</sub> = ³/₂ k<sub>B</sub>·T</strong>
        <div>• Nhiệt độ T = <b>${this.tempK} K</b> → W<sub>đ</sub> = <b style="color:#fbbf24">${wd_1e21} × 10⁻²¹ J</b></div>
        <div>• Đỉnh đường phân bố tốc độ Maxwell–Boltzmann dịch phải khi T tăng</div>`;
    }

    triggerImpact(y, z, isHero) {
      const sw = this.shockwaves.find((s) => !s.active) || this.shockwaves[0];
      if (sw) {
        sw.active = true;
        sw.t = 0;
        sw.mesh.position.set(1.88, y, z);
        sw.mesh.scale.setScalar(1);
        sw.mesh.material.color.setHex(isHero ? 0xef4444 : 0x38bdf8);
        sw.mesh.material.opacity = 1;
      }
      if (isHero) this.wallGlow = 1.0;
      if (this.options.onCollision) this.options.onCollision(this.collisionCount, isHero);
    }

    update(dt) {
      const speedMult = Math.sqrt(this.tempK / 300);

      if (this.currentSceneIdx === 0) {
        const halfW = 1.82, halfH = 1.15, halfD = 1.15;
        if (!this.heroOnly) {
          for (const p of this.s1Particles) {
            p.position.addScaledVector(p.userData.vel, dt * speedMult);
            if (p.position.x > halfW) {
              p.position.x = halfW; p.userData.vel.x = -Math.abs(p.userData.vel.x);
              this.collisionCount++;
              this.triggerImpact(p.position.y, p.position.z, false);
            } else if (p.position.x < -halfW) { p.position.x = -halfW; p.userData.vel.x = Math.abs(p.userData.vel.x); }
            if (Math.abs(p.position.y) > halfH) { p.position.y = Math.sign(p.position.y) * halfH; p.userData.vel.y *= -1; }
            if (Math.abs(p.position.z) > halfD) { p.position.z = Math.sign(p.position.z) * halfD; p.userData.vel.z *= -1; }
          }
        }
        if (this.heroMesh) {
          const limH = 1.72;
          this.heroMesh.position.addScaledVector(this.heroVel, dt * speedMult);
          if (this.heroMesh.position.x > limH) {
            this.heroMesh.position.x = limH;
            this.heroVel.x = -Math.abs(this.heroVel.x);
            this.collisionCount++;
            this.triggerImpact(this.heroMesh.position.y, this.heroMesh.position.z, true);
            this.updateLegend();
          } else if (this.heroMesh.position.x < -limH) {
            this.heroMesh.position.x = -limH;
            this.heroVel.x = Math.abs(this.heroVel.x);
          }
          if (Math.abs(this.heroMesh.position.y) > 1.05) { this.heroMesh.position.y = Math.sign(this.heroMesh.position.y) * 1.05; this.heroVel.y *= -1; }
          if (Math.abs(this.heroMesh.position.z) > 1.05) { this.heroMesh.position.z = Math.sign(this.heroMesh.position.z) * 1.05; this.heroVel.z *= -1; }

          this.heroArrow.position.copy(this.heroMesh.position);
          this.heroArrow._setVector(this.heroVel, 0.75);
        }
        this.shockwaves.forEach((sw) => {
          if (!sw.active) return;
          sw.t += dt * 2.5;
          sw.mesh.scale.setScalar(1 + sw.t * 3.5);
          sw.mesh.material.opacity = Math.max(0, 1 - sw.t);
          if (sw.t >= 1) sw.active = false;
        });
        if (this.wallMat) {
          this.wallGlow = Math.max(0, this.wallGlow - dt * 3.0);
          this.wallMat.emissive.setRGB(0.06 + this.wallGlow * 0.85, 0.09 + this.wallGlow * 0.2, 0.16);
        }
      } else if (this.currentSceneIdx === 1) {
        const pNow = this.getMacroPressureAtm();
        if (this.s2NeedlePivot) {
          this.s2NeedlePivot.rotation.z = Math.PI * 0.75 - Math.min(1, pNow / 5.0) * Math.PI * 1.5;
        }
        this.s2Particles.forEach((p, idx) => {
          p.visible = idx < this.numParticles;
          if (!p.visible) return;
          p.position.addScaledVector(p.userData.vel, dt * speedMult);
          if (Math.abs(p.position.x) > 1.60) { p.position.x = Math.sign(p.position.x) * 1.60; p.userData.vel.x *= -1; }
          if (Math.abs(p.position.y) > 1.15) { p.position.y = Math.sign(p.position.y) * 1.15; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 1.10) { p.position.z = Math.sign(p.position.z) * 1.10; p.userData.vel.z *= -1; }
        });
        if (this.pressHistory.length === 0 || Math.floor(this.time * 4) > Math.floor((this.time - dt) * 4)) {
          this.pressHistory.push(pNow);
          if (this.pressHistory.length > 45) this.pressHistory.shift();
          this.drawPressurePlot();
        }
      } else {
        const hotRatio = THREE.MathUtils.clamp((this.tempK - 100) / 800, 0, 1);
        const col = new THREE.Color().setHSL(0.55 - hotRatio * 0.52, 0.9, 0.58);
        for (const p of this.s3Particles) {
          p.material.color.copy(col);
          p.position.addScaledVector(p.userData.vel, dt * speedMult);
          if (Math.abs(p.position.x) > 1.60) { p.position.x = Math.sign(p.position.x) * 1.60; p.userData.vel.x *= -1; }
          if (Math.abs(p.position.y) > 1.15) { p.position.y = Math.sign(p.position.y) * 1.15; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 1.10) { p.position.z = Math.sign(p.position.z) * 1.10; p.userData.vel.z *= -1; }
        }
      }
    }
  }

  return SimB15ApSuat;
});
