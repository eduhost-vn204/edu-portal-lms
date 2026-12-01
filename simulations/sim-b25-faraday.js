/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 25: SUẤT ĐIỆN ĐỘNG CẢM ỨNG – ĐỊNH LUẬT FARADAY
 * Mã bài: B470c1c579961
 *   1. Thí nghiệm Faraday 2 cuộn dây (2 vòng & 4 vòng) đấu nối tiếp khép kín qua Đèn LED I(+)/I(-) & song song Mili-Vôn kế (mV)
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
        { id: 'faraday-coils', label: '⚡ Thí nghiệm Faraday (2 Cuộn dây)', cameraPos: [0.85, 1.35, 8.4], cameraTarget: [0.65, -0.05, 0] },
        { id: 'faraday-chart', label: '📈 Băng ghi Φ(t) & e_c(t)', cameraPos: [0.85, 1.35, 8.4], cameraTarget: [0.65, -0.05, 0] }
      ];
    }

    _addSeg(parent, pA, pB, r, mat) {
      const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
      const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
      const diff = vB.clone().sub(vA);
      const len = Math.max(0.001, diff.length());
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
      m.position.copy(vA).add(vB).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
      parent.add(m);
      return m;
    }

    _buildPolyline(pts) {
      const segs = [];
      let totalLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = new THREE.Vector3(pts[i][0], pts[i][1], pts[i][2]);
        const b = new THREE.Vector3(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]);
        const len = a.distanceTo(b);
        segs.push({ a, b, len, start: totalLen, end: totalLen + len });
        totalLen += len;
      }
      return { segs, totalLen };
    }

    _samplePolyline(path, sPos) {
      const sMod = ((sPos % path.totalLen) + path.totalLen) % path.totalLen;
      for (let i = 0; i < path.segs.length; i++) {
        const seg = path.segs[i];
        if (sMod <= seg.end || i === path.segs.length - 1) {
          const t = seg.len > 1e-6 ? (sMod - seg.start) / seg.len : 0;
          return new THREE.Vector3().lerpVectors(seg.a, seg.b, t);
        }
      }
      return new THREE.Vector3();
    }

    buildScenes() {
      for (let s = 0; s < 2; s++) {
        const g = this.sceneGroups[s];
        g.add(this.createLabBenchGrid3D({ y: -2.42 }));

        // Trụ giá đỡ cách điện đặt phía sau (-Z) nối xuống mặt bàn y = -2.42, đỡ cuộn dây & bảng thiết bị
        const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.45 });
        const mainPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.35, 0.18), standMat);
        mainPillar.position.set(-1.55, -0.25, -0.95);
        const meterPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.30, 0.16), standMat);
        meterPillar.position.set(0.35, -0.27, -0.22);
        // Tay đỡ cách điện giữ chặt đáy cuộn 4 vòng & cuộn 2 vòng
        const arm4 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.98), standMat);
        arm4.position.set(-0.95, -1.78, -0.48);
        const cross4 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.16), standMat);
        cross4.position.set(-1.25, -1.78, -0.95);
        const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.98), standMat);
        arm2.position.set(-0.95, -0.18, -0.48);
        const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.16), standMat);
        cross2.position.set(-1.25, -0.18, -0.95);
        g.add(mainPillar, meterPillar, arm4, cross4, arm2, cross2);

        // Cuộn 4 vòng (dưới) và Cuộn 2 vòng (trên)
        const coil4 = this.createCopperCoil3D({ radius: 0.70, turns: 4, pitch: 0.24, wireRadius: 0.05 });
        coil4.position.set(-0.95, -1.05, 0);

        const coil2 = this.createCopperCoil3D({ radius: 0.70, turns: 2, pitch: 0.28, wireRadius: 0.05 });
        coil2.position.set(-0.95, 0.55, 0);

        // Đèn LED phân cực I(+)/I(-) và Mili-Vôn kế đặt ngay trên hai cuộn dây
        const bulb = this.createVLXTLedLampStand3D();
        bulb.position.set(-1.55, 1.85, 0);

        const meter = this.createVLXTBenchMeter3D('Mili-Vôn kế (mV)');
        meter.position.set(0.35, 1.88, 0);

        // 4 cọc đồng đấu dây Đỏ (+) & Xanh (-) dưới đế Đèn và Vôn kế
        const redPostMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.35 });
        const greenPostMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3, metalness: 0.35 });
        [
          [-1.97, 1.46, 0, redPostMat],
          [-1.13, 1.46, 0, greenPostMat],
          [-0.10, 1.25, 0, redPostMat],
          [0.80, 1.25, 0, greenPostMat]
        ].forEach(([px, py, pz, mat]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.18, 12), mat);
          post.position.set(px, py, pz);
          g.add(post);
        });

        // Nhóm dây dẫn kín + hạt dòng điện (tái tạo khi bật/tắt 1 cuộn hay 2 cuộn)
        const wireGroup = new THREE.Group();
        g.add(coil4, coil2, bulb, meter, wireGroup);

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
        g.add(magnet);

        this.registerDraggable(magnet, {
          bounds: { minX: -3.8, maxX: 2.3, minY: -2.0, maxY: 1.5, minZ: 0, maxZ: 0 },
          onDragStart: () => { this.autoLaunch = null; }
        });

        const rig = { coil4, coil2, bulb, meter, magnet, linesGrp, wireGroup, arm2, cross2, wireDots: [] };
        this.rebuildWiring(rig);
        if (s === 0) this.s0 = rig;
        else this.s1 = rig;
      }
    }

    rebuildWiring(rig) {
      if (!rig || !rig.wireGroup) return;
      while (rig.wireGroup.children.length) rig.wireGroup.remove(rig.wireGroup.children[0]);
      rig.wireDots = [];
      if (rig.arm2) rig.arm2.visible = this.twoCoils;
      if (rig.cross2) rig.cross2.visible = this.twoCoils;

      const wireMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.74, roughness: 0.24 });
      const R = 0.036;

      // Đầu dây chuẩn xác của createCopperCoil3D:
      // coil4 (-0.95, -1.05, 0), radius=0.70, turns=4, pitch=0.24 => c4L = [-1.43, -0.35, 0], c4R = [-0.47, -0.35, 0]
      // coil2 (-0.95, +0.55, 0), radius=0.70, turns=2, pitch=0.28 => c2L = [-1.23, +1.25, 0], c2R = [-0.67, +1.25, 0]
      const leftBusPts = [
        [-1.43, -0.35, 0],
        [-1.43, -0.35, -0.82],
        [-1.97, -0.35, -0.82],
        [-1.97, 1.38, -0.82],
        [-1.97, 1.38, 0]
      ];

      const pathsForDots = [leftBusPts];
      if (this.twoCoils) {
        // Nối tiếp từ đầu ra cuộn 4 vòng -> đầu vào cuộn 2 vòng (vòng phía sau tránh đường nam châm)
        const bridgePts = [
          [-0.47, -0.35, 0],
          [-0.47, -0.35, -0.82],
          [-1.23, -0.35, -0.82],
          [-1.23, 1.25, -0.82],
          [-1.23, 1.25, 0]
        ];
        // Đầu ra cuộn 2 vòng -> cọc Xanh I(-) bóng đèn
        const rightOutPts = [
          [-0.67, 1.25, 0],
          [-0.67, 1.38, 0],
          [-1.13, 1.38, 0]
        ];
        pathsForDots.push(bridgePts, rightOutPts);
      } else {
        // Khi chỉ bật 1 cuộn (4 vòng): đầu ra cuộn 4 vòng nối thẳng lên cọc Xanh I(-) bóng đèn
        const singleOutPts = [
          [-0.47, -0.35, 0],
          [-0.47, -0.35, -0.82],
          [-0.47, 1.38, -0.82],
          [-0.47, 1.38, 0],
          [-1.13, 1.38, 0]
        ];
        pathsForDots.push(singleOutPts);
      }

      // Hai dây đo song song nối 2 cực I(+)/I(-) bóng đèn sang 2 cọc Mili-Vôn kế
      const meterPosPts = [
        [-1.97, 1.38, 0],
        [-1.97, 1.15, 0.14],
        [-0.10, 1.15, 0.14],
        [-0.10, 1.22, 0]
      ];
      const meterNegPts = [
        [-1.13, 1.38, 0],
        [-1.13, 1.02, 0.22],
        [0.80, 1.02, 0.22],
        [0.80, 1.22, 0]
      ];

      [...pathsForDots, meterPosPts, meterNegPts].forEach((pts) => {
        for (let i = 0; i < pts.length - 1; i++) {
          this._addSeg(rig.wireGroup, pts[i], pts[i + 1], R, wireMat);
        }
      });

      // Hạt dòng điện đồng đều trên các dây nối chính
      const dotGeo = new THREE.SphereGeometry(0.050, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const DS = 0.30;
      pathsForDots.forEach((pts, pIdx) => {
        const path = this._buildPolyline(pts);
        const count = Math.max(3, Math.round(path.totalLen / DS));
        // Nhánh trái chảy xuống/lên ngược chiều với nhánh phải để tạo vòng kín
        const dirSign = pIdx === 0 ? -1 : 1;
        for (let i = 0; i < count; i++) {
          const d = new THREE.Mesh(dotGeo, dotMat);
          d.userData = { path, s: (i / count) * path.totalLen, dirSign };
          rig.wireGroup.add(d);
          rig.wireDots.push(d);
        }
      });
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
        [this.s0, this.s1].forEach((r) => {
          r.coil2.visible = chk;
          this.rebuildWiring(r);
        });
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
        this.rebuildWiring(r);
      });
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      return `<strong style="color:#fbbf24">ĐỊNH LUẬT FARADAY: |e_c| = N·|ΔΦ/Δt|</strong>
        <div>• Hai cuộn dây nối tiếp kín qua <b>Đèn LED I(+)/I(−)</b> &amp; mắc song song <b>Mili-Vôn kế</b></div>
        <div>• Kéo nam châm xuyên cuộn <b>4 vòng</b> → điện áp gấp đôi cuộn <b>2 vòng</b></div>`;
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
      if (rig.wireDots) {
        for (const d of rig.wireDots) {
          const p = d.userData.path;
          d.userData.s = (((d.userData.s + dt * this.smoothEmf * 1.4 * d.userData.dirSign) % p.totalLen) + p.totalLen) % p.totalLen;
          d.position.copy(this._samplePolyline(p, d.userData.s));
        }
      }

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
