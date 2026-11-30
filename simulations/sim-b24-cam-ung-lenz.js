/**
 * MÔ HÌNH PHET-3D BÀI 24: CẢM ỨNG ĐIỆN TỪ – ĐỊNH LUẬT LENZ & QUY TẮC BÀN TAY PHẢI
 * Mã bài: Be44c36de0605
 * Chuẩn tương tác PhET Colorado trên không gian 3D:
 *   1. Cuộn dây cảm ứng & Định luật Lenz (Kéo thả nam châm xuyên qua cuộn đồng, Bóng đèn / Điện kế G, Electron chạy theo dΦ/dt, Vectơ B0 & Bc)
 *   2. Thanh dẫn trượt cắt đường sức & Quy tắc bàn tay phải 3D (Kéo thanh dẫn trực tiếp sang trái/phải)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB24CamUngLenz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB24CamUngLenz extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Màn 1
      this.indicator = 'bulb'; // 'bulb' | 'meter'
      this.turns = 4;          // 2..6
      this.areaPct = 85;       // 50..100
      this.showLenzVectors = true;
      this.showFieldLines = true;
      this.flipped = false;
      this.autoOscillate = false;
      this.prevPhi = null;
      this.smoothEmf = 0;

      // Màn 2
      this.s2BDir = -1; // -1 (-Y) | +1 (+Y)
      this.s2AutoSlide = true;
      this.s2ShowHand = true;
      this.s2PrevX = 0;
      this.s2SmoothEmf = 0;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'pickup-lenz', label: '💡 Cuộn dây cảm ứng & Định luật Lenz', cameraPos: [0.85, 0.45, 8.2], cameraTarget: [0.85, 0.15, 0] },
        { id: 'sliding-rod', label: '✋ Thanh dẫn trượt & Bàn tay phải', cameraPos: [1.1, 2.4, 6.8], cameraTarget: [0.6, 0.1, 0] }
      ];
    }

    buildScenes() {
      // ── MÀN 1: PICKUP COIL + ĐỊNH LUẬT LENZ ──
      const g1 = this.sceneGroups[0];

      this.s1CoilRig = new THREE.Group();
      this.s1CoilRig.position.set(-1.35, -0.25, 0);
      g1.add(this.s1CoilRig);
      this.rebuildS1Coil();

      // Bóng đèn & Điện kế gắn phía trên cuộn dây
      this.s1Bulb = this.createIncandescentBulb3D();
      this.s1Bulb.position.set(-1.35, 1.85, 0);
      this.s1Meter = this.createAnalogVoltmeter3D('Điện kế G');
      this.s1Meter.position.set(-1.35, 1.85, 0);
      this.s1Meter.visible = false;
      g1.add(this.s1Bulb, this.s1Meter);

      // Dây nối mạch từ cuộn dây lên đèn/điện kế
      const leadMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.3 });
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 10), leadMat);
      l1.position.set(-1.75, 1.05, 0);
      const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 10), leadMat);
      l2.position.set(-0.95, 1.05, 0);
      g1.add(l1, l2);

      // Thanh nam châm kéo thả tự do xuyên qua cuộn dây
      this.s1Magnet = this.createPhetBarMagnet(2.2, 0.58, 0.52);
      this.s1Magnet.position.set(1.35, -0.25, 0);

      // Vòng đường sức từ gắn cùng nam châm
      this.s1FieldLinesGroup = new THREE.Group();
      const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 });
      [-1, 1].forEach(side => {
        [0.65, 1.25].forEach(h => {
          const pts = [];
          for (let i = 0; i <= 32; i++) {
            const a = (i / 32) * Math.PI;
            pts.push(new THREE.Vector3(1.1 * Math.cos(a) * (1 + h * 0.25), side * (Math.sin(a) * h + 0.16), 0));
          }
          this.s1FieldLinesGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
        });
      });
      this.s1Magnet.add(this.s1FieldLinesGroup);
      g1.add(this.s1Magnet);

      this.registerDraggable(this.s1Magnet, {
        bounds: { minX: -3.8, maxX: 2.3, minY: -2.0, maxY: 1.8, minZ: 0, maxZ: 0 },
        onDragStart: () => { this.autoOscillate = false; }
      });

      // Mũi tên B0 (từ trường nam châm) và Bc (từ trường cảm ứng chống lại ΔΦ)
      this.s1B0Arrow = this.createArrow3D(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-1.35, -1.45, 0), 1.4, 0xfbbf24, 'B₀ (Nam châm)', 0.035);
      this.s1BcArrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.35, -2.05, 0), 1.4, 0x10b981, 'Bc (Cảm ứng)', 0.035);
      g1.add(this.s1B0Arrow, this.s1BcArrow);

      // ── MÀN 2: THANH DẪN TRƯỢT & BÀN TAY PHẢI 3D ──
      const g2 = this.sceneGroups[1];
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.68, roughness: 0.3 });
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.09, 0.09), railMat); r1.position.set(-0.2, 0, 1.25);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.09, 0.09), railMat); r2.position.set(-0.2, 0, -1.25);
      const rEnd = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 2.58), railMat); rEnd.position.set(-2.7, 0, 0);
      g2.add(r1, r2, rEnd);

      this.s2Meter = this.createAnalogVoltmeter3D('Điện kế G');
      this.s2Meter.position.set(-2.7, 0.95, 0);
      this.s2Bulb = this.createIncandescentBulb3D();
      this.s2Bulb.position.set(-2.7, -0.85, 0);
      g2.add(this.s2Meter, this.s2Bulb);

      this.s2BArrows = [];
      [-1.4, -0.2, 1.0].forEach(x => {
        const a = this.createArrow3D(new THREE.Vector3(0, -1, 0), new THREE.Vector3(x, 1.55, -0.45), 2.8, 0x38bdf8, x === -0.2 ? 'B' : null, 0.025);
        g2.add(a);
        this.s2BArrows.push(a);
      });

      this.s2Rod = new THREE.Group();
      this.s2Rod.position.set(0.3, 0, 0);
      const rodMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 2.8, 16),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.25 })
      );
      rodMesh.rotation.x = Math.PI / 2;
      this.s2Rod.add(rodMesh);

      this.s2Hand = this.create3DHand('right-flat');
      this.s2Hand.position.set(0, 0.05, 0);
      this.s2Rod.add(this.s2Hand);

      this.s2VArrow = this.createArrow3D(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-0.45, 0, -0.05), 1.35, 0x10b981, 'v (Ngón cái)', 0.038);
      this.s2IcArrow = this.createArrow3D(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.16, 0.4), 1.4, 0xfbbf24, 'Ic (4 ngón)', 0.038);
      this.s2Rod.add(this.s2VArrow, this.s2IcArrow);
      g2.add(this.s2Rod);

      this.registerDraggable(this.s2Rod, {
        bounds: { minX: -1.8, maxX: 2.0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        onDragStart: () => { this.s2AutoSlide = false; }
      });
      this.syncS2Hand(1);
    }

    rebuildS1Coil() {
      if (!this.s1CoilRig) return;
      while (this.s1CoilRig.children.length) this.s1CoilRig.remove(this.s1CoilRig.children[0]);
      const rad = 0.78 * (this.areaPct / 100);
      this.s1Coil = this.createCopperCoil3D({ radius: rad, turns: this.turns, pitch: 0.24, wireRadius: 0.052 });
      this.s1CoilRig.add(this.s1Coil);
    }

    evalS1Flux() {
      const mDir = new THREE.Vector3(this.flipped ? -1 : 1, 0, 0);
      const cPos = this.s1CoilRig.position;
      const rad = 0.78 * (this.areaPct / 100);
      const bCenter = this.evalDipoleField(cPos, this.s1Magnet.position, mDir, 1.1, 0.30, 0.26, 1.0);
      return bCenter.x * this.turns * (rad * rad);
    }

    syncS2Hand(vDir) {
      const bDir = this.s2BDir;
      const icDir = vDir * bDir;
      this.s2BArrows.forEach(a => {
        a.position.y = bDir < 0 ? 1.55 : -1.25;
        a._setVector(new THREE.Vector3(0, bDir, 0), 2.8);
      });
      this.s2Hand.visible = this.s2ShowHand;
      this.s2Hand.rotation.set(0, 0, 0);
      if (bDir < 0 && vDir < 0) this.s2Hand.rotation.set(0, 0, 0);
      else if (bDir < 0 && vDir > 0) this.s2Hand.rotation.set(0, Math.PI, 0);
      else if (bDir > 0 && vDir > 0) this.s2Hand.rotation.set(0, 0, Math.PI);
      else this.s2Hand.rotation.set(Math.PI, 0, 0);

      this.s2VArrow.position.set(vDir * 0.45, 0, -0.05);
      this.s2VArrow._setVector(new THREE.Vector3(vDir, 0, 0), 1.35);
      this.s2IcArrow.position.set(0, 0.16, icDir * 0.4);
      this.s2IcArrow._setVector(new THREE.Vector3(0, 0, icDir), 1.4);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makePhetCard('Chỉ báo & Cuộn dây');
        c1.appendChild(this.makePhetActionBtn(
          this.indicator === 'bulb' ? '💡 Đang dùng: Bóng đèn (Đổi Điện kế)' : '📟 Đang dùng: Điện kế (Đổi Đèn)',
          () => {
            this.indicator = this.indicator === 'bulb' ? 'meter' : 'bulb';
            this.s1Bulb.visible = (this.indicator === 'bulb');
            this.s1Meter.visible = (this.indicator === 'meter');
            this.refreshControls();
          }
        ));
        c1.appendChild(this.makePhetStepperSlider('Số vòng dây', 2, 6, 1, this.turns, ' vòng', (v) => {
          this.turns = v; this.rebuildS1Coil(); this.prevPhi = null;
        }));
        c1.appendChild(this.makePhetStepperSlider('Diện tích vòng', 50, 100, 10, this.areaPct, '%', (v) => {
          this.areaPct = v; this.rebuildS1Coil(); this.prevPhi = null;
        }));
        dock.appendChild(c1);

        const c2 = this.makePhetCard('Nam châm & Định luật Lenz');
        c2.appendChild(this.makePhetCheckbox('Hiện vectơ B₀ & Bc (Lenz)', this.showLenzVectors, (chk) => {
          this.showLenzVectors = chk;
        }));
        c2.appendChild(this.makePhetCheckbox('Đường sức từ', this.showFieldLines, (chk) => {
          this.showFieldLines = chk;
          this.s1FieldLinesGroup.visible = chk;
        }));
        c2.appendChild(this.makePhetActionBtn('🔁 Đảo cực nam châm (N ↔ S)', () => {
          this.flipped = !this.flipped;
          this.s1Magnet.setFlipped(this.flipped);
          this.prevPhi = null;
        }));
        c2.appendChild(this.makePhetActionBtn(
          this.autoOscillate ? '⏸ Dừng kéo tự động' : '▶ Tự động đẩy qua/lại',
          () => { this.autoOscillate = !this.autoOscillate; this.refreshControls(); },
          this.autoOscillate ? '#fde68a' : '#dbeafe'
        ));
        dock.appendChild(c2);
      } else {
        const c1 = this.makePhetCard('Thanh dẫn & Từ trường B');
        c1.appendChild(this.makePhetActionBtn(
          this.s2BDir < 0 ? '🧲 Từ trường B hướng XUỐNG (Đổi)' : '🧲 Từ trường B hướng LÊN (Đổi)',
          () => { this.s2BDir *= -1; this.syncS2Hand(1); this.refreshControls(); }
        ));
        c1.appendChild(this.makePhetCheckbox('Hiện bàn tay phải 3D', this.s2ShowHand, (chk) => {
          this.s2ShowHand = chk; this.s2Hand.visible = chk;
        }));
        c1.appendChild(this.makePhetActionBtn(
          this.s2AutoSlide ? '⏸ Dừng trượt (Kéo bằng tay)' : '▶ Tự động trượt qua lại',
          () => { this.s2AutoSlide = !this.s2AutoSlide; this.refreshControls(); }
        ));
        dock.appendChild(c1);
      }
      this.hidePlot();
    }

    onResetAll() {
      if (this.currentSceneIdx === 0) {
        this.indicator = 'bulb'; this.turns = 4; this.areaPct = 85;
        this.showLenzVectors = true; this.showFieldLines = true;
        this.flipped = false; this.autoOscillate = false; this.prevPhi = null;
        this.s1Magnet.position.set(1.35, -0.25, 0);
        this.s1Magnet.setFlipped(false);
        this.s1FieldLinesGroup.visible = true;
        this.s1Bulb.visible = true; this.s1Meter.visible = false;
        this.rebuildS1Coil();
      } else {
        this.s2BDir = -1; this.s2AutoSlide = true; this.s2ShowHand = true;
        this.s2Rod.position.set(0.3, 0, 0);
        this.syncS2Hand(1);
      }
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const active = Math.abs(this.smoothEmf) > 0.08;
        const status = active
          ? '<span style="color:#34d399;font-weight:700">Φ đang biến thiên → Sinh dòng cảm ứng!</span>'
          : '<span style="color:#94a3b8">Nam châm đứng yên → ΔΦ = 0 → Không có dòng</span>';
        return `<strong style="color:#10b981">ĐỊNH LUẬT LENZ (Kéo nam châm xuyên cuộn đồng)</strong>
          <div>• ${status}</div>
          <div>• Dòng cảm ứng i_c sinh ra B_c <b>chống lại sự biến thiên ΔΦ</b></div>`;
      }
      return `<strong style="color:#fbbf24">QUY TẮC BÀN TAY PHẢI (Thanh dẫn trượt)</strong>
        <div>• Kéo trực tiếp thanh đồng sang trái/phải hoặc chạy tự động</div>
        <div>• B hứng vào lòng bàn tay · Ngón cái chỉ v · 4 ngón chỉ I_c</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        if (this.autoOscillate && !this.isPaused) {
          this.s1Magnet.position.x = -0.15 + Math.sin(this.time * 2.2) * 2.15;
        }
        const phiNow = this.evalS1Flux();
        let rawEmf = 0;
        if (this.prevPhi !== null && dt > 0) {
          rawEmf = -(phiNow - this.prevPhi) / dt;
        }
        this.prevPhi = phiNow;
        this.smoothEmf += (rawEmf * 0.045 - this.smoothEmf) * 0.28;

        this.s1Bulb.setBrightness(Math.abs(this.smoothEmf));
        this.s1Meter.setVoltage(this.smoothEmf);
        this.s1Coil.stepElectrons(dt, this.smoothEmf * 0.45);

        const moving = Math.abs(this.smoothEmf) > 0.06;
        this.s1B0Arrow.visible = this.showLenzVectors;
        this.s1BcArrow.visible = this.showLenzVectors && moving;
        if (this.showLenzVectors) {
          const b0Dir = this.flipped ? -1 : 1;
          this.s1B0Arrow._setVector(new THREE.Vector3(b0Dir, 0, 0), 1.4);
          if (moving) {
            // Nếu dPhi cùng dấu với b0 (từ thông tăng) => Bc chống tăng (ngược b0)
            const phiAbsIncreasing = (rawEmf * b0Dir) < 0;
            const bcDir = phiAbsIncreasing ? -b0Dir : b0Dir;
            this.s1BcArrow._setVector(new THREE.Vector3(bcDir, 0, 0), 1.4);
          }
        }
        this.updateLegend();
      } else {
        if (this.s2AutoSlide && !this.isPaused) {
          this.s2Rod.position.x = Math.sin(this.time * 1.8) * 1.45;
        }
        const vx = dt > 0 ? (this.s2Rod.position.x - this.s2PrevX) / dt : 0;
        this.s2PrevX = this.s2Rod.position.x;
        this.s2SmoothEmf += (vx * 0.38 - this.s2SmoothEmf) * 0.25;

        this.s2Meter.setVoltage(this.s2SmoothEmf * this.s2BDir);
        this.s2Bulb.setBrightness(Math.abs(this.s2SmoothEmf));
        if (Math.abs(vx) > 0.05) {
          this.syncS2Hand(vx >= 0 ? 1 : -1);
        }
      }
    }
  }

  return SimB24CamUngLenz;
});
