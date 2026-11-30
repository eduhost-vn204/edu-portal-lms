/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 21: TỪ TRƯỜNG – NAM CHÂM, LA BÀN & NAM CHÂM ĐIỆN
 * Mã bài: Bce1e3725b0e5
 *   1. Nam châm N-VLXT-S & La bàn đồng thau & Cảm biến Hall (mT)
 *   2. Nam châm điện (Ống dây đồng xoắn + Nguồn điện đa năng VLXT DC/AC + Cảm biến Hall)
 *   3. Dòng điện thẳng xuyên tấm mica & Quy tắc nắm bàn tay phải 3D
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB21TuTruong = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB21TuTruong extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // State Màn 1
      this.s1Strength = 80;
      this.s1ShowField = true;
      this.s1Show3DLayers = false;
      this.s1SeeInside = false;
      this.s1ShowEarth = false;
      this.s1Flipped = false;
      this.s1ShowCompass = true;
      this.s1ShowMeter = false;

      // State Màn 2
      this.s2SourceMode = 'DC'; // 'DC' | 'AC'
      this.s2Voltage = 10; // -10 .. +10 V
      this.s2Turns = 4;    // 1 .. 4
      this.s2ShowField = true;
      this.s2ShowCompass = true;
      this.s2ShowMeter = true;

      // State Màn 3
      this.s3CurrentDir = 1;
      this.s3ShowHand = true;
      this.s3ShowCompass = true;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'magnet-compass', label: '🧲 Nam châm & Cảm biến Hall', cameraPos: [0.85, 1.25, 8.2], cameraTarget: [0.75, -0.1, 0] },
        { id: 'electromagnet', label: '🔋 Nam châm điện (DC/AC)', cameraPos: [0.85, 1.30, 8.3], cameraTarget: [0.75, -0.05, 0] },
        { id: 'wire-grip', label: '✋ Dòng điện thẳng & Nắm tay phải', cameraPos: [1.2, 2.35, 6.4], cameraTarget: [0.55, -0.1, 0] }
      ];
    }

    buildScenes() {
      // ── MÀN 1: NAM CHÂM & LA BÀN & CẢM BIẾN HALL ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.45 }));

      this.s1Grid = this.createVLXTVectorFieldGrid({ cols: 13, rows: 9, layers: 3, spanX: 8.6, spanY: 4.5, spanZ: 2.2 });
      this.s1Grid.position.set(-0.35, 0.05, 0);
      g1.add(this.s1Grid);

      // Quả Địa Cầu 3D (ẩn mặc định)
      this.s1Earth = new THREE.Group();
      this.s1Earth.position.set(-0.5, 0.05, -0.35);
      const ocean = new THREE.Mesh(
        new THREE.SphereGeometry(2.25, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0x0369a1, transparent: true, opacity: 0.36, roughness: 0.5, depthWrite: false })
      );
      const landMat = new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.45, roughness: 0.7, depthWrite: false });
      const land1 = new THREE.Mesh(new THREE.SphereGeometry(2.27, 16, 16, 0.2, 0.9, 0.6, 1.0), landMat);
      const land2 = new THREE.Mesh(new THREE.SphereGeometry(2.27, 16, 16, 1.4, 0.8, 1.2, 0.9), landMat);
      const lblGeoN = this.createLabelSprite('Bắc địa lý', '#bae6fd'); lblGeoN.position.set(0, 2.5, 0.35); lblGeoN.scale.set(1.1, 0.34, 1);
      const lblGeoS = this.createLabelSprite('Nam địa lý', '#bae6fd'); lblGeoS.position.set(0, -2.5, 0.35); lblGeoS.scale.set(1.1, 0.34, 1);
      this.s1Earth.add(ocean, land1, land2, lblGeoN, lblGeoS);
      this.s1Earth.visible = false;
      g1.add(this.s1Earth);

      // Thanh nam châm VLXT kéo thả
      this.s1Magnet = this.createVLXTBarMagnet(2.35, 0.62, 0.54);
      this.s1Magnet.position.set(-0.6, 0.05, 0);
      g1.add(this.s1Magnet);
      this.registerDraggable(this.s1Magnet, {
        bounds: { minX: -3.6, maxX: 1.8, minY: -2.0, maxY: 2.1, minZ: 0, maxZ: 0 },
        onDrag: () => this.updateScene1Field()
      });

      // La bàn vỏ đồng thau kéo thả
      this.s1Compass = this.createVLXTTableCompass3D(0.54);
      this.s1Compass.position.set(-2.5, -1.35, 0.24);
      g1.add(this.s1Compass);
      this.registerDraggable(this.s1Compass, {
        bounds: { minX: -4.0, maxX: 2.2, minY: -2.0, maxY: 2.1, minZ: 0.24, maxZ: 0.24 },
        onDrag: () => this.updateScene1Field()
      });

      // Cảm biến Hall cầm tay (đơn vị mT) kéo thả
      this.s1Meter = this.createVLXTHallProbe3D();
      this.s1Meter.position.set(1.55, 0.95, 0.35);
      this.s1Meter.visible = this.s1ShowMeter;
      g1.add(this.s1Meter);
      this.registerDraggable(this.s1Meter, {
        bounds: { minX: -3.8, maxX: 2.3, minY: -2.0, maxY: 2.0, minZ: 0.35, maxZ: 0.35 },
        onDrag: () => this.updateScene1Field()
      });

      // ── MÀN 2: NAM CHÂM ĐIỆN (NGUỒN VLXT DC / AC) ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.45 }));

      this.s2Grid = this.createVLXTVectorFieldGrid({ cols: 13, rows: 9, layers: 1, spanX: 8.6, spanY: 4.5 });
      this.s2Grid.position.set(-0.35, 0.05, 0);
      g2.add(this.s2Grid);

      this.s2CoilRig = new THREE.Group();
      this.s2CoilRig.position.set(-0.7, -0.1, 0);
      g2.add(this.s2CoilRig);
      this.rebuildElectromagnet();

      this.registerDraggable(this.s2CoilRig, {
        bounds: { minX: -3.2, maxX: 1.8, minY: -1.6, maxY: 1.5, minZ: 0, maxZ: 0 }
      });

      this.s2Compass = this.createVLXTTableCompass3D(0.52);
      this.s2Compass.position.set(-2.6, -1.35, 0.24);
      g2.add(this.s2Compass);
      this.registerDraggable(this.s2Compass, {
        bounds: { minX: -4.0, maxX: 2.2, minY: -2.0, maxY: 2.1, minZ: 0.24, maxZ: 0.24 }
      });

      this.s2Meter = this.createVLXTHallProbe3D();
      this.s2Meter.position.set(1.5, 0.95, 0.35);
      g2.add(this.s2Meter);
      this.registerDraggable(this.s2Meter, {
        bounds: { minX: -3.8, maxX: 2.3, minY: -2.0, maxY: 2.0, minZ: 0.35, maxZ: 0.35 }
      });

      // ── MÀN 3: DÒNG ĐIỆN THẲNG XUYÊN TẤM MICA & NẮM BÀN TAY PHẢI ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.45 }));

      // Tấm mica trong suốt đặt ngang trên giá đỡ thí nghiệm
      const mica = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.08, 4.8),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, roughness: 0.15 })
      );
      mica.position.set(0, -0.32, 0);
      const micaFrame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(5.2, 0.08, 4.8)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
      );
      micaFrame.position.copy(mica.position);
      g3.add(mica, micaFrame);

      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 4.2, 20),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.74, roughness: 0.24 })
      );
      wire.position.y = -0.35;
      g3.add(wire);

      this.s3ChargeDots = [];
      for (let i = 0; i < 10; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        dot.userData.y = -2.1 + i * 0.42;
        g3.add(dot);
        this.s3ChargeDots.push(dot);
      }

      this.s3IArrow = this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.85, 0), 1.35, 0xfbbf24, 'I');
      g3.add(this.s3IArrow);

      this.s3Hand = this.create3DHand('right-grip');
      this.s3Hand.position.set(0, -0.3, 0);
      g3.add(this.s3Hand);

      // Các vòng mũi tên vectơ 3D đồng tâm quanh dây dẫn
      this.s3RingVectors = [];
      [0.95, 1.6, 2.25].forEach((r, rIdx) => {
        const ringLine = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.016, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 - rIdx * 0.1 })
        );
        ringLine.rotation.x = Math.PI / 2;
        ringLine.position.y = -0.25;
        g3.add(ringLine);

        const count = 8 + rIdx * 4;
        for (let k = 0; k < count; k++) {
          const ang = (k / count) * Math.PI * 2;
          const arr = this.createVLXTVectorArrow3D();
          arr.position.set(Math.cos(ang) * r, -0.25, Math.sin(ang) * r);
          const col = rIdx === 0 ? 0xf59e0b : (rIdx === 1 ? 0x10b981 : 0x38bdf8);
          arr._mat.color.setHex(col);
          arr._mat.opacity = 1.0 - rIdx * 0.22;
          g3.add(arr);
          this.s3RingVectors.push({ mesh: arr, ang });
        }
      });

      this.s3Compass = this.createVLXTTableCompass3D(0.48);
      this.s3Compass.rotation.x = -Math.PI / 2;
      this.s3Compass.position.set(1.6, -0.20, 0.85);
      g3.add(this.s3Compass);
      this.syncWireGrip();
    }

    rebuildElectromagnet() {
      if (!this.s2CoilRig) return;
      while (this.s2CoilRig.children.length) this.s2CoilRig.remove(this.s2CoilRig.children[0]);

      this.s2CoilMesh = this.createCopperCoil3D({ radius: 0.70, turns: this.s2Turns, pitch: 0.30, wireRadius: 0.054 });
      this.s2CoilRig.add(this.s2CoilMesh);

      // Nguồn điện để bàn VLXT DC/AC đặt phía trên cuộn dây
      this.s2PowerSupply = this.createVLXTPowerSupply3D();
      this.s2PowerSupply.position.set(0, 1.38, 0);
      this.syncPowerSupplyDisplay();
      this.s2CoilRig.add(this.s2PowerSupply);
    }

    syncPowerSupplyDisplay() {
      if (!this.s2PowerSupply) return;
      if (this.s2SourceMode === 'DC') {
        const sign = this.s2Voltage > 0 ? '+' : '';
        this.s2PowerSupply.setDisplay(`${sign}${this.s2Voltage.toFixed(1)} V DC`, false);
      } else {
        this.s2PowerSupply.setDisplay('~ 10.0 V AC', true);
      }
    }

    getS1MomentVec() {
      if (this.s1ShowEarth) {
        return new THREE.Vector3(0, this.s1Flipped ? 1 : -1, 0);
      }
      return new THREE.Vector3(this.s1Flipped ? -1 : 1, 0, 0);
    }

    evalS1Field(pt) {
      return this.evalDipoleField(pt, this.s1Magnet.position, this.getS1MomentVec(), 1.15, 0.31, 0.27, this.s1Strength / 75);
    }

    updateScene1Field() {
      if (!this.s1Magnet) return;
      this.s1Earth.visible = this.s1ShowEarth;

      if (this.s1ShowEarth) {
        this.s1Magnet.position.set(-0.5, 0.05, 0);
        this.s1Magnet.rotation.set(0, 0, this.s1Flipped ? Math.PI / 2 : -Math.PI / 2);
      } else {
        this.s1Magnet.rotation.set(0, this.s1Flipped ? Math.PI : 0, 0);
      }
      this.s1Magnet.setSeeInside(this.s1SeeInside);

      const scale = this.s1ShowField ? this.s1Strength / 100 : 0;
      this.s1Grid.updateField((pt) => this.evalS1Field(pt), scale, this.s1Show3DLayers);

      this.s1Compass.visible = this.s1ShowCompass;
      if (this.s1ShowCompass) {
        this.s1Compass.updateNeedle(this.evalS1Field(this.s1Compass.position));
      }

      this.s1Meter.visible = this.s1ShowMeter;
      if (this.s1ShowMeter) {
        this.s1Meter.updateReading(this.evalS1Field(this.s1Meter.getProbeWorldPos()));
      }
    }

    syncWireGrip() {
      const d = this.s3CurrentDir;
      this.s3IArrow.position.set(0, d > 0 ? 0.85 : -0.95, 0);
      this.s3IArrow._setVector(new THREE.Vector3(0, d, 0), 1.35);
      this.s3Hand.visible = this.s3ShowHand;
      this.s3Hand.rotation.z = d > 0 ? 0 : Math.PI;
      this.s3Hand.position.y = d > 0 ? -0.3 : 0.2;

      const xAxis = new THREE.Vector3(1, 0, 0);
      for (const item of this.s3RingVectors) {
        const tang = new THREE.Vector3(Math.sin(item.ang) * d, 0, -Math.cos(item.ang) * d).normalize();
        item.mesh.quaternion.setFromUnitVectors(xAxis, tang);
      }
      this.s3Compass.visible = this.s3ShowCompass;
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Nam châm VLXT');
        c1.appendChild(this.makeVLXTStepperSlider('Cường độ từ trường', 0, 100, 5, this.s1Strength, '%', (v) => {
          this.s1Strength = v;
          this.updateScene1Field();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Lưới vectơ phổ cường độ |B|', this.s1ShowField, (chk) => {
          this.s1ShowField = chk; this.updateScene1Field();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Không gian 3D (3 lớp)', this.s1Show3DLayers, (chk) => {
          this.s1Show3DLayers = chk; this.updateScene1Field();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Soi cấu trúc miền từ', this.s1SeeInside, (chk) => {
          this.s1SeeInside = chk; this.updateScene1Field();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Mô hình Trái Đất', this.s1ShowEarth, (chk) => {
          this.s1ShowEarth = chk;
          this.updateScene1Field();
          this.refreshControls();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.s1ShowEarth ? '🔁 Đảo địa cực' : '🔁 Đảo cực (N ↔ S)', () => {
          this.s1Flipped = !this.s1Flipped;
          this.updateScene1Field();
          this.updateLegend();
        }));
        dock.appendChild(c1);

        const c2 = this.makeVLXTCard('Dụng cụ đo VLXT');
        c2.appendChild(this.makeVLXTCheckbox('La bàn đồng thau', this.s1ShowCompass, (chk) => {
          this.s1ShowCompass = chk; this.updateScene1Field();
        }));
        c2.appendChild(this.makeVLXTCheckbox('Cảm biến Hall (mT)', this.s1ShowMeter, (chk) => {
          this.s1ShowMeter = chk; this.updateScene1Field();
        }));
        dock.appendChild(c2);
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Nguồn điện & Ống dây');
        c1.appendChild(this.makeVLXTActionBtn(
          this.s2SourceMode === 'DC' ? '🔋 Nguồn DC (Bấm đổi sang AC)' : '〰️ Nguồn AC (Bấm đổi sang DC)',
          () => {
            this.s2SourceMode = this.s2SourceMode === 'DC' ? 'AC' : 'DC';
            this.rebuildElectromagnet();
            this.refreshControls();
            this.updateLegend();
          },
          this.s2SourceMode === 'AC'
        ));
        if (this.s2SourceMode === 'DC') {
          c1.appendChild(this.makeVLXTStepperSlider('Hiệu điện thế', -10, 10, 2, this.s2Voltage, ' V', (v) => {
            this.s2Voltage = v;
            this.syncPowerSupplyDisplay();
            this.updateLegend();
          }));
        }
        c1.appendChild(this.makeVLXTStepperSlider('Số vòng dây', 1, 4, 1, this.s2Turns, ' vòng', (v) => {
          this.s2Turns = v;
          this.rebuildElectromagnet();
          this.updateLegend();
        }));
        dock.appendChild(c1);

        const c2 = this.makeVLXTCard('Dụng cụ quan sát');
        c2.appendChild(this.makeVLXTCheckbox('Lưới vectơ B', this.s2ShowField, (chk) => { this.s2ShowField = chk; }));
        c2.appendChild(this.makeVLXTCheckbox('La bàn đồng thau', this.s2ShowCompass, (chk) => { this.s2ShowCompass = chk; }));
        c2.appendChild(this.makeVLXTCheckbox('Cảm biến Hall (mT)', this.s2ShowMeter, (chk) => { this.s2ShowMeter = chk; }));
        dock.appendChild(c2);
      } else {
        const c1 = this.makeVLXTCard('Dòng điện thẳng dài');
        c1.appendChild(this.makeVLXTActionBtn(
          this.s3CurrentDir > 0 ? '⬆ Dòng điện đi LÊN (Đảo chiều)' : '⬇ Dòng điện đi XUỐNG (Đảo chiều)',
          () => {
            this.s3CurrentDir *= -1;
            this.syncWireGrip();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTCheckbox('Hiện bàn tay phải 3D', this.s3ShowHand, (chk) => {
          this.s3ShowHand = chk; this.syncWireGrip();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Hiện la bàn trên tấm mica', this.s3ShowCompass, (chk) => {
          this.s3ShowCompass = chk; this.syncWireGrip();
        }));
        dock.appendChild(c1);
      }
      this.hidePlot();
    }

    onResetAll() {
      if (this.currentSceneIdx === 0) {
        this.s1Strength = 80; this.s1ShowField = true; this.s1Show3DLayers = false;
        this.s1SeeInside = false; this.s1ShowEarth = false; this.s1Flipped = false;
        this.s1ShowCompass = true; this.s1ShowMeter = false;
        this.s1Magnet.position.set(-0.6, 0.05, 0);
        this.s1Compass.position.set(-2.5, -1.35, 0.24);
        this.s1Meter.position.set(1.55, 0.95, 0.35);
        this.updateScene1Field();
      } else if (this.currentSceneIdx === 1) {
        this.s2SourceMode = 'DC'; this.s2Voltage = 10; this.s2Turns = 4;
        this.s2CoilRig.position.set(-0.7, -0.1, 0);
        this.s2Compass.position.set(-2.6, -1.35, 0.24);
        this.s2Meter.position.set(1.5, 0.95, 0.35);
        this.rebuildElectromagnet();
      } else {
        this.s3CurrentDir = 1; this.s3ShowHand = true; this.s3ShowCompass = true;
        this.syncWireGrip();
      }
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">NAM CHÂM &amp; CẢM BIẾN HALL (VLXT 3D LAB)</strong>
          <div>• Cầm kéo trực tiếp <b>Nam châm</b>, <b>La bàn đồng</b> hoặc <b>Cảm biến Hall (mT)</b></div>
          <div>• Màu vectơ phổ từ <span style="color:#3b82f6">Xanh (yếu)</span> → <span style="color:#ef4444">Đỏ (cực mạnh)</span></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const vTxt = this.s2SourceMode === 'DC' ? `${this.s2Voltage} V (DC)` : 'Xoay chiều AC';
        return `<strong style="color:#fbbf24">NAM CHÂM ĐIỆN · ${this.s2Turns} VÒNG DÂY</strong>
          <div>• Nguồn: <b>${vTxt}</b> · Đo trực tiếp cường độ từ trường bằng <b>Cảm biến Hall (mT)</b></div>`;
      }
      return `<strong style="color:#fbbf24">QUY TẮC NẮM BÀN TAY PHẢI</strong>
        <div>• <b>Ngón cái:</b> chiều dòng điện I (${this.s3CurrentDir > 0 ? 'đi lên' : 'đi xuống'})</div>
        <div>• <b>4 ngón khum:</b> chiều đường sức từ tròn trên tấm mica</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        this.updateScene1Field();
      } else if (this.currentSceneIdx === 1) {
        const instV = this.s2SourceMode === 'DC' ? this.s2Voltage : Math.cos(this.time * 2.6) * 10;
        const currentA = instV * 0.5;
        this.s2CoilMesh.stepElectrons(dt, currentA * 0.12);

        const evalS2 = (pt) => this.evalSolenoidField(pt, this.s2CoilRig.position, this.s2Turns, currentA, 0.70);
        const scale = this.s2ShowField ? Math.min(1.0, Math.abs(instV) / 8 + 0.05) : 0;
        this.s2Grid.updateField(evalS2, Math.abs(instV) < 0.2 ? 0 : scale, false);

        this.s2Compass.visible = this.s2ShowCompass;
        if (this.s2ShowCompass) this.s2Compass.updateNeedle(evalS2(this.s2Compass.position));

        this.s2Meter.visible = this.s2ShowMeter;
        if (this.s2ShowMeter) this.s2Meter.updateReading(evalS2(this.s2Meter.getProbeWorldPos()));
      } else {
        for (const dot of this.s3ChargeDots) {
          dot.userData.y += dt * 1.3 * this.s3CurrentDir;
          if (dot.userData.y > 1.75) dot.userData.y = -2.1;
          if (dot.userData.y < -2.1) dot.userData.y = 1.75;
          dot.position.y = dot.userData.y;
        }
        if (this.s3Compass && this.s3ShowCompass) {
          const p = this.s3Compass.position;
          const tang = new THREE.Vector3(p.z * this.s3CurrentDir, 0, -p.x * this.s3CurrentDir).normalize();
          this.s3Compass.updateNeedle(new THREE.Vector3(tang.x, -tang.z, 0));
        }
      }
    }
  }

  return SimB21TuTruong;
});
