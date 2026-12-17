import { useEffect, useRef, useState } from "react";

const scores = {
  rain: { name: "Pluie sur les toits", filter: 1550, notes: [293.66, 440, 349.23, 220] },
  wind: { name: "Vent des landes", filter: 370, notes: [110, 164.81, 146.83, 82.41] },
  stars: { name: "Échos de l’Umbra", filter: 740, notes: [329.63, 493.88, 739.99, 587.33] },
};
type Score = keyof typeof scores;

/** Une miniature sonore de 24 s, synthétisée localement après un geste explicite. */
function play(ctx: AudioContext, score: Score, finish: () => void) {
  const {filter,notes} = scores[score];
  const start = ctx.currentTime;
  const end = start + 24;
  const mix = ctx.createGain();
  mix.gain.setValueAtTime(0,start);
  mix.gain.linearRampToValueAtTime(.32,start+1);
  mix.gain.setValueAtTime(.32,end-3);
  mix.gain.linearRampToValueAtTime(0,end);
  mix.connect(ctx.destination);

  const buffer = ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.setValueAtTime(filter,start);
  for (let i=1;i<=8;i++) tone.frequency.linearRampToValueAtTime(filter*(i%2 ? .48 : 1.15),start+i*3);
  const air = ctx.createGain();
  air.gain.value = score === "stars" ? .07 : .36;
  noise.connect(tone).connect(air).connect(mix);
  noise.onended = finish;
  noise.start(start);
  noise.stop(end);

  for (let i=0;i<8;i++) {
    const at = start + .4 + i*2.7;
    for (const harmonic of [1,2.003,3.01]) {
      const voice = ctx.createOscillator();
      const env = ctx.createGain();
      voice.frequency.value = notes[i%notes.length]*harmonic;
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(.19/(harmonic*harmonic),at+(score === "wind" ? 1.3 : .045));
      env.gain.exponentialRampToValueAtTime(.0001,at+4);
      voice.connect(env).connect(mix);
      voice.start(at);
      voice.stop(at+4);
    }
  }
}

export function Ambience({ value, editable, onSave }: {
  value: string; editable: boolean; onSave: (value: string) => Promise<void>;
}) {
  const audio = useRef<AudioContext | null>(null);
  const [playing,setPlaying] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const score = Object.hasOwn(scores,value) ? value as Score : null;
  const stop = () => {
    const ctx = audio.current;
    audio.current = null;
    if (ctx) void ctx.close();
    setPlaying(false);
  };
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange",hide);
    return () => {
      document.removeEventListener("visibilitychange",hide);
      stop();
    };
  },[score]);
  const toggle = async () => {
    if (audio.current || !score) return stop();
    setError("");
    try {
      const ctx = new AudioContext();
      audio.current = ctx;
      setPlaying(true);
      await ctx.resume();
      if (audio.current === ctx) play(ctx,score,() => { if (audio.current === ctx) stop(); });
    } catch {
      stop();
      setError("Le navigateur ne permet pas la lecture audio.");
    }
  };
  if (!editable && !score) return null;
  return <div className="pm-ambience">
    {editable && <label className="field">
      <span className="field-label">Ambiance du lieu</span>
      <select value={score ?? ""} disabled={saving} onChange={async e => {
        stop();
        setError("");
        setSaving(true);
        try { await onSave(e.target.value); }
        catch { setError("Ambiance non enregistrée."); }
        finally { setSaving(false); }
      }}>
        <option value="">Silence</option>
        {Object.entries(scores).map(([id,s]) => <option key={id} value={id}>{s.name}</option>)}
      </select>
    </label>}
    {score && <button type="button" className="btn btn-small" onClick={toggle}>
      {playing ? "Arrêter" : editable ? "Écouter" : "Écouter · "+scores[score].name}
    </button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
