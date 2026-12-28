// Short mechanical noises, generated once per cabinet. Keep the samples
// mono so they also sound the same on a single phone speaker.
const rate = 24000;
const tau = Math.PI * 2;

// Each contact excites the body and a higher resonance in the hardware.
// Delay (s), strength, body Hz, ring Hz, decay (s), amount of friction.
const contacts = {
  press: [
    [0, 0.32, 386, 1570, 0.016, 0.29],
    [0.035, 0.15, 263, 967, 0.022, 0.32],
  ],
  grip: [
    [0, 0.18, 631, 2380, 0.014, 0.39],
    [0.026, 0.31, 319, 1566, 0.034, 0.27],
    [0.068, 0.1, 530, 1943, 0.022, 0.33],
  ],
  empty: [
    [0, 0.29, 587, 2837, 0.033, 0.24],
    [0.013, 0.19, 849, 2221, 0.044, 0.28],
  ],
  open: [
    [0, 0.21, 423, 1833, 0.018, 0.42],
    [0.048, 0.13, 652, 2187, 0.032, 0.28],
  ],
  slip: [[0, 0.18, 268, 618, 0.053, 0.91]],
  land: [
    [0, 0.41, 146, 372, 0.047, 0.31],
    [0.116, 0.11, 184, 499, 0.027, 0.56],
  ],
  door: [
    [0, 0.25, 281, 824, 0.031, 0.38],
    [0.042, 0.12, 497, 1488, 0.02, 0.32],
  ],
};

export function makeSample(name) {
  const motor = name === "motor";
  const data = new Float32Array(motor ? rate : rate * 0.36);
  let seed = 79;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  let brush = 0;
  if (motor) {
    // Whole turns in one second give a seamless gear hum. Brush friction
    // and a slightly uneven gear tooth keep it from sounding like a beep.
    for (let i = 0; i < data.length; i++) {
      const t = (tau * i) / rate;
      const shaft = 126 * t + 0.17 * Math.sin(5 * t) + 0.09 * Math.sin(23 * t);
      brush += 0.37 * (noise() - brush);
      const buzz = 0.034 * Math.sin(shaft) + 0.021 * Math.sin(shaft * 2) + 0.013 * Math.sin(shaft * 5.5);
      data[i] = (buzz + 0.057 * brush + 0.009 * Math.sin(shaft * 9)) * (0.91 + 0.09 * Math.sin(31 * t));
    }
    return data;
  }
  for (const [delay, level, hz, ring, decay, friction] of contacts[name]) {
    for (let i = Math.round(delay * rate); i < data.length; i++) {
      const t = i / rate - delay;
      const env = Math.min(1, t / (name === "slip" ? 0.034 : 0.001)) * Math.exp(-t / decay);
      brush += (name === "land" ? 0.16 : 0.53) * (noise() - brush);
      const body = Math.sin(tau * hz * t + 1.9 * (1 - Math.exp(-t * 90)));
      const metal = Math.sin(tau * ring * t) * Math.exp(-t * 17);
      data[i] += level * env * ((1 - friction) * (body + 0.49 * metal) + friction * brush * 1.7);
    }
  }
  return data;
}

export function cabinetAudio(ctx) {
  const samples = new Map();
  const active = new Set();
  let motor;
  function voice(name) {
    if (!samples.has(name)) {
      const data = makeSample(name);
      const buffer = ctx.createBuffer(1, data.length, rate);
      buffer.getChannelData(0).set(data);
      samples.set(name, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = samples.get(name);
    const gain = ctx.createGain();
    source.connect(gain);
    gain.connect(ctx.destination);
    const sound = { source, gain: gain.gain };
    source.onended = () => {
      active.delete(sound);
      source.disconnect();
      gain.disconnect();
    };
    active.add(sound);
    return sound;
  }
  function fade(sound) {
    const now = ctx.currentTime;
    sound.gain.cancelScheduledValues(now);
    sound.gain.setTargetAtTime(0, now, 0.009);
    sound.source.stop(now + 0.052);
    active.delete(sound);
  }
  function drive(speed, hoist) {
    if (speed < 0.045) {
      if (motor) fade(motor);
      motor = null;
      return;
    }
    const now = ctx.currentTime;
    if (!motor) {
      motor = voice("motor");
      motor.gain.value = 0;
      motor.source.loop = true;
      motor.source.start();
    }
    const power = Math.min(1, speed / 3);
    const pitch = (hoist ? 0.67 : 0.83) + power * 0.52;
    motor.source.playbackRate.setTargetAtTime(pitch, now, 0.052);
    motor.gain.cancelScheduledValues(now);
    motor.gain.setTargetAtTime(0.31 + power * 0.69, now, 0.024);
    // A stalled frame or a background tab must never leave a motor running audibly.
    motor.gain.setTargetAtTime(0, now + 0.16, 0.035);
  }
  return {
    drive,
    play(name) {
      voice(name).source.start();
    },
    stop() {
      for (const sound of active) fade(sound);
      motor = null;
    },
  };
}
