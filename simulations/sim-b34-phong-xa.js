/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 34: HIỆN TƯỢNG PHÓNG XẠ (α, β⁻, β⁺, γ)
 * Mã bài: Bdc35c4bbe803
 *   1. Lệch tia α, β⁻, γ trong Điện trường E và Từ trường B (Lực Lorenxơ)
 *   2. Khả năng đâm xuyên qua Giấy, Nhôm, Chì + Đầu dò Geiger & Đồ thị cường độ
 *   3. Cơ chế phân rã α, β⁻, β⁺, γ
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB34PhongXa = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  const DECAY_MODES = [
    {
      id: 'alpha', label: 'Phóng xạ α', pColor: 0xef4444,
      eqHtml: () => `${nucHtml(238, 92, 'U')} → ${nucHtml(234, 90, 'Th')} + ${nucHtml(4, 2, 'He')}`,
      desc: 'Hạt α (2p + 2n), Z giảm 2, A giảm 4'
    },
    {
      id: 'beta-', label: 'Phóng xạ β⁻', pColor: 0x38bdf8,
      eqHtml: () => `${nucHtml(14, 6, 'C')} → ${nucHtml(14, 7, 'N')} + ${nucHtml(0, -1, 'e')} + ν̃`,
      desc: 'Electron β⁻, Z tăng 1, A không đổi'
    },
    {
      id: 'beta+', label: 'Phóng xạ β⁺', pColor: 0xf472b6,
      eqHtml: () => `${nucHtml(11, 6, 'C')} → ${nucHtml(11, 5, 'B')} + ${nucHtml(0, '+1', 'e')} + ν`,
      desc: 'Pozitron β⁺, Z giảm 1, A không đổi'
    },
    {
      id: 'gamma', label: 'Phóng xạ γ', pColor: 0xfbbf24,
      eqHtml: () => `${nucHtml(60, 28, 'Ni')}* → ${nucHtml(60, 28, 'Ni')} + γ`,
      desc: 'Photon γ trung hòa, Z và A giữ nguyên'
    }
  ];

  class SimB34PhongXa extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Điện trường / Từ trường
      this.fieldMode = 'electric'; // 'electric' | 'magnetic'
      this.fieldPct = 80; // 0..100%
      this.polarityFlipped = false;
      this.s1RayLines = [];
      this.s1Dots = [];
      this.s1EGroup = null;
      this.s1BGroup = null;
      this.s1PlateL = null;
      this.s1PlateR = null;
      this.s1LblL = null;
      this.s1LblR = null;

      // Cảnh 2: Đâm xuyên
      this.usePaper = true;
      this.useAl = true;
      this.useLead = true;
      this.s2Barriers = {};
      this.s2Dots = [];
      this.s2Beams = [];

      // Cảnh 3: Cơ chế phân rã
      this.decayIdx = 0;
      this.s3Daughter = null;
      this.s3Emit = null;
      this.s3Wave = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'deflection', label: '1. Lệch trong Điện/Từ trường', cameraPos: [0.35, 1.75, 7.0], cameraTarget: [0.2, 0.1, 0] },
        { id: 'penetration', label: '2. Đâm xuyên (Giấy/Nhôm/Chì)', cameraPos: [0.35, 2.0, 7.2], cameraTarget: [0.25, 0, 0] },
        { id: 'nuclear-decay', label: '3. Cơ chế α, β⁻, β⁺, γ', cameraPos: [0.35, 1.8, 6.2], cameraTarget: [0.2, 0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: LỆCH TRONG ĐIỆN TRƯỜNG E & TỪ TRƯỜNG B ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.25 }));

      const leadBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.72, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
      );
      leadBox.position.set(0, -1.82, 0);
      const lblSrc = this.createLabelSprite('Nguồn Px', '#fde68a', 'rgba(120,53,15,0.9)');
      lblSrc.position.set(0, -2.08, 0.55); lblSrc.scale.set(0.95, 0.25, 1);
      g1.add(leadBox, lblSrc);

      // Nhóm Điện trường E (2 bản tụ phẳng)
      this.s1EGroup = new THREE.Group();
      this.s1PlateL = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 2.55, 1.35),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
      );
      this.s1PlateL.position.set(-1.65, 0.15, 0);
      this.s1PlateR = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 2.55, 1.35),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      this.s1PlateR.position.set(1.65, 0.15, 0);
      this.s1LblL = this.createLabelSprite('Bản Âm (−)', '#bfdbfe', 'rgba(30,58,138,0.9)');
      this.s1LblL.position.set(-1.65, 1.72, 0); this.s1LblL.scale.set(1.18, 0.28, 1);
      this.s1LblR = this.createLabelSprite('Bản Dương (+)', '#fecaca', 'rgba(127,29,29,0.9)');
      this.s1LblR.position.set(1.65, 1.72, 0); this.s1LblR.scale.set(1.22, 0.28, 1);
      this.s1EGroup.add(this.s1PlateL, this.s1PlateR, this.s1LblL, this.s1LblR);
      g1.add(this.s1EGroup);

      // Nhóm Từ trường B vuông góc màn hình (⊗ / ⊙)
      this.s1BGroup = new THREE.Group();
      const bZone = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 2.6, 0.6),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.11, roughness: 0.3, depthWrite: false })
      );
      bZone.position.set(0, 0.15, -0.2);
      this.s1BGroup.add(bZone);
      for (let bx = -1.2; bx <= 1.2; bx += 1.2) {
        for (let by = -0.6; by <= 0.9; by += 0.75) {
          const spB = this.createLabelSprite('⊗ B', '#7dd3fc', 'rgba(12,74,110,0.85)');
          spB.position.set(bx, by, -0.25); spB.scale.set(0.55, 0.24, 1);
          this.s1BGroup.add(spB);
        }
      }
      g1.add(this.s1BGroup);

      const specs = [
        { name: 'α (+2e)', color: 0xef4444, eBend: -0.58, bBend: -0.65 },
        { name: 'γ (0)', color: 0xfbbf24, eBend: 0.0, bBend: 0.0 },
        { name: 'β⁻ (-1e)', color: 0x38bdf8, eBend: 1.32, bBend: 1.48 }
      ];
      specs.forEach((sp) => {
        const line = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: sp.color })
        );
        g1.add(line);
        this.s1RayLines.push({ line, spec: sp });

        for (let d = 0; d < 7; d++) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.068, 8, 8),
            new THREE.MeshBasicMaterial({ color: sp.color })
          );
          dot.userData = { spec: sp, phase: d / 7 };
          g1.add(dot);
          this.s1Dots.push(dot);
        }
      });
      this.syncFieldVisual();

      // ── CẢNH 2: ĐÂM XUYÊN (GIẤY / NHÔM / CHÌ) + GEIGER ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.15 }));

      const gun = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 2.35, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65 })
      );
      gun.position.set(-2.95, 0, 0);
      g2.add(gun);

      const bDefs = [
        { key: 'paper', x: -1.15, w: 0.04, col: 0xf8fafc, lbl: 'Giấy', lCol: '#f8fafc' },
        { key: 'al', x: 0.05, w: 0.14, col: 0x94a3b8, lbl: 'Nhôm (Al)', lCol: '#cbd5e1' },
        { key: 'lead', x: 1.25, w: 0.36, col: 0x475569, lbl: 'Chì (Pb)', lCol: '#fde68a' }
      ];
      bDefs.forEach((b) => {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, 2.55, 1.55),
          new THREE.MeshPhysicalMaterial({ color: b.col, transparent: true, opacity: b.key === 'paper' ? 0.90 : 0.72, roughness: 0.4 })
        );
        mesh.position.set(b.x, 0, 0);
        const lbl = this.createLabelSprite(b.lbl, b.lCol, 'rgba(15,23,42,0.88)');
        lbl.position.set(b.x, 1.62, 0); lbl.scale.set(1.05, 0.28, 1);
        g2.add(mesh, lbl);
        this.s2Barriers[b.key] = { mesh, lbl };
      });

      const geiger = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 2.35, 16),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.5 })
      );
      geiger.position.set(2.45, 0, 0);
      const lblGeiger = this.createLabelSprite('Đầu dò Geiger', '#a7f3d0', 'rgba(6,78,59,0.9)');
      lblGeiger.position.set(2.35, 1.62, 0); lblGeiger.scale.set(1.22, 0.28, 1);
      g2.add(geiger, lblGeiger);

      const beamRows = [
        { key: 'alpha', y: 0.78, color: 0xef4444, label: 'α' },
        { key: 'beta', y: 0.0, color: 0x38bdf8, label: 'β⁻' },
        { key: 'gamma', y: -0.78, color: 0xfbbf24, label: 'γ' }
      ];
      beamRows.forEach((br) => {
        const line = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: br.color })
        );
        const lbl = this.createLabelSprite(br.label, '#f8fafc', 'rgba(15,23,42,0.88)');
        lbl.position.set(-2.35, br.y + 0.24, 0.2); lbl.scale.set(0.45, 0.24, 1);
        g2.add(line, lbl);
        this.s2Beams.push({ key: br.key, y: br.y, line });

        for (let i = 0; i < 8; i++) {
          const d = new THREE.Mesh(
            new THREE.SphereGeometry(0.068, 8, 8),
            new THREE.MeshBasicMaterial({ color: br.color })
          );
          d.userData = { key: br.key, y: br.y, phase: i / 8 };
          g2.add(d);
          this.s2Dots.push(d);
        }
      });
      this.syncBarrierVisibility();

      // ── CẢNH 3: CƠ CHẾ PHÓNG XẠ α, β⁻, β⁺, γ ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.15 }));

      this.s3Daughter = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 26, 26),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35 })
      );
      this.s3Emit = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
      );
      this.s3Wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.5, 0.035, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })
      );
      g3.add(this.s3Daughter, this.s3Emit, this.s3Wave);
    }

    _evalRayPoint(spec, u) {
      const sign = this.polarityFlipped ? -1 : 1;
      const scale = this.fieldPct / 100;
      const y = -1.45 + u * 3.15;
      if (this.fieldMode === 'electric') {
        return new THREE.Vector3((u * u) * spec.eBend * scale * sign, y, 0);
      }
      // Trong từ trường đều B, quỹ đạo tròn hơn (nếu u > 0.12 khi vào vùng B)
      const uu = Math.max(0, (u - 0.12) / 0.88);
      return new THREE.Vector3(Math.pow(uu, 1.85) * spec.bBend * scale * sign, y, 0);
    }

    syncFieldVisual() {
      const isE = this.fieldMode === 'electric';
      if (this.s1EGroup) this.s1EGroup.visible = isE;
      if (this.s1BGroup) this.s1BGroup.visible = !isE;
      for (const r of this.s1RayLines) {
        const pts = [];
        for (let i = 0; i <= 30; i++) pts.push(this._evalRayPoint(r.spec, i / 30));
        r.line.geometry.setFromPoints(pts);
      }
    }

    syncBarrierVisibility() {
      if (!this.s2Barriers.paper) return;
      this.s2Barriers.paper.mesh.visible = this.usePaper;
      this.s2Barriers.paper.lbl.visible = this.usePaper;
      this.s2Barriers.al.mesh.visible = this.useAl;
      this.s2Barriers.al.lbl.visible = this.useAl;
      this.s2Barriers.lead.mesh.visible = this.useLead;
      this.s2Barriers.lead.lbl.visible = this.useLead;

      const xStopAlpha = this.usePaper ? -1.17 : (this.useAl ? -0.02 : (this.useLead ? 1.07 : 2.35));
      const xStopBeta = this.useAl ? -0.02 : (this.useLead ? 1.07 : 2.35);
      const xStopGamma = 2.35;

      this.s2Beams.forEach((b) => {
        const xEnd = b.key === 'alpha' ? xStopAlpha : (b.key === 'beta' ? xStopBeta : xStopGamma);
        b.xEnd = xEnd;
        b.line.geometry.setFromPoints([
          new THREE.Vector3(-2.52, b.y, 0),
          new THREE.Vector3(xEnd, b.y, 0)
        ]);
        b.line.material.opacity = (b.key === 'gamma' && this.useLead) ? 0.35 : 0.95;
      });
      this.drawPenPlot();
    }

    drawPenPlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const iAlpha = (this.usePaper || this.useAl || this.useLead) ? 0 : 100;
        const iBeta = (this.useAl || this.useLead) ? 0 : 100;
        const iGamma = this.useLead ? 22 : 100;
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'Tia', 'I(%)', 'Tới Geiger');
        const vals = [
          { lbl: 'α', pct: iAlpha, col: '#ef4444' },
          { lbl: 'β⁻', pct: iBeta, col: '#38bdf8' },
          { lbl: 'γ', pct: iGamma, col: '#fbbf24' }
        ];
        const barW = plotW / 5;
        vals.forEach((v, idx) => {
          const x = padL + (idx + 0.6) * (plotW / 3.2);
          const bh = (v.pct / 100) * plotH * 0.85;
          ctx.fillStyle = v.col;
          ctx.fillRect(x, padT + plotH - bh, barW, bh);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${v.lbl} ${v.pct}%`, x + barW / 2, Math.max(padT + 10, padT + plotH - bh - 5));
        });
      });
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Tách tia trong Điện / Từ trường');
        c1.appendChild(this.makeVLXTActionBtn(
          this.fieldMode === 'electric' ? '⚡ Điện trường E (Đổi Từ trường B)' : '🧲 Từ trường B (Đổi Điện trường E)',
          () => {
            this.fieldMode = this.fieldMode === 'electric' ? 'magnetic' : 'electric';
            this.syncFieldVisual();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTStepperSlider(this.fieldMode === 'electric' ? 'Cường độ E' : 'Cảm ứng từ B', 0, 100, 20, this.fieldPct, ' %', (v) => {
          this.fieldPct = v;
          this.syncFieldVisual();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(
          this.fieldMode === 'electric' ? '🔁 Đảo cực bản tụ (+ ↔ −)' : '🔁 Đảo chiều vectơ B (⊗ ↔ ⊙)',
          () => {
            this.polarityFlipped = !this.polarityFlipped;
            this.s1PlateL.material.color.setHex(this.polarityFlipped ? 0xef4444 : 0x2563eb);
            this.s1PlateR.material.color.setHex(this.polarityFlipped ? 0x2563eb : 0xef4444);
            this.s1LblL.visible = !this.polarityFlipped;
            this.s1LblR.visible = !this.polarityFlipped;
            this.syncFieldVisual();
            this.updateLegend();
          },
          this.polarityFlipped
        ));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Tấm chắn hấp thụ tia');
        c1.appendChild(this.makeVLXTCheckbox('Tờ giấy (Cản tia α)', this.usePaper, (chk) => {
          this.usePaper = chk;
          this.syncBarrierVisibility();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Tấm nhôm Al (Cản β)', this.useAl, (chk) => {
          this.useAl = chk;
          this.syncBarrierVisibility();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Tấm chì Pb (Giảm γ)', this.useLead, (chk) => {
          this.useLead = chk;
          this.syncBarrierVisibility();
          this.updateLegend();
        }));
        dock.appendChild(c1);
        this.drawPenPlot();
      } else {
        const c1 = this.makeVLXTCard('Chọn cơ chế phóng xạ');
        DECAY_MODES.forEach((m, i) => {
          c1.appendChild(this.makeVLXTActionBtn(m.label, () => {
            this.decayIdx = i;
            this.refreshControls();
            this.updateLegend();
          }, this.decayIdx === i));
        });
        dock.appendChild(c1);
        this.hidePlot();
      }
    }

    onResetAll() {
      this.fieldMode = 'electric';
      this.fieldPct = 80;
      this.polarityFlipped = false;
      this.s1PlateL.material.color.setHex(0x2563eb);
      this.s1PlateR.material.color.setHex(0xef4444);
      this.s1LblL.visible = true;
      this.s1LblR.visible = true;
      this.usePaper = true; this.useAl = true; this.useLead = true;
      this.decayIdx = 0; this.isPaused = false;
      this.syncFieldVisual();
      this.syncBarrierVisibility();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        if (this.fieldMode === 'magnetic') {
          return `<strong style="color:#38bdf8">LỆCH TIA PHÓNG XẠ TRONG TỪ TRƯỜNG B (${this.fieldPct}%)</strong>
            <div>• Lực Lorenxơ f = |q|vB uốn cong <b style="color:#ef4444">α (+2e)</b> và <b style="color:#38bdf8">β⁻ (−1e)</b> ngược chiều nhau; <b style="color:#fbbf24">γ (0)</b> đi thẳng</div>`;
        }
        return `<strong style="color:#38bdf8">LỆCH TIA PHÓNG XẠ TRONG ĐIỆN TRƯỜNG E (${this.fieldPct}%)</strong>
          <div>• <b style="color:#ef4444">α (+2e)</b>: lệch về bản âm | <b style="color:#fbbf24">γ (0)</b>: truyền thẳng | <b style="color:#38bdf8">β⁻ (−1e)</b>: lệch mạnh về bản dương</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#fbbf24">KHẢ NĂNG ĐÂM XUYÊN &amp; CHE CHẮN</strong>
          <div>• <b>Giấy</b> chặn hoàn toàn α | <b>Nhôm</b> chặn β | <b>Chì dày</b> suy giảm cường độ tia γ</div>`;
      }
      const m = DECAY_MODES[this.decayIdx];
      return `<strong style="color:#10b981">${m.label.toUpperCase()}: ${m.eqHtml()}</strong>
        <div>• ${m.desc}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        this.s1Dots.forEach((d) => {
          d.userData.phase = (d.userData.phase + dt * 0.65) % 1;
          d.position.copy(this._evalRayPoint(d.userData.spec, d.userData.phase));
        });
      } else if (this.currentSceneIdx === 1) {
        const mapEnd = {};
        this.s2Beams.forEach((b) => { mapEnd[b.key] = b.xEnd || 2.35; });
        this.s2Dots.forEach((d) => {
          d.userData.phase = (d.userData.phase + dt * 0.72) % 1;
          const xEnd = mapEnd[d.userData.key];
          const x = -2.52 + d.userData.phase * (xEnd + 2.52);
          d.position.set(x, d.userData.y, 0);
          d.visible = !(d.userData.key === 'gamma' && this.useLead && x > 1.25 && (Math.round(d.userData.phase * 10) % 2 === 0));
        });
      } else {
        const p = (this.time * 0.48) % 1;
        const m = DECAY_MODES[this.decayIdx];
        this.s3Emit.material.color.setHex(m.pColor);
        const isGamma = m.id === 'gamma';
        this.s3Emit.visible = !isGamma;
        this.s3Wave.visible = isGamma;
        if (isGamma) {
          this.s3Daughter.position.set(0, 0, 0);
          this.s3Wave.scale.setScalar(1 + p * 3.5);
          this.s3Wave.material.opacity = (1 - p) * 0.9;
        } else {
          const emitScale = m.id === 'alpha' ? 1.15 : 0.62;
          this.s3Emit.scale.setScalar(emitScale);
          this.s3Daughter.position.set(-p * 0.45, 0, 0);
          this.s3Emit.position.set(p * 2.55, p * 0.35, 0);
        }
      }
    }
  }

  return SimB34PhongXa;
});
