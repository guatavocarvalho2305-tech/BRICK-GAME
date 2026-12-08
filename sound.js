(function () {
    let ac, on = localStorage.getItem("brickSound") !== "off";

    function tone(f, d, type = "square", t0 = 0, vol = 0.08) {
        if (!on) return;
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            if (ac.state === "suspended") ac.resume();
            const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
            o.type = type;
            o.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(vol, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + d);
            o.connect(g); g.connect(ac.destination);
            o.start(t); o.stop(t + d);
        } catch (e) {}
    }

    const seq = (fs, d, type, gap) => fs.forEach((f, i) => tone(f, d, type, i * gap));

    const S = {
        move: () => tone(300, 0.05),
        rotate: () => tone(520, 0.06),
        drop: () => tone(150, 0.08, "triangle", 0, 0.12),
        point: () => seq([700, 950], 0.08, "square", 0.07),
        line: () => seq([500, 650, 800, 1000], 0.1, "square", 0.08),
        start: () => seq([400, 500, 650], 0.1, "square", 0.09),
        over: () => seq([400, 300, 220, 150], 0.18, "sawtooth", 0.15),
        miss: () => tone(200, 0.2, "sine", 0, 0.12),
        hit: () => { tone(130, 0.2, "sawtooth", 0, 0.12); tone(90, 0.25, "square", 0.05); },
        sunk: () => seq([300, 220, 160, 110], 0.15, "sawtooth", 0.1),
        win: () => seq([523, 659, 784, 1047], 0.15, "square", 0.12)
    };

    window.sfx = n => S[n] && S[n]();

    const nav = document.querySelector(".nav");
    if (nav) {
        const b = document.createElement("button");
        b.title = "Som";
        const show = () => b.textContent = on ? "🔊" : "🔇";
        b.onclick = () => {
            on = !on;
            localStorage.setItem("brickSound", on ? "on" : "off");
            show();
            sfx("start");
        };
        show();
        nav.appendChild(b);
    }
})();
