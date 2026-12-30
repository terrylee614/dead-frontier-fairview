// ============================================================================
// DEAD FRONTIER: FAIRVIEW HOLDOUT — Apocalyptic Desolate Ambience & Gore Foley
// Pure Web Audio API real-time procedural soundscape & combat impact synthesizer:
//   - Hollow desolate LFO wind gusts + indoor/outdoor dynamic acoustic muffling
//   - Sub-bass apocalyptic dread drone + distant rusted metal creaks & echoes
//   - Street slapback reverb bus for gunshots, explosions & distant zombie howls
//   - Visceral flesh thuds, headshot skull cracks, limb-sever rips, ricochets,
//     pump-shotgun rack, brass shell casings, footsteps, acid sizzle & heartbeat
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceStarted = false;

    // Master & Send Buses
    this.masterGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.echoIn = null;

    // Continuous Wind & Dread Nodes
    this.windLowFilter = null;
    this.windHighFilter = null;
    this.windHighGain = null;
    this.droneGain = null;
    this.droneFilter = null;

    // Timers
    this.lastGroan = 0;
    this.nextDistantFoleyAt = 0;
    this.nextHeartbeatAt = 0;
    this.noiseBufShort = null;
    this.noiseBufMed = null;
    this.loopPinkBuf = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._setupBuses();
      this._bakeNoiseBuffers();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    if (this.ctx && !this.ambienceStarted) {
      this._startApocalypticAmbience();
    }
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0 : 0.92, this.ctx.currentTime, 0.05);
    }
  }

  _setupBuses() {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0.0 : 0.92;

    // Soft dynamics compressor so overlapping shotgun pellets + explosions never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;

    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.value = 0.85;

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 1.0;

    // Desolate Empty-Street Slapback Echo / Reverb Bus (175ms + 340ms filtered feedback)
    this.echoIn = ctx.createGain();
    this.echoIn.gain.value = 0.34;
    const delay1 = ctx.createDelay(1.0);
    delay1.delayTime.value = 0.175;
    const fb = ctx.createGain();
    fb.gain.value = 0.36;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 1350;

    this.echoIn.connect(delay1);
    delay1.connect(damp);
    damp.connect(fb);
    fb.connect(delay1);
    damp.connect(comp);

    this.ambienceGain.connect(comp);
    this.sfxGain.connect(comp);
    comp.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
  }

  _bakeNoiseBuffers() {
    const sr = this.ctx.sampleRate;

    const makeImpactNoise = (dur, decayFactor = 0.32) => {
      const len = Math.floor(sr * dur);
      const buf = this.ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * decayFactor));
      }
      return buf;
    };

    this.noiseBufShort = makeImpactNoise(0.18, 0.28);
    this.noiseBufMed = makeImpactNoise(0.45, 0.36);

    // Seamless 7-second Pink/Brown Noise loop for hollow desolate wind!
    const loopLen = sr * 7;
    this.loopPinkBuf = this.ctx.createBuffer(1, loopLen, sr);
    const out = this.loopPinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < loopLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    // Crossfade loop seam (first/last 0.2s) so zero click occurs at wrap-around
    const fadeSamples = Math.floor(sr * 0.2);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      out[i] = out[i] * t + out[loopLen - fadeSamples + i] * (1 - t);
    }
  }

  // ==========================================================================
  // 1. Continuous Desolate Wind & Apocalyptic Dread Ambience
  // ==========================================================================
  _startApocalypticAmbience() {
    if (this.ambienceStarted || !this.ctx) return;
    this.ambienceStarted = true;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Layer A: Hollow Low Canyon Draft (empty buildings & desolate ruined streets)
    const windSrc1 = ctx.createBufferSource();
    windSrc1.buffer = this.loopPinkBuf;
    windSrc1.loop = true;

    this.windLowFilter = ctx.createBiquadFilter();
    this.windLowFilter.type = "bandpass";
    this.windLowFilter.frequency.value = 175;
    this.windLowFilter.Q.value = 2.8;

    const windLowGain = ctx.createGain();
    windLowGain.gain.setValueAtTime(0.001, now);
    windLowGain.gain.linearRampToValueAtTime(0.42, now + 2.2);

    // Slow breathing LFO sweeping low wind resonance (115 Hz .. 235 Hz)
    const lfo1 = ctx.createOscillator();
    const lfo1Gain = ctx.createGain();
    lfo1.type = "sine";
    lfo1.frequency.value = 0.065;
    lfo1Gain.gain.value = 62;
    lfo1.connect(lfo1Gain).connect(this.windLowFilter.frequency);

    windSrc1.connect(this.windLowFilter).connect(windLowGain).connect(this.ambienceGain);
    windSrc1.start(now);
    lfo1.start(now);

    // Layer B: Eerie Whistling Cold Wind Gusts across empty asphalt highways
    const windSrc2 = ctx.createBufferSource();
    windSrc2.buffer = this.loopPinkBuf;
    windSrc2.loop = true;

    this.windHighFilter = ctx.createBiquadFilter();
    this.windHighFilter.type = "bandpass";
    this.windHighFilter.frequency.value = 510;
    this.windHighFilter.Q.value = 5.4;

    this.windHighGain = ctx.createGain();
    this.windHighGain.gain.setValueAtTime(0.001, now);
    this.windHighGain.gain.linearRampToValueAtTime(0.16, now + 2.5);

    const lfo2 = ctx.createOscillator();
    const lfo2Gain = ctx.createGain();
    lfo2.type = "sine";
    lfo2.frequency.value = 0.11;
    lfo2Gain.gain.value = 185;
    lfo2.connect(lfo2Gain).connect(this.windHighFilter.frequency);

    const gustLfo = ctx.createOscillator();
    const gustLfoGain = ctx.createGain();
    gustLfo.type = "sine";
    gustLfo.frequency.value = 0.043;
    gustLfoGain.gain.value = 0.09;
    gustLfo.connect(gustLfoGain).connect(this.windHighGain.gain);

    windSrc2.connect(this.windHighFilter).connect(this.windHighGain).connect(this.ambienceGain);
    windSrc2.start(now + 0.3);
    lfo2.start(now);
    gustLfo.start(now);

    // Layer C: Haunting Sub-Bass Apocalyptic Dread Drone (55 Hz + eerie detuned fifth/minor)
    const drone1 = ctx.createOscillator();
    const drone2 = ctx.createOscillator();
    drone1.type = "sawtooth";
    drone2.type = "triangle";
    drone1.frequency.value = 55.0; // A1
    drone2.frequency.value = 82.1; // Slightly flat E2 for desolate tension

    this.droneFilter = ctx.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.value = 125;

    this.droneGain = ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.001, now);
    this.droneGain.gain.linearRampToValueAtTime(0.055, now + 3.0);

    drone1.connect(this.droneFilter);
    drone2.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain).connect(this.ambienceGain);
    drone1.start(now);
    drone2.start(now);

    this.nextDistantFoleyAt = performance.now() + 4500;
  }

  // Called once per frame from game.js to adapt acoustics to indoors/outdoors, danger & low HP!
  updateAmbience(game) {
    if (this.muted || !this.ctx || !this.ambienceStarted) return;
    const now = this.ctx.currentTime;
    const nowMs = performance.now();
    const zone = game.zoneData;
    if (!zone) return;

    // Check if player is inside an enclosed shop building vs out on the open 4-lane main street
    let isIndoors = false;
    if (!zone.isOutpost) {
      for (const b of zone.buildings) {
        if (
          !b.isRuins &&
          game.player.x >= b.x &&
          game.player.x <= b.x + b.w &&
          game.player.y >= b.y &&
          game.player.y <= b.y + b.h
        ) {
          isIndoors = true;
          break;
        }
      }
    }

    // Smoothly muffle high whistling wind when stepping indoors into a store!
    if (this.windHighGain) {
      const targetWind = zone.isOutpost ? 0.08 : isIndoors ? 0.055 : 0.17;
      this.windHighGain.gain.setTargetAtTime(targetWind, now, 0.35);
    }

    // Deepen apocalyptic sub-drone in deeper sectors or high Aggro horde!
    if (this.droneGain && this.droneFilter) {
      const tier = zone.gx + zone.gy;
      const aggroBoost = (game.aggro || 0) / 100;
      const targetDrone = zone.isOutpost ? 0.025 : Math.min(0.11, 0.045 + tier * 0.006 + aggroBoost * 0.04);
      this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.5);
      this.droneFilter.frequency.setTargetAtTime(115 + aggroBoost * 95, now, 0.5);
    }

    // Periodic Distant Desolate Foley (rusted signboard creak, distant wind gust, far-off eerie howl)
    if (nowMs >= this.nextDistantFoleyAt) {
      this.nextDistantFoleyAt = nowMs + 6500 + Math.random() * 8500;
      const r = Math.random();
      if (zone.isOutpost) {
        this._playDistantMetalCreak(0.035);
      } else if (r < 0.42) {
        this._playDistantMetalCreak(0.06);
      } else if (r < 0.75) {
        this._playDistantHollowGust();
      } else {
        this._playDistantInfectedHowl();
      }
    }

    // Low-HP Tense Heartbeat Thump (< 38% HP)
    const hpPct = game.player.hp / Math.max(1, game.player.maxHp);
    if (hpPct > 0 && hpPct < 0.38 && !zone.isOutpost) {
      const beatInterval = 520 + hpPct * 900;
      if (nowMs >= this.nextHeartbeatAt) {
        this.nextHeartbeatAt = nowMs + beatInterval;
        this._playHeartbeat();
      }
    }
  }

  _playDistantMetalCreak(vol = 0.055) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Rusted store signboard / iron gate swinging slowly in the wind
    const osc = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const bp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const base = 340 + Math.random() * 210;
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 1.18, now + 0.55);
    osc.frequency.linearRampToValueAtTime(base * 0.92, now + 1.25);

    mod.frequency.value = 27;
    modG.gain.value = 35;
    mod.connect(modG).connect(osc.frequency);

    bp.type = "bandpass";
    bp.frequency.value = 950;
    bp.Q.value = 6.5;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);

    osc.connect(bp).connect(gain);
    gain.connect(this.ambienceGain);
    gain.connect(this.echoIn);

    osc.start(now);
    mod.start(now);
    osc.stop(now + 1.4);
    mod.stop(now + 1.4);
  }

  _playDistantHollowGust() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.loopPinkBuf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 7.5;
    bp.frequency.setValueAtTime(290, now);
    bp.frequency.exponentialRampToValueAtTime(640, now + 1.1);
    bp.frequency.exponentialRampToValueAtTime(240, now + 2.6);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.7);

    src.connect(bp).connect(g).connect(this.ambienceGain);
    src.start(now, Math.random() * 3, 2.8);
  }

  _playDistantInfectedHowl() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = "sawtooth";
    const f = 145 + Math.random() * 55;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.linearRampToValueAtTime(f * 1.32, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 1.65);

    lp.type = "bandpass";
    lp.frequency.value = 460;
    lp.Q.value = 3.2;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.7);

    osc.connect(lp).connect(g);
    g.connect(this.echoIn); // Echoes down distant city blocks!
    osc.start(now);
    osc.stop(now + 1.75);
  }

  _playHeartbeat() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.16].forEach((off, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + off);
      osc.frequency.exponentialRampToValueAtTime(28, now + off + 0.12);
      g.gain.setValueAtTime(idx === 0 ? 0.22 : 0.14, now + off);
      g.gain.exponentialRampToValueAtTime(0.002, now + off + 0.13);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now + off);
      osc.stop(now + off + 0.14);
    });
  }

  // ==========================================================================
  // 2. Visceral Combat Impact, Skull Crack, Dismemberment & Ricochet Foley
  // ==========================================================================
  playHit(crit = false, opts = {}) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const isHeadshot = Boolean(opts.headshot || crit);
    const isSever = Boolean(opts.sever);
    const isMelee = Boolean(opts.melee);

    // 1. Heavy Meaty Body Thud (punchy low-frequency kinetic transfer)
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    thud.type = "triangle";
    thud.frequency.setValueAtTime(isMelee ? 165 : 145, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    thudG.gain.setValueAtTime(isHeadshot ? 0.34 : 0.24, now);
    thudG.gain.exponentialRampToValueAtTime(0.004, now + 0.12);
    thud.connect(thudG).connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.13);

    // 2. Wet Flesh & Gore Squelch (filtered transient noise burst)
    const squelch = this.ctx.createBufferSource();
    squelch.buffer = this.noiseBufShort;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(isHeadshot ? 1350 : 780, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.12);
    const sqG = this.ctx.createGain();
    sqG.gain.setValueAtTime(isHeadshot ? 0.32 : 0.2, now);
    sqG.gain.exponentialRampToValueAtTime(0.005, now + 0.13);
    squelch.connect(bp).connect(sqG).connect(this.sfxGain);
    squelch.start(now);

    // 3. Crisp Bone / Cranium Crack on Headshot or Limb Dismemberment!
    if (isHeadshot || isSever) {
      const snap = this.ctx.createOscillator();
      const snapG = this.ctx.createGain();
      snap.type = "sawtooth";
      snap.frequency.setValueAtTime(isHeadshot ? 1750 : 920, now);
      snap.frequency.exponentialRampToValueAtTime(190, now + 0.065);
      snapG.gain.setValueAtTime(0.24, now);
      snapG.gain.exponentialRampToValueAtTime(0.003, now + 0.07);
      snap.connect(snapG).connect(this.sfxGain);
      snap.start(now);
      snap.stop(now + 0.075);
    }
  }

  playRicochet(isMetal = false) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (isMetal) {
      // Metallic bullet ping off armor plate / wrecked police car!
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      const startF = 2100 + Math.random() * 800;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(startF * 0.48, now + 0.16);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.003, now + 0.17);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      // Concrete wall chip / dust thwack
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBufShort;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 1450;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.004, now + 0.08);
      src.connect(hp).connect(g).connect(this.sfxGain);
      src.start(now);
    }
  }

  // ==========================================================================
  // 3. Weapons: Melee Blades/Blunts, Chainsaw, Firearms + Street Echo & Casings
  // ==========================================================================
  playShot(weaponId) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    if (weaponId === "wpn_chainsaw") {
      // Snarling 2-stroke Grinder Chainsaw roar!
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc2.type = "square";
      const f = 92 + Math.random() * 26;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 1.45, now + 0.09);
      osc2.frequency.setValueAtTime(f * 2.03, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.008, now + 0.1);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.105);
      osc2.stop(now + 0.105);
      return;
    }

    const def = window.DF_DATA.WEAPONS[weaponId];
    if (def && def.type === "melee") {
      const isBlade = weaponId === "wpn_knife" || weaponId === "wpn_katana" || weaponId === "wpn_fireaxe";
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBufShort;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = isBlade ? 3.2 : 1.6;
      filter.frequency.setValueAtTime(isBlade ? 1450 : 520, now);
      filter.frequency.exponentialRampToValueAtTime(isBlade ? 420 : 160, now + 0.15);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.008, now + 0.15);
      src.connect(filter).connect(gain).connect(this.sfxGain);
      src.start(now);
      return;
    }

    // Firearm Blast + Empty-Street Slapback Echo + Delayed Shell Casing Clink
    const isShotgun = weaponId === "wpn_shotgun";
    const isMagnum = weaponId === "wpn_magnum";
    const isHeavy = isShotgun || isMagnum || weaponId === "wpn_minigun" || weaponId === "wpn_m4";

    const src = this.ctx.createBufferSource();
    src.buffer = isHeavy ? this.noiseBufMed : this.noiseBufShort;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(isShotgun ? 2100 : isMagnum ? 2800 : 3200, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + (isHeavy ? 0.3 : 0.16));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isShotgun ? 0.42 : isHeavy ? 0.34 : 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.006, now + (isHeavy ? 0.32 : 0.17));

    src.connect(filter).connect(gain);
    gain.connect(this.sfxGain);
    gain.connect(this.echoIn); // Gunshots echo hauntingly off empty buildings!
    src.start(now);

    // Chest-thumping sub-punch
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isShotgun ? 135 : isMagnum ? 165 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    og.gain.setValueAtTime(isShotgun ? 0.38 : 0.22, now);
    og.gain.exponentialRampToValueAtTime(0.004, now + 0.13);
    osc.connect(og).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.135);

    // Pump-Action M870 "Chk-Chk" slide rack!
    if (isShotgun) {
      [0.28, 0.38].forEach((off, idx) => {
        const pSrc = this.ctx.createBufferSource();
        pSrc.buffer = this.noiseBufShort;
        const pBp = this.ctx.createBiquadFilter();
        pBp.type = "bandpass";
        pBp.frequency.value = idx === 0 ? 1800 : 2400;
        pBp.Q.value = 4.0;
        const pG = this.ctx.createGain();
        pG.gain.setValueAtTime(0.11, now + off);
        pG.gain.exponentialRampToValueAtTime(0.004, now + off + 0.055);
        pSrc.connect(pBp).connect(pG).connect(this.sfxGain);
        pSrc.start(now + off);
      });
    } else if (Math.random() < 0.55) {
      // Subtle brass shell casing bouncing on asphalt/floorboards!
      const clinkOff = 0.19 + Math.random() * 0.08;
      const cOsc = this.ctx.createOscillator();
      const cG = this.ctx.createGain();
      cOsc.type = "sine";
      cOsc.frequency.setValueAtTime(4200 + Math.random() * 950, now + clinkOff);
      cG.gain.setValueAtTime(0.032, now + clinkOff);
      cG.gain.exponentialRampToValueAtTime(0.001, now + clinkOff + 0.045);
      cOsc.connect(cG).connect(this.sfxGain);
      cOsc.start(now + clinkOff);
      cOsc.stop(now + clinkOff + 0.05);
    }
  }

  // ==========================================================================
  // 4. Footsteps, Player Hurt, Explosion, Acid Sizzle, Reload, Loot & Sirens
  // ==========================================================================
  playFootstep(surface = "asphalt", bloody = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBufShort;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = surface === "wood" ? 2.6 : 1.5;
    bp.frequency.value = bloody ? 950 : surface === "wood" ? 360 + Math.random() * 90 : 680 + Math.random() * 140;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.002, now + 0.065);
    src.connect(bp).connect(g).connect(this.sfxGain);
    src.start(now);
  }

  playPlayerHurt() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Visceral zombie claw rip + heavy body impact
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBufShort;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(220, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.34, now);
    g.gain.exponentialRampToValueAtTime(0.005, now + 0.17);
    src.connect(bp).connect(g).connect(this.sfxGain);
    src.start(now);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.15);
    og.gain.setValueAtTime(0.26, now);
    og.gain.exponentialRampToValueAtTime(0.004, now + 0.16);
    osc.connect(og).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playExplosion() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Massive fuel-barrel concussion wave + street echo!
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBufMed;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.006, now + 0.45);
    src.connect(lp).connect(g);
    g.connect(this.sfxGain);
    g.connect(this.echoIn);
    src.start(now);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.42);
    sg.gain.setValueAtTime(0.52, now);
    sg.gain.exponentialRampToValueAtTime(0.004, now + 0.44);
    sub.connect(sg).connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.45);
  }

  playAcidSizzle() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBufShort;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(2800, now);
    hp.frequency.exponentialRampToValueAtTime(1200, now + 0.18);
    hp.Q.value = 2.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.004, now + 0.18);
    src.connect(hp).connect(g).connect(this.sfxGain);
    src.start(now);
  }

  playReload() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.19, 0.36].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(idx === 0 ? 640 : idx === 1 ? 920 : 1240, now + offset);
      gain.gain.setValueAtTime(0.075, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.004, now + offset + 0.045);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  }

  playLoot() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Zippered backpack / supply rustle + subtle confirmation tone
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBufShort;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1600;
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.09, now);
    rg.gain.exponentialRampToValueAtTime(0.003, now + 0.1);
    src.connect(bp).connect(rg).connect(this.sfxGain);
    src.start(now);

    [440, 587.33].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.085, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.004, now + idx * 0.07 + 0.14);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.15);
    });
  }

  playBossSiren() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.linearRampToValueAtTime(285, now + 0.7);
    osc.frequency.linearRampToValueAtTime(105, now + 1.5);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 1.55);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    gain.connect(this.echoIn);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  playZombieGroan(ztype = "t_zombie") {
    if (this.muted || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastGroan < 2100) return;
    this.lastGroan = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    const base =
      ztype === "cerberus"
        ? 155 + Math.random() * 45
        : ztype === "whopper" || ztype === "boss_tyrant" || ztype === "boss_nemesis"
        ? 48 + Math.random() * 18
        : 74 + Math.random() * 32;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 0.74, now + 0.48);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(ztype === "cerberus" ? 680 : 340, now);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.003, now + 0.5);
    osc.connect(filter).connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }
}

window.DF_AUDIO = new SoundEngine();
