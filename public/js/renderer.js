// ============================================================================
// DEAD FRONTIER (2008 CLASSIC HORROR EDITION) — Pure 90° Gritty Top-Down Renderer
// Photorealistic floorboards/tiles, Persian rugs, persistent 1600x1600 blood
// massacre canvas, shaded furniture hitboxes, pitch-black bevelled walls with
// soft AO shadows, curtains/air-vents, and white circle reticle (⊙)
// ============================================================================

class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.lightCanvas = document.createElement("canvas");
    this.lightCtx = this.lightCanvas.getContext("2d");
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camX = 800;
    this.camY = 800;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.lightScale = 0.5;
    this.lightCanvas.width = Math.max(1, Math.floor(this.width * this.lightScale));
    this.lightCanvas.height = Math.max(1, Math.floor(this.height * this.lightScale));
  }

  render(game) {
    const ctx = this.ctx;
    window.DF_TEXTURES.ensureBaked(ctx);

    const W = window.DF_DATA.WORLD_SIZE;
    const zone = game.zoneData;
    if (!zone) return;

    const lookX = (game.mouse.x - this.width / 2) * 0.14;
    const lookY = (game.mouse.y - this.height / 2) * 0.14;
    const shakeX = (Math.random() - 0.5) * game.cameraShake;
    const shakeY = (Math.random() - 0.5) * game.cameraShake;
    this.camX += (game.player.x + lookX - this.camX) * 0.15;
    this.camY += (game.player.y + lookY - this.camY) * 0.15;

    const tlX = Math.round(-this.camX - shakeX + this.width / 2);
    const tlY = Math.round(-this.camY - shakeY + this.height / 2);

    // Pitch-black void outside map
    ctx.fillStyle = "#030303";
    ctx.fillRect(0, 0, this.width, this.height);

    // 1. Photorealistic Floors (Dirty Wood Planks, Bathroom Tiles & Grimy Alleys)
    this._drawFloorsAndRugs(ctx, zone, W, tlX, tlY);

    // 2. Persistent 1600x1600 Coagulated Blood Massacre Layer (soaks floors & rugs!)
    if (!zone.isOutpost) {
      ctx.drawImage(window.DF_TEXTURES.goreCanvas, tlX, tlY);
    }

    // 3. Ragdoll Corpses, Dismembered Gibs & Brass Shell Casings
    this._drawCorpsesAndCasings(ctx, game, tlX, tlY);

    // 4. Shaded Pre-Rendered Furniture, Vehicles & Barrels (100% aligned with Hitboxes!)
    this._drawFurnitureAndObstacles(ctx, zone, tlX, tlY);

    // 5. Pitch-Black Structural Walls with Bevelled Plaster Trim, AO Shadows, Curtains & Air Vents
    this._drawStructuralWallsAndTrim(ctx, zone, tlX, tlY);

    // 6. Floor Pickups ("Health" & "Ammunition") + Searchable Containers + Outpost Stations
    this._drawPickupsAndLoot(ctx, zone, game, tlX, tlY);

    // 7. Zombies, Survivors, Muzzle Flames, Ballistic Tracers & Sparks
    this._drawEntities(ctx, game, tlX, tlY);

    // 8. Oppressive 2008 DF1 Horror Darkness, Soft Room Falloff & Flashlight Beam
    this._drawHorrorLighting(ctx, zone, game, tlX, tlY);

    // 9. Optional [H] Multi-Zone Hitbox & Physics Wireframe Visualizer
    if (game.showHitboxes) {
      this._drawHitboxDebugLayer(ctx, zone, game, tlX, tlY);
    }

    // 10. Floating Combat Text & Classic 2008 DF1 White Circle Target Reticle (⊙)
    this._drawReticleAndText(ctx, game, tlX, tlY);
  }

  _drawFloorsAndRugs(ctx, zone, W, tlX, tlY) {
    const pats = window.DF_TEXTURES.patterns;
    const spr = window.DF_TEXTURES.sprites;

    ctx.save();
    ctx.translate(tlX, tlY);

    // 1. Grimy Concrete Sidewalk / Industrial Pavement Base across entire 1600x1600 block
    ctx.fillStyle = pats.tile;
    ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = "rgba(16, 15, 14, 0.58)";
    ctx.fillRect(0, 0, W, W);

    // 2. Dynamic Kwun Tong Roads & Narrow Industrial Back Alleys (冷巷)
    for (const r of zone.roads || []) {
      if (r.alley) {
        ctx.fillStyle = "rgba(8, 8, 7, 0.76)";
        ctx.fillRect(r.x, r.y, r.w, r.h);
        // Alley drain grates
        ctx.fillStyle = "#191918";
        if (r.dir === "h") {
          for (let gx = r.x + 80; gx < r.x + r.w - 60; gx += 180) {
            ctx.fillRect(gx, r.y + r.h * 0.5 - 6, 26, 12);
          }
        } else {
          for (let gy = r.y + 80; gy < r.y + r.h - 60; gy += 180) {
            ctx.fillRect(r.x + r.w * 0.5 - 6, gy, 12, 26);
          }
        }
        continue;
      }

      ctx.fillStyle = pats.asphalt;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = "rgba(0,0,0,0.72)";
      ctx.lineWidth = 5;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = "#363430";
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);

      // Center double-yellow road divider & lane dashes
      ctx.strokeStyle = "rgba(178, 132, 38, 0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (r.dir === "v") {
        const cx = r.x + r.w * 0.5;
        ctx.moveTo(cx - 3, r.y + 28); ctx.lineTo(cx - 3, r.y + r.h - 28);
        ctx.moveTo(cx + 3, r.y + 28); ctx.lineTo(cx + 3, r.y + r.h - 28);
      } else {
        const cy = r.y + r.h * 0.5;
        ctx.moveTo(r.x + 28, cy - 3); ctx.lineTo(r.x + r.w - 28, cy - 3);
        ctx.moveTo(r.x + 28, cy + 3); ctx.lineTo(r.x + r.w - 28, cy + 3);
      }
      ctx.stroke();

      if (r.lanes >= 4) {
        ctx.strokeStyle = "rgba(195, 195, 190, 0.18)";
        ctx.setLineDash([18, 20]);
        ctx.beginPath();
        if (r.dir === "v") {
          const q1 = r.x + r.w * 0.25;
          const q3 = r.x + r.w * 0.75;
          ctx.moveTo(q1, r.y + 30); ctx.lineTo(q1, r.y + r.h - 30);
          ctx.moveTo(q3, r.y + 30); ctx.lineTo(q3, r.y + r.h - 30);
        } else {
          const q1 = r.y + r.h * 0.25;
          const q3 = r.y + r.h * 0.75;
          ctx.moveTo(r.x + 30, q1); ctx.lineTo(r.x + r.w - 30, q1);
          ctx.moveTo(r.x + 30, q3); ctx.lineTo(r.x + r.w - 30, q3);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Faded HK Road Name Stencil painted on asphalt
      if (r.label) {
        ctx.save();
        ctx.fillStyle = "rgba(210, 204, 190, 0.18)";
        ctx.font = "bold 14px Georgia, 'PingFang HK', serif";
        ctx.textAlign = "center";
        if (r.dir === "v") {
          ctx.translate(r.x + r.w * 0.5, r.y + Math.min(260, r.h * 0.5));
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(r.label, 0, 5);
        } else {
          ctx.fillText(r.label, r.x + Math.min(340, r.w * 0.5), r.y + r.h * 0.5 - 12);
        }
        ctx.restore();
      }
    }

    // 3. Special Kwun Tong Terrains (駿業街遊樂場 / 翠屏河花園 / 翠屏河明渠雙橋 / 觀塘站高架橋)
    for (const tr of zone.terrains || []) {
      if (tr.type === "park") {
        // Gritty dark desaturated park turf & street ball court
        ctx.fillStyle = "#141f15";
        ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
        ctx.strokeStyle = "#2b362c";
        ctx.lineWidth = 4;
        ctx.strokeRect(tr.x, tr.y, tr.w, tr.h);

        // Faded hardcourt basketball / futsal pitch lines
        const px = tr.x + 70;
        const py = tr.y + 55;
        const pw = Math.min(480, tr.w - 140);
        const ph = Math.min(340, tr.h - 110);
        if (pw > 180 && ph > 120) {
          ctx.fillStyle = "rgba(28, 38, 34, 0.65)";
          ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = "rgba(175, 188, 172, 0.2)";
          ctx.lineWidth = 2;
          ctx.strokeRect(px, py, pw, ph);
          ctx.beginPath();
          ctx.moveTo(px + pw * 0.5, py);
          ctx.lineTo(px + pw * 0.5, py + ph);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(px + pw * 0.5, py + ph * 0.5, 42, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Overgrown dark park trees along corners
        const treeSpots = [
          [tr.x + 34, tr.y + 34],
          [tr.x + tr.w - 34, tr.y + 34],
          [tr.x + 34, tr.y + tr.h - 34],
          [tr.x + tr.w - 34, tr.y + tr.h - 34],
        ];
        for (const [tx, ty] of treeSpots) {
          ctx.fillStyle = "rgba(0,0,0,0.55)";
          ctx.beginPath();
          ctx.arc(tx + 4, ty + 5, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1c2b1d";
          ctx.beginPath();
          ctx.arc(tx, ty, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#0e170f";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        if (tr.label) {
          ctx.fillStyle = "rgba(170, 198, 168, 0.26)";
          ctx.font = "bold 13px Georgia, 'PingFang HK', serif";
          ctx.textAlign = "center";
          ctx.fillText(tr.label, tr.x + tr.w * 0.5, tr.y + 26);
        }
      } else if (tr.type === "canal") {
        // Tsui Ping River Nullah (翠屏河明渠) + Concrete Footbridges
        ctx.fillStyle = "#1f2221";
        ctx.fillRect(tr.x, tr.y - 8, tr.w, tr.h + 16);
        ctx.fillStyle = "#071214";
        ctx.fillRect(tr.x, tr.y, tr.w, tr.h);

        // Murky animated water ripples
        const waveShift = (performance.now() * 0.015) % 40;
        ctx.strokeStyle = "rgba(58, 98, 96, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let wy = tr.y + 22; wy < tr.y + tr.h - 14; wy += 26) {
          for (let wx = tr.x + 20 + waveShift; wx < tr.x + tr.w - 40; wx += 75) {
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + 34, wy);
          }
        }
        ctx.stroke();

        // Draw concrete bridges spanning across the canal
        for (const br of tr.bridges || []) {
          ctx.fillStyle = pats.asphalt;
          ctx.fillRect(br.x, tr.y - 10, br.w, tr.h + 20);
          // Steel bridge side railings
          ctx.fillStyle = "#3a3d3f";
          ctx.fillRect(br.x, tr.y - 10, 8, tr.h + 20);
          ctx.fillRect(br.x + br.w - 8, tr.y - 10, 8, tr.h + 20);
          ctx.fillStyle = "rgba(215, 210, 198, 0.35)";
          ctx.font = "bold 11px 'PingFang HK', serif";
          ctx.textAlign = "center";
          ctx.fillText(br.label, br.x + br.w * 0.5, tr.y + tr.h * 0.5 + 4);
        }
      } else if (tr.type === "viaduct") {
        // Kwun Tong MTR Elevated Viaduct Shadow & Overhead Rail Girders
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
        ctx.strokeStyle = "rgba(70, 76, 82, 0.25)";
        ctx.lineWidth = 3;
        ctx.strokeRect(tr.x, tr.y + 12, tr.w, tr.h - 24);
      }
    }

    // 4. KOHO Safe Zone Compound Floor OR Enterable Landmark Interior Floors
    if (zone.isOutpost && zone.outpostRect) {
      const op = zone.outpostRect;
      ctx.fillStyle = pats.outpost;
      ctx.fillRect(op.x, op.y, op.w, op.h);
      ctx.strokeStyle = "rgba(76, 201, 240, 0.28)";
      ctx.lineWidth = 3;
      ctx.strokeRect(op.x + 12, op.y + 12, op.w - 24, op.h - 24);
      ctx.fillStyle = "rgba(212, 163, 115, 0.26)";
      ctx.font = "bold 18px Georgia, 'PingFang HK', serif";
      ctx.textAlign = "center";
      ctx.fillText(op.title, op.x + op.w * 0.5, op.y + 46);
    }

    for (const b of zone.buildings || []) {
      if (b.isSealed) continue;
      if (b.isRuins) {
        ctx.fillStyle = pats.asphalt;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      } else {
        ctx.fillStyle = b.floor === "tile" ? pats.tile : pats.wood;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (b.bathroomRect) {
          const br = b.bathroomRect;
          ctx.fillStyle = pats.tile;
          ctx.fillRect(br.x, br.y, br.w, br.h);
        }
      }
    }

    // Ornate Persian Rugs & Floor Props (drawn BEFORE goreCanvas so blood stains soak onto rugs!)
    for (const d of zone.roomDecor || []) {
      if (d.type === "rugCircle" && spr.rugCircle) {
        ctx.drawImage(spr.rugCircle, d.x, d.y);
      } else if (d.type === "rugRect" && spr.rugRect) {
        ctx.drawImage(spr.rugRect, d.x, d.y);
      }
    }

    // 5. Sector Border Street Exit Portals (4x2 Kwun Tong Grid)
    const MAX_GX = window.DF_DATA.MAX_GRID_X;
    const MAX_GY = window.DF_DATA.MAX_GRID_Y;
    const pulse = 0.55 + Math.sin(performance.now() * 0.004) * 0.25;
    const drawExit = (ex, ey, ew, eh, nx, ny, arrow) => {
      const isSafe = window.DF_DATA.isOutpostCoord(nx, ny);
      const nInfo = window.DF_DATA.getZoneDangerInfo(nx, ny);
      const shortLbl = isSafe ? `${arrow} 返回 KOHO 安全據點` : `${arrow} ${(nInfo.shortName || "").split("・")[0]} [${nx},${ny}]`;
      ctx.fillStyle = isSafe ? `rgba(76, 201, 240, ${0.24 * pulse})` : `rgba(140, 18, 20, ${0.28 * pulse})`;
      ctx.fillRect(ex, ey, ew, eh);
      ctx.strokeStyle = isSafe ? "rgba(120, 215, 245, 0.58)" : "rgba(185, 28, 28, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ex, ey, ew, eh);
      ctx.fillStyle = isSafe ? "#bde8f7" : "#e05252";
      ctx.font = "bold 11.5px Georgia, 'PingFang HK', serif";
      ctx.textAlign = "center";
      ctx.fillText(shortLbl, ex + ew / 2, ey + eh / 2 + 4);
    };

    if (zone.gx > 0) drawExit(6, 665, 62, 270, zone.gx - 1, zone.gy, "⬅");
    if (zone.gx < MAX_GX) drawExit(W - 68, 665, 62, 270, zone.gx + 1, zone.gy, "➡");
    if (zone.gy > 0) drawExit(665, 6, 270, 50, zone.gx, zone.gy - 1, "⬆");
    if (zone.gy < MAX_GY) drawExit(665, W - 56, 270, 50, zone.gx, zone.gy + 1, "⬇");

    ctx.restore();
  }

  _drawFurnitureAndObstacles(ctx, zone, tlX, tlY) {
    const spr = window.DF_TEXTURES.sprites;

    for (const obs of zone.obstacles || []) {
      if (obs.kind === "canal_water") continue; // Rendered in canal terrain pass
      const sx = tlX + obs.x;
      const sy = tlY + obs.y;

      if (obs.kind === "bed" && spr.bed) {
        ctx.drawImage(spr.bed, sx - 8, sy - 8, obs.w + 16, obs.h + 16);
      } else if (obs.kind === "gurney" && spr.gurney) {
        ctx.drawImage(spr.gurney, sx - 4, sy - 4, obs.w + 8, obs.h + 8);
      } else if (obs.kind === "diningTable" && spr.diningTable) {
        ctx.drawImage(spr.diningTable, sx - 3, sy - 3, obs.w + 8, obs.h + 8);
      } else if (obs.kind === "chair" && spr.chair) {
        ctx.save();
        ctx.translate(sx + obs.w / 2, sy + obs.h / 2);
        ctx.rotate(obs.rot || 0);
        ctx.drawImage(spr.chair, -19, -19, 38, 38);
        ctx.restore();
      } else if (obs.kind === "dresser" && spr.dresser) {
        ctx.drawImage(spr.dresser, sx - 4, sy - 4, obs.w + 8, obs.h + 8);
      } else if (obs.kind === "sink" && spr.sink) {
        ctx.drawImage(spr.sink, sx - 4, sy - 4, obs.w + 8, obs.h + 8);
      } else if (obs.kind === "toilet" && spr.toilet) {
        ctx.drawImage(spr.toilet, sx - 3, sy - 3, obs.w + 6, obs.h + 6);
      } else if (obs.kind === "shelf" && spr.shelf) {
        ctx.drawImage(spr.shelf, sx - 2, sy - 2, obs.w + 4, obs.h + 4);
      } else if (obs.kind === "counter" && spr.counter) {
        ctx.drawImage(spr.counter, sx - 3, sy - 2, obs.w + 6, obs.h + 4);
      } else if (obs.kind === "gunRack" && spr.gunRack) {
        ctx.drawImage(spr.gunRack, sx - 2, sy - 2, obs.w + 4, obs.h + 4);
      } else if (obs.kind === "toyDisplay" && spr.toyDisplay) {
        ctx.drawImage(spr.toyDisplay, sx - 2, sy - 2, obs.w + 4, obs.h + 4);
      } else if (obs.kind === "kmb_bus") {
        // Wrecked Hong Kong Double-Decker Bus (Champagne Gold / Crimson Roof)
        ctx.fillStyle = "rgba(0,0,0,0.78)";
        ctx.fillRect(sx - 5, sy + 6, obs.w + 10, obs.h + 8);
        ctx.fillStyle = "#4f3e24";
        ctx.fillRect(sx, sy, obs.w, obs.h);
        ctx.fillStyle = "#5c1618";
        ctx.fillRect(sx + 4, sy + 4, obs.w - 8, obs.h - 8);
        // Roof AC unit pods
        ctx.fillStyle = "#2b2927";
        if (obs.w > obs.h) {
          ctx.fillRect(sx + obs.w * 0.22, sy + 11, obs.w * 0.28, obs.h - 22);
          ctx.fillRect(sx + obs.w * 0.62, sy + 14, obs.w * 0.18, obs.h - 28);
        } else {
          ctx.fillRect(sx + 11, sy + obs.h * 0.22, obs.w - 22, obs.h * 0.28);
          ctx.fillRect(sx + 14, sy + obs.h * 0.62, obs.w - 28, obs.h * 0.18);
        }
        ctx.strokeStyle = "#171412";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, obs.w, obs.h);
      } else if (["police_car", "burned_sedan", "rust_pickup"].includes(obs.kind)) {
        // Gritty 90° top-down wrecked car
        ctx.fillStyle = "rgba(0,0,0,0.72)";
        ctx.fillRect(sx - 4, sy + 4, obs.w + 8, obs.h + 6);
        ctx.fillStyle =
          obs.kind === "police_car" ? "#1d232b" : obs.kind === "rust_pickup" ? "#36221b" : "#26282b";
        ctx.fillRect(sx, sy, obs.w, obs.h);
        ctx.strokeStyle = "#111315";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, sy, obs.w, obs.h);
        ctx.fillStyle = "#0b0d0f";
        ctx.fillRect(sx + obs.w * 0.18, sy + obs.h * 0.22, obs.w * 0.64, obs.h * 0.56);
      } else if (obs.kind === "sandbag") {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(sx - 2, sy + 3, obs.w + 4, obs.h + 4);
        ctx.fillStyle = "#453d30";
        ctx.fillRect(sx, sy, obs.w, obs.h);
        ctx.strokeStyle = "#262119";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx, sy, obs.w, obs.h);
      }
    }

    // Bedside lamps & overturned electric fans
    for (const d of zone.roomDecor || []) {
      if (d.type === "lamp" && spr.lamp) {
        ctx.drawImage(spr.lamp, tlX + d.x - 17, tlY + d.y - 17);
      } else if (d.type === "fan" && spr.fan) {
        ctx.drawImage(spr.fan, tlX + d.x - 18, tlY + d.y - 18);
      }
    }

    // Shootable Red Bio-Fuel Barrels
    for (const brl of zone.barrels || []) {
      const sx = tlX + brl.x;
      const sy = tlY + brl.y;
      if (brl.exploded) {
        const g = ctx.createRadialGradient(sx, sy, 3, sx, sy, 34);
        g.addColorStop(0, "rgba(5, 5, 5, 0.92)");
        g.addColorStop(1, "rgba(5, 5, 5, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, 34, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.68)";
        ctx.beginPath();
        ctx.arc(sx + 3, sy + 4, brl.r + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#6e1417";
        ctx.beginPath();
        ctx.arc(sx, sy, brl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#33080a";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#946c26";
        ctx.beginPath();
        ctx.arc(sx - 4, sy - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawStructuralWallsAndTrim(ctx, zone, tlX, tlY) {
    // 1. Deep soft Ambient Occlusion wall shadows cast onto adjacent floors
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.62)";
    for (const w of zone.walls) {
      ctx.fillRect(tlX + w.x - 8, tlY + w.y - 8, w.w + 16, w.h + 16);
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    for (const w of zone.walls) {
      ctx.fillRect(tlX + w.x - 15, tlY + w.y - 15, w.w + 30, w.h + 30);
    }

    // 2. Solid Pitch-Black Structural Wall Void + HK Sealed Industrial Building Rooftop Details
    for (const w of zone.walls) {
      const sx = tlX + w.x;
      const sy = tlY + w.y;

      if (w.isSealedBlock) {
        // Sealed Kwun Tong Factory / Commercial Tower Rooftop (concrete parapet, water tank & HVAC units)
        ctx.fillStyle = "#0b0b0c";
        ctx.fillRect(sx, sy, w.w, w.h);
        ctx.fillStyle = "#121213";
        ctx.fillRect(sx + 10, sy + 10, w.w - 20, w.h - 20);
        ctx.strokeStyle = "#2b2824";
        ctx.lineWidth = 3;
        ctx.strokeRect(sx + 2, sy + 2, w.w - 4, w.h - 4);
        ctx.strokeStyle = "#1c1a18";
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 10, sy + 10, w.w - 20, w.h - 20);

        // Rooftop HVAC chiller boxes & water tank silhouette
        if (w.w >= 180 && w.h >= 120) {
          ctx.fillStyle = "#1b1c1e";
          ctx.fillRect(sx + 26, sy + 24, 54, 36);
          ctx.strokeStyle = "#2d2f33";
          ctx.strokeRect(sx + 26, sy + 24, 54, 36);
          ctx.beginPath();
          ctx.arc(sx + w.w - 48, sy + 44, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Corrugated Steel Roller Shutter Bar along street frontage
          const shutY = w.y < 800 ? sy + w.h - 5 : sy + 1;
          ctx.fillStyle = "#383b40";
          ctx.fillRect(sx + w.w * 0.3, shutY, w.w * 0.4, 4);
        }
        continue;
      }

      ctx.fillStyle = w.kind === "pillar" ? "#1c1c1e" : "#050505";
      ctx.fillRect(sx, sy, w.w, w.h);

      ctx.strokeStyle = w.kind === "pillar" ? "#3a3936" : "#2b2926";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sx + 1, sy + 1, w.w - 2, w.h - 2);

      ctx.strokeStyle = "#121110";
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, sy, w.w, w.h);
    }

    // 2b. Crisp Kwun Tong Building Signboards (drawn above wall AO so both enterable & sealed signs pop!)
    for (const b of zone.buildings || []) {
      const sx = tlX + b.x;
      const sy = tlY + b.y;
      let signX = sx + b.w * 0.5;
      let signY = b.doorSide === "S" ? sy + b.h + 15 : sy - 11;
      if (b.isSealed) {
        signY = sy + b.h * 0.5 + 4;
      } else if (b.doorSide === "E") {
        signY = sy + 18;
      }
      const boxW = Math.min(Math.max(176, b.name.length * 10.5), Math.max(190, b.w - 12));
      ctx.fillStyle = b.isSealed ? "rgba(10, 10, 11, 0.88)" : "rgba(8, 8, 8, 0.84)";
      ctx.fillRect(signX - boxW / 2, signY - 13, boxW, 19);
      ctx.strokeStyle = b.signColor || "#8a817c";
      ctx.lineWidth = b.isRare ? 2 : 1.2;
      ctx.strokeRect(signX - boxW / 2, signY - 13, boxW, 19);
      ctx.fillStyle = b.isSealed ? "#9e988e" : (b.signColor || "#d6d1c7");
      ctx.font = "bold 11.5px Georgia, 'PingFang HK', serif";
      ctx.textAlign = "center";
      ctx.fillText(b.name, signX, signY + 1);
    }

    // 3. Pleated Window Curtains & Slatted Metal Air-Vent Grilles on Walls (matches user screenshot!)
    for (const d of zone.roomDecor || []) {
      if (d.type === "curtains") {
        const cx = tlX + d.x;
        const cy = tlY + d.y;
        // Dark window rod
        ctx.fillStyle = "#1a1816";
        ctx.fillRect(cx - 4, cy - 4, 148, 4);
        // Left & right pleated dusty fabric drapes
        const drawDrape = (dx, tilt) => {
          ctx.save();
          ctx.translate(dx, cy);
          ctx.transform(1, 0, tilt, 1, 0, 0);
          ctx.fillStyle = "#5c5549";
          ctx.fillRect(0, 0, 22, 32);
          ctx.strokeStyle = "#36312a";
          ctx.lineWidth = 1.5;
          for (let p = 4; p < 20; p += 4) {
            ctx.beginPath();
            ctx.moveTo(p, 0);
            ctx.lineTo(p, 32);
            ctx.stroke();
          }
          ctx.restore();
        };
        drawDrape(cx, 0.25);
        drawDrape(cx + 118, -0.15);
      } else if (d.type === "air_vent") {
        const vx = tlX + d.x;
        const vy = tlY + d.y;
        ctx.fillStyle = "#4d5052";
        ctx.fillRect(vx, vy, 74, 14);
        ctx.strokeStyle = "#1c1e20";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(vx, vy, 74, 14);
        for (let s = vx + 6; s < vx + 70; s += 6) {
          ctx.beginPath();
          ctx.moveTo(s, vy + 2);
          ctx.lineTo(s, vy + 12);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  _drawPickupsAndLoot(ctx, zone, game, tlX, tlY) {
    const spr = window.DF_TEXTURES.sprites;

    // Classic 2008 DF1 Floor Pickups ("Health" red-cross disc & "Ammunition" brass cartridges)
    for (const pk of zone.floorPickups || []) {
      if (pk.taken || game.sessionTakenPickups.has(pk.id)) continue;
      const sx = tlX + pk.x;
      const sy = tlY + pk.y;
      if (pk.kind === "health" && spr.pickupHealth) {
        ctx.drawImage(spr.pickupHealth, sx - 16, sy - 16);
      } else if (spr.pickupAmmo) {
        ctx.drawImage(spr.pickupAmmo, sx - 17, sy - 13);
      }

      // Classic DF1 red horror label when within sight
      const d = Math.hypot(game.player.x - pk.x, game.player.y - pk.y);
      if (d < 290) {
        ctx.fillStyle = "#cc1414";
        ctx.font = "bold 12px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(pk.label, sx, sy - 17);
      }
    }

    // Outpost Terminals
    for (const st of zone.stations) {
      const sx = tlX + st.x;
      const sy = tlY + st.y;
      ctx.fillStyle = "#141210";
      ctx.fillRect(sx - 26, sy - 20, 52, 40);
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 26, sy - 20, 52, 40);
      ctx.fillStyle = st.color;
      ctx.font = "bold 12px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(st.label, sx, sy - 26);
      if (Math.hypot(game.player.x - st.x, game.player.y - st.y) < 75) {
        ctx.fillStyle = "#e5e5e5";
        ctx.fillText("按 [E] 開啟", sx, sy + 35);
      }
    }

    // Searchable Containers / Corpses
    const pulse = 0.55 + Math.sin(performance.now() * 0.005) * 0.35;
    for (const sp of zone.lootSpots) {
      const isLooted = game.lootedSpots.has(sp.id);
      const sx = tlX + sp.x;
      const sy = tlY + sp.y;

      ctx.fillStyle = isLooted ? "#171614" : "#292118";
      ctx.fillRect(sx - 13, sy - 10, 26, 20);
      ctx.strokeStyle = isLooted ? "#262522" : `rgba(185, 145, 75, ${pulse})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 13, sy - 10, 26, 20);

      if (!isLooted) {
        const dist = Math.hypot(game.player.x - sp.x, game.player.y - sp.y);
        if (dist < 64) {
          ctx.fillStyle = "#d4a373";
          ctx.font = "bold 11.5px Georgia, serif";
          ctx.textAlign = "center";
          ctx.fillText("按住 [E] 搜刮", sx, sy - 15);
        }
      }
    }

    // Outpost fire barrels
    for (const p of zone.props || []) {
      if (p.type === "fire_barrel") {
        const flick = 13 + Math.sin(performance.now() * 0.018 + p.x) * 3;
        ctx.fillStyle = "#2b221e";
        ctx.beginPath();
        ctx.arc(tlX + p.x, tlY + p.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d95d16";
        ctx.beginPath();
        ctx.arc(tlX + p.x, tlY + p.y, flick * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawCorpsesAndCasings(ctx, game, tlX, tlY) {
    // Ejected Brass Shell Casings
    for (const cs of game.casings) {
      ctx.save();
      ctx.translate(tlX + cs.x, tlY + cs.y);
      ctx.rotate(cs.rot);
      ctx.fillStyle = cs.color;
      ctx.fillRect(-2.4, -1, 4.8, 2);
      ctx.restore();
    }

    // Persistent Sliding 3D-Lit Ragdoll Zombie Corpses + Coagulating Blood Pools
    for (const c of game.corpses) {
      window.DF_CHARS.drawCorpse(ctx, tlX + c.x, tlY + c.y, c);
    }

    // Dismembered 3D-Shaded Gore Gibs (shattered skull fragments, severed arms, visceral chunks)
    for (const g of game.gibs) {
      window.DF_CHARS.drawGib(ctx, tlX + g.x, tlY + g.y, g);
    }
  }

  _drawEntities(ctx, game, tlX, tlY) {
    // C-Virus Sizzling Acid Puddles & Flying Gastric Acid Globs!
    for (const ap of game.acidPuddles || []) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.75, ap.life * 0.3);
      const ag = ctx.createRadialGradient(tlX + ap.x, tlY + ap.y, 3, tlX + ap.x, tlY + ap.y, ap.r);
      ag.addColorStop(0, "rgba(155, 225, 45, 0.85)");
      ag.addColorStop(0.7, "rgba(85, 155, 25, 0.55)");
      ag.addColorStop(1, "rgba(40, 90, 15, 0)");
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(tlX + ap.x, tlY + ap.y, ap.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const sp of game.acidSpits || []) {
      ctx.fillStyle = "#b8f23a";
      ctx.beginPath();
      ctx.arc(tlX + sp.x, tlY + sp.y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(145, 225, 45, 0.4)";
      ctx.beginPath();
      ctx.arc(tlX + sp.x - sp.vx * 0.02, tlY + sp.y - sp.vy * 0.02, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ballistic Tracers
    for (const b of game.projectiles) {
      const grad = ctx.createLinearGradient(tlX + b.prevX, tlY + b.prevY, tlX + b.x, tlY + b.y);
      grad.addColorStop(0, "rgba(255, 190, 90, 0.05)");
      grad.addColorStop(1, "rgba(255, 232, 165, 0.85)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = b.heavy ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(tlX + b.prevX, tlY + b.prevY);
      ctx.lineTo(tlX + b.x, tlY + b.y);
      ctx.stroke();
    }

    // Sparks & Blood Droplets
    for (const sp of game.sparks) {
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(tlX + sp.x, tlY + sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Explosions
    for (const ex of game.explosions) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ex.alpha);
      ctx.strokeStyle = ex.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(tlX + ex.x, tlY + ex.y, ex.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Melee Slash Arcs
    for (const s of game.slashEffects) {
      ctx.save();
      ctx.translate(tlX + s.x, tlY + s.y);
      ctx.strokeStyle = `rgba(165, 18, 22, ${s.alpha * 0.75})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, s.range * 0.82, s.angle - s.arc * 0.5, s.angle + s.arc * 0.5);
      ctx.stroke();
      ctx.strokeStyle = `rgba(215, 215, 215, ${s.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    const now = performance.now();
    for (const z of game.getRenderZombies()) {
      window.DF_CHARS.drawZombie(ctx, tlX + z.x, tlY + z.y, z, now);
    }

    for (const peer of game.getCoopSurvivors()) {
      window.DF_CHARS.drawSurvivor(ctx, tlX + peer.x, tlY + peer.y, peer, false, null);
    }
    window.DF_CHARS.drawSurvivor(ctx, tlX + game.player.x, tlY + game.player.y, game.player, true, game);
  }

  _drawGrittyZombie(ctx, tlX, tlY, z, now) {
    const zdef = window.DF_DATA.ZOMBIES[z.t] || window.DF_DATA.ZOMBIES.walker;
    const sx = tlX + z.x;
    const sy = tlY + z.y;
    const r = zdef.radius;

    // Deep dark contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.beginPath();
    ctx.arc(sx + 2, sy + 4, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    if (z.b || zdef.isBoss) {
      const auraR = r + 14 + Math.sin(now * 0.015) * 4;
      const grad = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, auraR);
      grad.addColorStop(0, "rgba(210, 75, 10, 0.62)");
      grad.addColorStop(1, "rgba(120, 10, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(z.a || 0);

    const walk = Math.sin(now * (z.cr ? 0.007 : 0.013) + z.x * 0.1);

    // Pale necrotic reaching arms (desaturated 2008 horror tone!)
    const skinTone = z.hitFlash > 0 ? "#d9c8c8" : z.t === "bloater" ? "#637a54" : "#78756a";
    const coatTone = z.hitFlash > 0 ? "#7a4444" : z.t === "crimson" ? "#421416" : "#222422";

    if (z.t === "tendril" || z.t === "boss_behemoth") {
      ctx.strokeStyle = "#4f1222";
      ctx.lineWidth = z.b ? 5.5 : 3;
      for (let t = -1; t <= 1; t += 2) {
        ctx.beginPath();
        ctx.moveTo(-3, t * r * 0.4);
        ctx.quadraticCurveTo(-r * 0.85, t * (r * 1.25 + walk * 7), r * 0.5, t * (r * 1.1 - walk * 5));
        ctx.stroke();
      }
    }

    ctx.strokeStyle = skinTone;
    ctx.lineWidth = Math.max(4, r * 0.28);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(2, -r * 0.64);
    ctx.lineTo(r * 1.12 + walk * 3, -r * 0.38);
    ctx.moveTo(2, r * 0.64);
    ctx.lineTo(r * 1.12 - walk * 3, r * 0.38);
    ctx.stroke();

    // Dark tattered blood-stained coat shoulders
    ctx.fillStyle = coatTone;
    ctx.beginPath();
    ctx.ellipse(-2, 0, r * 0.72, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0a0a0a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (z.t === "crimson" || z.t === "boss_behemoth") {
      ctx.fillStyle = "#2b1b1d";
      ctx.strokeStyle = "#5c646b";
      ctx.beginPath();
      ctx.arc(3, -r * 0.72, r * 0.32, 0, Math.PI * 2);
      ctx.arc(3, r * 0.72, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Coagulated blood across chest
    ctx.fillStyle = "rgba(78, 5, 8, 0.9)";
    ctx.beginPath();
    ctx.arc(1, 1, r * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Shaded Overhead Zombie Head (matches Head Hitbox!)
    const headOffset = z.t === "hound" ? r * 0.62 : r * 0.34;
    const headR = z.b ? r * 0.38 : r * 0.42;
    ctx.fillStyle = skinTone;
    ctx.beginPath();
    ctx.arc(headOffset, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.arc(headOffset - 2, 0, headR * 0.72, 0.7, -0.7);
    ctx.fill();

    ctx.restore();

    if (z.hp < z.mhp || z.b) {
      const bw = z.b ? 78 : 30;
      const pct = Math.max(0, z.hp / Math.max(1, z.mhp));
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.fillRect(sx - bw / 2, sy - r - 12, bw, z.b ? 6 : 3.5);
      ctx.fillStyle = "#a81418";
      ctx.fillRect(sx - bw / 2, sy - r - 12, bw * pct, z.b ? 6 : 3.5);
    }
  }

  _drawGrittySurvivor(ctx, tlX, tlY, p, isLocal, game = null) {
    const sx = tlX + p.x;
    const sy = tlY + p.y;
    const recoil = isLocal ? p.recoilOffset || 0 : 0;

    // Dark contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.beginPath();
    ctx.arc(sx + 2, sy + 4, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(p.angle || 0);

    const wdef = window.DF_DATA.WEAPONS[p.weaponId] || window.DF_DATA.WEAPONS.wpn_tmp;
    if (wdef.type === "melee") {
      ctx.strokeStyle = wdef.isChainsaw ? "#8c381c" : "#8e969c";
      ctx.lineWidth = wdef.isChainsaw ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(8 - recoil, 6);
      ctx.lineTo(28 - recoil, 8);
      ctx.stroke();
    } else {
      const barrelLen = wdef.id === "wpn_pistol" || wdef.id === "wpn_tmp" ? 19 : 26;
      ctx.fillStyle = "#2b2f33";
      ctx.fillRect(8 - recoil, 1.5, barrelLen, 4);

      // Authentic 2008 DF1 Crisp Tear-Drop Muzzle Flame right at barrel tip! (see user screenshot!)
      if (isLocal && game && game.muzzleFlashTimer > 0) {
        const fx = 9 + barrelLen - recoil;
        const fg = ctx.createRadialGradient(fx + 7, 3.5, 1, fx + 7, 3.5, 12);
        fg.addColorStop(0, "#ffffff");
        fg.addColorStop(0.45, "#ffd97d");
        fg.addColorStop(1, "rgba(255, 130, 20, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(fx + 8, 3.5, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dark Gritty Tactical Coat Shoulders (matches "You" sprite in 2008 DF1 screenshot!)
    ctx.fillStyle = isLocal ? "#1a1c1e" : "#222922";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 11, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#08090a";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Sleeves / Hands gripping weapon center-right
    ctx.strokeStyle = "#2a2d30";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(1, -9);
    ctx.lineTo(12 - recoil, 1);
    ctx.moveTo(1, 9);
    ctx.lineTo(12 - recoil, 5);
    ctx.stroke();

    ctx.fillStyle = "#9e826c";
    ctx.beginPath();
    ctx.arc(13 - recoil, 3, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Overhead Shaded Head / Hair
    ctx.fillStyle = "#8c7562";
    ctx.beginPath();
    ctx.arc(1, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#26211d";
    ctx.beginPath();
    ctx.arc(-0.5, 0, 7.4, 0.5, -0.5);
    ctx.fill();

    ctx.restore();

    if (!isLocal) {
      ctx.fillStyle = "#b8c4cc";
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(`${p.name}`, sx, sy - 22);
    } else if (game && game.lootingState) {
      const pct = Math.min(1, game.lootingState.progress / game.lootingState.duration);
      ctx.fillStyle = "rgba(0,0,0,0.9)";
      ctx.fillRect(sx - 32, sy - 30, 64, 7);
      ctx.fillStyle = "#b81414";
      ctx.fillRect(sx - 31, sy - 29, 62 * pct, 5);
    } else if (game && game.reloadTimer > 0) {
      const pct = 1 - game.reloadTimer / Math.max(0.1, game.reloadDuration);
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.fillRect(sx - 24, sy - 28, 48, 5);
      ctx.fillStyle = "#a89f91";
      ctx.fillRect(sx - 24, sy - 28, 48 * pct, 5);
    }
  }

  _drawHorrorLighting(ctx, zone, game, tlX, tlY) {
    const lctx = this.lightCtx;
    const s = this.lightScale;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;

    lctx.globalCompositeOperation = "source-over";
    lctx.fillStyle = zone.isOutpost ? "rgba(4, 4, 5, 0.48)" : "rgba(2, 2, 3, 0.84)";
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = "destination-out";

    const punchCircle = (wx, wy, radius, intensity = 0.9) => {
      const x = (tlX + wx) * s;
      const y = (tlY + wy) * s;
      const r = radius * s;
      const g = lctx.createRadialGradient(x, y, r * 0.06, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${intensity})`);
      g.addColorStop(0.5, `rgba(255,255,255,${intensity * 0.62})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    };

    const punchFlashlight = (wx, wy, angle, length = 540, spread = 0.48) => {
      const x = (tlX + wx) * s;
      const y = (tlY + wy) * s;
      const len = length * s;
      const g = lctx.createRadialGradient(x, y, 10 * s, x, y, len);
      g.addColorStop(0, "rgba(255,255,255,0.96)");
      g.addColorStop(0.6, "rgba(255,255,255,0.68)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.moveTo(x, y);
      lctx.arc(x, y, len, angle - spread, angle + spread);
      lctx.closePath();
      lctx.fill();
    };

    // Soft 2008 DF1 room awareness glow + directional flashlight cone
    punchCircle(game.player.x, game.player.y, 265, 0.92);
    if (!zone.isOutpost || game.flashlightOn) {
      punchFlashlight(game.player.x, game.player.y, game.player.angle, 560, 0.48);
    }

    if (game.muzzleFlashTimer > 0) {
      punchCircle(game.muzzleFlashPos.x, game.muzzleFlashPos.y, 440, 0.96);
    }

    for (const peer of game.getCoopSurvivors()) {
      punchCircle(peer.x, peer.y, 190, 0.8);
      punchFlashlight(peer.x, peer.y, peer.angle || 0, 440, 0.42);
    }

    const now = performance.now();
    for (const lamp of zone.streetLamps) {
      if (lamp.flicker && Math.sin(now * 0.02 + lamp.x) > 0.75) continue;
      punchCircle(lamp.x, lamp.y, lamp.warm ? 330 : lamp.dimRoom ? 250 : 210, lamp.warm ? 0.9 : 0.68);
    }

    ctx.save();
    ctx.drawImage(this.lightCanvas, 0, 0, this.width, this.height);

    // Classic 2008 DF1 Heavy Dark Edge Vignette
    const lowHp = game.player.hp < game.player.maxHp * 0.38;
    const vg = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.32,
      this.width / 2,
      this.height / 2,
      this.width * 0.72
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, lowHp ? "rgba(95, 4, 6, 0.74)" : "rgba(0, 0, 0, 0.68)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _drawHitboxDebugLayer(ctx, zone, game, tlX, tlY) {
    ctx.save();
    ctx.lineWidth = 1.5;

    for (const c of zone.moveColliders) {
      ctx.strokeStyle = c.blocksBullets ? "rgba(255, 65, 65, 0.85)" : "rgba(74, 222, 128, 0.85)";
      ctx.strokeRect(tlX + c.x, tlY + c.y, c.w, c.h);
    }

    for (const brl of zone.barrels || []) {
      if (brl.exploded) continue;
      ctx.strokeStyle = "#fb923c";
      ctx.beginPath();
      ctx.arc(tlX + brl.x, tlY + brl.y, brl.r + 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(tlX + game.player.x, tlY + game.player.y, 15, 0, Math.PI * 2);
    ctx.stroke();

    for (const z of game.getRenderZombies()) {
      const hb = window.DF_PHYSICS.getZombieHitboxes(z);
      ctx.save();
      ctx.translate(tlX + hb.torso.x, tlY + hb.torso.y);
      ctx.rotate(hb.torso.angle);
      ctx.strokeStyle = "#f97316";
      ctx.strokeRect(-hb.torso.halfL, -hb.torso.halfW, hb.torso.halfL * 2, hb.torso.halfW * 2);
      ctx.restore();

      [hb.limbL, hb.limbR].forEach((limb) => {
        ctx.strokeStyle = limb.zone === "armor" ? "#94a3b8" : "#c084fc";
        ctx.beginPath();
        ctx.arc(tlX + limb.x, tlY + limb.y, limb.r, 0, Math.PI * 2);
        ctx.stroke();
      });

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tlX + hb.head.x, tlY + hb.head.y, hb.head.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.5;
    }

    ctx.fillStyle = "rgba(8, 8, 8, 0.9)";
    ctx.fillRect(14, 198, 372, 24);
    ctx.strokeStyle = "#fde047";
    ctx.strokeRect(14, 198, 372, 24);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "left";
    ctx.fillText("HITBOX [H]: 黃=爆頭2.5x | 橙=軀幹OBB | 紫=斷肢 | 綠=傢俬低掩體", 20, 214);
    ctx.restore();
  }

  _drawReticleAndText(ctx, game, tlX, tlY) {
    for (const ft of game.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = ft.big ? "bold 15px Georgia, serif" : "bold 12.5px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#000000";
      ctx.fillText(ft.text, tlX + ft.x + 1.5, tlY + ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, tlX + ft.x, tlY + ft.y);
      ctx.restore();
    }

    // Classic 2008 DF1 White Circle Reticle (⊙) — matches user screenshot!
    if (!game.isModalOpen()) {
      const mx = game.mouse.x;
      const my = game.mouse.y;
      let overHead = false;
      for (const z of game.getRenderZombies()) {
        const hb = window.DF_PHYSICS.getZombieHitboxes(z);
        if (Math.hypot(game.mouse.worldX - hb.head.x, game.mouse.worldY - hb.head.y) <= hb.head.r * 1.25) {
          overHead = true;
          break;
        }
      }

      const radius = Math.max(9, 8 + game.reticleSpread * 95);
      ctx.save();
      ctx.strokeStyle = overHead ? "#ff3b3b" : "rgba(235, 235, 235, 0.9)";
      ctx.lineWidth = overHead ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.arc(mx, my, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = overHead ? "#ff3b3b" : "#ffffff";
      ctx.beginPath();
      ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

window.GameRenderer = GameRenderer;
