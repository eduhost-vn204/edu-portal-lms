/**
 * MÔ HÌNH 3D BÀI 28: ĐIỆN TỪ TRƯỜNG & SÓNG ĐIỆN TỪ
 * Mã bài: B7255c3f634b6
 * 3 Cảnh:
 *   1. Sóng điện từ ngang 3D: E ⊥ B ⊥ v (tam diện thuận, dao động cùng pha)
 *   2. Thang sóng điện từ (Vô tuyến -> Vi sóng -> Ánh sáng -> Tia X -> Gamma)
 *   3. Anten phát & Anten thu sóng điện từ
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB28SongDT = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SPECTRUM = [
    { id: 'radio', name: 'Sóng vô tuyến', lambdaTxt: '1 m – 100 km', k: 1.4, color: 0x38bdf8 },
    { id: 'ir', name: 'Tia hồng ngoại', lambdaTxt: '0,76 µm – 1 mm', k: 2.2, color: 0xf87171 },
    { id: 'vis', name: 'Ánh sáng nhìn thấy', lambdaTxt: '0,38 – 0,76 µm', k: 3.1, color: 0x34d399 },
    { id: 'uv', name: 'Tia tử ngoại', lambdaTxt: '10 nm – 0,38 µm', k: 4.2, color: 0xa78bfa },
    { id: 'xray', name: 'Tia X & Gamma', lambdaTxt: '< 10 nm', k: 5.5, color: 0xfbbf24 }
  ];

  class SimB28SongDT extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.specIdx = 0;
      this.eVectors = [];
      this.bVectors = [];
      this.eCurve = null;
      this.bCurve = null;
      this.s2Curve = null;
      this.pulseRings = [];
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'em-wave', label: '1. Sóng ngang E ⊥ B ⊥ v', cameraPos: [2.8, 2.4, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'spectrum', label: '2. Thang sóng điện từ', cameraPos: [2.2, 2.0, 6.4], cameraTarget: [0, 0, 0] },
        { id: 'antenna', label: '3. Phát & Thu sóng vô tuyến', cameraPos: [0, 2.2, 7.2], cameraTarget: [0, 0.2, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Sóng điện từ E (đứng trục Y) và B (ngang trục Z) truyền dọc +X
      const g1 = this.sceneGroups[0];
      g1.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3.0, 0, 0), 6.2, 0xe2e8f0, 'v (Truyền sóng)', 0.025));

      const N = 40;
      const eMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
      const bMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const barGeo = new THREE.CylinderGeometry(0.024, 0.024, 1, 8);

      for (let i = 0; i <= N; i++) {
        const x = -2.8 + (i / N) * 5.6;
        const eb = new THREE.Mesh(barGeo, eMat);
        eb.position.x = x;
        g1.add(eb);
        this.eVectors.push({ mesh: eb, x });

        const bb = new THREE.Mesh(barGeo, bMat);
        bb.rotation.x = Math.PI / 2;
        bb.position.x = x;
        g1.add(bb);
        this.bVectors.push({ mesh: bb, x });
      }

      this.eCurve = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf87171 }));
      this.bCurve = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
      g1.add(this.eCurve, this.bCurve);

      const lblE = this.createLabelSprite('E (Điện trường)', '#fecaca', 'rgba(127,29,29,0.88)');
      lblE.position.set(-2.0, 1.55, 0);
      const lblB = this.createLabelSprite('B (Từ trường)', '#bae6fd', 'rgba(12,74,110,0.88)');
      lblB.position.set(-2.0, -0.35, 1.55);
      g1.add(lblE, lblB);

      // Scene 2: Thang sóng điện từ đổi bước sóng
      const g2 = this.sceneGroups[1];
      g2.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3.0, 0, 0), 6.0, 0x94a3b8, 'c = 3×10⁸ m/s', 0.022));
      this.s2Curve = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
      g2.add(this.s2Curve);

      // Scene 3: Anten phát (trái) và Anten thu (phải)
      const g3 = this.sceneGroups[2];
      const tx = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      tx.position.set(-2.4, 0, 0);
      const rx = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0x34d399 }));
      rx.position.set(2.4, 0, 0);
      g3.add(tx, rx);

      const lblTx = this.createLabelSprite('Anten Phát', '#fde68a'); lblTx.position.set(-2.4, 1.7, 0);
      const lblRx = this.createLabelSprite('Anten Thu', '#a7f3d0'); lblRx.position.set(2.4, 1.7, 0);
      g3.add(lblTx, lblRx);

      for (let i = 0; i < 6; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.5, 0.025, 8, 32, Math.PI * 0.7),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
        );
        ring.rotation.z = -Math.PI * 0.35;
        ring.position.set(-2.4, 0.3, 0);
        g3.add(ring);
        this.pulseRings.push(ring);
      }
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Tiếp tục truyền' : '⏸ Đóng băng pha sóng', () => this.togglePause(), !this.isPaused));
        r.appendChild(this.makeButton(this.slowMo ? '▶ Tốc độ thực' : '⏱ Xem chậm', () => { this.toggleSlowMo(); this.refreshControls(); }, this.slowMo));
      } else if (this.currentSceneIdx === 1) {
        SPECTRUM.forEach((sp, i) => {
          r.appendChild(this.makeButton(sp.name, () => {
            this.specIdx = i; this.refreshControls(); this.updateLegend();
          }, this.specIdx === i));
        });
      } else {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Phát sóng' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#f87171">SÓNG ĐIỆN TỪ (E ⊥ B ⊥ v)</strong>
          <div>• E (đỏ) và B (xanh) dao động <b>vuông góc nhau & cùng pha</b></div>
          <div>• Tốc độ trong chân không: c ≈ <b>3×10⁸ m/s</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const sp = SPECTRUM[this.specIdx];
        return `<strong style="color:#${sp.color.toString(16).padStart(6, '0')}">THANG SÓNG ĐIỆN TỪ</strong>
          <div>• Loại sóng: <b>${sp.name}</b></div>
          <div>• Bước sóng λ ≈ <b style="color:#fbbf24">${sp.lambdaTxt}</b> (λ giảm → tần số f tăng)</div>`;
      }
      return `<strong style="color:#38bdf8">NGUYÊN TẮC THÔNG TIN VÔ TUYẾN</strong>
        <div>• Sóng điện từ mang năng lượng truyền qua không gian</div>
        <div>• Anten thu cộng hưởng đúng tần số f để thu tín hiệu</div>`;
    }

    update() {
      const idx = this.currentSceneIdx;
      if (idx === 0) {
        const ePts = [], bPts = [];
        const k = 2.0, w = 3.2;
        for (let i = 0; i < this.eVectors.length; i++) {
          const item = this.eVectors[i];
          const val = Math.sin(k * item.x - w * this.time) * 1.15;
          item.mesh.scale.y = Math.max(0.01, Math.abs(val));
          item.mesh.position.y = val / 2;
          ePts.push(new THREE.Vector3(item.x, val, 0));

          const bItem = this.bVectors[i];
          bItem.mesh.scale.y = Math.max(0.01, Math.abs(val));
          bItem.mesh.position.z = val / 2;
          bPts.push(new THREE.Vector3(bItem.x, 0, val));
        }
        this.eCurve.geometry.setFromPoints(ePts);
        this.bCurve.geometry.setFromPoints(bPts);
      } else if (idx === 1 && this.s2Curve) {
        const sp = SPECTRUM[this.specIdx];
        this.s2Curve.material.color.setHex(sp.color);
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const x = -2.8 + (i / 120) * 5.6;
          pts.push(new THREE.Vector3(x, Math.sin(sp.k * x - 4.0 * this.time) * 1.1, 0));
        }
        this.s2Curve.geometry.setFromPoints(pts);
      } else if (idx === 2) {
        this.pulseRings.forEach((rg, i) => {
          const prog = (this.time * 0.45 + i / this.pulseRings.length) % 1;
          const sc = 0.5 + prog * 9.5;
          rg.scale.set(sc, sc, 1);
          rg.material.opacity = Math.max(0, (1 - prog) * 0.85);
        });
      }
    }
  }

  return SimB28SongDT;
});
