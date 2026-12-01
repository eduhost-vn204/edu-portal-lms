/**
 * MÔ HÌNH 3D BÀI 28: ĐIỆN TỪ TRƯỜNG & SÓNG ĐIỆN TỪ
 * Mã bài: B7255c3f634b6
 *   1. Sóng điện từ ngang 3D: E ⊥ B ⊥ v (tam diện thuận, dao động cùng pha)
 *   2. Thang sóng điện từ (Vô tuyến -> Hồng ngoại -> Ánh sáng -> Tử ngoại -> Tia X & Gamma)
 *   3. Phát & Thu sóng vô tuyến (Anten lưỡng cực phát/thu, Electron dao động, Sóng E⊥B truyền qua không gian & Cộng hưởng LC)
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
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.specIdx = 0;
      this.eVectors = [];
      this.bVectors = [];
      this.eCurve = null;
      this.bCurve = null;
      this.s2Curve = null;

      // Cảnh 3: Phát & Thu sóng vô tuyến
      this.fTx = 2.0; // MHz
      this.fRx = 2.0; // MHz
      this.s3ShowB = true;
      this.txElectrons = [];
      this.rxElectrons = [];
      this.s3EVecs = [];
      this.s3BVecs = [];
      this.s3Wavefronts = [];
      this.s3ECurve = null;
      this.s3BCurve = null;
      this.rxLedMat = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'em-wave', label: '1. Sóng ngang E ⊥ B ⊥ v', cameraPos: [2.8, 2.4, 6.2], cameraTarget: [0.3, 0, 0] },
        { id: 'spectrum', label: '2. Thang sóng điện từ', cameraPos: [2.2, 2.0, 6.4], cameraTarget: [0.3, 0, 0] },
        { id: 'antenna', label: '3. Phát & Thu sóng vô tuyến', cameraPos: [0.25, 2.05, 8.1], cameraTarget: [0.25, 0.18, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: SÓNG NGANG E ⊥ B ⊥ v ──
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

      // ── CẢNH 2: THANG SÓNG ĐIỆN TỪ ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3.0, 0, 0), 6.0, 0x94a3b8, 'c = 3×10⁸ m/s', 0.022));
      this.s2Curve = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
      g2.add(this.s2Curve);

      // ── CẢNH 3: PHÁT & THU SÓNG VÔ TUYẾN (MÔ PHỎNG LƯỠNG CỰC ĐIỆN TỪ) ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -1.95 }));

      const buildAntennaTower = (xPos, rodColor, baseColor, labelTxt, labelColor, lblX) => {
        const rodMat = new THREE.MeshStandardMaterial({ color: rodColor, metalness: 0.72, roughness: 0.25 });
        const upperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 1.25, 12), rodMat);
        upperRod.position.set(xPos, 0.87, 0);
        const lowerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 1.25, 12), rodMat);
        lowerRod.position.set(xPos, -0.73, 0);
        const feedBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.66, 0.42, 0.54),
          new THREE.MeshStandardMaterial({ color: baseColor, metalness: 0.35, roughness: 0.45 })
        );
        feedBox.position.set(xPos, 0.07, 0);
        const mast = new THREE.Mesh(
          new THREE.BoxGeometry(0.88, 0.22, 0.88),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
        );
        mast.position.set(xPos, -1.68, 0);
        const lbl = this.createLabelSprite(labelTxt, labelColor, 'rgba(15,23,42,0.88)');
        lbl.position.set(lblX, 1.62, 0); lbl.scale.set(1.18, 0.28, 1);
        g3.add(upperRod, lowerRod, feedBox, mast, lbl);
      };

      buildAntennaTower(-2.45, 0xf59e0b, 0x78350f, 'Anten Phát', '#fde68a', -1.78);
      buildAntennaTower(2.05, 0x34d399, 0x064e3b, 'Anten Thu LC', '#a7f3d0', 1.48);

      // Đèn báo cộng hưởng trên hộp LC Anten Thu
      this.rxLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      const rxLed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), this.rxLedMat);
      rxLed.position.set(2.05, 0.07, 0.32);
      g3.add(rxLed);

      // Electron dao động dọc anten phát (vàng) & anten thu (xanh ngọc)
      const eTxGeo = new THREE.SphereGeometry(0.085, 10, 10);
      const eTxMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const eRxMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
      for (let i = 0; i < 7; i++) {
        const yBase = -1.18 + (i / 6) * 2.50;
        const tDot = new THREE.Mesh(eTxGeo, eTxMat);
        tDot.userData = { yBase };
        tDot.position.set(-2.45, yBase, 0.08);
        const rDot = new THREE.Mesh(eTxGeo, eRxMat);
        rDot.userData = { yBase };
        rDot.position.set(2.05, yBase, 0.08);
        g3.add(tDot, rDot);
        this.txElectrons.push(tDot);
        this.rxElectrons.push(rDot);
      }

      // Sóng điện từ ngang E (đứng Y, đỏ) & B (ngang Z, xanh) truyền từ Anten Phát -> Anten Thu
      const s3N = 36;
      const s3EMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
      const s3BMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let i = 0; i <= s3N; i++) {
        const x = -2.10 + (i / s3N) * 3.80;
        const eb = new THREE.Mesh(barGeo, s3EMat);
        eb.position.set(x, 0.07, 0);
        g3.add(eb);
        this.s3EVecs.push({ mesh: eb, x });

        const bb = new THREE.Mesh(barGeo, s3BMat);
        bb.rotation.x = Math.PI / 2;
        bb.position.set(x, 0.07, 0);
        g3.add(bb);
        this.s3BVecs.push({ mesh: bb, x });
      }
      this.s3ECurve = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf87171 }));
      this.s3BCurve = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
      g3.add(this.s3ECurve, this.s3BCurve);

      // Các mặt sóng đồng tâm mờ lan tỏa từ anten phát
      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.5, 0.018, 8, 28, Math.PI * 0.65),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
        );
        ring.rotation.z = -Math.PI * 0.325;
        ring.position.set(-2.45, 0.07, -0.05);
        g3.add(ring);
        this.s3Wavefronts.push(ring);
      }
    }

    getResonanceFactor() {
      const df = this.fTx - this.fRx;
      return 1 / (1 + 14 * df * df);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Sóng ngang điện từ');
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục truyền' : '⏸ Đóng băng pha sóng', () => this.togglePause(), !this.isPaused));
        c1.appendChild(this.makeVLXTActionBtn(this.slowMo ? '▶ Tốc độ thực' : '⏱ Xem chậm', () => { this.toggleSlowMo(); this.refreshControls(); }, this.slowMo));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Chọn vùng thang sóng');
        SPECTRUM.forEach((sp, i) => {
          c1.appendChild(this.makeVLXTActionBtn(sp.name, () => {
            this.specIdx = i; this.refreshControls(); this.updateLegend();
          }, this.specIdx === i));
        });
        dock.appendChild(c1);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Phát & Thu cộng hưởng');
        c1.appendChild(this.makeVLXTStepperSlider('Tần số phát f₁', 1.0, 3.0, 0.5, this.fTx, ' MHz', (v) => {
          this.fTx = v; this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Tần số thu LC f₂', 1.0, 3.0, 0.5, this.fRx, ' MHz', (v) => {
          this.fRx = v; this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn('🎯 Bắt cộng hưởng (f₂ = f₁)', () => {
          this.fRx = this.fTx;
          this.refreshControls();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Hiện từ trường B', this.s3ShowB, (chk) => {
          this.s3ShowB = chk;
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Phát sóng' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
        dock.appendChild(c1);
        this.drawRadioPlot();
      }
    }

    drawRadioPlot() {
      if (this.currentSceneIdx !== 2) return;
      this.showPlot((ctx, w, h) => {
        const res = this.getResonanceFactor();
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'E / I', `Cộng hưởng ${Math.round(res * 100)}%`);
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const wTx = 3.2 * this.fTx;
        // Sóng phát từ Anten Tx (vàng)
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const x = padL + (i / 72) * plotW;
          const ph = this.time * wTx + (i / 72) * Math.PI * 3 * this.fTx;
          const y = midY - Math.sin(ph) * plotH * 0.36;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Tín hiệu thu tại Anten Rx (xanh ngọc — trễ pha truyền và tỉ lệ hệ số cộng hưởng)
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const x = padL + (i / 72) * plotW;
          const ph = this.time * wTx + (i / 72) * Math.PI * 3 * this.fTx - 1.4;
          const y = midY - Math.sin(ph) * plotH * 0.36 * res;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    onResetAll() {
      this.specIdx = 0;
      this.fTx = 2.0;
      this.fRx = 2.0;
      this.s3ShowB = true;
      this.isPaused = false;
      this.slowMo = false;
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#f87171">SÓNG ĐIỆN TỪ (E ⊥ B ⊥ v)</strong>
          <div>• E (đỏ) và B (xanh) dao động <b>vuông góc nhau &amp; cùng pha</b></div>
          <div>• Tốc độ trong chân không: c ≈ <b>3×10⁸ m/s</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const sp = SPECTRUM[this.specIdx];
        return `<strong style="color:#${sp.color.toString(16).padStart(6, '0')}">THANG SÓNG ĐIỆN TỪ</strong>
          <div>• Loại sóng: <b>${sp.name}</b></div>
          <div>• Bước sóng λ ≈ <b style="color:#fbbf24">${sp.lambdaTxt}</b> (λ giảm → tần số f tăng)</div>`;
      }
      const res = this.getResonanceFactor();
      const status = res > 0.85 ? 'CỘNG HƯỞNG TỐI ĐA!' : (res > 0.35 ? 'Thu yếu (Lệch tần số)' : 'Không bắt được sóng');
      return `<strong style="color:#38bdf8">PHÁT &amp; THU SÓNG VÔ TUYẾN (f₁ = ${this.fTx.toFixed(1)} | f₂ = ${this.fRx.toFixed(1)} MHz)</strong>
        <div>• Sóng E ⊥ B truyền từ Anten Phát kích thích electron trên Anten Thu</div>
        <div>• Hiệu suất thu LC: <b style="color:${res > 0.85 ? '#34d399' : '#fbbf24'}">${Math.round(res * 100)}% (${status})</b></div>`;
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
        const w = 3.0 * this.fTx;
        const k = 1.25 * this.fTx;
        const res = this.getResonanceFactor();

        // Dao động electron dọc Anten Phát & Anten Thu
        const txDisp = Math.sin(k * (-2.65) - w * this.time) * 0.24;
        const rxDisp = Math.sin(k * 2.65 - w * this.time) * 0.24 * res;
        this.txElectrons.forEach((d) => { d.position.y = d.userData.yBase + txDisp; });
        this.rxElectrons.forEach((d) => { d.position.y = d.userData.yBase + rxDisp; });
        if (this.rxLedMat) {
          this.rxLedMat.color.setHex(res > 0.85 ? 0x10b981 : (res > 0.35 ? 0xfbbf24 : 0x475569));
        }

        // Lan truyền sóng E & B giữa hai cột anten
        const ePts = [], bPts = [];
        for (let i = 0; i < this.s3EVecs.length; i++) {
          const item = this.s3EVecs[i];
          const bItem = this.s3BVecs[i];
          const atten = 1.0 - ((item.x + 2.10) / 3.80) * 0.22;
          const val = Math.sin(k * item.x - w * this.time) * 0.92 * atten;
          item.mesh.scale.y = Math.max(0.01, Math.abs(val));
          item.mesh.position.y = 0.07 + val / 2;
          ePts.push(new THREE.Vector3(item.x, 0.07 + val, 0));

          bItem.mesh.visible = this.s3ShowB;
          bItem.mesh.scale.y = Math.max(0.01, Math.abs(val));
          bItem.mesh.position.z = val / 2;
          bPts.push(new THREE.Vector3(bItem.x, 0.07, val));
        }
        this.s3ECurve.geometry.setFromPoints(ePts);
        this.s3BCurve.visible = this.s3ShowB;
        this.s3BCurve.geometry.setFromPoints(bPts);

        this.s3Wavefronts.forEach((rg, i) => {
          const prog = (this.time * (0.28 + this.fTx * 0.14) + i / this.s3Wavefronts.length) % 1;
          const sc = 0.7 + prog * 10.8;
          rg.scale.set(sc, sc, 1);
          rg.material.opacity = Math.max(0, (1 - prog) * 0.42);
        });
        this.drawRadioPlot();
      }
    }
  }

  return SimB28SongDT;
});
