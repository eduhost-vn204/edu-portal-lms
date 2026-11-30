/**
 * MÔ HÌNH PHET-3D BÀI 26: DÒNG ĐIỆN XOAY CHIỀU – MÁY PHÁT ĐIỆN TUA-BIN NƯỚC & KHUNG QUAY
 * Mã bài: B7ec10a73d785
 * Chuẩn tương tác PhET Colorado `generator` trên không gian 3D:
 *   1. Máy phát điện Tua-bin nước (Vòi nước van gạt, Dòng nước quay bánh xe nam châm 0..100 RPM, Lưới kim B, Cuộn dây, Bóng đèn / Vôn kế, La bàn)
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
      // Màn 1: Tua-bin nước PhET
      this.waterFlow = 65; // 0..100 %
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
        { id: 'hydro-gen', label: '🚰 Máy phát điện Tua-bin Nước', cameraPos: [0.85, 0.35, 8.6], cameraTarget: [0.85, 0.05, 0] },
        { id: 'ac-frame', label: '⚙️ Khung dây quay & Đồ thị hình sin', cameraPos: [1.8, 2.0, 6.8], cameraTarget: [0.7, 0, 0] }
      ];
    }

    buildScenes() {
      // ── MÀN 1: MÁY PHÁT ĐIỆN TUA-BIN NƯỚC PHET-3D ──
      const g1 = this.sceneGroups[0];
      this.s1Grid = this.createBFieldNeedleGrid({ cols: 13, rows: 9, layers: 1, spanX: 8.6, spanY: 5.0 });
      this.s1Grid.position.x = -0.35;
      g1.add(this.s1Grid);

      // Vòi nước kim loại trên cao bên trái
      const faucet = new THREE.Group();
      faucet.position.set(-2.55, 2.15, 0);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 }));
      pipe.rotation.z = Math.PI / 2;
      pipe.position.x = -0.55;
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.45, 16), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75 }));
      spout.position.set(0.1, -0.18, 0);
      this.valveLever = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      this.valveLever.position.set(-0.2, 0.22, 0);
      faucet.add(pipe, spout, this.valveLever);
      g1.add(faucet);

      // Dòng hạt nước xanh biếc rơi xuống cánh tuabin
      this.waterDrops = [];
      const dropGeo = new THREE.SphereGeometry(0.085, 10, 10);
      const dropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let i = 0; i < 16; i++) {
        const d = new THREE.Mesh(dropGeo, dropMat);
        d.userData.phase = i / 16;
        g1.add(d);
        this.waterDrops.push(d);
      }

      // Bánh xe nước 8 cánh gỗ + Nam châm N-S gắn ở trục quay
      this.turbineGroup = new THREE.Group();
      this.turbineGroup.position.set(-2.2, -0.3, 0);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.06, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
      );
      this.turbineGroup.add(rim);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const paddle = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.44, 0.34),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
        );
        paddle.position.set(Math.cos(ang) * 1.18, Math.sin(ang) * 1.18, 0);
        paddle.rotation.z = ang;
        this.turbineGroup.add(paddle);
      }
      this.s1RotorMagnet = this.createPhetBarMagnet(1.95, 0.48, 0.44);
      this.turbineGroup.add(this.s1RotorMagnet);
      g1.add(this.turbineGroup);

      // Cuộn dây thu điện bên phải bánh xe
      this.s1CoilRig = new THREE.Group();
      this.s1CoilRig.position.set(0.25, -0.3, 0);
      g1.add(this.s1CoilRig);
      this.rebuildS1Coil();

      this.s1Bulb = this.createIncandescentBulb3D();
      this.s1Bulb.position.set(0.25, 1.55, 0);
      this.s1Meter = this.createAnalogVoltmeter3D('Điện áp AC');
      this.s1Meter.position.set(0.25, 1.55, 0);
      this.s1Meter.visible = false;
      g1.add(this.s1Bulb, this.s1Meter);

      // La bàn kéo thả kiểm tra từ trường quay
      this.s1Compass = this.createPhetCompass3D(0.48);
      this.s1Compass.position.set(-0.9, -1.75, 0.25);
      g1.add(this.s1Compass);
      this.registerDraggable(this.s1Compass, {
        bounds: { minX: -3.8, maxX: 2.0, minY: -2.2, maxY: 2.0, minZ: 0.25, maxZ: 0.25 }
      });

      // ── MÀN 2: KHUNG DÂY QUAY, VÀNH KHUYÊN & ĐỒ THỊ SIN ──
      const g2 = this.sceneGroups[1];
      const nPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.7), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
      nPole.position.x = -2.0;
      const sPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.7), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }));
      sPole.position.x = 2.0;
      g2.add(nPole, sPole);

      const lN = this.createLabelSprite('N', '#fecaca', 'rgba(127,29,29,0.9)'); lN.position.set(-2.0, 1.25, 0); lN.scale.set(0.5, 0.28, 1);
      const lS = this.createLabelSprite('S', '#bfdbfe', 'rgba(30,58,138,0.9)'); lS.position.set(2.0, 1.25, 0); lS.scale.set(0.5, 0.28, 1);
      g2.add(lN, lS);

      for (let y = -0.5; y <= 0.5; y += 0.5) {
        g2.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.65, y, 0), 3.3, 0x38bdf8, y === 0.5 ? 'B' : null, 0.016));
      }

      this.s2Rotor = new THREE.Group();
      const wireMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.25 });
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

      this.s2Bulb = this.createIncandescentBulb3D();
      this.s2Bulb.position.set(1.4, -1.65, 0);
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
        const c1 = this.makePhetCard('Vòi nước & Tua-bin');
        c1.appendChild(this.makePhetStepperSlider('Lưu lượng nước', 0, 100, 10, this.waterFlow, '%', (v) => {
          this.waterFlow = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makePhetStepperSlider('Số vòng cuộn thu', 1, 3, 1, this.s1Turns, ' vòng', (v) => {
          this.s1Turns = v;
          this.rebuildS1Coil();
        }));
        c1.appendChild(this.makePhetActionBtn(
          this.s1Indicator === 'bulb' ? '💡 Đang dùng: Bóng đèn (Đổi Vôn kế)' : '📟 Đang dùng: Vôn kế AC (Đổi Đèn)',
          () => {
            this.s1Indicator = this.s1Indicator === 'bulb' ? 'meter' : 'bulb';
            this.s1Bulb.visible = (this.s1Indicator === 'bulb');
            this.s1Meter.visible = (this.s1Indicator === 'meter');
            this.refreshControls();
          }
        ));
        dock.appendChild(c1);

        const c2 = this.makePhetCard('Quan sát');
        c2.appendChild(this.makePhetCheckbox('Từ trường quay (B)', this.s1ShowField, (chk) => { this.s1ShowField = chk; }));
        c2.appendChild(this.makePhetCheckbox('La bàn kiểm tra', this.s1ShowCompass, (chk) => { this.s1Compass.visible = chk; this.s1ShowCompass = chk; }));
        dock.appendChild(c2);
        this.hidePlot();
      } else {
        const c1 = this.makePhetCard('Máy phát 1 pha (f = n·p)');
        c1.appendChild(this.makePhetStepperSlider('Tốc độ quay n', 0.5, 3.0, 0.5, this.rps, ' v/s', (v) => {
          this.rps = v; this.updateLegend();
        }));
        c1.appendChild(this.makePhetStepperSlider('Số cặp cực p', 1, 4, 1, this.polePairs, '', (v) => {
          this.polePairs = v; this.updateLegend();
        }));
        c1.appendChild(this.makePhetActionBtn(this.isPaused ? '▶ Quay tiếp' : '⏸ Tạm dừng', () => this.togglePause()));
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
        this.waterFlow = 65; this.s1Turns = 2; this.s1Indicator = 'bulb';
        this.s1ShowField = true; this.s1ShowCompass = true;
        this.s1Bulb.visible = true; this.s1Meter.visible = false;
        this.s1Compass.position.set(-0.9, -1.75, 0.25);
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
        return `<strong style="color:#38bdf8">MÁY PHÁT ĐIỆN TUA-BIN NƯỚC (PHET-3D)</strong>
          <div>• Tốc độ quay bánh xe: <b style="color:#fbbf24">${rpm} RPM</b></div>
          <div>• Nam châm quay làm từ thông qua cuộn dây đảo chiều liên tục → <b>Dòng xoay chiều AC</b></div>`;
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
        this.valveLever.rotation.z = (this.waterFlow / 100) * 0.6;

        // Hạt nước chảy từ vòi xuống bánh xe
        this.waterDrops.forEach(d => {
          d.visible = this.waterFlow > 3;
          if (!d.visible) return;
          d.userData.phase = (d.userData.phase + dt * (0.6 + (this.waterFlow / 100) * 1.4)) % 1;
          const y = 1.8 - d.userData.phase * 2.7;
          d.position.set(-2.45 + Math.sin(d.userData.phase * 4) * 0.04, y, 0);
        });

        const mDir = new THREE.Vector3(Math.cos(this.wheelAngle), Math.sin(this.wheelAngle), 0);
        const evalSpin = (pt) => this.evalDipoleField(pt, this.turbineGroup.position, mDir, 0.95, 0.25, 0.24, 1.0);
        this.s1Grid.updateField(evalSpin, this.s1ShowField ? 0.85 : 0, false);
        if (this.s1ShowCompass) this.s1Compass.updateNeedle(evalSpin(this.s1Compass.position));

        // Suất điện động cảm ứng tỷ lệ tốc độ quay * sin(angle) * số vòng
        const emfNorm = (this.waterFlow / 100) * Math.sin(this.wheelAngle) * (this.s1Turns / 2.2);
        this.s1Bulb.setBrightness(Math.abs(emfNorm));
        this.s1Meter.setVoltage(emfNorm);
        this.s1Coil.stepElectrons(dt, emfNorm * 0.55);
      } else {
        this.rotorAngle += dt * this.rps * Math.PI * 2 * 0.65;
        this.s2Rotor.rotation.y = this.rotorAngle;
        this.s2Bulb.setBrightness(Math.abs(Math.sin(this.rotorAngle * this.polePairs)));
        this.drawSinePlot();
      }
    }
  }

  return SimB26MayPhatAC;
});
