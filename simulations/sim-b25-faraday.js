/**
 * MÔ HÌNH 3D BÀI 25: SUẤT ĐIỆN ĐỘNG CẢM ỨNG – ĐỊNH LUẬT FARADAY
 * Mã bài: B470c1c579961
 * Công thức: |ec| = N.|ΔΦ/Δt| và |ec| = B.l.v.sinθ
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB25Faraday = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB25Faraday extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.speedMode = 'fast'; // 'slow' | 'fast'
      this.turnsN = 100;
      this.rodSpeedV = 2.0; // m/s
      this.fieldB = 0.5;    // T
      this.s1Magnet = null;
      this.s1BulbMat = null;
      this.s2Rod = null;
      this.s2BulbMat = null;
      this.s3Frame = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'faraday-speed', label: '1. Tốc độ biến thiên ΔΦ/Δt', cameraPos: [0, 2.2, 7.0], cameraTarget: [0, 0, 0] },
        { id: 'motional-emf', label: '2. Thanh dẫn trượt |e| = Blv', cameraPos: [0, 2.8, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'flux-emf-plot', label: '3. Đồ thị Φ(t) & e_c(t)', cameraPos: [2.2, 2.0, 6.4], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Nam châm dao động qua cuộn dây nối bóng đèn
      const g1 = this.sceneGroups[0];
      for (let i = -4; i <= 4; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 12, 30), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6 }));
        c.rotation.y = Math.PI / 2;
        c.position.x = -1.0 + i * 0.22;
        g1.add(c);
      }
      this.s1Magnet = this.createBarMagnet(1.9, 0.52, 0.52);
      this.s1Magnet.position.x = 1.6;
      g1.add(this.s1Magnet);

      this.s1BulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.4, roughness: 0.2 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), this.s1BulbMat);
      bulb.position.set(-2.9, 0.7, 0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.35, 16), new THREE.MeshStandardMaterial({ color: 0x64748b }));
      base.position.set(-2.9, 0.2, 0);
      g1.add(bulb, base);

      // Scene 2: Thanh dẫn trượt trên 2 thanh ray trong từ trường B
      const g2 = this.sceneGroups[1];
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 });
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.08), railMat); r1.position.z = 1.1;
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.08), railMat); r2.position.z = -1.1;
      const rEnd = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.28), railMat); rEnd.position.x = -2.2;
      g2.add(r1, r2, rEnd);

      this.s2BulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.5, roughness: 0.2 });
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 18), this.s2BulbMat);
      b2.position.set(-2.2, 0.28, 0);
      g2.add(b2);

      for (let x = -1.4; x <= 1.4; x += 0.9) {
        g2.add(this.createArrow3D(new THREE.Vector3(0, -1, 0), new THREE.Vector3(x, 1.35, 0), 2.6, 0x38bdf8, x === -1.4 ? 'B' : null, 0.024));
      }

      this.s2Rod = new THREE.Group();
      const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65 }));
      rodMesh.rotation.x = Math.PI / 2;
      this.s2Rod.add(rodMesh);
      this.s2Rod.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.1, 0.12, 0), 1.0, 0x10b981, 'v', 0.032));
      g2.add(this.s2Rod);

      // Scene 3: Khung quay sinh suất điện động
      const g3 = this.sceneGroups[2];
      for (let y = -0.8; y <= 0.8; y += 0.8) {
        g3.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.4, y, 0), 4.8, 0x38bdf8, y === 0.8 ? 'B' : null, 0.02));
      }
      this.s3Frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.8, 1.8),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55 })
      );
      g3.add(this.s3Frame);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton('🐢 Đưa chậm (Δt lớn)', () => { this.speedMode = 'slow'; this.refreshControls(); this.updateLegend(); }, this.speedMode === 'slow'));
        r.appendChild(this.makeButton('⚡ Đưa nhanh (Δt nhỏ)', () => { this.speedMode = 'fast'; this.refreshControls(); this.updateLegend(); }, this.speedMode === 'fast', '#059669'));
        r.appendChild(this.makeSlider('Số vòng N', 50, 300, 50, this.turnsN, 'vòng', (v) => { this.turnsN = v; this.updateLegend(); }));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeSlider('Vận tốc v', 0.5, 5.0, 0.5, this.rodSpeedV, 'm/s', (v) => { this.rodSpeedV = v; this.updateLegend(); }));
        r.appendChild(this.makeSlider('Từ trường B', 0.2, 1.0, 0.1, this.fieldB, 'T', (v) => { this.fieldB = v; this.updateLegend(); }));
      } else {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Tiếp tục quay' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
      }
      box.appendChild(r);
      this.drawFaradayPlot();
    }

    drawFaradayPlot() {
      if (this.currentSceneIdx !== 2) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'Φ, e', 'Φ(t) (xanh) & e_c(t) (vàng)');
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.3)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        // Phi(t) = cos(wt)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const x = padL + (i / 60) * plotW;
          const ph = this.time * 2.2 + (i / 60) * Math.PI * 2;
          const y = midY - Math.cos(ph) * plotH * 0.38;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // ec(t) = sin(wt) (trễ/vuông pha với Phi)
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const x = padL + (i / 60) * plotW;
          const ph = this.time * 2.2 + (i / 60) * Math.PI * 2;
          const y = midY - Math.sin(ph) * plotH * 0.38;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const spd = this.speedMode === 'fast' ? 3.0 : 1.0;
        const ec = (this.turnsN * 0.004 * spd).toFixed(2);
        return `<strong style="color:#fbbf24">ĐỊNH LUẬT FARADAY: |e_c| = N·|ΔΦ/Δt|</strong>
          <div>• N = <b>${this.turnsN} vòng</b> | Tốc độ: <b>${this.speedMode === 'fast' ? 'Nhanh' : 'Chậm'}</b></div>
          <div>• Suất điện động đỉnh |e_c| ≈ <b style="color:#34d399">${ec} V</b> (đèn sáng theo |e_c|)</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const l = 0.4;
        const ec = this.fieldB * l * this.rodSpeedV;
        return `<strong style="color:#38bdf8">THANH DẪN CHUYỂN ĐỘNG: |e_c| = B·l·v</strong>
          <div>• B = <b>${this.fieldB.toFixed(1)} T</b> | l = 0.4 m | v = <b>${this.rodSpeedV.toFixed(1)} m/s</b></div>
          <div>• |e_c| = <b style="color:#fbbf24">${ec.toFixed(2)} V</b></div>`;
      }
      return `<strong style="color:#38bdf8">ĐỒ THỊ Φ(t) VÀ e_c(t) = -Φ'(t)</strong>
        <div>• Khi Φ đạt cực đại → tốc độ biến thiên = 0 → <b>e_c = 0</b></div>
        <div>• Khi Φ đi qua 0 → tốc độ biến thiên cực đại → <b>|e_c| max</b></div>`;
    }

    update() {
      if (this.currentSceneIdx === 0 && this.s1Magnet) {
        const freq = this.speedMode === 'fast' ? 4.2 : 1.3;
        const ph = this.time * freq;
        this.s1Magnet.position.x = 1.55 + Math.sin(ph) * 0.95;
        const vFactor = Math.abs(Math.cos(ph)) * (this.speedMode === 'fast' ? 1.0 : 0.35) * (this.turnsN / 150);
        this.s1BulbMat.emissiveIntensity = Math.min(1.8, vFactor * 1.4);
      } else if (this.currentSceneIdx === 1 && this.s2Rod) {
        const pos = ((this.time * this.rodSpeedV * 0.65) % 2.8) - 1.2;
        this.s2Rod.position.x = pos;
        this.s2BulbMat.emissiveIntensity = Math.min(1.6, this.fieldB * this.rodSpeedV * 0.45);
      } else if (this.currentSceneIdx === 2 && this.s3Frame) {
        this.s3Frame.rotation.y = this.time * 2.2;
        this.drawFaradayPlot();
      }
    }
  }

  return SimB25Faraday;
});
