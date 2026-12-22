import { useEffect, useRef, useState } from "react";

const scores = {
  rain: { name: "Pluie sur les toits", filter: 1550, notes: [293.66, 440, 349.23, 220] },
  wind: { name: "Vent des landes", filter: 370, notes: [110, 164.81, 146.83, 82.41] },
  stars: { name: "Échos de l’Umbra", filter: 740, notes: [329.63, 493.88, 739.99, 587.33] },
};
type Score = keyof typeof scores;

function trackUrl(value:string) {
  try {
    const url=new URL(value);
    return url.protocol==="https:" && !url.username && !url.password ? url : null;
  } catch { return null; }
}

/** Une miniature sonore de 24 s, synthétisée localement après un geste explicite. */
function play(ctx: AudioContext, output:GainNode, score: Score, finish: () => void) {
  const {filter,notes} = scores[score];
  const start = ctx.currentTime;
  const end = start + 24;
  const mix = ctx.createGain();
  mix.gain.setValueAtTime(0,start);
  mix.gain.linearRampToValueAtTime(.32,start+1);
  mix.gain.setValueAtTime(.32,end-3);
  mix.gain.linearRampToValueAtTime(0,end);
  mix.connect(output);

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
  const output=useRef<GainNode|null>(null);
  const [volume,setVolume]=useState(.7);
  const [playing,setPlaying] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const score = Object.hasOwn(scores,value) ? value as Score : null;
  const track=trackUrl(value);
  const media=useRef<HTMLAudioElement|null>(null);
  const stop = () => {
    const player=media.current;
    media.current=null;
    if(player){
      player.onerror=null;
      player.pause();
      player.removeAttribute("src");
      player.load();
    }
    const ctx = audio.current;
    audio.current = null;
    const node=output.current;
    output.current=null;
    if(ctx && node){
      node.gain.setTargetAtTime(0,ctx.currentTime,.045);
      window.setTimeout(()=>void ctx.close(),250);
    } else if(ctx) void ctx.close();
    setPlaying(false);
  };
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange",hide);
    return () => {
      document.removeEventListener("visibilitychange",hide);
      stop();
    };
  },[value]);
  const toggle = async () => {
    if (audio.current || media.current) return stop();
    setError("");
    if(track){
      const player=new Audio();
      media.current=player;
      player.volume=volume;
      player.loop=true;
      const fail=()=>{
        if(media.current!==player) return;
        stop();
        setError("Piste indisponible. Vérifie le lien ou le format audio.");
      };
      player.onerror=fail;
      player.src=track.href;
      setPlaying(true);
      await player.play().catch(fail);
      return;
    }
    if(!score) return;
    try {
      const ctx = new AudioContext();
      audio.current = ctx;
      const gain=ctx.createGain();
      gain.gain.value=volume;
      gain.connect(ctx.destination);
      output.current=gain;
      setPlaying(true);
      await ctx.resume();
      if (audio.current === ctx) play(ctx,gain,score,() => { if (audio.current === ctx) stop(); });
    } catch {
      stop();
      setError("Le navigateur ne permet pas la lecture audio.");
    }
  };
  if (!editable && !score && !track) return null;
  const save=async (next:string)=>{
    stop();
    setError("");
    setSaving(true);
    try { await onSave(next); }
    catch { setError("Ambiance non enregistrée."); }
    finally { setSaving(false); }
  };
  return <div className="pm-ambience">
    {editable && <label className="field">
      <span className="field-label">Son pour la table</span>
      <select value={track?"custom":score ?? ""} disabled={saving} onChange={e => void save(e.target.value)}>
        {track && <option value="custom" disabled>Piste personnalisée</option>}
        <option value="">Silence</option>
        {Object.entries(scores).map(([id,s]) => <option key={id} value={id}>{s.name}</option>)}
      </select>
    </label>}
    {editable && <details>
      <summary>Piste personnalisée</summary>
      <form onSubmit={e=>{
        e.preventDefault();
        const url=trackUrl(String(new FormData(e.currentTarget).get("track")));
        if(!url) return setError("Indique un lien HTTPS direct sans identifiants.");
        void save(url.href);
      }}>
        <label className="field">Lien audio partagé avec la table
          <input key={value} name="track" type="url" required defaultValue={track?.href} placeholder="https://…/pluie.mp3"/>
        </label>
        <button type="submit" className="btn btn-small" disabled={saving}>Associer au lieu</button>
      </form>
    </details>}
    {(score || track) && <label>Mon volume · {Math.round(volume*100)} %
      <input type="range" min={0} max={1} step={.01} value={volume} onChange={e=>{
        const v=+e.target.value;
        setVolume(v);
        if(media.current) media.current.volume=v;
        if(output.current)output.current.gain.setTargetAtTime(v,output.current.context.currentTime,.025);
      }}/>
    </label>}
    {(score || track) && <button type="button" className="btn btn-small" onClick={toggle}>
      {playing ? "Arrêter" : track ? "Écouter depuis "+track.hostname : score ? "Écouter · "+scores[score].name : null}
    </button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
