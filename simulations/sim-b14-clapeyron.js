/**
 * MÔ HÌNH 3D BÀI 14: PHƯƠNG TRÌNH CLAPEYRON – MENDELEEV
 * Mã bài: B4f80e5e236f5
 * Công thức: p.V = n.R.T = (m/M).R.T
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB14Clapeyron = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GAS_TYPES = {
    H2: { name: 'Hiđrô (H₂)', M: 2, color: 0x38bdf8, radius: 0.06 },
    He: { name: 'Heli (He)', M: 4, color: 0xa78bfa, radius: 0.075 },
    O2: { name: 'Oxi (O₂)', M: 32, color: 0xf87171, radius: 0.10 },
    CO2: { name: 'CO₂', M: 44, color: 0x34d399, radius: 0.115 }
  };

  class SimB14Clapeyron extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.moles = 1.0; // 0.5 .. 3.0 mol
      this.volL = 10.0; // 5 .. 25 L
      this.tempK = 300; // 200 .. 600 K
      this.massG = 32;  // g
      this.gasKey = 'O2';
      this.rigs = [];
      this.init();
    }

    getPressureAtm() {
      const n = this.currentSceneIdx === 2 ? (this.massG / GAS_TYPES[this.gasKey].M) : this.moles;
      // R = 0.082 atm.L/(mol.K)
      return (n * 0.082 * this.tempK) / this.volL;
    }

    getSceneConfigs() {
      return [
        { id: 'moles', label: '1. Bơm thêm số mol n', cameraPos: [0, 2.2, 7.0], cameraTarget: [0, 0.2, 0] },
        { id: 'compare-gas', label: '2. So sánh H₂, He, O₂, CO₂', cameraPos: [0, 2.2, 7.0], cameraTarget: [0, 0.2, 0] },
        { id: 'mass-calc', label: '3. Công thức pV = (m/M)RT', cameraPos: [0, 2.2, 7.0], cameraTarget: [0, 0.2, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 3; s++) {
        const g = this.sceneGroups[s];
        const rig = this.createCylinderRig(1.4, 3.2);
        g.add(rig.group);
        const parts = this.createGasParticles(45, 1.36, rig.minY, 0.6, 0x38bdf8);
        parts.forEach(p => g.add(p));
        this.rigs.push({ rig, parts });
      }
    }

    renderControls(box) {
      const r1 = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r1.appendChild(this.makeSlider('Số mol n', 0.5, 3.0, 0.25, this.moles, 'mol', (v) => {
          this.moles = v;
          this.updateLegend();
        }));
        r1.appendChild(this.makeSlider('Thể tích V', 5, 25, 1, this.volL, 'L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        r1.appendChild(this.makeSlider('Nhiệt độ T', 200, 600, 25, this.tempK, 'K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
      } else if (this.currentSceneIdx === 1) {
        Object.keys(GAS_TYPES).forEach(k => {
          const info = GAS_TYPES[k];
          r1.appendChild(this.makeButton(`${k} (M=${info.M})`, () => {
            this.gasKey = k;
            this.refreshControls();
            this.updateLegend();
          }, this.gasKey === k));
        });
      } else {
        Object.keys(GAS_TYPES).forEach(k => {
          r1.appendChild(this.makeButton(k, () => {
            this.gasKey = k;
            this.refreshControls();
            this.updateLegend();
          }, this.gasKey === k));
        });
        const r2 = this.makeRow(6);
        r2.appendChild(this.makeSlider('Khối lượng m', 4, 88, 4, this.massG, 'g', (v) => {
          this.massG = v;
          this.updateLegend();
        }));
        r2.appendChild(this.makeSlider('Thể tích V', 5, 25, 1, this.volL, 'L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        box.appendChild(r1);
        box.appendChild(r2);
        this.hidePlot();
        return;
      }
      box.appendChild(r1);
      this.hidePlot();
    }

    getLegendHtml() {
      const gas = GAS_TYPES[this.gasKey];
      const p = this.getPressureAtm();
      const nVal = this.currentSceneIdx === 2 ? (this.massG / gas.M) : this.moles;
      return `<strong style="color:#38bdf8">PHƯƠNG TRÌNH CLAPEYRON: pV = nRT</strong>
        <div>• Khí: <b>${gas.name}</b> (M = ${gas.M} g/mol)</div>
        <div>• n = <b>${nVal.toFixed(2)} mol</b> | V = <b>${this.volL} L</b> | T = <b>${this.tempK} K</b></div>
        <div>• Áp suất p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b> (R = 0.082)</div>`;
    }

    update(dt) {
      const idx = this.currentSceneIdx;
      const item = this.rigs[idx];
      if (!item) return;

      const gas = GAS_TYPES[this.gasKey];
      const nVal = idx === 2 ? (this.massG / gas.M) : this.moles;
      const visibleCount = Math.min(45, Math.max(6, Math.round(nVal * 14)));
      const targetY = -1.0 + ((this.volL - 5) / 20) * 2.1;
      item.rig.piston.position.y += (targetY - item.rig.piston.position.y) * 0.12;

      // Vận tốc căn quân phương v ~ sqrt(T / M)
      const spd = Math.sqrt(this.tempK / 300) * Math.sqrt(32 / gas.M) * 0.85;
      item.parts.forEach((pt, i) => {
        pt.visible = i < visibleCount;
        pt.material.color.setHex(gas.color);
        const s = gas.radius / 0.075;
        pt.scale.set(s, s, s);
      });
      this.stepGasParticles(item.parts.filter(p => p.visible), item.rig.radius, item.rig.minY, item.rig.piston.position.y - 0.1, spd, dt);
    }
  }

  return SimB14Clapeyron;
});
