/**
 * MÔ HÌNH 3D BÀI 24: HIỆN TƯỢNG CẢM ỨNG ĐIỆN TỪ – ĐỊNH LUẬT LENZ & QUY TẮC BÀN TAY PHẢI
 * Mã bài: Be44c36de0605
 * 3 Cảnh:
 *   1. Nam châm đưa vào/ra ống dây + Điện kế + Từ trường cảm ứng Bc
 *   2. Quy tắc bàn tay phải 3D (Thanh dẫn trượt vận tốc v trong từ trường B -> chiều Ic)
 *   3. 4 Kịch bản kinh điển Định luật Lenz (N lại gần/ra xa, S lại gần/ra xa)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB24CamUngLenz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB24CamUngLenz extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.magnetAction = 'pushN'; // 'pushN' | 'pullN' | 'pushS' | 'pullS' | 'stop'
      this.magnetX = 2.5;
      this.targetMagnetX = 2.5;
      this.lenzScenario = 1; // 1..4
      this.vDir = -1; // -1 (-X) | +1 (+X)
      this.bDir = -1; // -1 (-Y) | +1 (+Y)
      this.s1Magnet = null;
      this.s1Needle = null;
      this.s1BcArrow = null;
      this.s1CoilMat = null;
      this.rightHand = null;
      this.s2Rod = null;
      this.s2VArrow = null;
      this.s2IcArrow = null;
      this.s2BArrows = [];
      this.s3Magnet = null;
      this.s3BcArrow = null;
      this.s3B0Arrow = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'lenz-coil', label: '1. Thí nghiệm Định luật Lenz', cameraPos: [0, 2.4, 7.2], cameraTarget: [0, 0, 0] },
        { id: 'right-flat', label: '2. Quy tắc bàn tay phải', cameraPos: [2.8, 2.6, 5.8], cameraTarget: [0, 0, 0] },
        { id: '4-cases', label: '3. 4 Kịch bản chống biến thiên', cameraPos: [0, 2.2, 7.2], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // ── Scene 1: Ống dây + Nam châm + Điện kế ──
      const g1 = this.sceneGroups[0];
      const coilGroup = new THREE.Group();
      coilGroup.position.x = -1.2;
      this.s1CoilMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 });
      for (let i = -4; i <= 4; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 12, 30), this.s1CoilMat);
        c.rotation.y = Math.PI / 2;
        c.position.x = i * 0.22;
        coilGroup.add(c);
      }
      g1.add(coilGroup);

      // Điện kế bên trái ống dây
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      dial.rotation.x = Math.PI / 2;
      dial.position.set(-2.9, 0.8, 0);
      this.s1Needle = new THREE.Group();
      this.s1Needle.position.set(-2.9, 0.8, 0.09);
      const ndl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.03), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
      ndl.position.y = 0.14;
      this.s1Needle.add(ndl);
      g1.add(dial, this.s1Needle);

      this.s1Magnet = this.createBarMagnet(2.0, 0.55, 0.55);
      this.s1Magnet.position.x = 2.4;
      g1.add(this.s1Magnet);

      this.s1BcArrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.2, 1.1, 0), 1.35, 0x10b981, 'Bc (Cảm ứng)', 0.04);
      this.s1BcArrow.visible = false;
      g1.add(this.s1BcArrow);

      // ── Scene 2: Quy tắc bàn tay phải (Thanh dẫn chuyển động cắt đường sức) ──
      const g2 = this.sceneGroups[1];
      // Hai thanh ray song song dọc trục X
      const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65 });
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.08), railMat); rail1.position.z = 1.25;
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.08), railMat); rail2.position.z = -1.25;
      g2.add(rail1, rail2);

      // Đường sức B thẳng đứng
      [-1.1, 0, 1.1].forEach(x => {
        const a = this.createArrow3D(new THREE.Vector3(0, -1, 0), new THREE.Vector3(x, 1.5, -0.4), 2.8, 0x38bdf8, x === 0 ? 'B' : null, 0.025);
        g2.add(a);
        this.s2BArrows.push(a);
      });

      this.s2Rod = new THREE.Group();
      const rodMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.7, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65 })
      );
      rodMesh.rotation.x = Math.PI / 2;
      this.s2Rod.add(rodMesh);

      this.rightHand = this.create3DHand('right-flat');
      this.rightHand.position.set(0, 0.05, 0);
      this.s2Rod.add(this.rightHand);

      this.s2VArrow = this.createArrow3D(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-0.4, 0, -0.05), 1.4, 0x10b981, 'v (Ngón cái)', 0.04);
      this.s2IcArrow = this.createArrow3D(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.16, 0.4), 1.45, 0xfbbf24, 'Ic (4 ngón)', 0.04);
      this.s2Rod.add(this.s2VArrow, this.s2IcArrow);
      g2.add(this.s2Rod);
      this.syncRightHand();

      // ── Scene 3: 4 Kịch bản Lenz ──
      const g3 = this.sceneGroups[2];
      for (let i = -4; i <= 4; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 12, 30), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6 }));
        c.rotation.y = Math.PI / 2;
        c.position.x = -1.2 + i * 0.22;
        g3.add(c);
      }
      this.s3Magnet = this.createBarMagnet(2.0, 0.55, 0.55);
      this.s3Magnet.position.x = 1.6;
      g3.add(this.s3Magnet);

      this.s3B0Arrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.2, 0.95, 0), 1.3, 0x38bdf8, 'B₀ (Ban đầu)', 0.036);
      this.s3BcArrow = this.createArrow3D(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-1.2, -0.95, 0), 1.3, 0x10b981, 'Bc (Cảm ứng)', 0.036);
      g3.add(this.s3B0Arrow, this.s3BcArrow);
      this.applyLenzScenario(1);
    }

    syncRightHand() {
      // v x B = Ic: v = (vDir, 0, 0), B = (0, bDir, 0) => v x B = (0, 0, vDir * bDir)
      const icDir = this.vDir * this.bDir;
      this.s2BArrows.forEach(a => {
        a.position.y = this.bDir < 0 ? 1.5 : -1.3;
        a._setVector(new THREE.Vector3(0, this.bDir, 0), 2.8);
      });

      this.rightHand.rotation.set(0, 0, 0);
      if (this.bDir < 0 && this.vDir < 0) this.rightHand.rotation.set(0, 0, 0);
      else if (this.bDir < 0 && this.vDir > 0) this.rightHand.rotation.set(0, Math.PI, 0);
      else if (this.bDir > 0 && this.vDir > 0) this.rightHand.rotation.set(0, 0, Math.PI);
      else this.rightHand.rotation.set(Math.PI, 0, 0);

      this.s2VArrow.position.set(this.vDir * 0.45, 0, -0.05);
      this.s2VArrow._setVector(new THREE.Vector3(this.vDir, 0, 0), 1.4);
      this.s2IcArrow.position.set(0, 0.16, icDir * 0.4);
      this.s2IcArrow._setVector(new THREE.Vector3(0, 0, icDir), 1.45);
    }

    applyLenzScenario(n) {
      this.lenzScenario = n;
      // Quy ước thanh nam châm: bên phải là N, bên trái là S khi rotation.y = 0.
      // Đưa cực N hướng về ống dây (bên trái): cần rotation.y = Math.PI
      const isNorthFacing = (n === 1 || n === 2);
      const isApproaching = (n === 1 || n === 3);
      this.s3Magnet.rotation.y = isNorthFacing ? Math.PI : 0;
      this.s3Magnet.position.x = isApproaching ? 1.4 : 2.5;
      // Nếu cực N hướng ống dây -> B0 hướng sang trái (-1)
      const b0Dir = isNorthFacing ? -1 : 1;
      // Nếu lại gần (Φ tăng) -> Bc ngược chiều B0; nếu ra xa (Φ giảm) -> Bc cùng chiều B0
      const bcDir = isApproaching ? -b0Dir : b0Dir;
      this.s3B0Arrow._setVector(new THREE.Vector3(b0Dir, 0, 0), 1.3);
      this.s3BcArrow._setVector(new THREE.Vector3(bcDir, 0, 0), 1.3);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton('⬅ Đưa nam châm lại gần', () => {
          this.magnetAction = 'pushN'; this.targetMagnetX = 0.7; this.refreshControls(); this.updateLegend();
        }, this.magnetAction === 'pushN', '#059669'));
        r.appendChild(this.makeButton('➡ Kéo nam châm ra xa', () => {
          this.magnetAction = 'pullN'; this.targetMagnetX = 3.0; this.refreshControls(); this.updateLegend();
        }, this.magnetAction === 'pullN', '#0284c7'));
        r.appendChild(this.makeButton('⏹ Giữ đứng yên', () => {
          this.magnetAction = 'stop'; this.targetMagnetX = this.s1Magnet.position.x; this.refreshControls(); this.updateLegend();
        }, this.magnetAction === 'stop'));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeButton(`🔁 Đảo chiều v (${this.vDir < 0 ? 'Sang Trái' : 'Sang Phải'})`, () => {
          this.vDir *= -1; this.syncRightHand(); this.refreshControls(); this.updateLegend();
        }, true));
        r.appendChild(this.makeButton(`🧲 Đảo chiều B (${this.bDir < 0 ? 'Hướng xuống' : 'Hướng lên'})`, () => {
          this.bDir *= -1; this.syncRightHand(); this.refreshControls(); this.updateLegend();
        }, false, '#059669'));
      } else {
        const labels = [
          '1. Đưa N lại gần',
          '2. Kéo N ra xa',
          '3. Đưa S lại gần',
          '4. Kéo S ra xa'
        ];
        labels.forEach((lbl, idx) => {
          r.appendChild(this.makeButton(lbl, () => {
            this.applyLenzScenario(idx + 1); this.refreshControls(); this.updateLegend();
          }, this.lenzScenario === idx + 1));
        });
      }
      box.appendChild(r);
      this.hidePlot();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#10b981">HIỆN TƯỢNG CẢM ỨNG ĐIỆN TỪ</strong>
          <div>• Khi từ thông qua mạch biến thiên → sinh ra dòng điện cảm ứng</div>
          <div>• Giữ nam châm đứng yên → ΔΦ = 0 → kim điện kế chỉ <b>0</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const icTxt = (this.vDir * this.bDir) > 0 ? 'Ra ngoài (+z)' : 'Vào trong (-z)';
        return `<strong style="color:#fbbf24">QUY TẮC BÀN TAY PHẢI</strong>
          <div>• Đặt bàn tay phải hứng <b>B vào lòng bàn tay</b></div>
          <div>• <b>Ngón cái:</b> chiều chuyển động v | <b>4 ngón:</b> chiều Ic (<b>${icTxt}</b>)</div>`;
      }
      const isApp = (this.lenzScenario === 1 || this.lenzScenario === 3);
      return `<strong style="color:#10b981">ĐỊNH LUẬT LENZ</strong>
        <div>• ${isApp ? 'Đưa lại gần → Φ TĂNG → <b>Bc ngược chiều B₀</b> (đẩy chống lại)' : 'Kéo ra xa → Φ GIẢM → <b>Bc cùng chiều B₀</b> (kéo giữ lại)'}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0 && this.s1Magnet) {
        this.s1Magnet.rotation.y = Math.PI; // Cực N quay vào ống dây
        const dx = this.targetMagnetX - this.s1Magnet.position.x;
        this.s1Magnet.position.x += dx * 0.08;
        const speed = Math.abs(dx);
        const moving = speed > 0.04;
        this.s1BcArrow.visible = moving;
        if (moving) {
          const pushIn = dx < 0;
          this.s1BcArrow._setVector(new THREE.Vector3(pushIn ? 1 : -1, 0, 0), 1.35);
          this.s1Needle.rotation.z = (pushIn ? -1 : 1) * Math.min(0.95, speed * 0.65);
          this.s1CoilMat.color.setHex(0xfbbf24);
        } else {
          this.s1Needle.rotation.z *= 0.85;
          this.s1CoilMat.color.setHex(0xf59e0b);
        }
      } else if (this.currentSceneIdx === 1 && this.s2Rod && !this.isPaused) {
        this.s2Rod.position.x = Math.sin(this.time * 1.4) * 0.45 * (-this.vDir);
      } else if (this.currentSceneIdx === 2 && this.s3Magnet && !this.isPaused) {
        const isApp = (this.lenzScenario === 1 || this.lenzScenario === 3);
        const base = isApp ? 1.5 : 2.3;
        this.s3Magnet.position.x = base + Math.sin(this.time * 2.2) * (isApp ? -0.25 : 0.25);
      }
    }
  }

  return SimB24CamUngLenz;
});
