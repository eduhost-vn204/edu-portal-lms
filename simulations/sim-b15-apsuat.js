/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 15: ÁP SUẤT THEO MÔ HÌNH ĐHPT & ĐỘNG NĂNG PHÂN TỬ
 * Mã bài: Bf5228f7e1791
 *   1. Vi mô: Va chạm đàn hồi 1 phân tử truyền Δp = 2m₀vₓ → lực nén F & sóng xung kích thành phải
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
      this.tempK = 300; // 150 .. 900 K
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

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'impulse', label: '1. Vi mô: Δp = 2m₀vₓ', cameraPos: [1.4, 1.9, 7.6], cameraTarget: [0.3, 0, 0] }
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

    renderControls(dock) {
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
    }

    onResetAll() {
      this.tempK = 300;
      this.heroOnly = false;
      this.collisionCount = 0;
      this.isPaused = false;
      this.slowMo = false;
      this.s1Particles.forEach((p) => { p.visible = true; });
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      return `<strong style="color:#ef4444">VA CHẠM PHÂN TỬ &amp; XUNG LỰC: Δp = 2m₀vₓ</strong>
        <div>• <span style="color:#fca5a5">Hạt tiêu điểm đỏ</span> truyền xung lực khi đập thành bình, tạo lực đẩy <b style="color:#f87171">F</b></div>
        <div>• T = <b>${this.tempK} K</b> | Tổng va chạm thành phải: <b style="color:#fbbf24">${this.collisionCount}</b></div>`;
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
    }
  }

  return SimB15ApSuat;
});
