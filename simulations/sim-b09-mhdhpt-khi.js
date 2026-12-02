/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 9: MÔ HÌNH ĐỘNG HỌC PHÂN TỬ CHẤT KHÍ & KHÍ LÍ TƯỞNG
 * Mã bài: B5d320f0a8875
 *   1. Chuyển động hỗn loạn & Chuyển động Brown (hạt phấn hoa lớn + quỹ đạo zíc-zắc)
 *   2. Va chạm đàn hồi 3D thật theo pháp tuyến tâm-tâm & Áp suất lên thành bình
 *   3. So sánh Khí lí tưởng (r ≈ 0) vs Khí thực (lực tương tác tầm ngắn theo nhiệt độ T)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB09MhdhptKhi = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB09MhdhptKhi extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.tempK = 300;
      this.densityMode = 'normal'; // 'sparse' | 'normal' | 'dense'
      this.showBrownian = true;
      this.collisionCount = 0;
      this.hitHistory = [];

      this.s1Particles = [];
      this.brownParticle = null;
      this.brownVel = new THREE.Vector3(0.2, 0.15, 0);
      this.brownTrailPts = [];
      this.brownLine = null;
      this.brownStepAccum = 0;

      this.s2Particles = [];
      this.s2Arrows = [];
      this.flashMat = null;
      this.flashAlpha = 0;

      this.s3IdealParticles = [];
      this.s3RealParticles = [];
      this.s3Links = [];
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'chaos', label: '1. Chuyển động & Brown', cameraPos: [0.35, 2.0, 7.2], cameraTarget: [0.25, 0, 0] },
        { id: 'elastic', label: '2. Va chạm đàn hồi', cameraPos: [0.35, 1.85, 6.8], cameraTarget: [0.25, 0, 0] },
        { id: 'compare', label: '3. Khí lí tưởng vs Khí thực', cameraPos: [0.1, 1.9, 8.8], cameraTarget: [0.05, 0.05, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: CHUYỂN ĐỘNG HỖN LOẠN + HẠT BROWN & QUỸ ĐẠO ZÍC-ZẮC ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.05 }));

      const boxWire1 = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.6, 3.0, 2.8)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
      );
      const glassBox1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 3.0, 2.8),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
      );
      g1.add(boxWire1, glassBox1);

      const s1Geo = new THREE.SphereGeometry(0.068, 12, 12);
      for (let i = 0; i < 36; i++) {
        const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28 });
        const m = new THREE.Mesh(s1Geo, mat);
        m.position.set((Math.random() - 0.5) * 3.1, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.3);
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        m.visible = i < 24;
        g1.add(m);
        this.s1Particles.push(m);
      }

      // Hạt phấn hoa / khói Brown lớn
      this.brownParticle = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 22, 22),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 })
      );
      this.brownTrailPts = [new THREE.Vector3(0, 0, 0)];
      this.brownLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(this.brownTrailPts),
        new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88 })
      );
      g1.add(this.brownParticle, this.brownLine);

      // ── CẢNH 2: VA CHẠM ĐÀN HỒI THẬT THEO PHÁP TUYẾN & ÁP SUẤT ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -1.95 }));

      const boxWire2 = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 2.6, 2.6)),
        new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72 })
      );
      g2.add(boxWire2);

      this.flashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0, side: THREE.DoubleSide });
      const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), this.flashMat);
      rightWall.rotation.y = Math.PI / 2;
      rightWall.position.x = 1.7;
      const lblWall = this.createLabelSprite('Thành cảm biến áp suất', '#fde68a', 'rgba(120,53,15,0.92)');
      lblWall.position.set(1.55, 1.55, 0);
      g2.add(rightWall, lblWall);

      const s2Geo = new THREE.SphereGeometry(0.125, 14, 14);
      for (let i = 0; i < 16; i++) {
        const isHero = (i < 4);
        const mat = new THREE.MeshStandardMaterial({ color: isHero ? 0xf59e0b : 0x38bdf8, roughness: 0.28 });
        const m = new THREE.Mesh(s2Geo, mat);
        m.position.set((Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 2.0);
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g2.add(m);
        this.s2Particles.push(m);

        if (isHero) {
          const arrow = this.createArrow3D(m.userData.vel, m.position, 0.55, 0xfbbf24, null, 0.024);
          g2.add(arrow);
          this.s2Arrows.push({ arrow, particle: m });
        }
      }

      // ── CẢNH 3: KHÍ LÍ TƯỞNG (r ≈ 0) vs KHÍ THỰC (Có lực tương tác) ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -1.95 }));

      const leftFrame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.35, 2.35, 2.0)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      leftFrame.position.x = -1.35;
      const rightFrame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.35, 2.35, 2.0)),
        new THREE.LineBasicMaterial({ color: 0x10b981 })
      );
      rightFrame.position.x = 1.45;
      g3.add(leftFrame, rightFrame);

      const lblL = this.createLabelSprite('KHÍ LÍ TƯỞNG (r ≈ 0)', '#38bdf8', 'rgba(12,74,110,0.92)');
      lblL.position.set(-1.35, 1.48, 0);
      const lblR = this.createLabelSprite('KHÍ THỰC (Tương tác)', '#34d399', 'rgba(6,78,59,0.92)');
      lblR.position.set(1.45, 1.48, 0);
      g3.add(lblL, lblR);

      const smallGeo = new THREE.SphereGeometry(0.06, 10, 10);
      const bigGeo = new THREE.SphereGeometry(0.14, 14, 14);
      for (let i = 0; i < 18; i++) {
        const mi = new THREE.Mesh(smallGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
        mi.position.set(-1.35 + (Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.6);
        mi.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g3.add(mi);
        this.s3IdealParticles.push(mi);

        const mr = new THREE.Mesh(bigGeo, new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.3 }));
        mr.position.set(1.45 + (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.5);
        mr.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g3.add(mr);
        this.s3RealParticles.push(mr);
      }

      const linkMat = new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 14; i++) {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        const line = new THREE.Line(geo, linkMat);
        line.visible = false;
        g3.add(line);
        this.s3Links.push(line);
      }
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Nhiệt độ & Mật độ khí');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 900, 50, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn('Loãng (12 hạt)', () => this.setDensity('sparse'), this.densityMode === 'sparse'));
        c1.appendChild(this.makeVLXTActionBtn('Chuẩn (24 hạt)', () => this.setDensity('normal'), this.densityMode === 'normal'));
        c1.appendChild(this.makeVLXTActionBtn('Dày (36 hạt)', () => this.setDensity('dense'), this.densityMode === 'dense'));
        c1.appendChild(this.makeVLXTCheckbox('Hạt & Quỹ đạo Brown', this.showBrownian, (chk) => {
          this.showBrownian = chk;
          if (this.brownParticle) this.brownParticle.visible = chk;
          if (this.brownLine) this.brownLine.visible = chk;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Va chạm đàn hồi');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 900, 50, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.slowMo ? '▶ Tốc độ thực' : '⏱ Xem chậm (Slow-Mo)', () => {
          this.toggleSlowMo();
          this.refreshControls();
        }, this.slowMo));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawHitPlot();
      } else {
        const c1 = this.makeVLXTCard('Nhiệt độ so sánh');
        c1.appendChild(this.makeVLXTActionBtn('❄️ Hạ nhiệt (150 K)', () => { this.tempK = 150; this.refreshControls(); this.updateLegend(); }, this.tempK === 150));
        c1.appendChild(this.makeVLXTActionBtn('💧 Thường (300 K)', () => { this.tempK = 300; this.refreshControls(); this.updateLegend(); }, this.tempK === 300));
        c1.appendChild(this.makeVLXTActionBtn('🔥 Nóng (700 K)', () => { this.tempK = 700; this.refreshControls(); this.updateLegend(); }, this.tempK === 700));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      }
    }

    drawHitPlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'Va chạm', `T=${this.tempK}K · ${this.collisionCount}`);
        const arr = this.hitHistory;
        if (arr.length < 2) return;
        const maxVal = Math.max(8, ...arr);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        arr.forEach((v, i) => {
          const x = padL + (i / (arr.length - 1)) * plotW;
          const y = padT + plotH - (v / maxVal) * plotH * 0.88;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    setDensity(mode) {
      this.densityMode = mode;
      const limit = mode === 'sparse' ? 12 : (mode === 'normal' ? 24 : 36);
      this.s1Particles.forEach((p, idx) => { p.visible = idx < limit; });
      this.refreshControls();
      this.updateLegend();
    }

    onResetAll() {
      this.tempK = 300;
      this.densityMode = 'normal';
      this.showBrownian = true;
      this.collisionCount = 0;
      this.hitHistory = [];
      this.isPaused = false;
      this.slowMo = false;
      this.s1Particles.forEach((p, idx) => { p.visible = idx < 24; });
      if (this.brownParticle) {
        this.brownParticle.visible = true;
        this.brownParticle.position.set(0, 0, 0);
      }
      this.brownTrailPts = [new THREE.Vector3(0, 0, 0)];
      if (this.brownLine) {
        this.brownLine.visible = true;
        this.brownLine.geometry.setFromPoints(this.brownTrailPts);
      }
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const vRatio = Math.sqrt(this.tempK / 300).toFixed(2);
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">MÔ HÌNH ĐHPT &amp; CHUYỂN ĐỘNG BROWN</strong>
          <div>• Phân tử chuyển động <b>hỗn loạn không ngừng</b>, khoảng cách ≫ kích thước hạt</div>
          <div>• T = <b>${this.tempK} K</b> → tốc độ TB tỉ lệ √T (<b>×${vRatio}</b>)</div>
          <div>• <span style="color:#fde047">Hạt phấn Brown</span> đổi hướng zíc-zắc do bị phân tử khí va chạm không đều</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#34d399">VA CHẠM ĐÀN HỒI &amp; ÁP SUẤT KHÍ</strong>
          <div>• Va chạm giữa phân tử &amp; thành bình hoàn toàn đàn hồi (bảo toàn động lượng &amp; động năng)</div>
          <div>• Va chạm thành cảm biến phải: <b style="color:#fbbf24">${this.collisionCount}</b> (T = ${this.tempK} K)</div>`;
      }
      return `<strong style="color:#38bdf8">KHÍ LÍ TƯỞNG vs KHÍ THỰC (T = ${this.tempK} K)</strong>
        <div>• <b style="color:#38bdf8">Khí lí tưởng:</b> chất điểm (r ≈ 0), chỉ tương tác khi va chạm</div>
        <div>• <b style="color:#34d399">Khí thực:</b> có kích thước riêng &amp; lực hút tầm gần (<span style="color:#f87171">vạch đỏ</span> rõ nhất khi nhiệt độ thấp)</div>`;
    }

    update(dt) {
      const speedMult = Math.sqrt(this.tempK / 300);

      if (this.currentSceneIdx === 0) {
        const limX = 1.72, limY = 1.42, limZ = 1.32;
        for (const p of this.s1Particles) {
          if (!p.visible) continue;
          p.position.addScaledVector(p.userData.vel, dt * 2.0 * speedMult);
          if (Math.abs(p.position.x) > limX) { p.position.x = Math.sign(p.position.x) * limX; p.userData.vel.x *= -1; }
          if (Math.abs(p.position.y) > limY) { p.position.y = Math.sign(p.position.y) * limY; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > limZ) { p.position.z = Math.sign(p.position.z) * limZ; p.userData.vel.z *= -1; }

          if (this.showBrownian && this.brownParticle && p.position.distanceTo(this.brownParticle.position) < 0.30) {
            const n = p.position.clone().sub(this.brownParticle.position).normalize();
            this.brownVel.addScaledVector(n, -0.35 * speedMult).clampLength(0.15, 0.75 * speedMult);
            p.userData.vel.reflect(n).normalize();
          }
        }
        if (this.showBrownian && this.brownParticle) {
          this.brownParticle.position.addScaledVector(this.brownVel, dt * 0.9);
          if (Math.abs(this.brownParticle.position.x) > 1.35) { this.brownParticle.position.x = Math.sign(this.brownParticle.position.x) * 1.35; this.brownVel.x *= -1; }
          if (Math.abs(this.brownParticle.position.y) > 1.05) { this.brownParticle.position.y = Math.sign(this.brownParticle.position.y) * 1.05; this.brownVel.y *= -1; }
          if (Math.abs(this.brownParticle.position.z) > 1.00) { this.brownParticle.position.z = Math.sign(this.brownParticle.position.z) * 1.00; this.brownVel.z *= -1; }

          this.brownStepAccum += dt;
          if (this.brownStepAccum >= 0.08) {
            this.brownStepAccum = 0;
            this.brownTrailPts.push(this.brownParticle.position.clone());
            if (this.brownTrailPts.length > 140) this.brownTrailPts.shift();
            if (this.brownLine) this.brownLine.geometry.setFromPoints(this.brownTrailPts);
          }
        }
      } else if (this.currentSceneIdx === 1) {
        const limX = 1.56, limY = 1.16, limZ = 1.16;
        let frameHits = 0;
        for (let i = 0; i < this.s2Particles.length; i++) {
          const p = this.s2Particles[i];
          p.position.addScaledVector(p.userData.vel, dt * 1.95 * speedMult);
          if (p.position.x > limX) {
            p.position.x = limX;
            p.userData.vel.x = -Math.abs(p.userData.vel.x);
            this.collisionCount++;
            frameHits++;
            this.flashAlpha = 0.50;
            this.updateLegend();
          } else if (p.position.x < -limX) {
            p.position.x = -limX;
            p.userData.vel.x = Math.abs(p.userData.vel.x);
          }
          if (Math.abs(p.position.y) > limY) { p.position.y = Math.sign(p.position.y) * limY; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > limZ) { p.position.z = Math.sign(p.position.z) * limZ; p.userData.vel.z *= -1; }
        }
        // Va chạm đàn hồi 3D thật theo pháp tuyến nối tâm n̂
        for (let i = 0; i < this.s2Particles.length; i++) {
          for (let j = i + 1; j < this.s2Particles.length; j++) {
            const a = this.s2Particles[i], b = this.s2Particles[j];
            const diff = a.position.clone().sub(b.position);
            const dist = diff.length();
            if (dist < 0.26 && dist > 0.001) {
              const n = diff.divideScalar(dist);
              const relV = a.userData.vel.clone().sub(b.userData.vel);
              const vn = relV.dot(n);
              if (vn < 0) {
                a.userData.vel.addScaledVector(n, -vn);
                b.userData.vel.addScaledVector(n, vn);
              }
              const overlap = (0.26 - dist) * 0.5;
              a.position.addScaledVector(n, overlap);
              b.position.addScaledVector(n, -overlap);
            }
          }
        }
        if (this.flashMat) {
          this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.0);
          this.flashMat.opacity = this.flashAlpha;
        }
        for (const item of this.s2Arrows) {
          item.arrow.position.copy(item.particle.position);
          item.arrow._setVector(item.particle.userData.vel, 0.55);
        }
        if (this.hitHistory.length === 0 || Math.floor(this.time * 3) > Math.floor((this.time - dt) * 3)) {
          this.hitHistory.push(Math.round(speedMult * 5 + frameHits * 2));
          if (this.hitHistory.length > 40) this.hitHistory.shift();
          this.drawHitPlot();
        }
      } else {
        const step = dt * 1.8 * speedMult;
        for (const p of this.s3IdealParticles) {
          p.position.addScaledVector(p.userData.vel, step);
          if (p.position.x > -1.35 + 1.08 || p.position.x < -1.35 - 1.08) {
            p.position.x = THREE.MathUtils.clamp(p.position.x, -2.43, -0.27);
            p.userData.vel.x *= -1;
          }
          if (Math.abs(p.position.y) > 1.08) { p.position.y = Math.sign(p.position.y) * 1.08; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 0.90) { p.position.z = Math.sign(p.position.z) * 0.90; p.userData.vel.z *= -1; }
        }

        // Khí thực: có lực hút tầm ngắn khi ở gần (mạnh hơn khi T thấp) và va chạm kích thước hữu hạn
        const attractStrength = (300 / this.tempK) * 0.65;
        let linkIdx = 0;
        for (let i = 0; i < this.s3RealParticles.length; i++) {
          for (let j = i + 1; j < this.s3RealParticles.length; j++) {
            const a = this.s3RealParticles[i], b = this.s3RealParticles[j];
            const diff = b.position.clone().sub(a.position);
            const d = diff.length();
            if (d < 0.85 && d > 0.30) {
              const dir = diff.divideScalar(d);
              a.userData.vel.addScaledVector(dir, attractStrength * dt).normalize();
              b.userData.vel.addScaledVector(dir, -attractStrength * dt).normalize();
              if (linkIdx < this.s3Links.length) {
                const l = this.s3Links[linkIdx++];
                l.visible = true;
                l.geometry.setFromPoints([a.position, b.position]);
              }
            } else if (d <= 0.30 && d > 0.001) {
              const n = diff.divideScalar(d);
              a.userData.vel.reflect(n).normalize();
              b.userData.vel.reflect(n).normalize();
            }
          }
        }
        for (; linkIdx < this.s3Links.length; linkIdx++) this.s3Links[linkIdx].visible = false;

        for (const p of this.s3RealParticles) {
          p.position.addScaledVector(p.userData.vel, step * 0.85);
          if (p.position.x > 1.45 + 1.00 || p.position.x < 1.45 - 1.00) {
            p.position.x = THREE.MathUtils.clamp(p.position.x, 0.45, 2.45);
            p.userData.vel.x *= -1;
          }
          if (Math.abs(p.position.y) > 1.00) { p.position.y = Math.sign(p.position.y) * 1.00; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 0.85) { p.position.z = Math.sign(p.position.z) * 0.85; p.userData.vel.z *= -1; }
        }
      }
    }
  }

  return SimB09MhdhptKhi;
});
