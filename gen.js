// Deterministic level generator for قلب الجاذبية — 3 worlds x 12 levels, 3 stars each.
// node gen.js > levels.json ; node gen.js --check  prints the audit
const WORLDS = [
    {
        id: 0, name: 'النفق الهادئ', tag: 'الهدوء',
        speed0: 1.00, gap0: 2.60, gapMin: 1.25, h0: 0.44, len0: 0.80, n0: 4, nStep: 0.55,
        palette: { bg0: '#0f1720', bg1: '#1d2a39', wall0: '#0d151d', wall1: '#26374a', edge: 'rgba(150,205,220,0.5)', block: '#a8605f', block2: '#8f5257', ship: '#eeb46b', star: '#f4d58d' }
    },
    {
        id: 1, name: 'وادي الغبار', tag: 'الغبار',
        speed0: 1.10, gap0: 2.00, gapMin: 1.00, h0: 0.47, len0: 0.85, n0: 5, nStep: 0.60,
        palette: { bg0: '#1a1418', bg1: '#2a2028', wall0: '#140f12', wall1: '#3a2c31', edge: 'rgba(226,178,150,0.45)', block: '#8d5b63', block2: '#74474f', ship: '#f0c07a', star: '#f6d9a0' }
    },
    {
        id: 2, name: 'حقل الجذب', tag: 'الجذب',
        speed0: 1.20, gap0: 1.60, gapMin: 0.85, h0: 0.50, len0: 0.90, n0: 6, nStep: 0.65,
        palette: { bg0: '#101426', bg1: '#1d2140', wall0: '#0b0e1c', wall1: '#2c3157', edge: 'rgba(168,178,255,0.45)', block: '#7d5f9c', block2: '#634a80', ship: '#f2c169', star: '#ffe9a8' }
    }
];

function rng(seed) {
    let a = seed >>> 0;
    return function () {
        a += 0x6D2B79F5;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const r2 = (v) => Math.round(v * 100) / 100;

function genLevel(w, i) {
    const W = WORLDS[w];
    const rand = rng(9176 + w * 1013 + i * 77);
    const speed = r2(W.speed0 + i * 0.012);
    const gap = Math.max(W.gapMin, W.gap0 - i * 0.11);
    const hBase = W.h0 + i * 0.008;
    const n = W.n0 + Math.round(i * W.nStep);
    const obs = [];
    let at = 4.0 + rand() * 0.5;
    let side = rand() < 0.5 ? 'c' : 'f';
    for (let k = 0; k < n; k++) {
        const len = r2(W.len0 + rand() * 0.45);
        const h = r2(Math.min(0.58, hBase + rand() * 0.05));
        obs.push({ at: r2(at), len, side, h });
        at = at + len + gap * (0.88 + rand() * 0.3);
        side = side === 'c' ? 'f' : 'c';
    }
    const dur = r2(at + 1.6);

    // three stars, each in a different gap, on the side the ship is on at that moment
    const stars = [];
    const gapInfo = [];
    for (let g = 1; g < obs.length; g++) {
        gapInfo.push({ g, len: obs[g].at - (obs[g - 1].at + obs[g - 1].len) });
    }
    const third = Math.max(1, Math.floor(gapInfo.length / 3));
    const picks = [];
    [0, 1, 2].forEach((k) => {
        const slice = gapInfo.slice(k * third, k === 2 ? gapInfo.length : (k + 1) * third);
        if (!slice.length) return;
        const best = slice.slice().sort((a, b) => b.len - a.len)[0];
        if (picks.indexOf(best.g) >= 0) return;
        picks.push(best.g);
    });
    picks.forEach((gi, idx) => {
        const prev = obs[gi - 1];
        const next = obs[gi];
        const gStart = prev.at + prev.len;
        const gEnd = next.at;
        const margin = Math.min(0.6, (gEnd - gStart) * 0.38);
        const late = (idx + w) % 2 === 1;
        const t = late ? gEnd - margin : gStart + margin;
        const sSide = late ? (next.side === 'c' ? 'f' : 'c') : (prev.side === 'c' ? 'f' : 'c');
        stars.push({ at: r2(t), y: sSide === 'c' ? 0.12 : 0.88 });
    });
    stars.sort((a, b) => a.at - b.at);
    return { world: w, name: 'المستوى ' + (i + 1), dur, speed, obs, stars };
}

function audit(levels) {
    let problems = 0;
    const bad = (m) => { problems++; console.log('  !! ' + m); };
    levels.forEach((L, li) => {
        const tag = `W${L.world + 1}-${(li % 12) + 1} dur=${L.dur} sp=${L.speed} n=${L.obs.length}`;
        const obs = L.obs;
        for (let i = 1; i < obs.length; i++) {
            if (obs[i].side === obs[i - 1].side) bad(tag + ' same side twice');
            if (obs[i].at < obs[i - 1].at + obs[i - 1].len) bad(tag + ' overlap');
        }
        const gaps = [];
        for (let i = 1; i < obs.length; i++) gaps.push(r2(obs[i].at - (obs[i - 1].at + obs[i - 1].len)));
        const minGap = Math.min(...gaps);
        if (minGap < 0.6) bad(tag + ' gap ' + minGap);
        if (obs[0].at < 3.2) bad(tag + ' early first obstacle');
        const lastEnd = obs[obs.length - 1].at + obs[obs.length - 1].len;
        if (lastEnd > L.dur - 0.8) bad(tag + ' tail too short');
        if (L.stars.length !== 3) bad(tag + ' star count');
        L.stars.forEach((s) => {
            const block = obs.some((o) => s.at > o.at - 0.28 && s.at < o.at + o.len + 0.28);
            if (block) bad(tag + ` star ${s.at} inside an obstacle window`);
            let prevEnd = 0, nextAt = L.dur;
            obs.forEach((o) => {
                if (o.at + o.len <= s.at) prevEnd = Math.max(prevEnd, o.at + o.len);
                if (o.at >= s.at) nextAt = Math.min(nextAt, o.at);
            });
            if (s.at - prevEnd < 0.3) bad(tag + ` star ${s.at} too soon after previous`);
            if (nextAt - s.at < 0.3) bad(tag + ` star ${s.at} too close to next`);
        });
        if (minGap >= 0.6) console.log(`  ${tag} gaps=${gaps.join(',')} stars=${L.stars.map(s => s.at + '/' + (s.y < 0.5 ? 'c' : 'f')).join(' ')}`);
    });
    console.log(problems ? `\n${problems} problem(s)` : '\nall levels pass');
    return problems;
}

const levels = [];
WORLDS.forEach((W, w) => { for (let i = 0; i < 12; i++) levels.push(genLevel(w, i)); });

if (process.argv.includes('--check')) {
    console.log('levels:', levels.length, 'worlds:', WORLDS.length);
    const p = audit(levels);
    process.exit(p ? 1 : 0);
} else {
    process.stdout.write(JSON.stringify({ worlds: WORLDS, levels }, null, 1));
}
