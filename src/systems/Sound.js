export class SoundSystem {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.masterGain.gain.value = 0.3;
        this.isPlaying = false;
        this.beat = 0;
    }

    startMusic() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.ctx.resume();
        this.scheduleNextBeat();
    }

    stopMusic() {
        this.isPlaying = false;
    }

    scheduleNextBeat() {
        if (!this.isPlaying) return;
        
        const time = this.ctx.currentTime + 0.05;
        const tempo = 124; // Slightly faster for energy
        const beatDuration = 60 / tempo;

        // Bass Pulse
        this.playOsc(55, time, 0.15, 'square', 0.08);
        
        if (this.beat % 2 === 0) this.playKick(time);
        if (this.beat % 2 === 1) this.playSnare(time);

        // Optimized Melody (Limited layers)
        if (this.beat % 4 === 0) {
            const scale = [110, 146, 196]; 
            const freq = scale[Math.floor(Math.random() * scale.length)];
            this.playOsc(freq, time, 0.2, 'sawtooth', 0.05);
        }

        this.beat = (this.beat + 1) % 16;
        this.timer = setTimeout(() => this.scheduleNextBeat(), beatDuration * 1000);
    }

    playOsc(freq, time, dur, type, vol) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, time);
        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time);
        osc.stop(time + dur);
    }

    playKick(time) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
        gain.gain.setValueAtTime(1, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time);
        osc.stop(time + 0.5);
    }

    playSnare(time) {
        const noise = this.ctx.createBufferSource();
        const bufferSize = this.ctx.sampleRate * 0.1;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1000, time);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        noise.start(time);
    }

    playClick() {
        this.playOsc(800, this.ctx.currentTime, 0.05, 'sine', 0.2);
    }

    playAttack() {
        this.playOsc(200, this.ctx.currentTime, 0.2, 'sawtooth', 0.3);
        // Added "Whoosh"
        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.3);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.3);
        osc.connect(gain); gain.connect(this.masterGain);
        osc.start(); osc.stop(this.ctx.currentTime + 0.3);
    }

    playHit() {
        this.playOsc(60, this.ctx.currentTime, 0.4, 'triangle', 0.5);
        // White noise burst for impact
        const noise = this.ctx.createBufferSource();
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.2, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
        noise.connect(gain); gain.connect(this.masterGain);
        noise.start();
    }

    playVictory() {
        const time = this.ctx.currentTime;
        [261, 329, 392, 523].forEach((f, i) => {
            this.playOsc(f, time + i * 0.1, 0.5, 'sine', 0.3);
        });
    }
}

export const GlobalSound = new SoundSystem();
