import React, { useEffect, useMemo, useRef, useState } from "react";

// =====================  DECEMBER / CHRISTMAS THEME  =====================
/**
 * December / Christmas theme overlay.
 * - Only renders during December (set FORCE_ON = true to preview any month).
 * - Snowfall + blinking garland lights + "Jingle Bells" played with the Web Audio API
 *   (no audio file needed). Browsers block autoplay, so sound starts on the first click/tap/key.
 */
const FORCE_ON = false;
const isDecemberNow = () => FORCE_ON || new Date().getMonth() === 11; // ONLY true in December

// Jingle Bells (public domain): [note frequency Hz, beats]
const E = 659.25, G = 783.99, C = 523.25, D = 587.33, F = 698.46, A = 880, B = 987.77;
const MELODY = [
    [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2],
    [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],
    [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
];
const BEAT = 0.3; // seconds per beat
const LOOP_GAP_MS = 5000;

const useJingle = () => {
    const ctxRef = useRef(null);
    const timerRef = useRef(null);

    const playOnce = () => {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return 0;
        if (!ctxRef.current) ctxRef.current = new AC();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        const master = ctx.createGain();
        master.gain.value = 0.18;
        master.connect(ctx.destination);

        let t = ctx.currentTime + 0.05;
        MELODY.forEach(([freq, beats]) => {
            const dur = beats * BEAT;
            // bell-like: fundamental + bright partials with fast decay
            [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([mult, vol]) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "sine";
                osc.frequency.value = freq * mult;
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(vol, t + 0.01);
                g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.4) + 0.3);
                osc.connect(g).connect(master);
                osc.start(t);
                osc.stop(t + Math.max(dur, 0.4) + 0.35);
            });
            t += dur;
        });
        return (t - ctx.currentTime) * 1000;
    };

    const start = () => {
        stop();
        const loop = () => {
            const len = playOnce();
            timerRef.current = setTimeout(loop, len + LOOP_GAP_MS);
        };
        loop();
    };

    const stop = () => {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        if (ctxRef.current && ctxRef.current.state === "running") {
            // suspend silences anything still ringing
            ctxRef.current.suspend();
        }
    };

    useEffect(() => () => {
        stop();
        if (ctxRef.current) ctxRef.current.close();
    }, []); // eslint-disable-line

    return { start, stop };
};

const Snowflakes = () => {
    const flakes = useMemo(
        () =>
            Array.from({ length: 45 }, (_, i) => ({
                id: i,
                left: Math.random() * 100,
                size: 8 + Math.random() * 14,
                duration: 8 + Math.random() * 12,
                delay: -Math.random() * 20,
                drift: -40 + Math.random() * 80,
                opacity: 0.5 + Math.random() * 0.5,
            })),
        []
    );
    return (
        <div className="xmas-snow" aria-hidden="true">
            {flakes.map((f) => (
                <span
                    key={f.id}
                    style={{
                        left: `${f.left}%`,
                        fontSize: f.size,
                        opacity: f.opacity,
                        animationDuration: `${f.duration}s`,
                        animationDelay: `${f.delay}s`,
                        "--drift": `${f.drift}px`,
                    }}
                >
                    ❄
                </span>
            ))}
        </div>
    );
};

const Garland = () => {
    const colors = ["#CE1126", "#16a34a", "#FCD116", "#0038A8"];
    const bulbs = Array.from({ length: 60 });
    return (
        <div className="xmas-garland" aria-hidden="true">
            <div className="xmas-wire" />
            <div className="xmas-bulbs">
                {bulbs.map((_, i) => (
                    <span
                        key={i}
                        style={{
                            background: colors[i % colors.length],
                            color: colors[i % colors.length],
                            animationDelay: `${(i % 4) * 0.35}s`,
                        }}
                    />
                ))}
            </div>
        </div>
    );
};

