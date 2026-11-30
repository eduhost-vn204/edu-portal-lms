/**
 * MÔ HÌNH 3D BÀI 27: ỨNG DỤNG HIỆN TƯỢNG CẢM ỨNG ĐIỆN TỪ
 * Mã bài: Bbce17157c399
 * 3 Cảnh:
 *   1. Máy biến áp (U1/U2 = N1/N2)
 *   2. Bếp từ & Dòng điện xoáy Foucault
 *   3. Đàn ghi-ta điện (Pick-up cảm ứng từ)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB27UngDungCU = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB27UngDungCU extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.n1 = 200;
      this.n2 = 400;
      this.u1 = 220;
      this.stovePower = 1800; // W
      this.guitarPluck = 1.0;
      this.fluxLoop = null;
      this.eddyRings = [];
      this.panMat = null;
      this.guitarString = null;
      this.guitarWave = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'transformer', label: '1. Máy biến áp', cameraPos: [0, 2.2, 6.8], cameraTarget: [0, 0, 0] },
        { id: 'induction-stove', label: '2. Bếp từ & Dòng Foucault', cameraPos: [0, 2.8, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'guitar-pickup', label: '3. Đàn ghi-ta điện', cameraPos: [0, 2.2, 6.2], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Máy biến áp lõi thép khép kín
      const g1 = this.sceneGroups[0];
      const coreMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 0.55), coreMat); topBar.position.y = 1.25;
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 0.55), coreMat); botBar.position.y = -1.25;
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 0.55), coreMat); leftBar.position.x = -1.45;
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 0.55), coreMat); rightBar.position.x = 1.45;
      g1.add(topBar, botBar, leftBar, rightBar);

      for (let i = -3; i <= 3; i++) {
        const c1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        c1.rotation.x = Math.PI / 2; c1.position.set(-1.45, i * 0.24, 0);
        const c2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
        c2.rotation.x = Math.PI / 2; c2.position.set(1.45, i * 0.24, 0);
        g1.add(c1, c2);
      }
      this.fluxLoop = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.9, 2.5, 0.02)),
        new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.8 })
      );
      g1.add(this.fluxLoop);

      // Scene 2: Bếp từ + Dòng xoáy Foucault nung đáy nồi
      const g2 = this.sceneGroups[1];
      const glassTop = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 0.14, 36),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, transparent: true, opacity: 0.72, roughness: 0.2 })
      );
      glassTop.position.y = -0.6;
      g2.add(glassTop);

      // Cuộn dây mâm từ dưới mặt kính
      [0.5, 0.9, 1.3, 1.65].forEach(r => {
        const c = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 10, 36), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6 }));
        c.rotation.x = Math.PI / 2; c.position.y = -0.82;
        g2.add(c);
      });

      // Đáy nồi sắt từ nóng đỏ
      this.panMat = new THREE.MeshStandardMaterial({ color: 0x64748b, emissive: 0xef4444, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.3 });
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.95, 32, 1, true), this.panMat);
      pan.position.y = 0.35;
      const panBottom = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.1, 32), this.panMat);
      panBottom.position.y = -0.1;
      g2.add(pan, panBottom);

      // Các vòng dòng điện xoáy Foucault trên đáy nồi
      [0.55, 1.0].forEach(r => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 10, 32), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = -0.18;
        g2.add(ring);
        this.eddyRings.push(ring);
      });

      // Scene 3: Đàn ghi-ta điện (Nam châm + Cuộn dây + Dây đàn thép dao động)
      const g3 = this.sceneGroups[2];
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 20), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      mag.position.y = -0.5;
      g3.add(mag);
      for (let i = 0; i < 5; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 10, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
        c.rotation.x = Math.PI / 2; c.position.y = -0.75 + i * 0.14;
        g3.add(c);
      }
      const strGeo = new THREE.CylinderGeometry(0.035, 0.035, 4.4, 12);
      this.guitarString = new THREE.Mesh(strGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 }));
      this.guitarString.rotation.z = Math.PI / 2;
      this.guitarString.position.y = 0.55;
      g3.add(this.guitarString);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeSlider('Cuộn sơ cấp N₁', 100, 600, 100, this.n1, 'vòng', (v) => { this.n1 = v; this.updateLegend(); }));
        r.appendChild(this.makeSlider('Cuộn thứ cấp N₂', 100, 1000, 100, this.n2, 'vòng', (v) => { this.n2 = v; this.updateLegend(); }));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeSlider('Công suất bếp', 600, 2400, 200, this.stovePower, 'W', (v) => { this.stovePower = v; this.updateLegend(); }));
      } else {
        r.appendChild(this.makeButton('🎸 Gảy dây đàn mạnh', () => { this.guitarPluck = 1.0; this.updateLegend(); }, true, '#0284c7'));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const u2 = (this.u1 * this.n2) / this.n1;
        const type = this.n2 > this.n1 ? 'MÁY TĂNG ÁP' : (this.n2 < this.n1 ? 'MÁY HẠ ÁP' : 'BIẾN ÁP 1:1');
        return `<strong style="color:#38bdf8">MÁY BIẾN ÁP: U₂/U₁ = N₂/N₁</strong>
          <div>• U₁ = ${this.u1} V | N₁ = ${this.n1} | N₂ = ${this.n2}</div>
          <div>• U₂ = <b style="color:#fbbf24">${u2.toFixed(0)} V</b> (${type})</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#f59e0b">BẾP TỪ & DÒNG FOUCAULT</strong>
          <div>• Từ trường biến thiên sinh ra <b>dòng điện xoáy Foucault</b> trong đáy nồi</div>
          <div>• Tác dụng nhiệt Jun-Len-xơ: Q = I²Rt làm nóng trực tiếp đáy nồi</div>`;
      }
      return `<strong style="color:#38bdf8">ĐÀN GHI-TA ĐIỆN (PICK-UP)</strong>
        <div>• Dây đàn kim loại nhiễm từ rung động làm <b>biến thiên từ thông</b></div>
        <div>• Cuộn dây thu suất điện động cảm ứng cùng tần số âm thanh</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0 && this.fluxLoop) {
        this.fluxLoop.material.opacity = 0.25 + 0.65 * Math.abs(Math.sin(this.time * 4.5));
      } else if (this.currentSceneIdx === 1 && this.panMat) {
        const heat = (this.stovePower - 400) / 2000;
        this.panMat.emissiveIntensity = 0.15 + heat * 1.15;
        this.eddyRings.forEach((rg, i) => {
          rg.rotation.z = this.time * (2.5 + heat * 4.0) * (i % 2 === 0 ? 1 : -1);
        });
      } else if (this.currentSceneIdx === 2 && this.guitarString) {
        this.guitarPluck = Math.max(0.15, this.guitarPluck - dt * 0.22);
        this.guitarString.position.y = 0.55 + Math.sin(this.time * 28) * 0.18 * this.guitarPluck;
      }
    }
  }

  return SimB27UngDungCU;
});
