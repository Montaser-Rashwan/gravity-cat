// Level sanity checks for قلب الجاذبية. Run: node validate.js
global.window = {};
require('./game.js');
const LEVELS = global.window.GravityFlip.levels;
const FLIP = 0.235;
let problems = 0;
const bad = (m) => { problems++; console.log('  !! ' + m); };

LEVELS.forEach((L, li) => {
    const name = `L${li + 1} ${L.name}`;
    const obs = L.obs.slice().sort((a, b) => a.at - b.at);
    console.log(`\n${name}  dur=${L.dur}s speed=${L.speed}`);

    // side must alternate (a same-side repeat needs a big gap and is usually a design slip)
    for (let i = 1; i < obs.length; i++) {
        if (obs[i].side === obs[i - 1].side) bad(`two ${obs[i].side} obstacles in a row at ${obs[i].at}`);
        if (obs[i].at < obs[i - 1].at + obs[i - 1].len) bad(`overlapping obstacles at ${obs[i].at}`);
    }
    if (obs[0].at < 3.0) bad(`first obstacle too early (${obs[0].at}s)`);
    const lastEnd = obs[obs.length - 1].at + obs[obs.length - 1].len;
    if (lastEnd > L.dur - 1.0) bad(`last obstacle ends at ${lastEnd.toFixed(2)}s, level ends ${L.dur}s`);

    // gaps
    const gaps = [];
    for (let i = 1; i < obs.length; i++) gaps.push(+(obs[i].at - (obs[i - 1].at + obs[i - 1].len)).toFixed(2));
    const minGap = Math.min(...gaps);
    console.log(`  obstacles=${obs.length} gaps=${gaps.join(',')} minGap=${minGap}s`);
    if (minGap < 0.55) bad(`gap ${minGap}s is too tight (flip alone takes ${FLIP}s)`);
    if (obs[0].at - 0 < 3.0) bad('no breathing room at the start');

    // star: which surface must the ship be on at star time, and is it reachable
    const ts = L.star.at;
    let prevEnd = 0, nextAt = L.dur, prevSide = null, nextSide = null;
    obs.forEach((o) => {
        if (o.at + o.len <= ts) { prevEnd = Math.max(prevEnd, o.at + o.len); prevSide = o.side; }
        if (o.at >= ts) { nextAt = Math.min(nextAt, o.at); nextSide = o.side; }
    });
    const starSide = L.star.y < 0.5 ? 'c' : 'f';
    const block = obs.some((o) => ts > o.at - 0.25 && ts < o.at + o.len + 0.25);
    const marginBefore = ts - prevEnd;
    const marginAfter = nextAt - ts;
    console.log(`  star t=${ts}s side=${starSide} (prev ${prevSide || '-'} ends ${prevEnd.toFixed(2)}s, next ${nextSide || '-'} at ${nextAt.toFixed(2)}s) margins ${marginBefore.toFixed(2)}/${marginAfter.toFixed(2)}`);
    if (block) bad('star sits inside an obstacle window');
    if (marginBefore < 0.3) bad('star too soon after the previous obstacle');
    if (marginAfter < 0.3) bad('star too close to the next obstacle');
    if (starSide === 'c' && L.star.y > 0.2) bad('ceiling star is too far from the ceiling to collect while grounded');
    if (starSide === 'f' && L.star.y < 0.8) bad('floor star is too far from the floor to collect while grounded');
});

console.log(`\n${problems ? problems + ' problem(s)' : 'all levels pass'}`);
process.exit(problems ? 1 : 0);