const ChristmasTheme = () => {
    const isDecember = isDecemberNow();
    const { start, stop } = useJingle();
    const [soundOn, setSoundOn] = useState(() => {
        try { return localStorage.getItem("xmasSound") !== "off"; } catch { return true; }
    });
    const [started, setStarted] = useState(false);

    // Browsers block autoplay: begin on first user interaction
    useEffect(() => {
        if (!isDecember || !soundOn || started) return;
        const go = () => { setStarted(true); start(); };
        const events = ["pointerdown", "keydown"];
        events.forEach((e) => window.addEventListener(e, go, { once: true }));
        return () => events.forEach((e) => window.removeEventListener(e, go));
    }, [isDecember, soundOn, started]); // eslint-disable-line

    const toggle = () => {
        const next = !soundOn;
        setSoundOn(next);
        try { localStorage.setItem("xmasSound", next ? "on" : "off"); } catch { /* ignore */ }
        if (next) { setStarted(true); start(); } else { stop(); }
    };

    if (!isDecember) return null;

    return (
        <>
            <style>{`
                .xmas-snow{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}
                .xmas-snow span{position:absolute;top:-30px;color:#fff;text-shadow:0 0 6px rgba(100,150,255,.9),0 0 2px #7aa7ff;animation-name:xmasFall;animation-timing-function:linear;animation-iteration-count:infinite}
                @keyframes xmasFall{to{transform:translate(var(--drift),105vh) rotate(360deg)}}
                .xmas-garland{position:fixed;top:0;left:0;right:0;height:34px;pointer-events:none;z-index:70}
                .xmas-wire{position:absolute;top:6px;left:0;right:0;height:3px;background:linear-gradient(90deg,#14532d,#16a34a,#14532d);box-shadow:0 1px 3px rgba(0,0,0,.3)}
                .xmas-bulbs{position:absolute;top:6px;left:0;right:0;display:flex;justify-content:space-around}
                .xmas-bulbs span{width:10px;height:15px;border-radius:50% 50% 55% 55%;margin-top:2px;animation:xmasBlink 1.4s ease-in-out infinite;box-shadow:0 0 10px 3px currentColor}
                @keyframes xmasBlink{0%,100%{opacity:1;filter:brightness(1.3)}50%{opacity:.35;filter:brightness(.7)}}
                .xmas-btn{position:fixed;left:20px;bottom:20px;z-index:80;display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:9999px;border:3px solid #fff;background:#CE1126;color:#fff;font-weight:800;font-size:11px;letter-spacing:.08em;text-transform:uppercase;box-shadow:0 10px 25px rgba(0,0,0,.3);cursor:pointer;transition:transform .2s}
                .xmas-btn:hover{transform:scale(1.07)}
                .xmas-btn.off{background:#475569}
                @media (prefers-reduced-motion:reduce){.xmas-snow span,.xmas-bulbs span{animation:none}}
            `}</style>
            <Snowflakes />
            <Garland />
            <button
                type="button"
                className={`xmas-btn ${soundOn ? "" : "off"}`}
                onClick={toggle}
                title={soundOn ? "Mute jingle" : "Play jingle"}
            >
                <span style={{ fontSize: 16 }}>{soundOn ? "🔔" : "🔕"}</span>
                {soundOn ? "Jingle On" : "Jingle Off"}
            </button>
        </>
    );
};

// ---- Christmas-only pieces (each renders nothing outside December) ----
const SantaHat = () => {
    if (!isDecemberNow()) return null;
    return (
        <svg
            viewBox="0 0 120 84"
            className="absolute left-1/2 -translate-x-1/2 -rotate-6 z-20 pointer-events-none drop-shadow-md"
            style={{ top: -50, width: 118, height: 83 }}
            aria-hidden="true"
        >
            <path d="M14 66 C 20 22, 58 4, 96 26 C 84 34, 82 54, 88 66 Z" fill="#CE1126" stroke="#0f172a" strokeWidth="4" strokeLinejoin="round" />
            <rect x="6" y="58" width="108" height="20" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
            <circle cx="98" cy="24" r="10" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
        </svg>
    );
};

const ChristmasBadge = () => {
    if (!isDecemberNow()) return null;
    return (
        <div className="inline-block mb-4 bg-white/10 border border-white/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
            🎄 Merry Christmas
        </div>
    );
};

// Hero background: blue normally, blue → red in December
const heroGradient = () =>
    isDecemberNow()
        ? "bg-gradient-to-br from-[#0038A8] via-[#002b80] to-[#7f0d1c]"
        : "bg-gradient-to-br from-[#0038A8] to-[#002b80]";

export { FORCE_ON, isDecemberNow, ChristmasTheme, SantaHat, ChristmasBadge, heroGradient };
export default ChristmasTheme;