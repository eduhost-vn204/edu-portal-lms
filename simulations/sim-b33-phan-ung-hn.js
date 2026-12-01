/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 33: PHẢN ỨNG HẠT NHÂN (PHÂN HẠCH & NHIỆT HẠCH)
 * Mã bài: B762a4f776cf9
 *   1. Phân hạch U-235 (1 hạt nhân U-236* tách mảnh & Lò phản ứng dây chuyền với chất làm chậm + thanh điều khiển Bo/Cd)
 *   2. Phản ứng nhiệt hạch D + T → He + n + 17,6 MeV (Rào thế Coulomb theo nhiệt độ Plasma)
 *   3. Kiểm chứng 4 định luật bảo toàn (Z, A, Động lượng, Năng lượng toàn phần)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB33PhanUngHN = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  class SimB33PhanUngHN extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Phân hạch
      this.s1Mode = 'reactor'; // 'reactor' | 'single'
      this.rodDepth = 35; // 0..100 %
      this.singlePhase = 0;
      this.reactorNuclei = [];
      this.reactorNeutrons = [];
      this.reactorRods = [];
      this.fissionCount = 0;
      this.powerHistory = [];

      // Cảnh 2: Nhiệt hạch D + T
      this.plasmaTempMK = 110; // 20..150 triệu K
      this.s2Phase = 0;

      // Cảnh 3: 4 định luật bảo toàn
      this.s3Angle = 0;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'fission', label: '1. Phân hạch & Lò U-235', cameraPos: [0.35, 1.9, 7.6], cameraTarget: [0.25, 0, 0] },
        { id: 'fusion', label: '2. Nhiệt hạch D + T', cameraPos: [0.35, 1.85, 6.4], cameraTarget: [0.25, 0, 0] },
        { id: 'conservation', label: '3. 4 Định luật bảo toàn', cameraPos: [0.35, 1.9, 6.8], cameraTarget: [0.25, 0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: PHÂN HẠCH 1 HẠT NHÂN & LÒ PHẢN ỨNG DÂY CHUYỀN ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.25 }));

      this.s1SingleGrp = new THREE.Group();
      this.s1Neutron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      this.s1U = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }));
      this.s1FragA = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      this.s1FragB = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), new THREE.MeshStandardMaterial({ color: 0xa78bfa }));
      this.s1SingleGrp.add(this.s1Neutron, this.s1U, this.s1FragA, this.s1FragB);
      this.s1SecNeutrons = [];
      for (let i = 0; i < 3; i++) {
        const sn = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        this.s1SingleGrp.add(sn);
        this.s1SecNeutrons.push(sn);
      }
      g1.add(this.s1SingleGrp);

      // Lò phản ứng dây chuyền 16 hạt nhân U-235 + chất làm chậm (nước/graphit) + 3 thanh điều khiển Bo/Cd
      this.s1ReactorGrp = new THREE.Group();
      const vessel = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(4.8, 3.5, 1.2)),
        new THREE.LineBasicMaterial({ color: 0x475569 })
      );
      vessel.position.set(-0.2, 0.05, 0);

      const moderator = new THREE.Mesh(
        new THREE.BoxGeometry(4.72, 3.42, 1.12),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.09, roughness: 0.25, depthWrite: false })
      );
      moderator.position.set(-0.2, 0.05, 0);

      const lblMod = this.createLabelSprite('Chất làm chậm', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblMod.position.set(1.45, -1.92, 0.25); lblMod.scale.set(1.22, 0.28, 1);
      this.s1ReactorGrp.add(vessel, moderator, lblMod);

      [-1.15, -0.20, 0.75].forEach((rx) => {
        const rod = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 3.1, 0.9),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 })
        );
        rod.userData = { x: rx };
        this.s1ReactorGrp.add(rod);
        this.reactorRods.push(rod);
      });

      const uGeo = new THREE.SphereGeometry(0.24, 16, 16);
      const cols = [-1.85, -0.70, 0.25, 1.35];
      const rows = [-1.10, -0.35, 0.40, 1.15];
      rows.forEach((ry) => {
        cols.forEach((cx) => {
          const mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32 });
          const u = new THREE.Mesh(uGeo, mat);
          u.position.set(cx, ry, 0);
          u.userData = { intact: true, basePos: new THREE.Vector3(cx, ry, 0) };
          this.s1ReactorGrp.add(u);
          this.reactorNuclei.push(u);
        });
      });

      g1.add(this.s1ReactorGrp);
      this.updateReactorRods();
      this.triggerChainStart();
      this.syncS1Visibility();

      // ── CẢNH 2: NHIỆT HẠCH D + T → He + n ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.15 }));

      const tokamakRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.04, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
      );
      tokamakRing.rotation.x = Math.PI / 2;
      tokamakRing.position.y = -0.35;
      g2.add(tokamakRing);

      this.s2D = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 18), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      this.s2T = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      this.s2He = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 20), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      this.s2n = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      this.s2Flash = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.04, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 })
      );
      g2.add(this.s2D, this.s2T, this.s2He, this.s2n, this.s2Flash);

      const lblD = this.createLabelSprite('Đơteri D', '#bae6fd', 'rgba(12,74,110,0.9)'); lblD.position.set(-1.6, 0.9, 0); lblD.scale.set(0.95, 0.28, 1);
      const lblT = this.createLabelSprite('Triti T', '#a7f3d0', 'rgba(6,78,59,0.9)'); lblT.position.set(1.6, 0.9, 0); lblT.scale.set(0.95, 0.28, 1);
      g2.add(lblD, lblT);

      // ── CẢNH 3: 4 ĐỊNH LUẬT BẢO TOÀN ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.15 }));

      this.s3Before = new THREE.Mesh(new THREE.SphereGeometry(0.50, 20, 20), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      this.s3Before.position.set(-1.6, 0.2, 0);
      this.s3Arrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.7, 0.2, 0), 1.35, 0x38bdf8, 'Bảo toàn Z, A', 0.04);
      this.s3AfterA = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      this.s3AfterB = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 18), new THREE.MeshStandardMaterial({ color: 0xa78bfa }));
      this.s3VecA = this.createArrow3D(new THREE.Vector3(1, 0.5, 0), new THREE.Vector3(1.4, 0.7, 0), 1.1, 0x10b981, 'p₁', 0.03);
      this.s3VecB = this.createArrow3D(new THREE.Vector3(1, -0.5, 0), new THREE.Vector3(1.4, -0.3, 0), 1.1, 0xa78bfa, 'p₂', 0.03);
      this.s3AfterA.position.set(1.4, 0.7, 0);
      this.s3AfterB.position.set(1.4, -0.3, 0);
      g3.add(this.s3Before, this.s3Arrow, this.s3AfterA, this.s3AfterB, this.s3VecA, this.s3VecB);
    }

    syncS1Visibility() {
      if (this.s1SingleGrp) this.s1SingleGrp.visible = (this.s1Mode === 'single');
      if (this.s1ReactorGrp) this.s1ReactorGrp.visible = (this.s1Mode === 'reactor');
    }

    updateReactorRods() {
      const yRod = 3.25 - (this.rodDepth / 100) * 3.1;
      this.reactorRods.forEach((rod) => {
        rod.position.set(rod.userData.x, yRod, 0);
      });
    }

    _spawnNeutron(pos, dir) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      m.position.copy(pos);
      this.s1ReactorGrp.add(m);
      this.reactorNeutrons.push({ mesh: m, pos: pos.clone(), vel: dir.clone().normalize().multiplyScalar(2.4), life: 4.5 });
    }

    triggerChainStart() {
      this.reactorNeutrons.forEach((n) => this.s1ReactorGrp.remove(n.mesh));
      this.reactorNeutrons = [];
      this.fissionCount = 0;
      this.powerHistory = [];
      this.reactorNuclei.forEach((u) => {
        u.visible = true;
        u.userData.intact = true;
        u.material.color.setHex(0xf59e0b);
        u.scale.setScalar(1);
      });
      this._spawnNeutron(new THREE.Vector3(-2.5, 0.40, 0), new THREE.Vector3(1, 0, 0));
      this._spawnNeutron(new THREE.Vector3(-2.5, -0.35, 0), new THREE.Vector3(1, 0.08, 0));
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Phân hạch hạt nhân');
        c1.appendChild(this.makeVLXTActionBtn(
          this.s1Mode === 'reactor' ? '🏭 Lò phản ứng (Đổi 1 hạt nhân)' : '⚛️ 1 hạt nhân (Đổi Lò dây chuyền)',
          () => {
            this.s1Mode = this.s1Mode === 'reactor' ? 'single' : 'reactor';
            this.syncS1Visibility();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        if (this.s1Mode === 'reactor') {
          c1.appendChild(this.makeVLXTStepperSlider('Thanh điều khiển Bo/Cd', 0, 100, 10, this.rodDepth, ' %', (v) => {
            this.rodDepth = v;
            this.updateReactorRods();
            this.updateLegend();
          }));
          c1.appendChild(this.makeVLXTActionBtn('⚡ Nạp mới & Bắn nơtron', () => {
            this.triggerChainStart();
            this.updateLegend();
          }));
          this.drawFissionPlot();
        } else {
          this.hidePlot();
        }
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Điều kiện nhiệt hạch D + T');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ Plasma', 20, 150, 10, this.plasmaTempMK, ' tr.K', (v) => {
          this.plasmaTempMK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Bảo toàn phản ứng hạt nhân');
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Chạy tiếp' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      }
    }

    drawFissionPlot() {
      if (this.currentSceneIdx !== 0 || this.s1Mode !== 'reactor') return;
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'Phân hạch', `Đã tách ${this.fissionCount}/16`);
        const arr = this.powerHistory;
        if (arr.length < 2) return;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i++) {
          const x = padL + (i / (arr.length - 1)) * plotW;
          const y = padT + plotH - (arr[i] / 16) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    onResetAll() {
      this.s1Mode = 'reactor';
      this.rodDepth = 35;
      this.plasmaTempMK = 110;
      this.isPaused = false;
      this.updateReactorRods();
      this.triggerChainStart();
      this.syncS1Visibility();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const u235 = nucHtml(235, 92, 'U');
      if (this.currentSceneIdx === 0) {
        if (this.s1Mode === 'reactor') {
          const regime = this.rodDepth >= 60 ? 'k &lt; 1 (Tắt dần)' : (this.rodDepth <= 20 ? 'k &gt; 1 (Vượt hạn)' : 'k ≈ 1 (Ổn định)');
          return `<strong style="color:#f59e0b">LÒ PHẢN ỨNG ${u235} + CHẤT LÀM CHẬM + THANH Bo/Cd</strong>
            <div>• Độ cắm thanh Bo/Cd: <b>${this.rodDepth}%</b> (<b>${regime}</b>) | Phân hạch: <b style="color:#34d399">${this.fissionCount}/16</b></div>`;
        }
        return `<strong style="color:#f59e0b">PHÂN HẠCH: ${nucHtml(1, 0, 'n')} + ${u235} → ${nucHtml(141, 56, 'Ba')} + ${nucHtml(92, 36, 'Kr')} + 3${nucHtml(1, 0, 'n')}</strong>
          <div>• Hấp thụ nơtron chậm tạo ${nucHtml(236, 92, 'U')}* không bền rồi tách 2 mảnh + tỏa ~200 MeV</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const fused = this.plasmaTempMK >= 80;
        return `<strong style="color:#34d399">NHIỆT HẠCH: ${nucHtml(2, 1, 'D')} + ${nucHtml(3, 1, 'T')} → ${nucHtml(4, 2, 'He')} + ${nucHtml(1, 0, 'n')} + 17,6 MeV</strong>
          <div>• Nhiệt độ T = <b>${this.plasmaTempMK} triệu K</b> → <b style="color:${fused ? '#34d399' : '#f87171'}">${fused ? 'ĐỦ vượt rào Coulomb → Tổng hợp thành ' + nucHtml(4, 2, 'He') + '!' : 'Chưa đủ nhiệt độ (&lt; 80 triệu K) → Đẩy nhau!'}</b></div>`;
      }
      return `<strong style="color:#38bdf8">4 ĐỊNH LUẬT BẢO TOÀN TRONG PHẢN ỨNG HẠT NHÂN</strong>
        <div>• Bảo toàn: Điện tích <b>Z</b>, Số nuclôn <b>A</b>, Động lượng <b>p⃗</b>, Năng lượng toàn phần</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        if (this.s1Mode === 'single') {
          this.singlePhase = (this.singlePhase + dt * 0.35) % 1;
          const p = this.singlePhase;
          if (p < 0.30) {
            const u = p / 0.30;
            this.s1Neutron.visible = true; this.s1Neutron.position.set(-2.6 + u * 2.3, 0, 0);
            this.s1U.visible = true; this.s1U.scale.setScalar(1);
            this.s1FragA.visible = this.s1FragB.visible = false;
            this.s1SecNeutrons.forEach(sn => { sn.visible = false; });
          } else if (p < 0.46) {
            this.s1Neutron.visible = false;
            this.s1U.visible = true;
            this.s1U.scale.set(1.22, 0.85, 0.85);
            this.s1FragA.visible = this.s1FragB.visible = false;
          } else {
            const u = (p - 0.46) / 0.54;
            this.s1U.visible = false;
            this.s1FragA.visible = this.s1FragB.visible = true;
            this.s1FragA.position.set(u * 1.4, u * 1.1, 0);
            this.s1FragB.position.set(u * 1.2, -u * 1.2, 0);
            [[-0.3, 1.3], [1.4, 0.1], [0.5, -1.3]].forEach(([vx, vy], i) => {
              const sn = this.s1SecNeutrons[i];
              sn.visible = true;
              sn.position.set(u * vx * 2.0, u * vy * 1.5, 0);
            });
          }
        } else {
          for (let i = this.reactorNeutrons.length - 1; i >= 0; i--) {
            const n = this.reactorNeutrons[i];
            n.life -= dt;
            n.pos.addScaledVector(n.vel, dt);
            n.mesh.position.copy(n.pos);

            let absorbed = false;
            for (const rod of this.reactorRods) {
              if (Math.abs(n.pos.x - rod.position.x) < 0.14 && n.pos.y >= rod.position.y - 1.55 && n.pos.y <= rod.position.y + 1.55) {
                absorbed = true;
                break;
              }
            }
            if (!absorbed) {
              for (const u of this.reactorNuclei) {
                if (u.userData.intact && n.pos.distanceTo(u.position) < 0.34) {
                  u.userData.intact = false;
                  u.material.color.setHex(0x10b981);
                  u.scale.setScalar(0.62);
                  this.fissionCount++;
                  this.updateLegend();
                  [-0.45, 0.35].forEach((angOff) => {
                    const baseAng = Math.atan2(n.vel.y, n.vel.x) + angOff + (Math.random() - 0.5) * 0.5;
                    this._spawnNeutron(u.position, new THREE.Vector3(Math.cos(baseAng), Math.sin(baseAng), 0));
                  });
                  absorbed = true;
                  break;
                }
              }
            }
            if (absorbed || n.life <= 0 || Math.abs(n.pos.x) > 2.8 || Math.abs(n.pos.y) > 2.0) {
              this.s1ReactorGrp.remove(n.mesh);
              this.reactorNeutrons.splice(i, 1);
            }
          }
          if (this.powerHistory.length === 0 || Math.floor(this.time * 4) > Math.floor((this.time - dt) * 4)) {
            this.powerHistory.push(this.fissionCount);
            if (this.powerHistory.length > 60) this.powerHistory.shift();
          }
          this.drawFissionPlot();
        }
      } else if (this.currentSceneIdx === 1) {
        this.s2Phase = (this.s2Phase + dt * 0.42) % 1;
        const p = this.s2Phase;
        const canFuse = this.plasmaTempMK >= 80;
        if (p < 0.42) {
          const u = p / 0.42;
          const stopDist = canFuse ? 0.15 : 0.65;
          this.s2D.visible = this.s2T.visible = true;
          this.s2He.visible = this.s2n.visible = false;
          this.s2Flash.material.opacity = 0;
          this.s2D.position.set(-1.9 + u * (1.9 - stopDist), 0, 0);
          this.s2T.position.set(1.9 - u * (1.9 - stopDist), 0, 0);
        } else if (canFuse) {
          const u = (p - 0.42) / 0.58;
          this.s2D.visible = this.s2T.visible = false;
          this.s2He.visible = this.s2n.visible = true;
          this.s2He.position.set(-u * 1.1, u * 0.25, 0);
          this.s2n.position.set(u * 2.1, -u * 0.35, 0);
          this.s2Flash.scale.setScalar(1 + u * 3.0);
          this.s2Flash.material.opacity = Math.max(0, (1 - u) * 0.85);
        } else {
          const u = (p - 0.42) / 0.58;
          this.s2D.visible = this.s2T.visible = true;
          this.s2He.visible = this.s2n.visible = false;
          this.s2Flash.material.opacity = 0;
          this.s2D.position.set(-0.65 - u * 1.25, u * 0.45, 0);
          this.s2T.position.set(0.65 + u * 1.25, -u * 0.45, 0);
        }
      } else {
        this.s3Angle += dt * 1.6;
        const pulse = Math.sin(this.s3Angle) * 0.18;
        this.s3AfterA.position.y = 0.7 + pulse;
        this.s3AfterB.position.y = -0.3 - pulse;
      }
    }
  }

  return SimB33PhanUngHN;
});
