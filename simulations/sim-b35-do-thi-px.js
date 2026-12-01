/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 35: ĐỒ THỊ PHÓNG XẠ & ĐỊNH TUỔI CỔ VẬT ¹⁴C
 * Mã bài: Bf0c2006a6c22
 *   1. Quy luật phân rã N(t) = N₀·2^(-t/T) & ΔN(t) = N₀(1 - 2^(-t/T)) giao nhau tại t = T
 *   2. Định tuổi cổ vật bằng C-14 (T = 5730 năm, chọn mẫu cổ vật + máy đo độ phóng xạ H/H₀)
 *   3. Ứng dụng y học hạt nhân (Hệ thống xạ trị quay chiếu tụ chùm γ vào khối u)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB35DoThiPX = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  const ARTIFACTS = [
    { label: 'Cành cây tươi (100%)', pct: 100, color: 0x65a30d, rTop: 0.28, rBot: 0.36 },
    { label: 'Cột gỗ cổ (50%)', pct: 50, color: 0x92400e, rTop: 0.55, rBot: 0.65 },
    { label: 'Xương hóa thạch (25%)', pct: 25, color: 0xe2e8f0, rTop: 0.32, rBot: 0.38 },
    { label: 'Than cổ đại (12.5%)', pct: 12.5, color: 0x334155, rTop: 0.50, rBot: 0.58 }
  ];

  class SimB35DoThiPX extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Phân rã 64 hạt
      this.halfLives = 0; // t / T in [0..4]
      this.autoRun = true;
      this.atoms = [];
      this._lastLegendKey = -1;

      // Cảnh 2: Định tuổi C-14
      this.c14Pct = 25;
      this.artifactIdx = 2;
      this.s2Artifact = null;
      this.s2BetaDots = [];

      // Cảnh 3: Xạ trị Y học
      this.gantrySpeed = 1.4;
      this.beamPower = 80;
      this.gantryPivot = null;
      this.beamMesh = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'half-life', label: '1. Phân rã N(t) & ΔN(t)', cameraPos: [0.4, 2.0, 6.8], cameraTarget: [0.3, 0, 0] },
        { id: 'c14-dating', label: '2. Định tuổi cổ vật C-14', cameraPos: [0.4, 1.9, 6.4], cameraTarget: [0.25, 0, 0] },
        { id: 'nuclear-med', label: '3. Y học hạt nhân (Xạ trị)', cameraPos: [0.4, 2.0, 6.4], cameraTarget: [0.2, 0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: KHỐI 64 HẠT NHÂN (4x4x4) PHÂN RÃ NGẪU NHIÊN ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.15 }));

      const geo = new THREE.SphereGeometry(0.18, 12, 12);
      const order = Array.from({ length: 64 }, (_, i) => i);
      for (let i = 63; i > 0; i--) {
        const j = (i * 37 + 13) % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      let idx = 0;
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          for (let z = 0; z < 4; z++) {
            const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
            m.position.set((x - 1.5) * 0.58, (y - 1.5) * 0.58, (z - 1.5) * 0.58);
            m.userData.rank = order[idx++];
            g1.add(m);
            this.atoms.push(m);
          }
        }
      }

      const lblParent = this.createLabelSprite('Còn lại N(t)', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblParent.position.set(-1.35, 1.65, 0); lblParent.scale.set(1.20, 0.28, 1);
      const lblDau = this.createLabelSprite('Phân rã ΔN', '#fde68a', 'rgba(120,53,15,0.9)');
      lblDau.position.set(1.35, 1.65, 0); lblDau.scale.set(1.20, 0.28, 1);
      g1.add(lblParent, lblDau);

      // ── CẢNH 2: ĐỊNH TUỔI CỔ VẬT C-14 + ĐẦU DÒ GEIGER ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.05 }));

      this.s2Artifact = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 2.2, 20),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 })
      );
      this.s2Artifact.rotation.z = Math.PI / 2;
      this.s2Artifact.position.set(0, -0.55, 0);
      g2.add(this.s2Artifact);

      const probe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.72, 16),
        new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.55 })
      );
      probe.position.set(0, 0.72, 0);
      const geigerBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.65, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
      );
      geigerBody.position.set(1.65, 0.72, 0);
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.65, 8),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
      );
      cable.rotation.z = Math.PI / 2;
      cable.position.set(0.82, 0.72, 0);
      g2.add(probe, geigerBody, cable);

      const lblProbe = this.createLabelSprite('Đầu dò C-14', '#a7f3d0', 'rgba(6,78,59,0.9)');
      lblProbe.position.set(0, 1.42, 0); lblProbe.scale.set(1.15, 0.28, 1);
      const lblCounter = this.createLabelSprite('Máy đo Geiger', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblCounter.position.set(1.65, 1.32, 0); lblCounter.scale.set(1.20, 0.28, 1);
      g2.add(lblProbe, lblCounter);

      // Các hạt tia β⁻ bay từ mẫu vật vào đầu dò Geiger (mật độ tỉ lệ với % C-14)
      const bGeo = new THREE.SphereGeometry(0.052, 8, 8);
      const bMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      for (let i = 0; i < 12; i++) {
        const d = new THREE.Mesh(bGeo, bMat);
        d.userData = { phase: i / 12, xOff: ((i % 5) - 2) * 0.14 };
        g2.add(d);
        this.s2BetaDots.push(d);
      }
      this.syncArtifactVisual();

      // ── CẢNH 3: Y HỌC HẠT NHÂN (MÁY XẠ TRỊ QUAY) ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.05 }));

      const bodyShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 2.3, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.22, roughness: 0.3 })
      );
      bodyShell.rotation.x = Math.PI / 2;
      const tumor = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      g3.add(bodyShell, tumor);

      const gantryRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.05, 0.07, 10, 48),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65 })
      );
      g3.add(gantryRing);

      this.gantryPivot = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.55, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6 })
      );
      head.position.set(0, 2.05, 0);
      this.beamMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.16, 2.05, 12),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.65 })
      );
      this.beamMesh.position.set(0, 1.02, 0);
      this.gantryPivot.add(head, this.beamMesh);
      g3.add(this.gantryPivot);

      const lblTumor = this.createLabelSprite('Tâm khối u', '#fecaca', 'rgba(127,29,29,0.9)');
      lblTumor.position.set(0, -1.35, 0); lblTumor.scale.set(1.12, 0.28, 1);
      g3.add(lblTumor);
    }

    syncArtifactVisual() {
      if (!this.s2Artifact) return;
      const art = ARTIFACTS[this.artifactIdx] || ARTIFACTS[1];
      this.s2Artifact.material.color.setHex(art.color);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Quy luật phân rã');
        c1.appendChild(this.makeVLXTStepperSlider('Thời gian t/T', 0, 4.0, 0.25, this.halfLives, ' T', (v) => {
          this.halfLives = v;
          this.autoRun = false;
          this.updateLegend();
          this.drawDecayPlot();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.autoRun ? '⏸ Dừng thời gian' : '▶ Chạy phân rã', () => {
          this.autoRun = !this.autoRun;
          this.refreshControls();
        }, this.autoRun));
        c1.appendChild(this.makeVLXTActionBtn('🔄 Khôi phục 100% N₀', () => {
          this.halfLives = 0;
          this.autoRun = true;
          this.refreshControls();
          this.updateLegend();
        }));
        dock.appendChild(c1);
        this.drawDecayPlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Định tuổi cổ vật C-14');
        c1.appendChild(this.makeVLXTStepperSlider('Tỉ lệ C-14 còn lại', 5, 100, 5, Math.round(this.c14Pct), ' %', (v) => {
          this.c14Pct = v;
          this.updateLegend();
          this.drawC14Plot();
        }));
        ARTIFACTS.forEach((art, idx) => {
          c1.appendChild(this.makeVLXTActionBtn(art.label, () => {
            this.artifactIdx = idx;
            this.c14Pct = art.pct;
            this.syncArtifactVisual();
            this.refreshControls();
            this.updateLegend();
            this.drawC14Plot();
          }, this.c14Pct === art.pct));
        });
        dock.appendChild(c1);
        this.drawC14Plot();
      } else {
        const c1 = this.makeVLXTCard('Xạ trị hội tụ');
        c1.appendChild(this.makeVLXTStepperSlider('Tốc độ quay đầu chiếu', 0.5, 3.0, 0.5, this.gantrySpeed, 'x', (v) => {
          this.gantrySpeed = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Cường độ tia γ', 20, 100, 20, this.beamPower, ' %', (v) => {
          this.beamPower = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Bật tia γ' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      }
    }

    drawDecayPlot() {
      if (this.currentSceneIdx !== 0) return;
      this.showPlot((ctx, w, h) => {
        const remainPct = 100 * Math.pow(0.5, this.halfLives);
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't/T', 'N, ΔN', `N=${remainPct.toFixed(0)}%`);

        // Vạch đứt mốc t = T (nơi N(t) và ΔN(t) cắt nhau tại 50%)
        const xHalf = padL + (1.0 / 4.0) * plotW;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.beginPath(); ctx.moveTo(xHalf, padT); ctx.lineTo(xHalf, padT + plotH); ctx.stroke();
        ctx.restore();

        // Đường N(t) = N0 * 2^(-t/T) (xanh dương)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tT = (i / 40) * 4.0;
          const x = padL + (tT / 4.0) * plotW;
          const y = padT + plotH - Math.pow(0.5, tT) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Đường ΔN(t) = N0 * (1 - 2^(-t/T)) (vàng hổ phách)
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tT = (i / 40) * 4.0;
          const x = padL + (tT / 4.0) * plotW;
          const y = padT + plotH - (1 - Math.pow(0.5, tT)) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const mx = padL + (this.halfLives / 4.0) * plotW;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath(); ctx.arc(mx, padT + plotH - Math.pow(0.5, this.halfLives) * plotH * 0.9, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mx, padT + plotH - (1 - Math.pow(0.5, this.halfLives)) * plotH * 0.9, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    drawC14Plot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const tT = Math.log2(100 / this.c14Pct);
        const ageYears = Math.round(5730 * tT);
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't/T', 'H/H₀', `${ageYears} năm`);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tt = (i / 40) * 4.5;
          const x = padL + (tt / 4.5) * plotW;
          const y = padT + plotH - Math.pow(0.5, tt) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const mx = padL + Math.min(1, tT / 4.5) * plotW;
        const my = padT + plotH - (this.c14Pct / 100) * plotH * 0.9;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    onResetAll() {
      this.halfLives = 0; this.autoRun = true;
      this.c14Pct = 25; this.artifactIdx = 2;
      this.gantrySpeed = 1.4; this.beamPower = 80; this.isPaused = false;
      this.syncArtifactVisual();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const c14 = nucHtml(14, 6, 'C');
      const n14 = nucHtml(14, 7, 'N');
      if (this.currentSceneIdx === 0) {
        const remain = Math.round(64 * Math.pow(0.5, this.halfLives));
        return `<strong style="color:#38bdf8">ĐỊNH LUẬT PHÓNG XẠ: ${c14} → ${n14} + e⁻ (N = N₀·2<sup>−t/T</sup>)</strong>
          <div>• t = <b>${this.halfLives.toFixed(2)} T</b> | Còn lại N(t): <b style="color:#38bdf8">${remain}/64</b> | Đã phân rã ΔN: <b style="color:#f59e0b">${64 - remain}/64</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const ageYears = Math.round(5730 * Math.log2(100 / this.c14Pct));
        const ratio = (this.c14Pct / 100).toFixed(3);
        return `<strong style="color:#f59e0b">ĐỊNH TUỔI CỔ VẬT ${c14} (T = 5.730 năm)</strong>
          <div>• Tỉ lệ H/H₀ = N/N₀ = <b>${ratio}</b> (${this.c14Pct}%) → Tuổi mẫu vật: <b style="color:#34d399">${ageYears.toLocaleString('vi-VN')} năm</b></div>`;
      }
      return `<strong style="color:#ef4444">Y HỌC HẠT NHÂN — XẠ TRỊ QUAY HỘI TỤ</strong>
        <div>• Chùm tia γ (<b>${this.beamPower}%</b>) quay quanh bệnh nhân hội tụ liều cao tại khối u, bảo vệ mô lành</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        if (this.autoRun) {
          this.halfLives = (this.halfLives + dt * 0.36) % 4.25;
          if (this.halfLives > 4.0) this.halfLives = 0;
        }
        const remainCount = Math.round(64 * Math.pow(0.5, this.halfLives));
        const decayed = 64 - remainCount;
        this.atoms.forEach((a) => {
          const isDecayed = a.userData.rank < decayed;
          a.material.color.setHex(isDecayed ? 0xf59e0b : 0x38bdf8);
          a.scale.setScalar(isDecayed ? 0.78 : 1.0);
        });
        this.drawDecayPlot();
        const key = Math.round(this.halfLives * 10);
        if (key !== this._lastLegendKey) {
          this._lastLegendKey = key;
          this.updateLegend();
        }
      } else if (this.currentSceneIdx === 1) {
        const activeCount = Math.max(1, Math.round((this.c14Pct / 100) * this.s2BetaDots.length));
        this.s2BetaDots.forEach((d, i) => {
          d.visible = i < activeCount;
          if (!d.visible) return;
          d.userData.phase = (d.userData.phase + dt * 0.75) % 1;
          d.position.set(d.userData.xOff, -0.15 + d.userData.phase * 0.72, 0.15);
        });
      } else if (this.currentSceneIdx === 2 && this.gantryPivot) {
        this.gantryPivot.rotation.z += dt * this.gantrySpeed;
        this.beamMesh.material.opacity = 0.15 + (this.beamPower / 100) * 0.70;
      }
    }
  }

  return SimB35DoThiPX;
});
