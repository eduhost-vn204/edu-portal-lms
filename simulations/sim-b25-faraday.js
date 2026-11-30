/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 25: SUẤT ĐIỆN ĐỘNG CẢM ỨNG – ĐỊNH LUẬT FARADAY
 * Mã bài: B470c1c579961
 *   1. Thí nghiệm Faraday 2 cuộn dây (2 vòng & 4 vòng) trên giá cách điện + Đèn LED phân cực I(+)/I(-) + Mili-Vôn kế (mV)
 *   2. Băng ghi đồ thị realtime Φ(t) và e_c(t) = -N·ΔΦ/Δt
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB25Faraday = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB25Faraday extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.twoCoils = true;
      this.showFieldLines = true;
      this.flipped = false;
      this.autoLaunch = null; // null | 'slow' | 'fast'
      this.prevPhi = null;
      this.smoothEmf = 0;
      this.phiHistory = [];
      this.emfHistory = [];
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'faraday-coils', label: '⚡ Thí nghiệm Faraday (2 Cuộn dây)', cameraPos: [0.85, 1.30, 8.4], cameraTarget: [0.75, -0.05, 0] },
        { id: 'faraday-chart', label: '📈 Băng ghi Φ(t) & e_c(t)', cameraPos: [0.85, 1.30, 8.4], cameraTarget: [0.75, -0.05, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 2; s++) {
        const g = this.sceneGroups[s];
        g.add(this.createLabBenchGrid3D({ y: -2.42 }));

        // Giá đỡ cách điện giữ 2 cuộn dây đồng trên bàn thí nghiệm
        const railStand = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.8, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.4 })
        );
        railStand.position.set(-1.75, -0.95, 0);
        g.add(railStand);

        // Cuộn 4 vòng (dưới) và Cuộn 2 vòng (trên) nối chung về Đèn LED & Mili-Vôn kế
        const coil4 = this.createCopperCoil3D({ radius: 0.70, turns: 4, pitch: 0.24, wireRadius: 0.05 });
        coil4.position.set(-0.95, -1.05, 0);

        const coil2 = this.createCopperCoil3D({ radius: 0.70, turns: 2, pitch: 0.28, wireRadius: 0.05 });
        coil2.position.set(-0.95, 0.55, 0);

        const bulb = this.createVLXTLedLampStand3D();
        bulb.position.set(-1.70, 1.85, 0);

        const meter = this.createVLXTBenchMeter3D('Mili-Vôn kế (mV)');
        meter.position.set(0.25, 1.88, 0);

        // Thanh nam châm VLXT kéo thả tự do
        const magnet = this.createVLXTBarMagnet(2.25, 0.58, 0.50);
        magnet.position.set(1.55, -1.05, 0);

        const linesGrp = new THREE.Group();
        const lMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 });
        [-1, 1].forEach(side => {
          [0.65, 1.25].forEach(h => {
            const pts = [];
            for (let i = 0; i <= 32; i++) {
              const a = (i / 32) * Math.PI;
              pts.push(new THREE.Vector3(1.12 * Math.cos(a) * (1 + h * 0.25), side * (Math.sin(a) * h + 0.16), 0));
            }
            linesGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lMat));
          });
        });
        magnet.add(linesGrp);

        g.add(coil4, coil2, bulb, meter, magnet);

        this.registerDraggable(magnet, {
          bounds: { minX: -3.8, maxX: 2.3, minY: -2.0, maxY: 1.5, minZ: 0, maxZ: 0 },
          onDragStart: () => { this.autoLaunch = null; }
        });

        if (s === 0) {
          this.s0 = { coil4, coil2, bulb, meter, magnet, linesGrp };
        } else {
          this.s1 = { coil4, coil2, bulb, meter, magnet, linesGrp };
        }
      }
    }

    evalTotalFlux(rig) {
      const mDir = new THREE.Vector3(this.flipped ? -1 : 1, 0, 0);
      const b4 = this.evalDipoleField(rig.coil4.position, rig.magnet.position, mDir, 1.12, 0.30, 0.26, 1.0);
      let phi = b4.x * 4;
      if (this.twoCoils) {
        const b2 = this.evalDipoleField(rig.coil2.position, rig.magnet.position, mDir, 1.12, 0.30, 0.26, 1.0);
        phi += b2.x * 2;
      }
      return phi;
    }

    renderControls(dock) {
      const c1 = this.makeVLXTCard('Thí nghiệm Faraday');
      c1.appendChild(this.makeVLXTCheckbox('2 Cuộn dây (2 vòng & 4 vòng)', this.twoCoils, (chk) => {
        this.twoCoils = chk;
        this.s0.coil2.visible = chk;
        this.s1.coil2.visible = chk;
        this.prevPhi = null;
      }));
      c1.appendChild(this.makeVLXTCheckbox('Đường sức từ', this.showFieldLines, (chk) => {
        this.showFieldLines = chk;
        this.s0.linesGrp.visible = chk;
        this.s1.linesGrp.visible = chk;
      }));
      c1.appendChild(this.makeVLXTActionBtn('🔁 Đảo cực nam châm (N ↔ S)', () => {
        this.flipped = !this.flipped;
        this.s0.magnet.setFlipped(this.flipped);
        this.s1.magnet.setFlipped(this.flipped);
        this.prevPhi = null;
      }));
      dock.appendChild(c1);

      const c2 = this.makeVLXTCard('Kiểm chứng tốc độ ΔΦ/Δt');
      c2.appendChild(this.makeVLXTActionBtn(
        this.autoLaunch === 'slow' ? '⏸ Dừng đẩy chậm' : '🐢 Phóng nam châm CHẬM',
        () => {
          this.autoLaunch = this.autoLaunch === 'slow' ? null : 'slow';
          this.refreshControls();
        },
        this.autoLaunch === 'slow',
        '#b45309'
      ));
      c2.appendChild(this.makeVLXTActionBtn(
        this.autoLaunch === 'fast' ? '⏸ Dừng đẩy nhanh' : '⚡ Phóng nam châm NHANH',
        () => {
          this.autoLaunch = this.autoLaunch === 'fast' ? null : 'fast';
          this.refreshControls();
        },
        this.autoLaunch === 'fast',
        '#b45309'
      ));
      dock.appendChild(c2);

      if (this.currentSceneIdx !== 1) this.hidePlot();
      else this.drawChart();
    }

    drawChart() {
      if (this.currentSceneIdx !== 1) { this.hidePlot(); return; }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'Φ, e', 'Φ(t) (xanh) & e_c(t) (vàng)');
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const drawArr = (arr, color, scale) => {
          if (arr.length < 2) return;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          arr.forEach((v, i) => {
            const x = padL + (i / 80) * plotW;
            const y = THREE.MathUtils.clamp(midY - v * scale, padT + 4, padT + plotH - 4);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.stroke();
        };
        drawArr(this.phiHistory, '#38bdf8', plotH * 0.045);
        drawArr(this.emfHistory, '#fbbf24', plotH * 0.42);
      });
    }

    onResetAll() {
      this.twoCoils = true; this.showFieldLines = true; this.flipped = false;
      this.autoLaunch = null; this.prevPhi = null; this.smoothEmf = 0;
      this.phiHistory = []; this.emfHistory = [];
      [this.s0, this.s1].forEach(r => {
        r.coil2.visible = true;
        r.linesGrp.visible = true;
        r.magnet.position.set(1.55, -1.05, 0);
        r.magnet.setFlipped(false);
      });
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      return `<strong style="color:#fbbf24">ĐỊNH LUẬT FARADAY: |e_c| = N·|ΔΦ/Δt|</strong>
        <div>• Kéo nam châm xuyên cuộn <b>4 vòng</b> → điện áp gấp đôi cuộn <b>2 vòng</b></div>
        <div>• Đèn <b>LED Đỏ I(+) / Xanh I(−)</b> &amp; Mili-Vôn kế đổi chiều theo dấu dΦ/dt</div>`;
    }

    update(dt) {
      const rig = this.currentSceneIdx === 0 ? this.s0 : this.s1;
      if (this.autoLaunch && !this.isPaused) {
        const freq = this.autoLaunch === 'fast' ? 4.4 : 1.4;
        rig.magnet.position.x = -0.3 + Math.sin(this.time * freq) * 2.1;
      }

      const phiNow = this.evalTotalFlux(rig);
      let rawEmf = 0;
      if (this.prevPhi !== null && dt > 0) rawEmf = -(phiNow - this.prevPhi) / dt;
      this.prevPhi = phiNow;

      this.smoothEmf += (rawEmf * 0.025 - this.smoothEmf) * 0.28;
      rig.bulb.setCurrentSigned(this.smoothEmf);
      rig.meter.setVoltage(this.smoothEmf);
      rig.coil4.stepElectrons(dt, this.smoothEmf * 0.5);
      if (this.twoCoils) rig.coil2.stepElectrons(dt, this.smoothEmf * 0.5);

      if (this.currentSceneIdx === 1) {
        this.phiHistory.push(phiNow);
        this.emfHistory.push(this.smoothEmf);
        if (this.phiHistory.length > 80) this.phiHistory.shift();
        if (this.emfHistory.length > 80) this.emfHistory.shift();
        this.drawChart();
      }
    }
  }

  return SimB25Faraday;
});
