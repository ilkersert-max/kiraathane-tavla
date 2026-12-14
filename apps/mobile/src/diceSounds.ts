import { createAudioPlayer, type AudioPlayer } from "expo-audio";

/**
 * Zar sesleri: sallama -> sert çarpma (x2) -> yerleşme tıkırtısı.
 * Her çalmada perde ±%5-10 rastgele değiştirilir (spec: robotik tekrarı önler).
 * Ses dosyaları scripts/generate-dice-sounds.py ile prosedürel üretildi.
 */
let shake: AudioPlayer | null = null;
let impact: AudioPlayer | null = null;
let settle: AudioPlayer | null = null;
let checkerPlayer: AudioPlayer | null = null;
let hitPlayer: AudioPlayer | null = null;
let winPlayer: AudioPlayer | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];
let primed = false;

export function initDiceSounds() {
  if (shake) return;
  try {
    shake = createAudioPlayer(require("../assets/sounds/shake.wav"));
    impact = createAudioPlayer(require("../assets/sounds/impact.wav"));
    settle = createAudioPlayer(require("../assets/sounds/settle.wav"));
    checkerPlayer = createAudioPlayer(require("../assets/sounds/checker.wav"));
    hitPlayer = createAudioPlayer(require("../assets/sounds/hit.wav"));
    winPlayer = createAudioPlayer(require("../assets/sounds/win.wav"));
  } catch {
    // ses kullanılamıyorsa oyun sessiz devam eder
  }
}

/**
 * İlk kullanıcı etkileşiminde ses motorunu hazırlar (web autoplay kilidi).
 * Sessizce oynatıp durdurur; başarısızsa oyun sessiz devam eder.
 */
export async function primeAudio(): Promise<void> {
  if (primed) return;
  primed = true;
  initDiceSounds();
  const player = shake;
  if (!player) return;
  try {
    const prevVolume = player.volume ?? 1;
    player.volume = 0;
    await player.seekTo(0);
    player.play();
    setTimeout(() => {
      try {
        player.pause();
        void player.seekTo(0);
        player.volume = prevVolume;
      } catch {
        /* yoksay */
      }
    }, 40);
  } catch {
    /* yoksay */
  }
}

function varyPitch(player: AudioPlayer) {
  player.playbackRate = 0.94 + Math.random() * 0.12;
}

async function play(player: AudioPlayer | null, volume?: number) {
  if (!player) return;
  try {
    varyPitch(player);
    if (volume !== undefined) player.volume = volume;
    await player.seekTo(0);
    await player.play();
  } catch {
    // yoksay
  }
}

/** Atış anından itibaren senkronize zar sesi zincirini çalar. */
export function playDiceRollSounds(enabled: boolean) {
  if (!enabled) return;
  initDiceSounds();
  timers.forEach(clearTimeout);
  timers = [];
  void play(shake);
  timers.push(setTimeout(() => void play(impact, 0.9), 190));
  timers.push(setTimeout(() => void play(impact, 0.55), 430));
  timers.push(setTimeout(() => void play(settle, 0.7), 640));
}

/** Pulun haneye oturma sesi (tok ahşap tıkırtısı, perdeli). */
export function playCheckerSound(enabled: boolean) {
  if (!enabled) return;
  initDiceSounds();
  void play(checkerPlayer, 0.85);
}

/** Pul kırma sesi (keskin + yankılı, perdeli). */
export function playHitSound(enabled: boolean) {
  if (!enabled) return;
  initDiceSounds();
  void play(hitPlayer, 1.0);
}

/** Oyun kazanma melodisi (arpej). */
export function playWinSound(enabled: boolean) {
  if (!enabled) return;
  initDiceSounds();
  void play(winPlayer, 0.9);
}
