/**
 * MÔ HÌNH 3D BÀI 22: CẢM ỨNG TỪ - LỰC TỪ & QUY TẮC BÀN TAY TRÁI
 * Mã bài: Bc71adbcb4dce
 * 3 Cảnh:
 *   1. Quy tắc bàn tay trái 3D (B, I, F) + Đảo chiều I / Đảo cực B
 *   2. Thí nghiệm cân dòng điện: F = B.I.L.sin(α)
 *   3. Lực Lorentz tác dụng lên hạt mang điện (q > 0 vs q < 0)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB22LucTu = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB22LucTu extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.iDir = 1;  // +1 (+Z) | -1 (-Z)
      this.bDir = -1; // -1 (-Y: N trên S dưới) | +1 (+Y: S trên N dưới)
      this.currentA = 2.0; // A
      this.fieldB = 0.4;   // T
      this.angleDeg = 90;  // deg
      this.chargeSign = 1; // +1 | -1
      this.leftHand = null;
      this.arrowB = null; this.arrowI = null; this.arrowF = null;
      this.topPole = null; this.botPole = null;
      this.s2WireGroup = null; this.s2ForceArrow = null;
      this.lorentzParticle = null; this.lorentzTrail = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'left-hand', label: '1. Quy tắc bàn tay trái', cameraPos: [3.2, 2.2, 5.2], cameraTarget: [0, 0.1, 0] },
        { id: 'ampere-law', label: '2. Công thức F = BILsinα', cameraPos: [2.4, 2.2, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'lorentz', label: '3. Lực Lorentz xoắn ốc', cameraPos: [2.8, 2.5, 5.8], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // ── Scene 1: Quy tắc bàn tay trái 3D chuẩn giải phẫu & vật lý ──
      const g1 = this.sceneGroups[0];

      // 2 cực nam châm trên/dưới tạo từ trường đều B thẳng đứng
      this.topPole = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.45, 2.2),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
      );
      this.topPole.position.y = 2.05;
      this.botPole = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.45, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 })
      );
      this.botPole.position.y = -2.05;
      g1.add(this.topPole, this.botPole);

      this.lblTopPole = this.createLabelSprite('Cực Bắc (N)', '#fecaca', 'rgba(127,29,29,0.9)');
      this.lblTopPole.position.set(-1.6, 2.05, 0);
      this.lblBotPole = this.createLabelSprite('Cực Nam (S)', '#bfdbfe', 'rgba(30,58,138,0.9)');
      this.lblBotPole.position.set(-1.6, -2.05, 0);
      g1.add(this.lblTopPole, this.lblBotPole);

      // Đoạn dây dẫn nằm ngang dọc trục Z
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 3.2, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 })
      );
      wire.rotation.x = Math.PI / 2;
      g1.add(wire);

      // Bàn tay trái 3D đặt sát đoạn dây dẫn
      this.leftHand = this.create3DHand('left-flat');
      this.leftHand.position.set(0, -0.05, 0);
      g1.add(this.leftHand);

      // 3 Vectơ B, I, F
      this.arrowB = this.createArrow3D(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 1.55, -0.3), 2.8, 0x38bdf8, 'B (Vào lòng bàn tay)', 0.035);
      this.arrowI = this.createArrow3D(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.16, 0.4), 1.45, 0xfbbf24, 'I (4 ngón)', 0.04);
      this.arrowF = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.45, 0, -0.05), 1.65, 0x10b981, 'F (Ngón cái)', 0.045);
      g1.add(this.arrowB, this.arrowI, this.arrowF);

      // ── Scene 2: Cân dòng điện F = B I L sin(alpha) ──
      const g2 = this.sceneGroups[1];
      for (let x = -1.2; x <= 1.2; x += 0.6) {
        g2.add(this.createArrow3D(new THREE.Vector3(0, -1, 0), new THREE.Vector3(x, 1.4, 0), 2.6, 0x38bdf8, x === -1.2 ? 'B' : null, 0.025));
      }
      this.s2WireGroup = new THREE.Group();
      const s2Wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.8, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6 })
      );
      s2Wire.rotation.x = Math.PI / 2;
      this.s2IArrow = this.createArrow3D(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.15, 0.2), 1.2, 0xfbbf24, 'I', 0.035);
      this.s2WireGroup.add(s2Wire, this.s2IArrow);
      g2.add(this.s2WireGroup);

      this.s2ForceArrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), 1.8, 0x10b981, 'F_từ', 0.045);
      g2.add(this.s2ForceArrow);

      // ── Scene 3: Lực Lorentz lên hạt mang điện ──
      const g3 = this.sceneGroups[2];
      for (let x = -1.5; x <= 1.5; x += 1.0) {
        g3.add(this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, -1.6, 0), 3.2, 0x38bdf8, x === 1.5 ? 'B' : null, 0.024));
      }
      this.lorentzParticle = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xf87171, roughness: 0.25 })
      );
      g3.add(this.lorentzParticle);

      const trailPts = [];
      for (let i = 0; i <= 140; i++) {
        const t = i * 0.12;
        trailPts.push(new THREE.Vector3(Math.cos(t) * 1.1, -1.4 + t * 0.16, Math.sin(t) * 1.1));
      }
      this.lorentzTrail = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(trailPts),
        new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 })
      );
      g3.add(this.lorentzTrail);

      this.syncLeftHand();
    }

    syncLeftHand() {
      // Lực từ F = I(L x B) với L = (0,0,iDir), B = (0,bDir,0) => F = (-iDir * bDir, 0, 0)
      const fDir = -this.iDir * this.bDir;
      if (this.bDir < 0) {
        this.topPole.material.color.setHex(0xef4444);
        this.botPole.material.color.setHex(0x2563eb);
        this.arrowB.position.set(0, 1.55, -0.3);
        this.arrowB._setVector(new THREE.Vector3(0, -1, 0), 2.8);
      } else {
        this.topPole.material.color.setHex(0x2563eb);
        this.botPole.material.color.setHex(0xef4444);
        this.arrowB.position.set(0, -1.55, -0.3);
        this.arrowB._setVector(new THREE.Vector3(0, 1, 0), 2.8);
      }
      this.lblTopPole.visible = (this.bDir < 0);
      this.lblBotPole.visible = (this.bDir < 0);

      // Xoay bàn tay trái khớp B và I
      this.leftHand.rotation.set(0, 0, 0);
      if (this.bDir < 0 && this.iDir > 0) this.leftHand.rotation.set(0, 0, 0);
      else if (this.bDir < 0 && this.iDir < 0) this.leftHand.rotation.set(0, Math.PI, 0);
      else if (this.bDir > 0 && this.iDir > 0) this.leftHand.rotation.set(0, 0, Math.PI);
      else this.leftHand.rotation.set(Math.PI, 0, 0);

      this.arrowI.position.set(0, 0.16, this.iDir * 0.4);
      this.arrowI._setVector(new THREE.Vector3(0, 0, this.iDir), 1.45);

      this.arrowF.position.set(fDir * 0.45, 0, -0.05);
      this.arrowF._setVector(new THREE.Vector3(fDir, 0, 0), 1.65);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton(`🔁 Đảo chiều I (${this.iDir > 0 ? 'Ra ngoài' : 'Vào trong'})`, () => {
          this.iDir *= -1;
          this.syncLeftHand();
          this.refreshControls();
          this.updateLegend();
        }, true));
        r.appendChild(this.makeButton(`🧲 Đảo cực B (${this.bDir < 0 ? 'N trên' : 'S trên'})`, () => {
          this.bDir *= -1;
          this.syncLeftHand();
          this.refreshControls();
          this.updateLegend();
        }, false, '#059669'));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeSlider('Dòng điện I', 0.5, 5.0, 0.5, this.currentA, 'A', (v) => {
          this.currentA = v; this.updateScene2(); this.updateLegend();
        }));
        r.appendChild(this.makeSlider('Từ trường B', 0.1, 1.0, 0.1, this.fieldB, 'T', (v) => {
          this.fieldB = v; this.updateScene2(); this.updateLegend();
        }));
        r.appendChild(this.makeSlider('Góc α', 0, 90, 15, this.angleDeg, '°', (v) => {
          this.angleDeg = v; this.updateScene2(); this.updateLegend();
        }));
        this.updateScene2();
      } else {
        r.appendChild(this.makeButton('➕ Hạt q > 0 (Proton)', () => { this.chargeSign = 1; this.refreshControls(); this.updateLegend(); }, this.chargeSign === 1, '#dc2626'));
        r.appendChild(this.makeButton('➖ Hạt q < 0 (Electron)', () => { this.chargeSign = -1; this.refreshControls(); this.updateLegend(); }, this.chargeSign === -1, '#2563eb'));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    updateScene2() {
      const rad = ((90 - this.angleDeg) * Math.PI) / 180;
      this.s2WireGroup.rotation.x = rad;
      const force = this.fieldB * this.currentA * 0.5 * Math.sin((this.angleDeg * Math.PI) / 180);
      this.s2ForceArrow.visible = force > 0.02;
      if (force > 0.02) {
        this.s2ForceArrow._setVector(new THREE.Vector3(1, 0, 0), Math.max(0.5, force * 2.4));
      }
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const fTxt = (-this.iDir * this.bDir) > 0 ? 'Sang PHẢI (+x)' : 'Sang TRÁI (-x)';
        return `<strong style="color:#10b981">QUY TẮC BÀN TAY TRÁI</strong>
          <div>• Đặt bàn tay trái sao cho <b>B hướng vào lòng bàn tay</b></div>
          <div>• Chiều từ cổ tay đến 4 ngón chỉ chiều dòng điện <b>I</b></div>
          <div>• Ngón cái choãi 90° chỉ chiều lực từ <b>F (${fTxt})</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const L = 0.5;
        const F = this.fieldB * this.currentA * L * Math.sin((this.angleDeg * Math.PI) / 180);
        return `<strong style="color:#38bdf8">ĐỘ LỚN LỰC TỪ: F = B·I·L·sinα</strong>
          <div>• B = <b>${this.fieldB.toFixed(1)} T</b> | I = <b>${this.currentA.toFixed(1)} A</b> | L = 0.5 m | α = <b>${this.angleDeg}°</b></div>
          <div>• Lực từ F = <b style="color:#fbbf24">${F.toFixed(3)} N</b></div>`;
      }
      return `<strong style="color:#fbbf24">LỰC LORENTZ: f = |q|·v·B·sinα</strong>
        <div>• Hạt <b>${this.chargeSign > 0 ? 'q > 0 (đỏ)' : 'q < 0 (xanh)'}</b> bay xiên góc với B</div>
        <div>• Quỹ đạo xoắn ốc; đổi dấu q → <b>đảo chiều xoắn</b></div>`;
    }

    update() {
      if (this.currentSceneIdx === 2 && this.lorentzParticle) {
        const t = (this.time * 2.2) % 16.5;
        const dir = this.chargeSign;
        this.lorentzParticle.position.set(Math.cos(t * dir) * 1.1, -1.4 + t * 0.16, Math.sin(t * dir) * 1.1);
        this.lorentzParticle.material.color.setHex(dir > 0 ? 0xf87171 : 0x38bdf8);
      }
    }
  }

  return SimB22LucTu;
});
