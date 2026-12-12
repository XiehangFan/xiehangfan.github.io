(() => {
  const button = document.getElementById("sound");
  if (!button) return;

  let context, volume, release;
  const playing = () => button.getAttribute("aria-pressed") === "true";

  function buildSurf(ctx) {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // 两个声道分别生成底噪。滤波和涨落的周期都独立于循环长度。
    const noise = ctx.createBufferSource();
    noise.buffer = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = noise.buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    }

    function band(low, high, level) {
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = low;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = high;
      const gain = ctx.createGain();
      gain.gain.value = level;
      noise.connect(hp).connect(lp).connect(gain).connect(master);
      return { level: gain.gain, cutoff: lp.frequency };
    }

    function modulate(param, period, depth) {
      const wave = ctx.createOscillator();
      wave.frequency.value = 1 / period;
      const amount = ctx.createGain();
      amount.gain.value = depth;
      wave.connect(amount).connect(param);
      wave.start();
    }

    // 浪涌和泡沫共享主节奏，细碎的高频在浪峰附近更亮。
    const swell = band(55, 380, 0.31);
    const foam = band(540, 2400, 0.043);
    modulate(swell.level, 7.3, 0.15);
    modulate(swell.level, 11.8, 0.08);
    modulate(foam.level, 7.3, 0.023);
    modulate(foam.level, 4.2, 0.013);
    modulate(foam.cutoff, 7.3, 1000);
    modulate(foam.cutoff, 1.9, 280);
    noise.start();
    return master.gain;
  }

  function dispose() {
    clearTimeout(release);
    button.setAttribute("aria-pressed", "false");
    if (context && context.state !== "closed") context.close().catch(() => {});
    context = volume = null;
  }

  async function toggle() {
    const start = !playing();
    clearTimeout(release);
    let current;
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        volume = buildSurf(context);
      }
      current = context;
      button.setAttribute("aria-pressed", String(start));
      // 在当前音量上改变目标，反复点击时也不会突然跳变。
      volume.setTargetAtTime(start ? 0.8 : 0, current.currentTime, start ? 0.45 : 0.13);
      if (start) await current.resume();
      else release = setTimeout(dispose, 1200);
    } catch {
      if (current && current !== context) return;
      dispose();
      button.dispatchEvent(new Event("sounderror"));
    }
  }

  button.addEventListener("click", toggle);
  window.addEventListener("pagehide", dispose);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing()) toggle();
  });
})();
