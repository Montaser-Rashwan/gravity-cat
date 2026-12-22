/* CrazyGames SDK v3 bridge for Gravity Flip.
   The SDK script itself is loaded by index.html. Everything here degrades to the
   plain GitHub Pages build: when the SDK is missing or disabled (other domains,
   offline, adblock) the game keeps its localStorage progress and never waits.

   Wired into the game through two seams that already exist in game.js:
     - mount(root, { store })   cloud save through the SDK data module
     - mount(root, { hooks })   gameplay start/stop, happytime, progress, ad breaks */
(function () {
    'use strict';

    var KEY = 'gravity-flip.v1';     // same key the standalone build uses in localStorage
    var AD_TIMEOUT = 6000;           // an ad request must never hold the game hostage

    var sdkReady = false;            // SDK initialised and in the crazygames/local environment
    var dataOk = false;              // data module usable (submission had progress save on)
    var loadingOpen = false;
    var inPlay = false;
    var platformMuted = false;       // the muteAudio setting from CrazyGames
    var adMuted = false;             // muted while an ad is on screen
    var api = null;                  // what mount() returned
    var mem = null;                  // last resort when storage is unavailable
    var adBusy = false;

    function sdk() {
        return (window.CrazyGames && window.CrazyGames.SDK) || null;
    }

    function onPortal() {
        try {
            var h = String(window.location.hostname || '');
            return h === 'crazygames.com' || /\.crazygames\.com$/.test(h);
        } catch (e) { return false; }
    }

    function lsGet() {
        try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
    }
    function lsSet(v) {
        try { window.localStorage.setItem(KEY, v); } catch (e) { /* storage unavailable */ }
    }

    function readRaw() {
        if (dataOk && sdkReady) {
            try {
                var v = sdk().data.getItem(KEY);
                if (v != null) return v;
            } catch (e) { /* dataModuleDisabled or storage error: fall through */ }
        }
        return lsGet();
    }

    function writeRaw(v) {
        mem = v;
        lsSet(v);                     // local copy: the fallback build and a safety net
        if (dataOk && sdkReady) {
            try { sdk().data.setItem(KEY, v); } catch (e) { /* keep playing */ }
        }
    }

    /* store for mount(): same shape as the game's default store */
    function store() {
        return {
            load: function () {
                var raw = readRaw();
                if (raw) {
                    try { return JSON.parse(raw); } catch (e) { /* corrupt: start clean */ }
                }
                return mem ? JSON.parse(mem) : null;
            },
            save: function (value) {
                writeRaw(JSON.stringify(value));
            }
        };
    }

    function call(module, method, arg) {
        if (!sdkReady) return null;
        try {
            var m = sdk()[module];
            if (!m || typeof m[method] !== 'function') return null;
            return m[method](arg);
        } catch (e) { return null; }
    }

    function applyMute() {
        if (api) api.setSdkMuted(platformMuted || adMuted);
    }

    function completedPercent(extra) {
        try {
            var p = api && api.progress();
            if (!p || !p.cleared) return 0;
            var n = 0;
            for (var k in p.cleared) { if (p.cleared[k]) n++; }
            if (extra) n++;
            return Math.max(0, Math.min(100, Math.round((n / 36) * 100)));
        } catch (e) { return 0; }
    }

    /* ---------- ad break ---------- */
    var overlay = null;
    function showOverlay() {
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.setAttribute('aria-hidden', 'true');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1219;' +
            'display:flex;align-items:center;justify-content:center;';
        var dot = document.createElement('div');
        dot.style.cssText = 'width:38px;height:38px;border-radius:50%;border:3px solid #2a3a4a;' +
            'border-top-color:#f2cf87;animation:gf-ad-spin .9s linear infinite;';
        if (!document.getElementById('gf-ad-style')) {
            var st = document.createElement('style');
            st.id = 'gf-ad-style';
            st.textContent = '@keyframes gf-ad-spin{to{transform:rotate(360deg)}}';
            document.head.appendChild(st);
        }
        overlay.appendChild(dot);
        document.body.appendChild(overlay);
        return overlay;
    }
    function hideOverlay() {
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        overlay = null;
    }

    /* Called between levels only: a level transition is a safe, expected place for a
       midgame ad. If the SDK is off, the request fails (basic launch, cooldown,
       adblock) or takes too long, we simply continue. */
    function adBreak(done) {
        if (!sdkReady || adBusy) { done(); return; }
        adBusy = true;
        var finished = false;
        var timer = 0;
        function finish() {
            if (finished) return;
            finished = true;
            adBusy = false;
            if (timer) clearTimeout(timer);
            hideOverlay();
            adMuted = false;
            applyMute();
            done();
        }
        try {
            sdk().ad.requestAd('midgame', {
                adStarted: function () { showOverlay(); },
                adFinished: finish,
                adError: finish
            });
            timer = setTimeout(finish, AD_TIMEOUT);
        } catch (e) { finish(); }
    }

    /* ---------- game hooks ---------- */
    var hooks = {
        play: function (info) {
            if (loadingOpen) { loadingOpen = false; call('game', 'loadingStop'); }
            if (!inPlay) { inPlay = true; call('game', 'gameplayStart'); }
            if (!info || info.mode === 'endless') {
                call('game', 'setGameContext', { mode: 'endless' });
            } else if (typeof info.w === 'number') {
                call('game', 'setGameContext', { world: info.w + 1, level: info.i + 1, mode: 'level' });
            }
        },
        stop: function () {
            if (!inPlay) return;
            inPlay = false;
            call('game', 'gameplayStop');
        },
        win: function (info) {
            if (!info) return;
            if (info.boss) call('game', 'happytime');
            call('game', 'reportGameCompletedPercentage', completedPercent(!info.daily));
        },
        ending: function () {
            call('game', 'happytime');
            call('game', 'reportGameCompletedPercentage', 100);
        },
        adbreak: adBreak
    };

    /* ---------- boot ---------- */
    function afterInit() {
        var s = sdk();
        sdkReady = true;
        try {
            if (s.data.getItem(KEY) == null) {
                var local = lsGet();
                if (local) s.data.setItem(KEY, local);   // carry old local saves into the account
            }
            dataOk = true;
        } catch (e) { dataOk = false; }                   // progress save switched off in the portal

        try {
            platformMuted = !!(s.game.settings && s.game.settings.muteAudio);
            s.game.addSettingsChangeListener(function (ns) {
                platformMuted = !!(ns && ns.muteAudio);
                applyMute();
            });
        } catch (e) { /* older SDK build */ }
        applyMute();

        try {
            var locale = s.user && s.user.systemInfo && s.user.systemInfo.locale;
            if (locale && api && !api.langChosen()) api.setLang(/^ar/i.test(locale) ? 'ar' : 'en');
        } catch (e) { /* locale is optional */ }

        call('game', 'loadingStart');
        loadingOpen = true;
    }

    function boot(done) {
        var started = false;
        function mountNow() {
            if (started) return;
            started = true;
            done();
            api = window.GF || null;
            if (sdkReady) {
                applyMute();
                try {
                    var locale = sdk().user && sdk().user.systemInfo && sdk().user.systemInfo.locale;
                    if (locale && api && !api.langChosen()) api.setLang(/^ar/i.test(locale) ? 'ar' : 'en');
                } catch (e) { /* locale is optional */ }
            }
        }

        var s = sdk();
        if (!s || typeof s.init !== 'function') { mountNow(); return; }

        /* On the portal the handshake is quick and we want the cloud save loaded
           before the first frame. Anywhere else init() waits ~7s before falling back
           to the disabled environment, so the game starts at once. */
        var guard = setTimeout(mountNow, onPortal() ? 6000 : 0);
        s.init().then(function () {
            var env = s.environment;
            if (env === 'crazygames' || env === 'local') {
                try { afterInit(); } catch (e) { /* never block the game */ }
            }
            clearTimeout(guard);
            mountNow();
        }).catch(function () {
            clearTimeout(guard);
            mountNow();
        });
    }

    window.GravityCatCG = {
        boot: boot,
        store: store,
        hooks: hooks,
        adBreak: adBreak,
        environment: function () { return sdkReady ? sdk().environment : 'disabled'; }
    };
})();
