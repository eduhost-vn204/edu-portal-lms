/**
 * MÔ HÌNH 3D BÀI 26: DÒNG ĐIỆN XOAY CHIỀU – MÁY PHÁT ĐIỆN XOAY CHIỀU
 * Mã bài: B7ec10a73d785
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB26MayPhatAC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB26MayPhatAC extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.rps = 1.0; // vòng/giây (n)
      this.polePairs = 1; // số cặp cực p (f = n.p)
      this.rotorGroups = [];
      this.bulbMats = [];
      this.angle = 0;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'ac-gen', label: '1. Máy phát điện 1 pha', cameraPos: [2.6, 2.2, 6.4], cameraTarget: [0, 0, 0] },
        { id: 'sin-wave', label: '2. Đồ thị e(t) = E₀cos(ωt)', cameraPos: [2.4, 2.0, 6.4], cameraTarget: [0, 0, 0] },
        { id: 'freq-poles', label: '3. Tần số f = n·p', cameraPos: [2.6, 2.2, 6.6], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 3; s++) {
        const g = this.sceneGroups[s];
        // Cực nam châm N (trái) và S (phải)
        const nPole = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.0, 1.8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
        nPole.position.x = -2.1;
        const sPole = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.0, 1.8), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 }));
        sPole.position.x = 2.1;
        g.add(nPole, sPole);

        const lblN = this.createLabelSprite('N', '#fecaca', 'rgba(127,29,29,0.9)'); lblN.position.set(-2.1, 1.35, 0); lblN.scale.set(0.55, 0.3, 1);
        const lblS = this.createLabelSprite('S', '#bfdbfe', 'rgba(30,58,138,0.9)'); lblS.position.set(2.1, 1.35, 0); lblS.scale.set(0.55, 0.3, 1);
        g.add(lblN, lblS);

        for (let y = -0.5; y <= 0.5; y += 0.5) {
          g.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.7, y, 0), 3.4, 0x38bdf8, y === 0.5 ? 'B' : null, 0.016));
        }

        // Khung dây quay + 2 vành khuyên
        const rotor = new THREE.Group();
        const wireMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.25 });
        const side1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.08), wireMat); side1.position.z = 0.75;
        const side2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.08), wireMat); side2.position.z = -0.75;
        const topB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.5), wireMat); topB.position.y = 0.75;
        const botB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.5), wireMat); botB.position.y = -0.75;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        shaft.position.y = -1.1;

        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 24), wireMat); ring1.rotation.x = Math.PI / 2; ring1.position.y = -1.55;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 24), wireMat); ring2.rotation.x = Math.PI / 2; ring2.position.y = -1.85;

        rotor.add(side1, side2, topB, botB, shaft, ring1, ring2);
        rotor.rotation.z = Math.PI / 2; // Trục quay nằm ngang dọc X -> sửa lại quay quanh Y cho dễ quan sát góc cắt từ trường X
        rotor.rotation.set(0, 0, 0);
        g.add(rotor);
        this.rotorGroups.push(rotor);

        // Bóng đèn tải ngoài
        const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.5 });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bulbMat);
        bulb.position.set(1.6, -1.7, 0);
        g.add(bulb);
        this.bulbMats.push(bulbMat);
      }
    }

    renderControls(box) {
      const r = this.makeRow(6);
      r.appendChild(this.makeSlider('Tốc độ quay n', 0.5, 3.0, 0.5, this.rps, 'vòng/s', (v) => {
        this.rps = v; this.updateLegend();
      }));
      if (this.currentSceneIdx === 2) {
        r.appendChild(this.makeButton('p = 1 cặp cực', () => { this.polePairs = 1; this.refreshControls(); this.updateLegend(); }, this.polePairs === 1));
        r.appendChild(this.makeButton('p = 2 cặp cực', () => { this.polePairs = 2; this.refreshControls(); this.updateLegend(); }, this.polePairs === 2));
        r.appendChild(this.makeButton('p = 4 cặp cực', () => { this.polePairs = 4; this.refreshControls(); this.updateLegend(); }, this.polePairs === 4));
      } else {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Quay tiếp' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
      }
      box.appendChild(r);
      this.drawSinePlot();
    }

    drawSinePlot() {
      if (this.currentSceneIdx !== 1 && this.currentSceneIdx !== 2) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const freq = this.rps * this.polePairs;
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'e (V)', `e(t) · f = ${freq.toFixed(1)} Hz`);
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.3)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const amp = Math.min(0.42, 0.14 * freq) * plotH;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const x = padL + (i / 72) * plotW;
          const ph = this.angle * this.polePairs + (i / 72) * Math.PI * 2 * this.polePairs;
          const y = midY - Math.sin(ph) * amp;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const curY = midY - Math.sin(this.angle * this.polePairs) * amp;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(padL, curY, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    getLegendHtml() {
      const freq = this.rps * this.polePairs;
      const eInst = Math.sin(this.angle * this.polePairs) * 220 * (freq / 2);
      return `<strong style="color:#fbbf24">MÁY PHÁT ĐIỆN XOAY CHIỀU</strong>
        <div>• Tốc độ n = <b>${this.rps.toFixed(1)} vòng/s</b> | Cặp cực p = <b>${this.polePairs}</b></div>
        <div>• Tần số f = n·p = <b style="color:#34d399">${freq.toFixed(1)} Hz</b></div>
        <div>• Suất điện động tức thời e ≈ <b style="color:#38bdf8">${eInst.toFixed(0)} V</b></div>`;
    }

    update(dt) {
      this.angle += dt * this.rps * Math.PI * 2 * 0.65;
      const idx = this.currentSceneIdx;
      if (this.rotorGroups[idx]) {
        this.rotorGroups[idx].rotation.y = this.angle;
      }
      if (this.bulbMats[idx]) {
        const lum = Math.abs(Math.sin(this.angle * this.polePairs)) * 1.4;
        this.bulbMats[idx].emissiveIntensity = lum;
      }
      if (idx === 1 || idx === 2) this.drawSinePlot();
      this.updateLegend();
    }
  }

  return SimB26MayPhatAC;
});
