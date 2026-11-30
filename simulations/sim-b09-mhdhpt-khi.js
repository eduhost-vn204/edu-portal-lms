/**
 * MÔ HÌNH 3D BÀI 9: MÔ HÌNH ĐỘNG HỌC PHÂN TỬ CHẤT KHÍ - KHÍ LÍ TƯỞNG
 * Mã bài: B5d320f0a8875
 * 3 Cảnh:
 *   1. Chuyển động hỗn loạn & Khoảng cách phân tử
 *   2. Va chạm đàn hồi & Động lượng thành bình
 *   3. So sánh Khí lí tưởng vs Khí thực (lực tương tác tầm ngắn)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB09MhdhptKhi = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const Base = window.VLXTSimBase3D;

  class SimB09MhdhptKhi extends Base {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.tempK = 300;
      this.densityMode = 'normal'; // 'sparse' | 'normal' | 'dense'
      this.compareType = 'ideal'; // 'ideal' | 'real'
      this.collisionCount = 0;
      this.s1Particles = [];
      this.s2Particles = [];
      this.s2Arrows = [];
      this.s3IdealParticles = [];
      this.s3RealParticles = [];
      this.s3Links = [];
      this.flashMat = null;
      this.flashAlpha = 0;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'chaos', label: '1. Chuyển động & Khoảng cách', cameraPos: [0, 2.2, 6.8], cameraTarget: [0, 0, 0] },
        { id: 'elastic', label: '2. Va chạm đàn hồi', cameraPos: [0, 1.8, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'compare', label: '3. Khí lí tưởng vs Khí thực', cameraPos: [0, 2.0, 7.2], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Hộp lập phương lớn cho thấy kích thước hạt rất nhỏ so với khoảng cách giữa chúng
      const g1 = this.sceneGroups[0];
      const boxWire1 = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.6, 3.0, 3.0)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
      );
      g1.add(boxWire1);

      const glassBox1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 3.0, 3.0),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
      );
      g1.add(glassBox1);

      const s1Geo = new THREE.SphereGeometry(0.065, 12, 12);
      for (let i = 0; i < 36; i++) {
        const isHero = (i === 0);
        const mat = new THREE.MeshStandardMaterial({ color: isHero ? 0xfbbf24 : 0x38bdf8, roughness: 0.3 });
        const m = new THREE.Mesh(s1Geo, mat);
        m.position.set((Math.random() - 0.5) * 3.1, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.5);
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        m.userData.hero = isHero;
        g1.add(m);
        this.s1Particles.push(m);
      }

      // Scene 2: Va chạm đàn hồi với vectơ vận tốc và vách phát sáng
      const g2 = this.sceneGroups[1];
      const boxWire2 = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 2.6, 2.6)),
        new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.7 })
      );
      g2.add(boxWire2);

      this.flashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0, side: THREE.DoubleSide });
      const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), this.flashMat);
      rightWall.rotation.y = Math.PI / 2;
      rightWall.position.x = 1.7;
      g2.add(rightWall);

      const s2Geo = new THREE.SphereGeometry(0.11, 14, 14);
      for (let i = 0; i < 14; i++) {
        const isHero = (i < 4);
        const mat = new THREE.MeshStandardMaterial({ color: isHero ? 0xf59e0b : 0x38bdf8, roughness: 0.3 });
        const m = new THREE.Mesh(s2Geo, mat);
        m.position.set((Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 2.0);
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g2.add(m);
        this.s2Particles.push(m);

        if (isHero) {
          const arrow = this.createArrow3D(m.userData.vel, m.position, 0.55, 0xfbbf24, null, 0.022);
          g2.add(arrow);
          this.s2Arrows.push({ arrow, particle: m });
        }
      }

      // Scene 3: Khí lí tưởng (trái) vs Khí thực (phải)
      const g3 = this.sceneGroups[2];
      const leftFrame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.5, 2.5, 2.2)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      leftFrame.position.x = -1.65;
      const rightFrame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.5, 2.5, 2.2)),
        new THREE.LineBasicMaterial({ color: 0x10b981 })
      );
      rightFrame.position.x = 1.65;
      g3.add(leftFrame, rightFrame);

      const lblL = this.createLabelSprite('KHÍ LÍ TƯỞNG (r ≈ 0)', '#38bdf8');
      lblL.position.set(-1.65, 1.65, 0);
      const lblR = this.createLabelSprite('KHÍ THỰC (Có tương tác)', '#34d399');
      lblR.position.set(1.65, 1.65, 0);
      g3.add(lblL, lblR);

      const smallGeo = new THREE.SphereGeometry(0.06, 10, 10);
      const bigGeo = new THREE.SphereGeometry(0.14, 12, 12);
      for (let i = 0; i < 18; i++) {
        const mi = new THREE.Mesh(smallGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
        mi.position.set(-1.65 + (Math.random() - 0.5) * 2.1, (Math.random() - 0.5) * 2.1, (Math.random() - 0.5) * 1.8);
        mi.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g3.add(mi);
        this.s3IdealParticles.push(mi);

        const mr = new THREE.Mesh(bigGeo, new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.3 }));
        mr.position.set(1.65 + (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 1.7);
        mr.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g3.add(mr);
        this.s3RealParticles.push(mr);
      }

      // Đường nối tương tác ngắn cho khí thực
      const linkMat = new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.75 });
      for (let i = 0; i < 12; i++) {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        const line = new THREE.Line(geo, linkMat);
        line.visible = false;
        g3.add(line);
        this.s3Links.push(line);
      }
    }

    renderControls(box) {
      const row = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        row.appendChild(this.makeSlider('Nhiệt độ T', 150, 900, 50, this.tempK, 'K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        row.appendChild(this.makeButton('Loãng (12 hạt)', () => this.setDensity('sparse'), this.densityMode === 'sparse'));
        row.appendChild(this.makeButton('Chuẩn (24 hạt)', () => this.setDensity('normal'), this.densityMode === 'normal'));
        row.appendChild(this.makeButton('Dày (36 hạt)', () => this.setDensity('dense'), this.densityMode === 'dense'));
      } else if (this.currentSceneIdx === 1) {
        row.appendChild(this.makeSlider('Nhiệt độ T', 150, 900, 50, this.tempK, 'K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        row.appendChild(this.makeButton(this.slowMo ? '▶ Tốc độ thực' : '⏱ Xem chậm', () => {
          this.toggleSlowMo();
          this.refreshControls();
        }, this.slowMo));
      } else {
        row.appendChild(this.makeButton('❄️ Hạ nhiệt (150K)', () => { this.tempK = 150; this.refreshControls(); this.updateLegend(); }, this.tempK === 150));
        row.appendChild(this.makeButton('🌡️ Thường (300K)', () => { this.tempK = 300; this.refreshControls(); this.updateLegend(); }, this.tempK === 300));
        row.appendChild(this.makeButton('🔥 Nóng (700K)', () => { this.tempK = 700; this.refreshControls(); this.updateLegend(); }, this.tempK === 700));
      }
      box.appendChild(row);
      this.hidePlot();
    }

    setDensity(mode) {
      this.densityMode = mode;
      const limit = mode === 'sparse' ? 12 : (mode === 'normal' ? 24 : 36);
      this.s1Particles.forEach((p, idx) => { p.visible = idx < limit; });
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const vRatio = Math.sqrt(this.tempK / 300).toFixed(2);
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">MÔ HÌNH ĐHPT CHẤT KHÍ</strong>
          <div>• Phân tử chuyển động <b>hỗn loạn không ngừng</b></div>
          <div>• T = <b>${this.tempK} K</b> → tốc độ TB tỉ lệ √T (×${vRatio})</div>
          <div>• Khoảng cách giữa các phân tử ≫ kích thước hạt</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#34d399">VA CHẠM ĐÀN HỒI</strong>
          <div>• Va chạm giữa các phân tử & thành bình hoàn toàn đàn hồi</div>
          <div>• Số va chạm thành phải: <b style="color:#fbbf24">${this.collisionCount}</b></div>
          <div>• Gây ra áp suất khí lên thành bình</div>`;
      }
      return `<strong style="color:#38bdf8">KHÍ LÍ TƯỞNG vs KHÍ THỰC</strong>
        <div>• <b>Khí lí tưởng:</b> chất điểm, chỉ tương tác khi va chạm</div>
        <div>• <b>Khí thực:</b> có thể tích riêng & lực hút/đẩy tầm gần (vạch đỏ)</div>`;
    }

    update(dt) {
      const speedMult = Math.sqrt(this.tempK / 300);

      if (this.currentSceneIdx === 0) {
        const limX = 1.72, limY = 1.42, limZ = 1.42;
        for (const p of this.s1Particles) {
          if (!p.visible) continue;
          p.position.addScaledVector(p.userData.vel, dt * 2.0 * speedMult);
          if (Math.abs(p.position.x) > limX) { p.position.x = Math.sign(p.position.x) * limX; p.userData.vel.x *= -1; }
          if (Math.abs(p.position.y) > limY) { p.position.y = Math.sign(p.position.y) * limY; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > limZ) { p.position.z = Math.sign(p.position.z) * limZ; p.userData.vel.z *= -1; }
        }
      } else if (this.currentSceneIdx === 1) {
        const limX = 1.56, limY = 1.16, limZ = 1.16;
        for (let i = 0; i < this.s2Particles.length; i++) {
          const p = this.s2Particles[i];
          p.position.addScaledVector(p.userData.vel, dt * 1.9 * speedMult);
          if (p.position.x > limX) {
            p.position.x = limX;
            p.userData.vel.x = -Math.abs(p.userData.vel.x);
            this.collisionCount++;
            this.flashAlpha = 0.45;
            this.updateLegend();
          } else if (p.position.x < -limX) {
            p.position.x = -limX;
            p.userData.vel.x = Math.abs(p.userData.vel.x);
          }
          if (Math.abs(p.position.y) > limY) { p.position.y = Math.sign(p.position.y) * limY; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > limZ) { p.position.z = Math.sign(p.position.z) * limZ; p.userData.vel.z *= -1; }
        }
        // Particle-particle elastic bounce
        for (let i = 0; i < this.s2Particles.length; i++) {
          for (let j = i + 1; j < this.s2Particles.length; j++) {
            const a = this.s2Particles[i], b = this.s2Particles[j];
            const dist = a.position.distanceTo(b.position);
            if (dist < 0.24 && dist > 0.001) {
              const n = a.position.clone().sub(b.position).normalize();
              const tmp = a.userData.vel.clone();
              a.userData.vel.copy(b.userData.vel);
              b.userData.vel.copy(tmp);
              a.position.addScaledVector(n, 0.04);
              b.position.addScaledVector(n, -0.04);
            }
          }
        }
        if (this.flashMat) {
          this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
          this.flashMat.opacity = this.flashAlpha;
        }
        for (const item of this.s2Arrows) {
          item.arrow.position.copy(item.particle.position);
          item.arrow._setVector(item.particle.userData.vel, 0.55);
        }
      } else {
        // Scene 3
        const step = dt * 1.8 * speedMult;
        for (const p of this.s3IdealParticles) {
          p.position.addScaledVector(p.userData.vel, step);
          if (p.position.x > -1.65 + 1.15 || p.position.x < -1.65 - 1.15) {
            p.position.x = THREE.MathUtils.clamp(p.position.x, -2.8, -0.5);
            p.userData.vel.x *= -1;
          }
          if (Math.abs(p.position.y) > 1.15) { p.position.y = Math.sign(p.position.y) * 1.15; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 0.98) { p.position.z = Math.sign(p.position.z) * 0.98; p.userData.vel.z *= -1; }
        }
        for (const p of this.s3RealParticles) {
          p.position.addScaledVector(p.userData.vel, step * 0.85);
          if (p.position.x > 1.65 + 1.1 || p.position.x < 1.65 - 1.1) {
            p.position.x = THREE.MathUtils.clamp(p.position.x, 0.55, 2.75);
            p.userData.vel.x *= -1;
          }
          if (Math.abs(p.position.y) > 1.1) { p.position.y = Math.sign(p.position.y) * 1.1; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 0.92) { p.position.z = Math.sign(p.position.z) * 0.92; p.userData.vel.z *= -1; }
        }
        // Draw short-range interaction lines in real gas
        let linkIdx = 0;
        for (let i = 0; i < this.s3RealParticles.length && linkIdx < this.s3Links.length; i++) {
          for (let j = i + 1; j < this.s3RealParticles.length && linkIdx < this.s3Links.length; j++) {
            const a = this.s3RealParticles[i], b = this.s3RealParticles[j];
            if (a.position.distanceTo(b.position) < 0.85) {
              const l = this.s3Links[linkIdx++];
              l.visible = true;
              l.geometry.setFromPoints([a.position, b.position]);
            }
          }
        }
        for (; linkIdx < this.s3Links.length; linkIdx++) this.s3Links[linkIdx].visible = false;
      }
    }
  }

  return SimB09MhdhptKhi;
});
