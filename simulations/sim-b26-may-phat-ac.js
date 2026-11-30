/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 26: DÒNG ĐIỆN XOAY CHIỀU – THỦY ĐIỆN PELTON & KHUNG QUAY
 * Mã bài: B7ec10a73d785
 *   1. Trạm thủy điện mô hình VLXT (Bồn chứa cao áp, Máng dẫn mica nghiêng, Tua-bin gáo Pelton màu ngọc lam
 *      quay rô-to nam châm N-VLXT-S, Cuộn dây stato, Đèn LED phân cực xoay chiều I(+)/I(-), Mili-Vôn kế, La bàn đồng)
 *   2. Khung dây quay, Vành khuyên & Đồ thị hình sin e(t) = E₀cos(ωt), f = n·p
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB26MayPhatAC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB26MayPhatAC extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Màn 1: Trạm thủy điện Pelton VLXT
      this.waterFlow = 70; // 0..100 %
      this.s1Turns = 2;
      this.s1Indicator = 'bulb'; // 'bulb' | 'meter'
      this.s1ShowField = true;
      this.s1ShowCompass = true;
      this.wheelAngle = 0;

      // Màn 2: Khung dây quay SGK Lý 12
      this.rps = 1.0;
      this.polePairs = 1;
      this.rotorAngle = 0;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'hydro-gen', label: '🌊 Thủy điện Pelton & Máy phát AC', cameraPos: [0.85, 1.30, 8.6], cameraTarget: [0.65, -0.05, 0] },
        { id: 'ac-frame', label: '⚙️ Khung dây quay & Đồ thị hình sin', cameraPos: [1.8, 2.15, 6.8], cameraTarget: [0.7, 0, 0] }
      ];
    }

    buildScenes() {
      // ── MÀN 1: TRẠM THỦY ĐIỆN PELTON VLXT ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.42 }));

      this.s1Grid = this.createVLXTVectorFieldGrid({ cols: 13, rows: 9, layers: 1, spanX: 8.6, spanY: 4.5 });
      this.s1Grid.position.set(-0.35, 0.05, 0);
      g1.add(this.s1Grid);

      // Bồn chứa nước cao áp + Van điều tiết VLXT ở góc trên trái (né gọn bảng HUD)
      const tankGroup = new THREE.Group();
      tankGroup.position.set(-2.85, 1.30, 0);
      const tankShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.50, 0.50, 0.85, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, roughness: 0.15 })
      );
      const tankWater = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.65, 24),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.2 })
      );
      tankWater.position.y = -0.07;
      const tankCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, 0.08, 24),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
      );
      tankCap.position.y = 0.44;

      this.valveLever = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.08, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 })
      );
      this.valveLever.position.set(0.50, -0.25, 0.15);

      tankGroup.add(tankShell, tankWater, tankCap, this.valveLever);
      g1.add(tankGroup);

      // Máng dẫn nước mica trong suốt nghiêng từ bồn chứa xuống cánh Pelton
      const chute = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.10, 0.40),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.30, roughness: 0.15 })
      );
      chute.position.set(-2.22, 0.88, 0);
      chute.rotation.z = -0.52;
      const chuteEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15, 0.10, 0.40)),
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7 })
      );
      chuteEdge.position.copy(chute.position);
      chuteEdge.rotation.copy(chute.rotation);
      g1.add(chute, chuteEdge);

      // Dòng nước xanh lam chảy dọc máng nghiêng vào gáo tua-bin Pelton
      this.waterDrops = [];
      const dropGeo = new THREE.SphereGeometry(0.082, 10, 10);
      const dropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let i = 0; i < 16; i++) {
        const d = new THREE.Mesh(dropGeo, dropMat);
        d.userData.phase = i / 16;
        g1.add(d);
        this.waterDrops.push(d);
      }

      // Khung chân đế thép chữ A đỡ trục tua-bin xuống mặt bàn
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.35 });
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.22), steelMat);
      legL.position.set(-2.65, -1.35, -0.22);
      legL.rotation.z = -0.18;
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.22), steelMat);
      legR.position.set(-1.75, -1.35, -0.22);
      legR.rotation.z = 0.18;
      g1.add(legL, legR);

      // Bánh xe Tua-bin gáo Pelton màu ngọc lam (Teal #0d9488) + Rô-to nam châm N-VLXT-S
      this.turbineGroup = new THREE.Group();
      this.turbineGroup.position.set(-2.2, -0.3, 0);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.34, 20),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.6, roughness: 0.28 })
      );
      hub.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.16, 0.06, 12, 36),
        new THREE.MeshStandardMaterial({ color: 0x14b8a6, metalness: 0.55, roughness: 0.3 })
      );
      this.turbineGroup.add(hub, rim);

      const cupMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, metalness: 0.45, roughness: 0.32 });
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const cup = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.32), cupMat);
        cup.position.set(Math.cos(ang) * 1.24, Math.sin(ang) * 1.24, 0);
        cup.rotation.z = ang + 0.28;
        this.turbineGroup.add(cup);
      }
      this.s1RotorMagnet = this.createVLXTBarMagnet(1.95, 0.48, 0.44);
      this.turbineGroup.add(this.s1RotorMagnet);
      g1.add(this.turbineGroup);

      // Cuộn dây stato trên bệ cách điện
      const coilBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.26, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
      );
      coilBase.position.set(0.25, -1.25, 0);
      g1.add(coilBase);

      this.s1CoilRig = new THREE.Group();
      this.s1CoilRig.position.set(0.25, -0.3, 0);
      g1.add(this.s1CoilRig);
      this.rebuildS1Coil();

      this.s1Bulb = this.createVLXTLedLampStand3D();
      this.s1Bulb.position.set(0.25, 1.55, 0);
      this.s1Meter = this.createVLXTBenchMeter3D('Điện áp AC (mV)');
      this.s1Meter.position.set(0.25, 1.55, 0);
      this.s1Meter.visible = false;
      g1.add(this.s1Bulb, this.s1Meter);

      // La bàn đồng thau kéo thả kiểm tra từ trường quay
      this.s1Compass = this.createVLXTTableCompass3D(0.48);
      this.s1Compass.position.set(-0.9, -1.72, 0.25);
      g1.add(this.s1Compass);
      this.registerDraggable(this.s1Compass, {
        bounds: { minX: -3.8, maxX: 2.0, minY: -2.0, maxY: 2.0, minZ: 0.25, maxZ: 0.25 }
      });

      // ── MÀN 2: KHUNG DÂY QUAY, VÀNH KHUYÊN & ĐỒ THỊ SIN ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.35 }));

      const nPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.7), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }));
      nPole.position.x = -2.0;
      const sPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.7), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }));
      sPole.position.x = 2.0;
      g2.add(nPole, sPole);

      const lN = this.createLabelSprite('N', '#fecaca', 'rgba(127,29,29,0.9)'); lN.position.set(-2.0, 1.25, 0); lN.scale.set(0.5, 0.28, 1);
      const lS = this.createLabelSprite('S', '#bfdbfe', 'rgba(30,58,138,0.9)'); lS.position.set(2.0, 1.25, 0); lS.scale.set(0.5, 0.28, 1);
      g2.add(lN, lS);

      for (let y = -0.5; y <= 0.5; y += 0.5) {
        g2.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.65, y, 0), 3.3, 0x38bdf8, y === 0.5 ? 'B' : null, 0.016));
      }

      this.s2Rotor = new THREE.Group();
      const wireMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.74, roughness: 0.24 });
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.08), wireMat); s1.position.z = 0.72;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.08), wireMat); s2.position.z = -0.72;
      const tB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.45), wireMat); tB.position.y = 0.72;
      const bB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.45), wireMat); bB.position.y = -0.72;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
      shaft.position.y = -1.05;
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 24), wireMat); ring1.rotation.x = Math.PI / 2; ring1.position.y = -1.5;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 24), wireMat); ring2.rotation.x = Math.PI / 2; ring2.position.y = -1.8;
      this.s2Rotor.add(s1, s2, tB, bB, shaft, ring1, ring2);
      g2.add(this.s2Rotor);

      this.s2Bulb = this.createVLXTLedLampStand3D();
      this.s2Bulb.position.set(1.45, -1.65, 0);
      g2.add(this.s2Bulb);
    }

    rebuildS1Coil() {
      if (!this.s1CoilRig) return;
      while (this.s1CoilRig.children.length) this.s1CoilRig.remove(this.s1CoilRig.children[0]);
      this.s1Coil = this.createCopperCoil3D({ radius: 0.68, turns: this.s1Turns, pitch: 0.25, wireRadius: 0.05 });
      this.s1CoilRig.add(this.s1Coil);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Trạm thủy điện Pelton');
        c1.appendChild(this.makeVLXTStepperSlider('Lưu lượng nước', 0, 100, 10, this.waterFlow, '%', (v) => {
          this.waterFlow = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Số vòng cuộn stato', 1, 3, 1, this.s1Turns, ' vòng', (v) => {
          this.s1Turns = v;
          this.rebuildS1Coil();
        }));
        c1.appendChild(this.makeVLXTActionBtn(
          this.s1Indicator === 'bulb' ? '💡 Đèn LED AC (Đổi Vôn kế)' : '📟 Vôn kế AC (Đổi Đèn LED)',
          () => {
            this.s1Indicator = this.s1Indicator === 'bulb' ? 'meter' : 'bulb';
            this.s1Bulb.visible = (this.s1Indicator === 'bulb');
            this.s1Meter.visible = (this.s1Indicator === 'meter');
            this.refreshControls();
          }
        ));
        dock.appendChild(c1);

        const c2 = this.makeVLXTCard('Quan sát');
        c2.appendChild(this.makeVLXTCheckbox('Lưới vectơ từ trường quay', this.s1ShowField, (chk) => { this.s1ShowField = chk; }));
        c2.appendChild(this.makeVLXTCheckbox('La bàn đồng thau', this.s1ShowCompass, (chk) => { this.s1Compass.visible = chk; this.s1ShowCompass = chk; }));
        dock.appendChild(c2);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Máy phát 1 pha (f = n·p)');
        c1.appendChild(this.makeVLXTStepperSlider('Tốc độ quay n', 0.5, 3.0, 0.5, this.rps, ' v/s', (v) => {
          this.rps = v; this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Số cặp cực p', 1, 4, 1, this.polePairs, '', (v) => {
          this.polePairs = v; this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Quay tiếp' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawSinePlot();
      }
    }

    drawSinePlot() {
      if (this.currentSceneIdx !== 1) { this.hidePlot(); return; }
      this.showPlot((ctx, w, h) => {
        const freq = this.rps * this.polePairs;
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'e(V)', `f = ${freq.toFixed(1)} Hz`);
        const midY = padT + plotH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        const amp = Math.min(0.42, 0.14 * freq) * plotH;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const x = padL + (i / 72) * plotW;
          const ph = this.rotorAngle * this.polePairs + (i / 72) * Math.PI * 2 * this.polePairs;
          const y = midY - Math.sin(ph) * amp;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    onResetAll() {
      if (this.currentSceneIdx === 0) {
        this.waterFlow = 70; this.s1Turns = 2; this.s1Indicator = 'bulb';
        this.s1ShowField = true; this.s1ShowCompass = true;
        this.s1Bulb.visible = true; this.s1Meter.visible = false;
        this.s1Compass.position.set(-0.9, -1.72, 0.25);
        this.rebuildS1Coil();
      } else {
        this.rps = 1.0; this.polePairs = 1; this.isPaused = false;
      }
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const rpm = Math.round(this.waterFlow);
        return `<strong style="color:#38bdf8">MÁY PHÁT ĐIỆN PELTON (VLXT 3D LAB)</strong>
          <div>• Tốc độ tua-bin Pelton: <b style="color:#fbbf24">${rpm} RPM</b></div>
          <div>• Đèn LED <b>Đỏ I(+) &amp; Xanh I(−)</b> nhấp nháy luân phiên → <b>Dòng xoay chiều AC</b></div>`;
      }
      const freq = this.rps * this.polePairs;
      return `<strong style="color:#fbbf24">MÁY PHÁT ĐIỆN XOAY CHIỀU (f = n·p)</strong>
        <div>• n = <b>${this.rps.toFixed(1)} vòng/s</b> | p = <b>${this.polePairs}</b> → f = <b style="color:#34d399">${freq.toFixed(1)} Hz</b></div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        const omega = (this.waterFlow / 100) * 5.2;
        this.wheelAngle -= dt * omega;
        this.turbineGroup.rotation.z = this.wheelAngle;
        this.valveLever.rotation.z = (this.waterFlow / 100) * 0.65;

        // Tia nước chảy dọc máng mica nghiêng từ (-2.9, 1.55) xuống mép bánh xe Pelton (-1.9, 0.8) rồi bắn xuống
        this.waterDrops.forEach(d => {
          d.visible = this.waterFlow > 3;
          if (!d.visible) return;
          d.userData.phase = (d.userData.phase + dt * (0.65 + (this.waterFlow / 100) * 1.45)) % 1;
          const u = d.userData.phase;
          if (u < 0.55) {
            const k = u / 0.55;
            d.position.set(-2.65 + k * 0.90, 1.12 - k * 0.50, 0);
          } else {
            const k = (u - 0.55) / 0.45;
            d.position.set(-1.75 + k * 0.12, 0.62 - k * 2.00, 0);
          }
        });

        const mDir = new THREE.Vector3(Math.cos(this.wheelAngle), Math.sin(this.wheelAngle), 0);
        const evalSpin = (pt) => this.evalDipoleField(pt, this.turbineGroup.position, mDir, 0.95, 0.25, 0.24, 1.0);
        this.s1Grid.updateField(evalSpin, this.s1ShowField ? 0.85 : 0, false);
        if (this.s1ShowCompass) this.s1Compass.updateNeedle(evalSpin(this.s1Compass.position));

        const emfNorm = (this.waterFlow / 100) * Math.sin(this.wheelAngle) * (this.s1Turns / 2.2);
        this.s1Bulb.setCurrentSigned(emfNorm);
        this.s1Meter.setVoltage(emfNorm);
        this.s1Coil.stepElectrons(dt, emfNorm * 0.55);
      } else {
        this.rotorAngle += dt * this.rps * Math.PI * 2 * 0.65;
        this.s2Rotor.rotation.y = this.rotorAngle;
        this.s2Bulb.setCurrentSigned(Math.sin(this.rotorAngle * this.polePairs));
        this.drawSinePlot();
      }
    }
  }

  return SimB26MayPhatAC;
});
