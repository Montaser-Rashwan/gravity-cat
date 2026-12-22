/* قلب الجاذبية — Gravity Flip
   A one-button tunnel game. Vanilla Canvas 2D, no dependencies, no assets.
   Usage: GravityFlip.mount(rootElement, { store }) -> { destroy, debug } */
(function () {
    'use strict';

    var TAU = Math.PI * 2;
    var FLIP_TIME = 0.235;          // seconds to cross the tunnel after a flip
    var LOOK_AHEAD = 2.7;          // seconds of visible track ahead of the ship
    var SHIP_X = 0.26;              // ship's fixed position across the view
    var STORE_KEY = 'gravity-flip.v1';

    /* Each level: dur = length in seconds, speed = multiplier,
       obs: at (seconds until it reaches the ship), len (seconds to pass),
            side 'c' ceiling / 'f' floor, h (fraction of the interior height)
       star: at (seconds), y (fraction of interior height from the ceiling) */
    var WORLDS = [
        { name: 'النفق الهادئ', en: 'The Quiet Tunnel', bg0: '#1d2a39', bg1: '#17222e', wall0: '#0d151d', wall1: '#26374a', blockA: '#b4706d', blockB: '#8f5257', ground: '#0f1720' },
        { name: 'وادي الغبار', en: 'Dust Valley', bg0: '#2a2028', bg1: '#221a20', wall0: '#140f12', wall1: '#3a2c31', blockA: '#a06468', blockB: '#7d4a50', ground: '#150f12' },
        { name: 'حقل الجذب', en: 'Gravity Field', bg0: '#22264a', bg1: '#1a1e33', wall0: '#0b0e1c', wall1: '#2c3157', blockA: '#8a6bab', blockB: '#634a80', ground: '#0d1020' }
    ];
    var PER_WORLD = 12;

    /* 36 levels: 3 worlds x 12. Generated and audited by gen.js (gaps, star reachability). */
    var LEVELS = [
        {w:0,dur:19.99,speed:1,obs:[{at:4.34,len:0.85,side:'c',h:0.47},{at:8.18,len:1.06,side:'f',h:0.46},{at:11.62,len:0.91,side:'c',h:0.48},{at:15.01,len:0.88,side:'f',h:0.46}],stars:[{at:5.79,y:0.88},{at:11.02,y:0.88},{at:13.13,y:0.88}]},
        {w:0,dur:22.21,speed:1.01,obs:[{at:4.35,len:0.86,side:'c',h:0.47},{at:7.56,len:0.84,side:'f',h:0.47},{at:10.85,len:0.81,side:'c',h:0.46},{at:14.05,len:0.86,side:'f',h:0.45},{at:17.32,len:1,side:'c',h:0.46}],stars:[{at:5.81,y:0.88},{at:10.25,y:0.88},{at:15.51,y:0.12}]},
        {w:0,dur:21.84,speed:1.02,obs:[{at:4.02,len:0.94,side:'c',h:0.47},{at:7.28,len:0.87,side:'f',h:0.49},{at:10.44,len:1,side:'c',h:0.46},{at:13.58,len:0.87,side:'f',h:0.5},{at:16.84,len:1.02,side:'c',h:0.48}],stars:[{at:5.56,y:0.88},{at:9.84,y:0.88},{at:15.05,y:0.12}]},
        {w:0,dur:26.37,speed:1.04,obs:[{at:4.33,len:1.22,side:'f',h:0.49},{at:7.94,len:0.86,side:'c',h:0.5},{at:11.44,len:0.89,side:'f',h:0.48},{at:15.01,len:0.82,side:'c',h:0.49},{at:18.05,len:1.14,side:'f',h:0.49},{at:21.6,len:0.94,side:'c',h:0.51}],stars:[{at:6.15,y:0.12},{at:10.84,y:0.12},{at:12.93,y:0.12}]},
        {w:0,dur:25.93,speed:1.05,obs:[{at:4.05,len:1.07,side:'f',h:0.52},{at:7.62,len:1.18,side:'c',h:0.51},{at:11.34,len:1.2,side:'f',h:0.47},{at:14.56,len:1.13,side:'c',h:0.51},{at:17.82,len:1.07,side:'f',h:0.49},{at:21.15,len:0.99,side:'c',h:0.52}],stars:[{at:5.72,y:0.12},{at:10.74,y:0.12},{at:19.49,y:0.12}]},
        {w:0,dur:28.68,speed:1.06,obs:[{at:4.49,len:1,side:'c',h:0.49},{at:7.75,len:0.96,side:'f',h:0.51},{at:11.1,len:1.03,side:'c',h:0.49},{at:14.27,len:1.02,side:'f',h:0.49},{at:17.27,len:1.12,side:'c',h:0.53},{at:20.69,len:0.86,side:'f',h:0.49},{at:23.82,len:0.95,side:'c',h:0.49}],stars:[{at:9.31,y:0.12},{at:13.67,y:0.12},{at:18.99,y:0.88}]},
        {w:0,dur:27.65,speed:1.07,obs:[{at:4.38,len:1.18,side:'c',h:0.53},{at:7.27,len:1.1,side:'f',h:0.53},{at:10.37,len:1.19,side:'c',h:0.51},{at:13.54,len:1.19,side:'f',h:0.5},{at:16.88,len:1.15,side:'c',h:0.5},{at:19.88,len:1.03,side:'f',h:0.53},{at:23.19,len:1.14,side:'c',h:0.49}],stars:[{at:8.97,y:0.12},{at:16.28,y:0.88},{at:21.51,y:0.12}]},
        {w:0,dur:30.23,speed:1.08,obs:[{at:4.14,len:0.99,side:'c',h:0.52},{at:7.23,len:0.92,side:'f',h:0.5},{at:10.28,len:1.21,side:'c',h:0.54},{at:13.21,len:1.07,side:'f',h:0.52},{at:16.37,len:1.17,side:'c',h:0.5},{at:19.48,len:1.2,side:'f',h:0.5},{at:22.56,len:1.16,side:'c',h:0.53},{at:25.47,len:1.04,side:'f',h:0.54}],stars:[{at:8.75,y:0.12},{at:15.77,y:0.88},{at:18.14,y:0.88}]},
        {w:0,dur:27.67,speed:1.1,obs:[{at:4.21,len:0.91,side:'c',h:0.53},{at:6.93,len:1.06,side:'f',h:0.52},{at:9.66,len:0.85,side:'c',h:0.53},{at:12.26,len:0.91,side:'f',h:0.54},{at:15.06,len:1.03,side:'c',h:0.53},{at:17.92,len:1.07,side:'f',h:0.53},{at:20.6,len:1.01,side:'c',h:0.53},{at:23.54,len:0.8,side:'f',h:0.52}],stars:[{at:5.72,y:0.88},{at:14.46,y:0.88},{at:22.21,y:0.88}]},
        {w:0,dur:29.3,speed:1.11,obs:[{at:4.06,len:1.06,side:'f',h:0.54},{at:6.81,len:1.04,side:'c',h:0.52},{at:9.41,len:1.15,side:'f',h:0.52},{at:12.19,len:1.1,side:'c',h:0.52},{at:14.87,len:1.12,side:'f',h:0.55},{at:17.54,len:0.99,side:'c',h:0.54},{at:19.97,len:0.92,side:'f',h:0.52},{at:22.48,len:0.81,side:'c',h:0.52},{at:24.98,len:1.08,side:'f',h:0.52}],stars:[{at:5.72,y:0.12},{at:11.59,y:0.88},{at:23.89,y:0.88}]},
        {w:0,dur:32.25,speed:1.12,obs:[{at:4.19,len:1.16,side:'f',h:0.56},{at:7.01,len:0.86,side:'c',h:0.53},{at:9.45,len:0.83,side:'f',h:0.52},{at:11.96,len:1.22,side:'c',h:0.54},{at:14.84,len:1.09,side:'f',h:0.52},{at:17.61,len:1.08,side:'c',h:0.57},{at:20.13,len:1.17,side:'f',h:0.55},{at:22.73,len:0.98,side:'c',h:0.55},{at:25.35,len:1.06,side:'f',h:0.52},{at:28.04,len:1.13,side:'c',h:0.53}],stars:[{at:10.88,y:0.12},{at:17.01,y:0.88},{at:24.31,y:0.88}]},
        {w:0,dur:30.66,speed:1.13,obs:[{at:4.31,len:1.18,side:'c',h:0.56},{at:6.98,len:1.04,side:'f',h:0.56},{at:9.59,len:1.04,side:'c',h:0.53},{at:12.05,len:1.23,side:'f',h:0.56},{at:14.51,len:0.81,side:'c',h:0.54},{at:16.7,len:1.14,side:'f',h:0.55},{at:19.36,len:0.82,side:'c',h:0.58},{at:21.43,len:1.15,side:'f',h:0.56},{at:24.15,len:1.2,side:'c',h:0.57},{at:26.64,len:1.14,side:'f',h:0.58}],stars:[{at:8.62,y:0.12},{at:18.78,y:0.88},{at:23.18,y:0.12}]},
        {w:1,dur:21.17,speed:1.1,obs:[{at:4.21,len:1.24,side:'f',h:0.51},{at:7.63,len:1.23,side:'c',h:0.5},{at:10.78,len:0.87,side:'f',h:0.51},{at:13.57,len:1.04,side:'c',h:0.51},{at:16.74,len:1.05,side:'f',h:0.52}],stars:[{at:7.03,y:0.88},{at:9.46,y:0.88},{at:16.14,y:0.12}]},
        {w:1,dur:24.36,speed:1.11,obs:[{at:4.16,len:1.12,side:'c',h:0.52},{at:7.44,len:1.2,side:'f',h:0.49},{at:10.84,len:1.07,side:'c',h:0.48},{at:13.79,len:0.93,side:'f',h:0.49},{at:16.85,len:0.96,side:'c',h:0.51},{at:19.95,len:0.91,side:'f',h:0.49}],stars:[{at:6.84,y:0.12},{at:9.24,y:0.12},{at:19.35,y:0.12}]},
        {w:1,dur:23.67,speed:1.12,obs:[{at:4.34,len:1.28,side:'f',h:0.51},{at:7.65,len:1.21,side:'c',h:0.49},{at:10.48,len:0.97,side:'f',h:0.53},{at:13.42,len:0.9,side:'c',h:0.53},{at:15.92,len:1.24,side:'f',h:0.5},{at:19.24,len:1.18,side:'c',h:0.49}],stars:[{at:7.05,y:0.88},{at:9.46,y:0.88},{at:18.64,y:0.88}]},
        {w:1,dur:26.04,speed:1.14,obs:[{at:4.31,len:1.18,side:'f',h:0.51},{at:7.36,len:0.96,side:'c',h:0.52},{at:10.03,len:1.03,side:'f',h:0.54},{at:12.67,len:1.02,side:'c',h:0.5},{at:15.59,len:0.87,side:'f',h:0.51},{at:18.38,len:1.17,side:'c',h:0.54},{at:21.5,len:1.28,side:'f',h:0.52}],stars:[{at:6.76,y:0.88},{at:14.29,y:0.88},{at:20.9,y:0.12}]},
        {w:1,dur:25.58,speed:1.15,obs:[{at:4.49,len:1.18,side:'f',h:0.51},{at:7.38,len:1.11,side:'c',h:0.55},{at:10.19,len:1.01,side:'f',h:0.55},{at:12.89,len:1.3,side:'c',h:0.55},{at:15.77,len:1.15,side:'f',h:0.52},{at:18.6,len:1.02,side:'c',h:0.52},{at:21.17,len:1.17,side:'f',h:0.53}],stars:[{at:6.78,y:0.88},{at:11.8,y:0.12},{at:18,y:0.88}]},
        {w:1,dur:25.83,speed:1.16,obs:[{at:4.46,len:1,side:'f',h:0.53},{at:6.89,len:1.02,side:'c',h:0.52},{at:9.46,len:0.89,side:'f',h:0.53},{at:11.95,len:1.22,side:'c',h:0.55},{at:14.79,len:0.97,side:'f',h:0.53},{at:17.06,len:0.96,side:'c',h:0.56},{at:19.39,len:0.9,side:'f',h:0.55},{at:21.61,len:1.26,side:'c',h:0.54}],stars:[{at:8.87,y:0.12},{at:13.77,y:0.88},{at:18.87,y:0.12}]},
        {w:1,dur:28.35,speed:1.17,obs:[{at:4.48,len:1.06,side:'c',h:0.55},{at:7.06,len:1.06,side:'f',h:0.56},{at:9.62,len:0.99,side:'c',h:0.54},{at:12.05,len:1.23,side:'f',h:0.56},{at:14.71,len:1.01,side:'c',h:0.55},{at:17.05,len:0.95,side:'f',h:0.55},{at:19.41,len:0.9,side:'c',h:0.54},{at:21.72,len:1.26,side:'f',h:0.53},{at:24.47,len:0.98,side:'c',h:0.53}],stars:[{at:6.48,y:0.12},{at:11.16,y:0.88},{at:23.9,y:0.88}]},
        {w:1,dur:26.88,speed:1.18,obs:[{at:4.28,len:1.27,side:'c',h:0.58},{at:6.85,len:1.15,side:'f',h:0.56},{at:9.24,len:0.91,side:'c',h:0.55},{at:11.27,len:1.02,side:'f',h:0.53},{at:13.5,len:0.87,side:'c',h:0.54},{at:15.63,len:0.99,side:'f',h:0.54},{at:17.91,len:1.1,side:'c',h:0.56},{at:20.38,len:1.23,side:'f',h:0.57},{at:22.94,len:1.17,side:'c',h:0.57}],stars:[{at:6.36,y:0.12},{at:12.75,y:0.12},{at:19.86,y:0.12}]},
        {w:1,dur:27.68,speed:1.2,obs:[{at:4.23,len:1.15,side:'f',h:0.57},{at:6.5,len:0.91,side:'c',h:0.58},{at:8.52,len:1.21,side:'f',h:0.56},{at:10.75,len:0.87,side:'c',h:0.55},{at:12.68,len:1.09,side:'f',h:0.55},{at:15.02,len:0.99,side:'c',h:0.56},{at:17.17,len:1.1,side:'f',h:0.56},{at:19.45,len:1.11,side:'c',h:0.54},{at:21.58,len:1.05,side:'f',h:0.55},{at:23.86,len:0.9,side:'c',h:0.55}],stars:[{at:6.07,y:0.88},{at:14.25,y:0.12},{at:23.39,y:0.88}]},
        {w:1,dur:26.9,speed:1.21,obs:[{at:4.02,len:0.97,side:'c',h:0.58},{at:6.17,len:0.92,side:'f',h:0.56},{at:8.03,len:1.17,side:'c',h:0.58},{at:10.28,len:0.99,side:'f',h:0.58},{at:12.42,len:1.25,side:'c',h:0.55},{at:14.77,len:0.98,side:'f',h:0.56},{at:16.68,len:1.04,side:'c',h:0.54},{at:18.68,len:1.04,side:'f',h:0.58},{at:20.73,len:1.22,side:'c',h:0.56},{at:23.11,len:1.18,side:'f',h:0.58}],stars:[{at:5.72,y:0.12},{at:11.71,y:0.12},{at:22.67,y:0.12}]},
        {w:1,dur:28.97,speed:1.22,obs:[{at:4.31,len:0.97,side:'c',h:0.58},{at:6.26,len:1.04,side:'f',h:0.56},{at:8.38,len:1.11,side:'c',h:0.56},{at:10.49,len:0.88,side:'f',h:0.56},{at:12.41,len:1.08,side:'c',h:0.58},{at:14.63,len:1.26,side:'f',h:0.55},{at:17.02,len:1.1,side:'c',h:0.58},{at:19.09,len:1.07,side:'f',h:0.56},{at:21.2,len:1.03,side:'c',h:0.58},{at:23.12,len:1.03,side:'f',h:0.58},{at:25.21,len:1.15,side:'c',h:0.56}],stars:[{at:7.97,y:0.88},{at:13.92,y:0.88},{at:24.81,y:0.88}]},
        {w:1,dur:30.41,speed:1.23,obs:[{at:4.25,len:0.87,side:'f',h:0.56},{at:6.11,len:1.03,side:'c',h:0.57},{at:8.11,len:0.89,side:'f',h:0.58},{at:10.08,len:1.08,side:'c',h:0.58},{at:12.3,len:0.93,side:'f',h:0.58},{at:14.4,len:0.98,side:'c',h:0.57},{at:16.32,len:1.08,side:'f',h:0.58},{at:18.33,len:0.94,side:'c',h:0.58},{at:20.21,len:1.18,side:'f',h:0.58},{at:22.28,len:1.26,side:'c',h:0.58},{at:24.69,len:1.15,side:'f',h:0.57},{at:26.76,len:0.89,side:'c',h:0.57}],stars:[{at:9.67,y:0.88},{at:13.67,y:0.12},{at:24.25,y:0.12}]},
        {w:2,dur:22.05,speed:1.2,obs:[{at:4.09,len:1.06,side:'c',h:0.52},{at:6.81,len:1.27,side:'f',h:0.5},{at:9.68,len:1.34,side:'c',h:0.52},{at:12.46,len:0.94,side:'f',h:0.55},{at:15.04,len:1.25,side:'c',h:0.52},{at:17.93,len:1.01,side:'f',h:0.53}],stars:[{at:5.75,y:0.88},{at:9.08,y:0.88},{at:16.89,y:0.88}]},
        {w:2,dur:24.97,speed:1.21,obs:[{at:4.5,len:0.95,side:'f',h:0.52},{at:7.01,len:1.25,side:'c',h:0.51},{at:9.85,len:0.95,side:'f',h:0.51},{at:12.54,len:1.14,side:'c',h:0.53},{at:15.39,len:0.91,side:'f',h:0.54},{at:17.98,len:1.12,side:'c',h:0.53},{at:20.83,len:1.06,side:'f',h:0.52}],stars:[{at:8.86,y:0.88},{at:11.94,y:0.88},{at:19.7,y:0.88}]},
        {w:2,dur:23.4,speed:1.22,obs:[{at:4.48,len:1.11,side:'c',h:0.56},{at:7.03,len:1.11,side:'f',h:0.53},{at:9.5,len:1.12,side:'c',h:0.55},{at:11.98,len:1.24,side:'f',h:0.55},{at:14.56,len:0.96,side:'c',h:0.52},{at:17.07,len:1.03,side:'f',h:0.56},{at:19.35,len:1.09,side:'c',h:0.55}],stars:[{at:6.14,y:0.88},{at:11.46,y:0.12},{at:16.11,y:0.88}]},
        {w:2,dur:25.3,speed:1.24,obs:[{at:4.37,len:1.24,side:'c',h:0.56},{at:6.94,len:1.09,side:'f',h:0.54},{at:9.51,len:1.06,side:'c',h:0.54},{at:11.71,len:1.14,side:'f',h:0.55},{at:14.04,len:1.31,side:'c',h:0.53},{at:16.66,len:1.12,side:'f',h:0.57},{at:18.98,len:1.13,side:'c',h:0.55},{at:21.46,len:1.12,side:'f',h:0.53}],stars:[{at:8.59,y:0.12},{at:13.59,y:0.88},{at:20.62,y:0.88}]},
        {w:2,dur:26.88,speed:1.25,obs:[{at:4.08,len:1.03,side:'f',h:0.56},{at:6.17,len:1.17,side:'c',h:0.54},{at:8.44,len:1.22,side:'f',h:0.56},{at:10.89,len:1.14,side:'c',h:0.55},{at:13.35,len:1.35,side:'f',h:0.54},{at:15.97,len:1.08,side:'c',h:0.55},{at:18.34,len:0.95,side:'f',h:0.53},{at:20.53,len:1.12,side:'c',h:0.58},{at:22.9,len:1.01,side:'f',h:0.54}],stars:[{at:7.76,y:0.88},{at:12.85,y:0.12},{at:17.54,y:0.88}]},
        {w:2,dur:25.44,speed:1.26,obs:[{at:4.14,len:1.12,side:'c',h:0.56},{at:6.38,len:1.23,side:'f',h:0.56},{at:8.82,len:1.04,side:'c',h:0.57},{at:10.78,len:1.07,side:'f',h:0.57},{at:13,len:1.07,side:'c',h:0.58},{at:15.03,len:1.27,side:'f',h:0.55},{at:17.26,len:1,side:'c',h:0.55},{at:19.3,len:1.35,side:'f',h:0.55},{at:21.68,len:0.98,side:'c',h:0.54}],stars:[{at:8.07,y:0.12},{at:12.56,y:0.88},{at:18.66,y:0.88}]},
        {w:2,dur:26.47,speed:1.27,obs:[{at:4.32,len:1.05,side:'c',h:0.57},{at:6.32,len:1.07,side:'f',h:0.56},{at:8.25,len:1.23,side:'c',h:0.55},{at:10.56,len:0.91,side:'f',h:0.58},{at:12.45,len:0.9,side:'c',h:0.56},{at:14.34,len:1.26,side:'f',h:0.56},{at:16.58,len:0.94,side:'c',h:0.55},{at:18.4,len:1.12,side:'f',h:0.58},{at:20.49,len:1.26,side:'c',h:0.58},{at:22.6,len:1.25,side:'f',h:0.57}],stars:[{at:9.89,y:0.88},{at:13.96,y:0.12},{at:19.89,y:0.12}]},
        {w:2,dur:27.69,speed:1.28,obs:[{at:4.1,len:0.95,side:'c',h:0.58},{at:6.01,len:0.97,side:'f',h:0.58},{at:7.91,len:1.3,side:'c',h:0.58},{at:10.12,len:1.11,side:'f',h:0.57},{at:12,len:1.01,side:'c',h:0.58},{at:13.88,len:1.05,side:'f',h:0.57},{at:15.93,len:0.99,side:'c',h:0.58},{at:17.9,len:0.98,side:'f',h:0.58},{at:19.67,len:1.33,side:'c',h:0.58},{at:21.99,len:1.1,side:'f',h:0.58},{at:24.07,len:1.03,side:'c',h:0.57}],stars:[{at:5.41,y:0.88},{at:15.55,y:0.88},{at:21.38,y:0.88}]},
        {w:2,dur:27.83,speed:1.3,obs:[{at:4.09,len:1.17,side:'f',h:0.58},{at:6.1,len:1.19,side:'c',h:0.58},{at:8.06,len:1.33,side:'f',h:0.58},{at:10.38,len:1.32,side:'c',h:0.58},{at:12.67,len:0.99,side:'f',h:0.58},{at:14.62,len:0.93,side:'c',h:0.58},{at:16.36,len:1.02,side:'f',h:0.57},{at:18.19,len:1.09,side:'c',h:0.58},{at:20.22,len:1.03,side:'f',h:0.58},{at:22.24,len:1.14,side:'c',h:0.58},{at:24.35,len:1.07,side:'f',h:0.58}],stars:[{at:9.77,y:0.12},{at:12.3,y:0.12},{at:21.63,y:0.12}]},
        {w:2,dur:29.29,speed:1.31,obs:[{at:4.29,len:1.03,side:'f',h:0.58},{at:6.12,len:1.11,side:'c',h:0.58},{at:8.11,len:0.99,side:'f',h:0.58},{at:9.96,len:1.15,side:'c',h:0.58},{at:12.04,len:1.04,side:'f',h:0.58},{at:13.99,len:0.91,side:'c',h:0.58},{at:15.89,len:1.23,side:'f',h:0.58},{at:17.99,len:1.06,side:'c',h:0.58},{at:19.82,len:1.03,side:'f',h:0.58},{at:21.64,len:1,side:'c',h:0.58},{at:23.61,len:1.01,side:'f',h:0.57},{at:25.61,len:1.11,side:'c',h:0.58}],stars:[{at:7.56,y:0.88},{at:15.51,y:0.12},{at:25,y:0.12}]},
        {w:2,dur:31.59,speed:1.32,obs:[{at:4.38,len:0.93,side:'c',h:0.58},{at:6.2,len:1.24,side:'f',h:0.58},{at:8.28,len:1.02,side:'c',h:0.58},{at:10.06,len:1.17,side:'f',h:0.58},{at:12.11,len:1.33,side:'c',h:0.58},{at:14.3,len:1.2,side:'f',h:0.58},{at:16.33,len:1.3,side:'c',h:0.58},{at:18.47,len:1.03,side:'f',h:0.58},{at:20.35,len:1.18,side:'c',h:0.58},{at:22.33,len:1.09,side:'f',h:0.58},{at:24.31,len:0.97,side:'c',h:0.58},{at:26.25,len:1.14,side:'f',h:0.58},{at:28.18,len:1,side:'c',h:0.58}],stars:[{at:5.65,y:0.88},{at:13.97,y:0.12},{at:25.65,y:0.88}]},
        {w:2,dur:32.05,speed:1.33,obs:[{at:4.22,len:1.13,side:'f',h:0.58},{at:6.1,len:0.93,side:'c',h:0.58},{at:7.84,len:1.23,side:'f',h:0.58},{at:9.88,len:1.23,side:'c',h:0.58},{at:12.03,len:1.15,side:'f',h:0.58},{at:14.03,len:1.06,side:'c',h:0.58},{at:15.99,len:1.05,side:'f',h:0.58},{at:18.04,len:1.1,side:'c',h:0.58},{at:19.96,len:0.95,side:'f',h:0.58},{at:21.89,len:1.26,side:'c',h:0.58},{at:24.06,len:1.35,side:'f',h:0.58},{at:26.17,len:1.17,side:'c',h:0.58},{at:28.33,len:1.28,side:'f',h:0.58}],stars:[{at:11.46,y:0.88},{at:17.66,y:0.88},{at:27.72,y:0.88}]}
    ];

    /* Boss levels: the 12th level of each world is a fight, not a run.
       No obstacles and no stars to collect: the cat hurts the boss by touching
       its open core, which swings from wall to wall. */
    var BOSSES = [
        { name: 'حارس النفق', en: 'Tunnel Warden', hp: 11, aim: 0.95, slam: 1.5, open: 2.1, par: 60 },
        { name: 'سيد الغبار', en: 'Dust Lord', hp: 12, aim: 0.85, slam: 1.35, open: 1.95, par: 70 },
        { name: 'قلب الجذب', en: 'Gravity Heart', hp: 13, aim: 0.75, slam: 1.2, open: 1.8, par: 80 }
    ];
    for (var bwi = 0; bwi < 3; bwi++) {
        var blv = LEVELS[bwi * PER_WORLD + PER_WORLD - 1];
        blv.boss = bwi;
        blv.obs = [];
        blv.stars = [];
        blv.dur = 0;
    }


    /* One fur colour and one accent per level, all 36 different. Chosen so the cat stays
       light against every world background (contrast >= 6.5:1) and far from every
       obstacle colour (dE >= 22), with at least dE 8.6 between any two cats. */
    var FURS = ["#dac0dd", "#e2b6e7", "#c0ddcf", "#b6e7cf", "#ddc3c0", "#b1a9d1", "#a99cde", "#b1d1a9", "#a9de9c", "#e8d7ea", "#c0e7b6", "#d1a9ad", "#de9ca2", "#a9bdd1", "#cdd1a9", "#d7de9c", "#d9edd4", "#e2e7b6", "#d1a9c9", "#de9cd1", "#a2d7cd", "#d7b7a2", "#d7e0ea", "#bda2d7", "#eadfd7", "#9ca9de", "#b6c0e7", "#de9cbd", "#a9cdd1", "#d1c5a9", "#deca9c", "#d19cde", "#9cdeb6", "#d1f0f0", "#9ccade", "#e7b6c5"];
    var ACCENTS = ["#bf5dca", "#c951d6", "#5dca96", "#51d695", "#ca695d", "#735dcb", "#6c51d6", "#73cb5d", "#6cd651", "#c15bcd", "#6dd651", "#cb5d68", "#d6515e", "#5d94cb", "#c0cb5d", "#c8d651", "#5cd93d", "#c9d651", "#cb5db5", "#d651bc", "#51d6bd", "#d68651", "#5b91cd", "#9551d6", "#cd8b5b", "#516cd6", "#516dd6", "#d65194", "#5dc0cb", "#cbaa5d", "#d6ae51", "#bc51d6", "#51d686", "#51d6d6", "#51aed6", "#d6517a"];

    var CSS = [
        '.gf-root{position:relative;overflow:hidden;background:#0f1720;color:#e9eef3;',
        'font-family:"Segoe UI","Noto Kufi Arabic","Noto Sans Arabic","Cairo",Tahoma,system-ui,sans-serif;',
        'direction:rtl;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;',
        'outline:none;isolation:isolate}',
        '.gf-root.gf-en{direction:ltr}',
        '.gf-root.gf-en .gf-hud{direction:ltr}',
        '.gf-vol{display:flex;align-items:center;gap:10px;justify-content:space-between;width:100%;max-width:280px;',
        'font-size:13px;color:#cbd6e2;margin:2px auto}',
        '.gf-range{flex:1;accent-color:#f2cf87}',
        '.gf-root.gf-lg .gf-big{font-size:clamp(26px,7vw,38px)}',
        '.gf-root.gf-lg .gf-line{font-size:clamp(15px,4.2vw,19px)}',
        '.gf-root.gf-lg .gf-hint{font-size:clamp(13px,3.8vw,17px)}',
        '.gf-root.gf-lg .gf-btn{font-size:18px;padding:13px 26px}',
        '.gf-root.gf-lg .gf-cell{font-size:16px}',
        '.gf-root.gf-rm .gf-fade{transition:none}',
        '.gf-root.gf-rm .gf-panel{transition:none}',
        '.gf-root.gf-rm .gf-toast{transition:none}',
        '.gf-medalgrid{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:560px;margin:0 auto;',
        'max-height:46vh;overflow:auto;scrollbar-width:thin;scrollbar-color:#3c4f61 rgba(255,255,255,.06)}',
        '.gf-medalgrid::-webkit-scrollbar{width:9px;height:9px}',
        '.gf-medalgrid::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:99px}',
        '.gf-medalgrid::-webkit-scrollbar-thumb{background:#3c4f61;border-radius:99px;border:2px solid #0a1017}',
        '.gf-medalgrid::-webkit-scrollbar-thumb:hover{background:#4d6478}',
        '.gf-medal{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:12px;font-size:12px;',
        'border:1px solid rgba(255,255,255,.1);background:rgba(14,20,28,.55);opacity:.5}',
        '.gf-medal.got{opacity:1;border-color:rgba(242,207,135,.5)}',
        '.gf-medalDot{color:#f2cf87;font-size:14px}',
        '.gf-medalNm{color:#e3ebf3}',
        '.gf-medal small{opacity:.7}',
        '.gf-skincards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:520px;margin:0 auto}',
        '.gf-skin{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 10px;border-radius:14px;',
        'border:1px solid rgba(255,255,255,.14);background:rgba(14,20,28,.6);color:#e9eef3;font:inherit;cursor:pointer}',
        '.gf-skin.locked{opacity:.45;cursor:default}',
        '.gf-skin.on{border-color:#f2cf87;box-shadow:0 0 0 1px rgba(242,207,135,.5) inset}',
        '.gf-skincv{width:64px;height:64px}',
        '.gf-skinnm{font-size:13px}',
        '.gf-skin small{font-size:11px;opacity:.75}',
        '.gf-url{width:100%;max-width:420px;box-sizing:border-box;padding:9px 11px;border-radius:10px;',
        'border:1px solid rgba(255,255,255,.18);background:rgba(10,16,22,.7);color:#dfe8f2;font-size:12px;direction:ltr}',
        '.gf-toast{position:absolute;left:50%;top:12%;transform:translateX(-50%);padding:7px 14px;border-radius:99px;',
        'background:rgba(12,18,26,.72);border:1px solid rgba(255,255,255,.14);color:#e9eef3;font-size:14px;',
        'opacity:0;transition:opacity .25s ease;pointer-events:none;z-index:4;white-space:nowrap}',
        '.gf-toast.on{opacity:1}',
        '.gf-bossbar{position:absolute;left:50%;transform:translateX(-50%);width:min(30%,200px);height:6px;',
        'border-radius:99px;background:rgba(255,255,255,.13);overflow:hidden;display:none;z-index:3;pointer-events:none}',
        '.gf-bossbar.on{display:block}',
        '.gf-bossfill{height:100%;width:100%;background:linear-gradient(90deg,#f0b877,#e88f6b);transition:width .18s ease}',
        '.gf-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}',
        '.gf-ui{position:absolute;inset:0;pointer-events:none}',
        '.gf-hud{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;',
        'gap:8px;padding:10px 12px;font-size:13px;color:#a8bcca;letter-spacing:.02em;',
        'background:linear-gradient(to bottom,rgba(8,13,19,.82),rgba(8,13,19,.45) 62%,rgba(8,13,19,0))}',
        '.gf-hud b{color:#e9eef3;font-weight:600}',
        '.gf-hud .gf-star{color:#f2cf87;font-size:15px;line-height:1}',
        '.gf-hud .gf-star.off{color:#40566a}',
        '.gf-menu{pointer-events:auto;border:1px solid rgba(147,167,184,.28);background:rgba(15,23,32,.55);',
        'color:#b9c9d6;border-radius:999px;min-height:34px;padding:4px 14px;font:inherit;font-size:12px;cursor:pointer}',
        '.gf-panel{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;',
        'justify-content:safe center;gap:10px;padding:16px;text-align:center;background:#0a1017;pointer-events:auto;',
        'overflow:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;',
        'scrollbar-color:#3c4f61 rgba(255,255,255,.06)}',
        '.gf-panel::-webkit-scrollbar{width:9px;height:9px}',
        '.gf-panel::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:99px}',
        '.gf-panel::-webkit-scrollbar-thumb{background:#3c4f61;border-radius:99px;border:2px solid #0a1017}',
        '.gf-panel::-webkit-scrollbar-thumb:hover{background:#4d6478}',
        '.gf-panel.on{display:flex}',
        '.gf-pause.on{display:grid;grid-template-columns:auto auto;gap:9px 26px;align-items:start;justify-content:center;align-content:safe center}',
        '.gf-pause{padding:14px 18px}',
        '.gf-pause .gf-h2-pause{grid-column:1 / -1;margin:0 0 2px}',
        '.gf-pause-main,.gf-pause-set{display:flex;flex-direction:column;gap:7px;align-items:stretch}',
        '.gf-pause .gf-btn{padding:9px 20px}',
        '.gf-root.gf-lg .gf-pause .gf-btn{padding:9px 16px;font-size:16px}',
        '@media (max-width:560px){.gf-pause.on{grid-template-columns:1fr}.gf-pause .gf-h2-pause{grid-column:1}}',
        '@media (max-height:520px){.gf-pause{padding:8px 12px}.gf-pause.on{gap:6px 20px}',
        '.gf-pause-main,.gf-pause-set{gap:4px}.gf-pause .gf-btn{padding:5px 16px;font-size:13px}',
        '.gf-root.gf-lg .gf-pause .gf-btn{padding:5px 14px;font-size:14px}',
        '.gf-pause .gf-h2-pause{font-size:16px;margin:0}.gf-pause .gf-vol{font-size:12px}}',
        '.gf-panel.gf-banner{top:auto;bottom:0;height:auto;justify-content:flex-end;gap:4px;padding:26px 16px 16px;',
        'background:linear-gradient(to top,#0a1017 58%,rgba(10,16,23,.975) 84%,rgba(10,16,23,.93))}',
        '.gf-panel.gf-banner .gf-big{font-size:clamp(18px,4.6vw,26px)}',
        '.gf-kicker{font-size:12px;letter-spacing:.16em;color:#7d93a6;margin:0}',
        '.gf-title{margin:0;font-size:clamp(26px,8vw,46px);font-weight:700;letter-spacing:.01em;line-height:1.1;',
        'background:linear-gradient(180deg,#f7e3bd,#e6a95c);-webkit-background-clip:text;background-clip:text;color:transparent}',
        '.gf-sub{margin:0;max-width:34ch;font-size:clamp(12px,3.4vw,15px);line-height:1.65;color:#a9bccb}',
        '.gf-btn{pointer-events:auto;border:0;border-radius:999px;padding:0 26px;min-height:48px;font:inherit;',
        'font-size:16px;font-weight:600;background:#eeb46b;color:#20160b;cursor:pointer;transition:transform .12s ease}',
        '.gf-btn:active{transform:scale(.97)}',
        '.gf-btn-ghost{background:transparent;color:#cfdae4;border:1px solid rgba(147,167,184,.34);font-weight:500}',
        '.gf-hint{margin:0;font-size:12px;color:#6f8497}',
        '.gf-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(300px,100%)}',
        '.gf-cell{pointer-events:auto;position:relative;display:flex;flex-direction:column;align-items:center;',
        'justify-content:center;gap:2px;min-height:44px;border-radius:14px;border:1px solid rgba(147,167,184,.26);',
        'background:rgba(24,35,47,.9);color:#dce6ee;font:inherit;font-size:15px;font-weight:600;cursor:pointer;padding:4px}',
        '.gf-cell small{font-size:10px;font-weight:400;color:#7d93a6}',
        '.gf-cell .gf-star{font-size:11px;color:#f2cf87}',
        '.gf-cell .gf-star.off{color:#3d5163}',
        '.gf-cell.locked{color:#5b7183;border-style:dashed;cursor:default;background:rgba(18,27,37,.7)}',
        '.gf-cell.done{border-color:rgba(242,207,135,.45)}',
        '.gf-big{font-size:clamp(20px,6vw,30px);font-weight:700;margin:0;color:#f4e3c6}',
        '.gf-line{font-size:clamp(12px,3.4vw,15px);color:#a9bccb;margin:0}',
        '.gf-rotate{position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:11px;color:#7d93a6;display:none}',
        '.gf-root.gf-portrait .gf-rotate{display:block}',
        '.gf-hudstars{display:inline-flex;gap:2px}',
        '.gf-tabs{display:flex;gap:6px;justify-content:center}',
        '.gf-tab{pointer-events:auto;min-width:44px;min-height:34px;border-radius:12px;font:inherit;font-size:13px;',
        'background:transparent;color:#9fb3c4;border:1px solid rgba(147,167,184,.3);cursor:pointer}',
        '.gf-tab.on{background:rgba(238,180,107,.16);color:#f4d9a6;border-color:rgba(238,180,107,.5)}',
        '.gf-tab.locked{opacity:.4;cursor:default}',
        '.gf-mini{display:flex;gap:1px;font-size:9px;line-height:1}',
        '.gf-fade{position:absolute;inset:0;background:#0b1219;opacity:0;pointer-events:none;transition:opacity .22s ease}',
        '.gf-fade.on{opacity:1}',
        '.gf-root.gf-short .gf-hud{padding:5px 10px;font-size:11px}',
        '.gf-root.gf-short .gf-menu{min-height:26px;padding:2px 10px;font-size:11px}',
        '.gf-root.gf-short .gf-hud .gf-star{font-size:13px}',
        '@media (max-height:430px){',
        '.gf-panel{gap:5px;padding:8px 12px}',
        '.gf-kicker{display:none}',
        '.gf-title{font-size:clamp(18px,4.2vw,25px)}',
        '.gf-sub{font-size:11px;line-height:1.45;max-width:58ch}',
        '.gf-hint{font-size:10px}',
        '.gf-btn{min-height:34px;font-size:13px;padding:0 16px}',
        '.gf-big{font-size:clamp(15px,3.4vw,20px)}',
        '.gf-line{font-size:11px}',
        '.gf-tabs{gap:4px}',
        '.gf-tab{min-width:34px;min-height:26px;font-size:11px}',
        '.gf-grid{grid-template-columns:repeat(6,1fr);gap:5px;width:min(520px,100%)}',
        '.gf-cell{min-height:30px;font-size:12px;border-radius:10px;padding:2px}',
        '.gf-cell small{font-size:9px}',
        '.gf-cell .gf-star{font-size:9px}',
        '.gf-skincards{gap:6px;max-width:600px}',
        '.gf-skin{padding:5px 7px;border-radius:10px}',
        '.gf-skincv{width:42px;height:42px}',
        '.gf-skinnm{font-size:11px}',
        '.gf-skin small{font-size:9px}',
        '.gf-medalgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;max-width:640px;',
        'max-height:none;font-size:10px}',
        '.gf-medal{padding:3px 6px;font-size:10px;gap:4px;border-radius:9px}',
        '.gf-medalDot{font-size:10px}',
        '.gf-medal small{font-size:9px}',
        '.gf-url{font-size:10px;padding:6px 8px}',
        '.gf-toast{font-size:11px;padding:5px 10px}',
        '.gf-root.gf-lg .gf-big{font-size:clamp(18px,4.4vw,22px)}',
        '.gf-root.gf-lg .gf-line{font-size:12px}',
        '.gf-root.gf-lg .gf-hint{font-size:11px}',
        '.gf-root.gf-lg .gf-btn{font-size:14px;min-height:34px;padding:0 16px}',
        '.gf-root.gf-lg .gf-cell{font-size:13px}',
        '}',
        '.gf-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
    ].join('');

    function injectStyles() {
        if (document.getElementById('gf-styles')) return;
        var s = document.createElement('style');
        s.id = 'gf-styles';
        s.textContent = CSS;
        document.head.appendChild(s);
    }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    function defaultStore() {
        var mem = null;
        return {
            load: function () {
                try {
                    var raw = window.localStorage.getItem(STORE_KEY);
                    if (raw) return JSON.parse(raw);
                } catch (e) { /* storage unavailable */ }
                return mem;
            },
            save: function (value) {
                mem = value;
                try { window.localStorage.setItem(STORE_KEY, JSON.stringify(value)); } catch (e) { /* ignore */ }
            }
        };
    }

    function mount(root, options) {
        options = options || {};
        injectStyles();

        var store = options.store || defaultStore();
        var progress = store.load() || {};

        /* Optional host hooks (the CrazyGames bridge). Every call is guarded: a hook
           can never break the game, and with no hooks the standalone build runs as is. */
        var hooks = options.hooks || null;
        var sdkMuted = false;              // muted by the platform (muteAudio setting or an ad)
        function H(name, arg) {
            if (hooks && typeof hooks[name] === 'function') {
                try { hooks[name](arg); return true; } catch (e) { /* ignore a broken hook */ }
            }
            return false;
        }
        function audioOff() { return !!progress.muted || sdkMuted; }

        /* ---------- language ---------- */
        var STR = {
            ar: {
                kicker: 'ثلاث عوالم · 36 مستوى', title: 'قلب الجاذبية',
                sub: 'القطة بتجري لوحدها. دوس في أي مكان — أو اضغط مسافة — فتقلب الجاذبية بين أرض النفق وسقفه.',
                hint: 'لمسة واحدة لكل قلب', start: 'ابدأ', cont: 'كمّل', endless: 'وضع ما لا نهاية',
                levels: 'اختيار المستوى', menu: 'القائمة', back: 'رجوع', pause: 'وقفة', resume: 'كمّل',
                retry: 'إعادة المستوى', reset: 'إعادة من الأول', armed: 'متأكد؟ دوس تاني',
                dead: 'خبطة', deadLine: 'دوس في أي مكان للإعادة',
                rotate: 'لف الموبايل أفقي عشان تشوف أوسع',
                world: 'العالم', level: 'مستوى', locked: 'مقفول', sec: 'ث',
                levelCleared: 'خلصت المستوى {n}', worldCleared: 'خلصت {w}', allCleared: 'خلصت كل العوالم',
                bossCleared: 'خلصت {b}', time: 'الوقت {t}ث', best: 'أفضل {t}ث', tapGo: 'دوس للمتابعة',
                starsLine: '{n} من 3 نجوم · {t} — دوس للمتابعة', bestShort: 'أفضل {t}ث',
                lasted: 'صمدت {s}ث · أفضل {b}ث',
                endTitle: 'النهاية', endL1: 'قلب الجاذبية وصل لآخر العوالم.', endL2: 'شكرًا يا منتصِر على اللعب.',
                langBtn: 'English', challenge: 'تحدي', chalLine: 'اكسر رقمه: {t}ث',
                shareBtn: 'تحدي صاحبك', shareNote: 'انسخ الرابط وابعتهوله', startChallenge: 'ابدأ التحدي',
                daily: 'تحدي اليوم', dailyBest: 'أفضل {t}ث', dailyDone: 'سجلت {t}ث · تقدر تلعب تاني بدون ما يتغير',
                dailyLeft: 'باقي {h}:{m}', dailyFresh: 'مفيش نتيجة لسه · أول مرة تخلص بتحسب',
                dailyWinTitle: 'تحدي اليوم · {d}', dailyWinLine: '{n} من 3 نجوم · الوقت {t}ث',
                skins: 'الملابس', skinLocked: 'محتاج {n} {u}', skinOn: 'مختار', skinPick: 'اختار',
                music: 'الموسيقى', sfx: 'الأصوات', mute: 'كتم الصوت', unmute: 'شغل الصوت',
                medals: 'الإنجازات', medGot: 'خلصتها', medLock: 'لسه', medNone: 'مفيش ميداليات لسه',
                access: 'الوصول', cb: 'ألوان واضحة', rm: 'حركة أقل', lg: 'خط أكبر'
            },
            en: {
                kicker: 'Three worlds · 36 levels', title: 'Gravity Flip',
                sub: 'The cat runs by itself. Tap anywhere, or press space, to flip gravity between the tunnel floor and ceiling.',
                hint: 'One tap per flip', start: 'Start', cont: 'Continue', endless: 'Endless mode',
                levels: 'Level select', menu: 'Menu', back: 'Back', pause: 'Paused', resume: 'Resume',
                retry: 'Retry level', reset: 'Reset progress', armed: 'Sure? Tap again',
                dead: 'Crash', deadLine: 'Tap anywhere to retry',
                rotate: 'Rotate your phone to landscape for a wider view',
                world: 'World', level: 'level', locked: 'Locked', sec: 's',
                levelCleared: 'Level {n} cleared', worldCleared: '{w} cleared', allCleared: 'All worlds cleared',
                bossCleared: '{b} defeated', time: 'time {t}s', best: 'best {t}s', tapGo: 'tap to continue',
                starsLine: '{n} of 3 stars · {t} — tap to continue', bestShort: 'Best {t}s',
                lasted: 'You lasted {s}s · best {b}s',
                endTitle: 'The end', endL1: 'Gravity Flip reached the last world.', endL2: 'Thanks for playing, Montaser.',
                langBtn: 'العربية', challenge: 'Challenge', chalLine: 'Beat their time: {t}s',
                shareBtn: 'Challenge a friend', shareNote: 'Copy the link and send it', startChallenge: 'Start challenge',
                daily: 'Daily challenge', dailyBest: 'Best {t}s', dailyDone: 'You scored {t}s · replays do not change it',
                dailyLeft: '{h}:{m} left', dailyFresh: 'No score yet · your first clear counts',
                dailyWinTitle: 'Daily challenge · {d}', dailyWinLine: '{n} of 3 stars · time {t}s',
                skins: 'Skins', skinLocked: 'Needs {n} {u}', skinOn: 'Equipped', skinPick: 'Pick',
                music: 'Music', sfx: 'Sound', mute: 'Mute', unmute: 'Unmute',
                medals: 'Achievements', medGot: 'Earned', medLock: 'Locked', medNone: 'No medals yet',
                access: 'Accessibility', cb: 'Colour-blind mode', rm: 'Reduced motion', lg: 'Larger text'
            }
        };
        var AR_ZONES = { 'Africa/Cairo': 1, 'Africa/Alexandria': 1, 'Asia/Riyadh': 1, 'Asia/Dubai': 1, 'Asia/Amman': 1,
            'Asia/Baghdad': 1, 'Asia/Beirut': 1, 'Asia/Damascus': 1, 'Asia/Kuwait': 1, 'Asia/Qatar': 1, 'Asia/Bahrain': 1,
            'Asia/Muscat': 1, 'Asia/Aden': 1, 'Asia/Khartoum': 1, 'Africa/Tripoli': 1, 'Africa/Tunis': 1,
            'Africa/Casablanca': 1, 'Africa/Algiers': 1, 'Asia/Gaza': 1, 'Asia/Hebron': 1 };
        function detectLang() {
            var nav = (typeof navigator !== 'undefined' && navigator.language) ? String(navigator.language) : '';
            if (/^ar/i.test(nav)) return 'ar';
            if (!nav || /^(en|und)$/i.test(nav) || nav.length < 3) {
                try {
                    var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
                    if (AR_ZONES[tz]) return 'ar';
                } catch (e) { /* no Intl */ }
                return 'en';
            }
            return /^ar/i.test(nav) ? 'ar' : 'en';
        }
        var lang = (progress.lang === 'ar' || progress.lang === 'en') ? progress.lang : detectLang();
        function T(k) { var d = STR[lang] || STR.ar; return d[k] != null ? d[k] : STR.ar[k]; }
        function fill(k, map) {
            var out = T(k);
            for (var key in map) if (Object.prototype.hasOwnProperty.call(map, key)) out = out.split('{' + key + '}').join(map[key]);
            return out;
        }
        /* Arabic counts stars in three shapes: 1 نجمة, 2 نجمتين, 3-10 نجوم, 11+ نجمة. */
        function starsUnit(n) {
            if (lang !== 'ar') return n === 1 ? 'star' : 'stars';
            if (n === 1) return 'نجمة';
            if (n === 2) return 'نجمتين';
            return (n >= 3 && n <= 10) ? 'نجوم' : 'نجمة';
        }
        if (progress.v !== 2) {
            var oldStars = progress.stars || {};
            var wasMuted = !!progress.muted;
            progress = { v: 2, cleared: {}, stars: {}, best: {}, current: null, muted: wasMuted };
            Object.keys(oldStars).forEach(function (k) {
                if (oldStars[k]) { progress.cleared['0-' + k] = 1; progress.stars['0-' + k] = [true, false, false]; }
            });
        }
        if (!progress.cleared) progress.cleared = {};
        if (!progress.stars) progress.stars = {};
        if (!progress.best) progress.best = {};
        progress.v = 2;

        function keyOf(w, i) { return w + '-' + i; }
        function prevOf(w, i) { return i > 0 ? [w, i - 1] : (w > 0 ? [w - 1, PER_WORLD - 1] : null); }
        function isCleared(w, i) { return !!progress.cleared[keyOf(w, i)]; }
        function isUnlocked(w, i) {
            var pv = prevOf(w, i);
            return !pv || isCleared(pv[0], pv[1]);
        }
        function levelStars(w, i) { return progress.stars[keyOf(w, i)] || [false, false, false]; }
        function totalStars() {
            var n = 0;
            Object.keys(progress.stars).forEach(function (k) {
                (progress.stars[k] || []).forEach(function (v) { if (v) n++; });
            });
            return n;
        }

        root.classList.add('gf-root');
        root.setAttribute('dir', 'rtl');
        root.setAttribute('tabindex', '0');

        var canvas = el('canvas', 'gf-canvas');
        var ctx = canvas.getContext('2d', { alpha: false });
        var ui = el('div', 'gf-ui');
        root.appendChild(canvas);
        root.appendChild(ui);

        /* ---------- HUD ---------- */
        var hud = el('div', 'gf-hud');
        var hudLeft = el('div');
        var hudLevel = el('span');
        var hudName = el('span');
        hudLevel.style.marginInlineEnd = '8px';
        hudLeft.appendChild(hudLevel);
        hudLeft.appendChild(hudName);
        var hudRight = el('div');
        hudRight.style.display = 'flex';
        hudRight.style.alignItems = 'center';
        hudRight.style.gap = '10px';
        var hudStar = el('span', 'gf-hudstars');
        for (var hi = 0; hi < 3; hi++) hudStar.appendChild(el('span', 'gf-star off', '★'));
        var menuBtn = el('button', 'gf-menu', T('menu'));
        menuBtn.type = 'button';
        hudRight.appendChild(hudStar);
        hudRight.appendChild(menuBtn);
        hud.appendChild(hudLeft);
        hud.appendChild(hudRight);
        ui.appendChild(hud);

        /* ---------- start panel ---------- */
        var startPanel = el('div', 'gf-panel gf-start');
        startPanel.appendChild(el('p', 'gf-kicker', T('kicker')));
        startPanel.appendChild(el('h1', 'gf-title', T('title')));
        startPanel.appendChild(el('p', 'gf-sub', T('sub')));
        var endlessBtn = el('button', 'gf-btn gf-btn-ghost', T('endless'));
        endlessBtn.type = 'button';
        var playBtn = el('button', 'gf-btn', T('start'));
        playBtn.type = 'button';
        var dailyOpenBtn = el('button', 'gf-btn gf-btn-ghost', T('daily'));
        dailyOpenBtn.type = 'button';
        var medalsOpenBtn = el('button', 'gf-btn gf-btn-ghost', T('medals'));
        medalsOpenBtn.type = 'button';
        var skinsOpenBtn = el('button', 'gf-btn gf-btn-ghost', T('skins'));
        skinsOpenBtn.type = 'button';
        var levelsBtn = el('button', 'gf-btn gf-btn-ghost', T('levels'));
        levelsBtn.type = 'button';
        startPanel.appendChild(playBtn);
        startPanel.appendChild(endlessBtn);
        startPanel.appendChild(dailyOpenBtn);
        startPanel.appendChild(medalsOpenBtn);
        startPanel.appendChild(skinsOpenBtn);
        startPanel.appendChild(levelsBtn);
        startPanel.appendChild(el('p', 'gf-hint', T('hint')));
        var langBtn = el('button', 'gf-btn gf-btn-ghost gf-lang', T('langBtn'));
        langBtn.type = 'button';
        startPanel.appendChild(langBtn);
        ui.appendChild(startPanel);

        /* ---------- level select ---------- */
        var levelPanel = el('div', 'gf-panel gf-levels');
        levelPanel.appendChild(el('h2', 'gf-big gf-h2-levels', T('levels')));
        var worldName = el('p', 'gf-line', '');
        var worldMedals = el('p', 'gf-hint', '');
        levelPanel.appendChild(worldName);
        levelPanel.appendChild(worldMedals);
        var tabs = el('div', 'gf-tabs');
        levelPanel.appendChild(tabs);
        var grid = el('div', 'gf-grid');
        levelPanel.appendChild(grid);
        var backBtn = el('button', 'gf-btn gf-btn-ghost', T('back'));
        backBtn.type = 'button';
        levelPanel.appendChild(backBtn);
        ui.appendChild(levelPanel);

        /* ---------- death / win ---------- */
        var deadPanel = el('div', 'gf-panel gf-banner gf-dead');
        deadPanel.appendChild(el('h2', 'gf-big gf-h2-dead', T('dead')));
        var deadLine = el('p', 'gf-line', T('deadLine'));
        deadPanel.appendChild(deadLine);
        ui.appendChild(deadPanel);

        var winPanel = el('div', 'gf-panel gf-banner gf-win');
        var winTitle = el('h2', 'gf-big', '');
        var winLine = el('p', 'gf-line', '');
        winPanel.appendChild(winTitle);
        winPanel.appendChild(winLine);
        var shareBtn = el('button', 'gf-btn gf-btn-ghost', T('shareBtn'));
        shareBtn.type = 'button';
        winPanel.appendChild(shareBtn);
        ui.appendChild(winPanel);

        /* ---------- pause ---------- */
        var pausePanel = el('div', 'gf-panel gf-pause');
        pausePanel.appendChild(el('h2', 'gf-big gf-h2-pause', T('pause')));
        var resumeBtn = el('button', 'gf-btn', T('resume'));
        resumeBtn.type = 'button';
        var retryBtn = el('button', 'gf-btn gf-btn-ghost', T('retry'));
        retryBtn.type = 'button';
        var menuFromPause = el('button', 'gf-btn gf-btn-ghost', T('levels'));
        menuFromPause.type = 'button';
        var resetBtn = el('button', 'gf-btn gf-btn-ghost', T('reset'));
        resetBtn.type = 'button';
        var pauseMain = el('div', 'gf-pause-main');
        pauseMain.appendChild(resumeBtn);
        pauseMain.appendChild(retryBtn);
        pauseMain.appendChild(menuFromPause);
        pauseMain.appendChild(resetBtn);
        pausePanel.appendChild(pauseMain);
        var pauseSet = el('div', 'gf-pause-set');
        var langBtn2 = el('button', 'gf-btn gf-btn-ghost gf-lang', T('langBtn'));
        langBtn2.type = 'button';
        pauseSet.appendChild(langBtn2);
        var musicRow = el('label', 'gf-vol');
        var musicLbl = el('span', null, T('music'));
        musicRow.appendChild(musicLbl);
        var musicSlider = el('input', 'gf-range');
        musicSlider.type = 'range'; musicSlider.min = '0'; musicSlider.max = '100';
        musicRow.appendChild(musicSlider);
        pauseSet.appendChild(musicRow);
        var sfxRow = el('label', 'gf-vol');
        var sfxLbl = el('span', null, T('sfx'));
        sfxRow.appendChild(sfxLbl);
        var sfxSlider = el('input', 'gf-range');
        sfxSlider.type = 'range'; sfxSlider.min = '0'; sfxSlider.max = '100';
        sfxRow.appendChild(sfxSlider);
        pauseSet.appendChild(sfxRow);
        var muteBtn = el('button', 'gf-btn gf-btn-ghost', T('mute'));
        muteBtn.type = 'button';
        pauseSet.appendChild(muteBtn);
        var cbBtn = el('button', 'gf-btn gf-btn-ghost gf-toggle', '');
        cbBtn.type = 'button';
        pauseSet.appendChild(cbBtn);
        var rmBtn = el('button', 'gf-btn gf-btn-ghost gf-toggle', '');
        rmBtn.type = 'button';
        pauseSet.appendChild(rmBtn);
        var lgBtn = el('button', 'gf-btn gf-btn-ghost gf-toggle', '');
        lgBtn.type = 'button';
        pauseSet.appendChild(lgBtn);
        pausePanel.appendChild(pauseSet);
        ui.appendChild(pausePanel);

        var bossBar = el('div', 'gf-bossbar');
        var bossFill = el('div', 'gf-bossfill');
        bossBar.appendChild(bossFill);
        ui.appendChild(bossBar);

        var endingPanel = el('div', 'gf-panel gf-ending');
        endingPanel.appendChild(el('h2', 'gf-big gf-h2-end', T('endTitle')));
        endingPanel.appendChild(el('p', 'gf-line gf-end-l1', T('endL1')));
        endingPanel.appendChild(el('p', 'gf-line gf-credit gf-end-l2', T('endL2')));
        var endlessBtn2 = el('button', 'gf-btn', T('endless'));
        endlessBtn2.type = 'button';
        var menuBtn2 = el('button', 'gf-btn gf-btn-ghost', T('menu'));
        menuBtn2.type = 'button';
        endingPanel.appendChild(endlessBtn2);
        endingPanel.appendChild(menuBtn2);
        ui.appendChild(endingPanel);

        var toastEl = el('div', 'gf-toast');
        ui.appendChild(toastEl);
        var toastTimer = 0;

        var chalPanel = el('div', 'gf-panel gf-chal');
        chalPanel.appendChild(el('h2', 'gf-big gf-h2-chal', T('challenge')));
        var chalLine = el('p', 'gf-line gf-chal-line', '');
        chalPanel.appendChild(chalLine);
        var chalUrl = el('input', 'gf-url');
        chalUrl.type = 'text';
        chalUrl.readOnly = true;
        chalPanel.appendChild(chalUrl);
        var chalStart = el('button', 'gf-btn', T('startChallenge'));
        chalStart.type = 'button';
        var chalBack = el('button', 'gf-btn gf-btn-ghost', T('menu'));
        chalBack.type = 'button';
        chalPanel.appendChild(chalStart);
        chalPanel.appendChild(chalBack);
        ui.appendChild(chalPanel);

        var dailyPanel = el('div', 'gf-panel gf-daily');
        var dailyTitle = el('h2', 'gf-big', T('daily'));
        dailyPanel.appendChild(dailyTitle);
        var dailyLine = el('p', 'gf-line', '');
        dailyPanel.appendChild(dailyLine);
        var dailyLeft = el('p', 'gf-hint', '');
        dailyPanel.appendChild(dailyLeft);
        var dailyBtn = el('button', 'gf-btn', T('start'));
        dailyBtn.type = 'button';
        var dailyBack = el('button', 'gf-btn gf-btn-ghost', T('menu'));
        dailyBack.type = 'button';
        dailyPanel.appendChild(dailyBtn);
        dailyPanel.appendChild(dailyBack);
        ui.appendChild(dailyPanel);

        var skinsPanel = el('div', 'gf-panel gf-skins');
        var skinsTitle = el('h2', 'gf-big', T('skins'));
        skinsPanel.appendChild(skinsTitle);
        var skinsGrid = el('div', 'gf-skincards');
        skinsPanel.appendChild(skinsGrid);
        var skinsBack = el('button', 'gf-btn gf-btn-ghost', T('menu'));
        skinsBack.type = 'button';
        skinsPanel.appendChild(skinsBack);
        ui.appendChild(skinsPanel);

        var medalsPanel = el('div', 'gf-panel gf-medals');
        var medalsTitle = el('h2', 'gf-big', T('medals'));
        medalsPanel.appendChild(medalsTitle);
        var medalsLine = el('p', 'gf-hint', '');
        medalsPanel.appendChild(medalsLine);
        var medalsGrid = el('div', 'gf-medalgrid');
        medalsPanel.appendChild(medalsGrid);
        var medalsBack = el('button', 'gf-btn gf-btn-ghost', T('menu'));
        medalsBack.type = 'button';
        medalsPanel.appendChild(medalsBack);
        ui.appendChild(medalsPanel);

        var fadeEl = el('div', 'gf-fade');
        ui.appendChild(fadeEl);

        var rotateHint = el('div', 'gf-rotate', T('rotate'));
        ui.appendChild(rotateHint);

        /* ---------- state ---------- */
        var state = 'menu';       // menu | levels | paused | play | dead | won
        var worldIdx = 0;
        var levelIndex = 0;
        var selWorld = 0;
        var runT = 0;
        var L = LEVELS[0];
        var view = { W: 1, H: 1, scale: 1, tunnelH: 540, wall: 26, iy0: 26, iy1: 514, ih: 488, viewW: 960, dpr: 1 };
        var speed = 600;
        var worldX = 0, t = 0;
        var ship = { y: 0, vy: 0, dir: 1, on: 'f', angle: 0, squash: 0, trail: [], fur: FURS[0], accent: ACCENTS[0], phase: 0, blink: 2.4, happy: 0, plat: 0 };
        var stars = [];
        var particles = [];
        var flipped = 0;
        var last = 0;
        var raf = 0;
        var deadAt = 0;
        var flash = 0;
        var best = 0;
        var boss = null;
        var mode = 'level';          // level | endless
        var worldRule = 0;           // 0 normal, 1 heavy gravity, 2 wind + moving obstacles
        var wind = 0, windT = 0;
        var ghostArr = null;         // best run of this level, 10 samples per second
        var ghostRec = [], ghostAcc = 0;
        var challenge = null, challengeTarget = 0;
        var dailyRun = null, dailyPending = false, dailyWon = false;
        var lastWin = null, lastDeath = null;   // stored results, so a language change can rebuild the panels
        var endless = null;
        var endingT = 0;
        var endingShown = false;

        function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

        /* World 3 obstacles drift, so their band is read the same way by the collision
           check and the drawing code. */
        function obsH(o, tt) {
            if (!o.mv) return o.h;
            return o.h + Math.sin((tt - o.at) * o.mv.sp + o.mv.ph) * o.mv.amp;
        }

        function measure() {
            var W = root.clientWidth || 1;
            var H = root.clientHeight || 1;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            view.W = W; view.H = H; view.dpr = dpr;
            view.scale = Math.min(H / 540, W / 760);
            if (!isFinite(view.scale) || view.scale <= 0) view.scale = 1;
            view.tunnelH = H / view.scale;
            view.viewW = W / view.scale;
            view.wall = Math.max(view.tunnelH * 0.075, 62 / view.scale);  // keep the ceiling line clear of the HUD
            view.iy0 = view.wall;
            view.iy1 = view.tunnelH - view.wall;
            view.ih = view.iy1 - view.iy0;
            canvas.width = Math.max(1, Math.round(W * dpr));
            canvas.height = Math.max(1, Math.round(H * dpr));
            root.classList.toggle('gf-portrait', W / H < 1.15);
            root.classList.toggle('gf-short', H < 430);
            if (typeof bossBar !== 'undefined' && bossBar) {
                bossBar.style.top = Math.max(4, Math.round(view.iy0 * view.scale * 0.3)) + 'px';
            }
            if (state === 'play' || state === 'dead' || state === 'won') {
                // keep the ship on its surface after a resize
                if (ship.on === 'f') ship.y = floorY();
                else if (ship.on === 'c') ship.y = ceilY();
            }
        }

        function shipH() { return Math.min(view.ih * 0.105, view.viewW * 0.062); }
        function shipW() { return shipH() * 1.42; }
        function floorY() { return view.iy1 - shipH() / 2; }
        function ceilY() { return view.iy0 + shipH() / 2 + shipH() * 0.12; }
        function starR() { return Math.min(view.ih * 0.048, shipH() * 0.75); }
        function gateX() { return SHIP_X * view.viewW + speed * L.dur; }
        function shipWorldX() { return worldX + SHIP_X * view.viewW; }

        function startLevel(w, i) {
            dailyWon = false;
            mode = 'level';
            endless = null;
            worldIdx = w;
            levelIndex = i;
            L = LEVELS[w * PER_WORLD + i];
            worldRule = w;
            windT = 0; wind = 0;
            measure();
            speed = (view.viewW / LOOK_AHEAD) * L.speed;
            worldX = 0; t = 0;
            ship.y = floorY(); ship.vy = 0; ship.dir = 1; ship.on = 'f'; ship.angle = 0; ship.squash = 0;
            ship.trail.length = 0;
            ship.phase = 0;
            ship.blink = 2.2;
            ship.happy = 0;
            ship.plat = 0;
            var gi = (w * PER_WORLD + i) % FURS.length;
            ship.fur = FURS[gi];
            ship.accent = ACCENTS[gi];
            if (w === 2) {
                for (var mi = 0; mi < L.obs.length; mi++) {
                    if (mi % 3 === 1) {
                        L.obs[mi].mv = { amp: 0.055, sp: 2.1 + (mi % 4) * 0.25, ph: mi * 1.7 };
                    } else if (L.obs[mi].mv) {
                        delete L.obs[mi].mv;
                    }
                }
            }
            ghostArr = (progress.ghost && progress.ghost[keyOf(w, i)]) || null;
            challengeTarget = 0;
            if (challenge && challenge.w === w && challenge.i === i) {
                if (challenge.ghost) ghostArr = challenge.ghost;
                challengeTarget = challenge.best || 0;
            }
            ghostRec = []; ghostAcc = 0;
            stars = L.stars.map(function (st) {
                var d = Math.min(Math.min(st.y, 1 - st.y) * view.ih, shipH() * 0.9);
                d = Math.max(d, shipH() * 0.45);
                return { at: st.at, y: st.y < 0.5 ? view.iy0 + d : view.iy1 - d, taken: false };
            });
            boss = L.boss == null ? null : {
                kind: L.boss, def: BOSSES[L.boss], hp: BOSSES[L.boss].hp, max: BOSSES[L.boss].hp,
                phase: 'idle', pt: 0, coreY: view.iy0 + view.ih / 2,
                slamSide: 1, coreSide: -1, hitLock: false, hitFx: 0
            };
            if (boss) bossFill.style.width = '100%';
            runT = 0;
            particles.length = 0;
            flipped = 0;
            flash = 0;
            deadAt = 0;
            state = 'play';
            showPanel(null);
            hud.style.display = '';
            hudLevel.textContent = T('world') + ' ' + (w + 1) + ' · ' + (i + 1);
            hudName.textContent = challengeTarget
                ? fill('chalLine', { t: challengeTarget.toFixed(1) })
                : (L.boss == null ? wname(w) : bname(L.boss));
            hudStar.style.display = L.boss == null ? '' : 'none';
            updateHudStars();
            if (!dailyPending) {
                if (i === 0) { if (!progress.worldDeaths) progress.worldDeaths = {}; progress.worldDeaths[w] = 0; }
                progress.current = { w: w, i: i };
                save();
            }
            if (i === 0) showToast(ruleText(w));
            else toastEl.classList.remove('on');
            fadeIn();
            root.focus({ preventScroll: true });
            H('play', { w: w, i: i, mode: 'level' });
        }

        function startEndless() {
            mode = 'endless';
            L = { dur: Infinity, speed: 1.34, obs: [], stars: [], boss: null };
            worldIdx = 2;
            levelIndex = PER_WORLD - 1;
            boss = null;
            measure();
            speed = (view.viewW / LOOK_AHEAD) * L.speed;
            worldX = 0; t = 0;
            ship.y = floorY(); ship.vy = 0; ship.dir = 1; ship.on = 'f'; ship.angle = 0; ship.squash = 0;
            ship.trail.length = 0; ship.phase = 0; ship.blink = 2.2; ship.happy = 0; ship.plat = 0;
            ship.fur = FURS[34]; ship.accent = ACCENTS[34];
            stars = [];
            endless = { nextAt: 4.4 };
            runT = 0; particles.length = 0; flipped = 0; flash = 0; deadAt = 0;
            state = 'play';
            showPanel(null);
            hud.style.display = '';
            hudLevel.textContent = T('endless');
            hudName.textContent = fill('bestShort', { t: (progress.endless || 0).toFixed(1) });
            hudStar.style.display = 'none';
            fadeIn();
            root.focus({ preventScroll: true });
            H('play', { mode: 'endless' });
        }

        function updateHudStars() {
            var arr = stars.length ? stars.map(function (st) { return st.taken; }) : levelStars(worldIdx, levelIndex);
            var kids = hudStar.children;
            for (var i = 0; i < kids.length; i++) kids[i].className = 'gf-star' + (arr[i] ? '' : ' off');
        }

        function fadeIn() {
            fadeEl.classList.add('on');
            setTimeout(function () { fadeEl.classList.remove('on'); }, 16);
        }

        function pauseGame() {
            if (state !== 'play') return;
            state = 'paused';
            showPanel('paused');
            H('stop');
        }

        function resumeGame() {
            if (state !== 'paused') return;
            state = 'play';
            showPanel(null);
            hud.style.display = '';
            last = 0;
            H('play', { resumed: true });
        }

        function refreshStart() {
            endlessBtn.style.display = progress.endlessUnlocked ? '' : 'none';
            var cur = progress.current;
            if (cur && isUnlocked(cur.w, cur.i)) {
                playBtn.textContent = T('cont') + ' · ' + T('world') + ' ' + (cur.w + 1) + ' ' + T('level') + ' ' + (cur.i + 1);
            } else {
                playBtn.textContent = T('start');
            }
        }

        var WORLD_RULES = [
            ['دوس في أي مكان · الجاذبية بتتقلب', 'Tap anywhere · gravity flips'],
            ['جاذبية تقيلة هنا · اقلب بدري شوية', 'Heavy gravity here · flip earlier'],
            ['ريح بتميل القطة · وعقبات بتتحرك', 'Wind bends the cat · obstacles drift']
        ];
        function wname(i) { var w = WORLDS[i] || WORLDS[0]; return lang === 'ar' ? w.name : (w.en || w.name); }
        function bname(i) { var b = BOSSES[i] || BOSSES[0]; return lang === 'ar' ? b.name : (b.en || b.name); }
        function ruleText(i) { var r = WORLD_RULES[i] || ['', '']; return lang === 'ar' ? r[0] : r[1]; }

        function showToast(txt) {
            toastEl.textContent = txt;
            toastEl.classList.add('on');
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
        }

        function applyLang() {
            try {
                document.documentElement.lang = lang;
                document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
            } catch (e) { /* ignore */ }
            root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
            root.classList.toggle('gf-en', lang === 'en');
            var set = function (sel, txt) { var e = root.querySelector(sel); if (e) e.textContent = txt; };
            try { document.title = T('title'); } catch (e) { /* ignore */ }
            set('.gf-kicker', T('kicker'));
            set('.gf-title', T('title'));
            set('.gf-sub', T('sub'));
            set('.gf-hint', T('hint'));
            set('.gf-h2-levels', T('levels'));
            set('.gf-h2-dead', T('dead'));
            set('.gf-h2-pause', T('pause'));
            set('.gf-h2-end', T('endTitle'));
            set('.gf-end-l1', T('endL1'));
            set('.gf-end-l2', T('endL2'));
            set('.gf-h2-chal', T('challenge'));
            shareBtn.textContent = T('shareBtn');
            chalStart.textContent = T('startChallenge');
            chalBack.textContent = T('menu');
            dailyOpenBtn.textContent = T('daily');
            dailyBtn.textContent = T('start');
            dailyBack.textContent = T('menu');
            dailyTitle.textContent = T('daily');
            medalsOpenBtn.textContent = T('medals');
            medalsTitle.textContent = T('medals');
            medalsBack.textContent = T('menu');
            if (state === 'medals') buildMedals();
            skinsOpenBtn.textContent = T('skins');
            skinsTitle.textContent = T('skins');
            skinsBack.textContent = T('menu');
            musicLbl.textContent = T('music');
            sfxLbl.textContent = T('sfx');
            muteBtn.textContent = progress.muted ? T('unmute') : T('mute');
            refreshAccess();
            if (state === 'skins') buildSkins();
            menuBtn.textContent = T('menu');
            endlessBtn.textContent = T('endless');
            levelsBtn.textContent = T('levels');
            backBtn.textContent = T('back');
            resumeBtn.textContent = T('resume');
            retryBtn.textContent = T('retry');
            menuFromPause.textContent = T('levels');
            resetBtn.textContent = T('reset');
            endlessBtn2.textContent = T('endless');
            menuBtn2.textContent = T('menu');
            rotateHint.textContent = T('rotate');
            langBtn.textContent = T('langBtn');
            langBtn2.textContent = T('langBtn');
            renderDead();
            if (state === 'won') renderWin();
            refreshStart();
            if (state === 'levels') buildGrid();
        }

        function toggleLang() {
            lang = lang === 'ar' ? 'en' : 'ar';
            progress.lang = lang;
            save();
            applyLang();
        }

        function dayKey(d) {
            var m = d.getMonth() + 1, day = d.getDate();
            return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
        }

        function mulberry32(a) {
            return function () {
                a |= 0; a = (a + 0x6D2B79F5) | 0;
                var t2 = Math.imul(a ^ (a >>> 15), 1 | a);
                t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2;
                return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296;
            };
        }

        /* One level per calendar day, generated from the date alone so every player
           gets the same track and no server is needed. */
        function buildDaily(seedStr) {
            var seed = 0;
            for (var i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) | 0;
            var rnd = mulberry32(seed);
            var obs = [], t2 = 4.2;
            while (t2 < 27) {
                obs.push({ at: Math.round(t2 * 100) / 100, len: 0.85 + rnd() * 0.45,
                    side: rnd() < 0.5 ? 'c' : 'f', h: 0.46 + rnd() * 0.12 });
                t2 += 2.5 + rnd() * 0.9;
            }
            var stars = [];
            for (var k = 0; k < 3; k++) {
                stars.push({ at: Math.round((5.5 + k * 8 + rnd() * 3) * 100) / 100, y: rnd() < 0.5 ? 0.12 : 0.88 });
            }
            return { dur: Math.round((t2 + 1.4) * 100) / 100, speed: 1.04 + rnd() * 0.22, obs: obs, stars: stars, boss: null };
        }

        function dailyInfo() {
            var now2 = new Date();
            var key = dayKey(now2);
            var rec = (progress.daily && progress.daily.key === key) ? progress.daily : null;
            var end = new Date(now2.getFullYear(), now2.getMonth(), now2.getDate() + 1, 0, 0, 0);
            var leftMs = end - now2;
            var hh = Math.floor(leftMs / 3600000), mm = Math.floor((leftMs % 3600000) / 60000);
            return { key: key, rec: rec, h: hh, m: mm };
        }

        function openDaily() {
            var info = dailyInfo();
            state = 'daily';
            showPanel('daily');
            setDailyText();
        }

        function setDailyText() {
            var info = dailyInfo();
            dailyTitle.textContent = T('daily');
            var bestTxt = info.rec ? fill('dailyDone', { t: info.rec.best.toFixed(1) }) : T('dailyFresh');
            dailyLine.textContent = info.key + ' · ' + bestTxt;
            dailyLeft.textContent = fill('dailyLeft', { h: info.h, m: (info.m < 10 ? '0' : '') + info.m });
        }

        function startDaily() {
            var info = dailyInfo();
            dailyWon = false;
            dailyRun = info.key;
            dailyPending = true;
            startLevel(0, 0);
            dailyPending = false;
            L = buildDaily(info.key);
            worldRule = 0;
            speed = (view.viewW / LOOK_AHEAD) * L.speed;
            worldX = 0; t = 0;
            stars = L.stars.map(function (st) {
                var d = Math.min(Math.min(st.y, 1 - st.y) * view.ih, shipH() * 0.9);
                d = Math.max(d, shipH() * 0.45);
                return { at: st.at, y: st.y < 0.5 ? view.iy0 + d : view.iy1 - d, taken: false };
            });
            ghostArr = null; ghostRec = []; ghostAcc = 0; challengeTarget = 0;
            hudLevel.textContent = T('daily');
            hudName.textContent = info.key;
            hudStar.style.display = '';
            updateHudStars();
        }

        var SKINS = [
            { id: 0, need: 0, ar: 'الكلاسيك', en: 'Classic' },
            { id: 1, need: 6, ar: 'الوشاح', en: 'Scarf' },
            { id: 2, need: 18, ar: 'الطوق', en: 'Collar' },
            { id: 3, need: 36, ar: 'النظارة', en: 'Glasses' },
            { id: 4, need: 60, ar: 'القبعة', en: 'Hat' },
            { id: 5, need: 90, ar: 'النجمة', en: 'Star badge' }
        ];

        function buildSkins() {
            skinsGrid.textContent = '';
            var stars = totalStars();
            SKINS.forEach(function (sk) {
                var unlocked = stars >= sk.need;
                var card = el('button', 'gf-skin' + (unlocked ? '' : ' locked') + ((progress.skin || 0) === sk.id ? ' on' : ''));
                card.type = 'button';
                var cv = document.createElement('canvas');
                cv.width = 96; cv.height = 96;
                cv.className = 'gf-skincv';
                var cx2 = cv.getContext('2d');
                if (cx2) {
                    cx2.save();
                    cx2.translate(48, 52);
                    var saveCtx = ctx;
                    ctx = cx2;
                    drawCat(70, 46, { fur: '#d8d2e6', phase: 0, pose: 'run', blink: false, happy: false, skin: sk.id });
                    ctx = saveCtx;
                    cx2.restore();
                }
                card.appendChild(cv);
                card.appendChild(el('span', 'gf-skinnm', lang === 'ar' ? sk.ar : sk.en));
                card.appendChild(el('small', null, unlocked
                    ? ((progress.skin || 0) === sk.id ? T('skinOn') : T('skinPick'))
                    : fill('skinLocked', { n: sk.need, u: starsUnit(sk.need) })));
                card.addEventListener('click', function () {
                    if (!unlocked) return;
                    progress.skin = sk.id;
                    save();
                    buildSkins();
                });
                skinsGrid.appendChild(card);
            });
        }

        function medals() {
            var out = [];
            var i, w, allStars, allClear, fast;
            for (w = 0; w < WORLDS.length; w++) {
                allStars = true; allClear = true;
                for (i = 0; i < PER_WORLD; i++) {
                    if (levelStars(w, i).filter(Boolean).length < 3) allStars = false;
                    if (!progress.cleared[keyOf(w, i)]) allClear = false;
                }
                out.push({ id: 'clear' + w, got: allClear, ar: 'خلصت ' + WORLDS[w].name, en: 'Cleared ' + (WORLDS[w].en || WORLDS[w].name) });
                out.push({ id: 'stars' + w, got: allStars, ar: 'كل نجوم ' + WORLDS[w].name, en: 'All stars in ' + (WORLDS[w].en || WORLDS[w].name) });
                out.push({ id: 'boss' + w, got: !!progress.cleared[keyOf(w, PER_WORLD - 1)], ar: 'غلبت ' + BOSSES[w].name, en: 'Beat ' + (BOSSES[w].en || BOSSES[w].name) });
                out.push({ id: 'clean' + w, got: !!(progress.noDeath && progress.noDeath[w]), ar: 'خلصت ' + WORLDS[w].name + ' من غير خسارة', en: 'Cleared ' + (WORLDS[w].en || WORLDS[w].name) + ' without a crash' });
            }
            fast = 0;
            for (i = 0; i < LEVELS.length; i++) {
                var bt = progress.best[(Math.floor(i / PER_WORLD)) + '-' + (i % PER_WORLD)];
                if (bt && bt <= 24) fast++;
            }
            out.push({ id: 'fast', got: fast >= 12, ar: '12 مستوى في أقل من 24ث', en: '12 levels under 24s' });
            out.push({ id: 'daily', got: !!(progress.daily && progress.daily.key), ar: 'لعبت تحدي اليوم', en: 'Played the daily challenge' });
            var stars = totalStars();
            out.push({ id: 'all108', got: stars >= PER_WORLD * 3 * WORLDS.length, ar: 'الـ108 نجمة', en: 'All 108 stars' });
            return out;
        }

        function buildMedals() {
            medalsGrid.textContent = '';
            var list = medals(), got = 0;
            list.forEach(function (m) {
                if (m.got) got++;
                var card = el('div', 'gf-medal' + (m.got ? ' got' : ''));
                card.appendChild(el('span', 'gf-medalDot', m.got ? '★' : '☆'));
                card.appendChild(el('span', 'gf-medalNm', lang === 'ar' ? m.ar : m.en));
                card.appendChild(el('small', null, m.got ? T('medGot') : T('medLock')));
                medalsGrid.appendChild(card);
            });
            medalsLine.textContent = got + '/' + list.length;
        }

        function openMedals() {
            state = 'medals';
            showPanel('medals');
            buildMedals();
        }

        function openSkins() {
            state = 'skins';
            showPanel('skins');
            buildSkins();
        }

        function b64uEnc(bytes) {
            var s2 = '';
            for (var i = 0; i < bytes.length; i++) s2 += String.fromCharCode(bytes[i]);
            return btoa(s2).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        }
        function b64uDec(str) {
            var s2 = String(str).replace(/-/g, '+').replace(/_/g, '/');
            while (s2.length % 4) s2 += '=';
            var bin = atob(s2), out = [];
            for (var i = 0; i < bin.length; i++) out.push(bin.charCodeAt(i));
            return out;
        }
        /* One short id carries the level, the target time and the ghost, run-length coded:
           1 version | 1 level | 2 tenths | 2 sample count | (value, run) pairs. */
        function encodeChallenge(w, li, best, ghost) {
            var bytes = [1, w * PER_WORLD + li];
            var tenths = Math.max(0, Math.min(65535, Math.round((best || 0) * 10)));
            bytes.push((tenths >> 8) & 255, tenths & 255);
            var g = String(ghost || ''), n = Math.min(g.length, 1200), p = 0;
            bytes.push((n >> 8) & 255, n & 255);
            while (p < n) {
                var v = g.charCodeAt(p) & 255, run = 1;
                while (p + run < n && run < 255 && (g.charCodeAt(p + run) & 255) === v) run++;
                bytes.push(v, run);
                p += run;
            }
            return b64uEnc(bytes);
        }
        function decodeChallenge(id) {
            var b = b64uDec(id);
            if (!b || b.length < 6 || b[0] !== 1) return null;
            var li = b[1];
            if (!(li >= 0 && li < LEVELS.length)) return null;
            var tenths = (b[2] << 8) | b[3];
            var n = (b[4] << 8) | b[5];
            var out = '', p = 6;
            while (p + 1 < b.length && out.length < n) {
                var v = b[p], run = b[p + 1] || 1;
                p += 2;
                for (var k = 0; k < run && out.length < n; k++) out += String.fromCharCode(v);
            }
            return { w: Math.floor(li / PER_WORLD), i: li % PER_WORLD, best: tenths / 10, ghost: out || null };
        }

        function parseChallenge() {
            try {
                var q = String(location.search || '').replace(/^\?/, '');
                if (!q) return null;
                var parts = q.split('&'), o = {};
                for (var i = 0; i < parts.length; i++) {
                    var kv = parts[i].split('=');
                    if (kv.length === 2) o[kv[0]] = decodeURIComponent(kv[1]);
                }
                if (o.r) return decodeChallenge(o.r);      // short id
                if (!o.c) return null;                     // long links from before still parse
                var m = /^([0-9])-([0-9]{1,2})$/.exec(o.c);
                if (!m) return null;
                var w = parseInt(m[1], 10), li = parseInt(m[2], 10);
                if (!(w >= 0 && w < WORLDS.length) || !(li >= 0 && li < PER_WORLD)) return null;
                var b = parseFloat(o.b);
                if (!isFinite(b) || b <= 0 || b > 9999) b = 0;
                var g = (typeof o.g === 'string' && o.g.length > 4 && o.g.length <= 1200) ? o.g : null;
                return { w: w, i: li, best: b, ghost: g };
            } catch (e) { return null; }
        }

        function challengeLink() {
            var k = keyOf(worldIdx, levelIndex);
            var best = progress.best[k] || 0;
            var g = (progress.ghost && progress.ghost[k]) || '';
            var base = location.origin + location.pathname;
            return base + '?r=' + encodeChallenge(worldIdx, levelIndex, best, g);
        }

        function openChallengePanel(mode2) {
            chalUrl.value = '';
            chalUrl.style.display = 'none';
            if (mode2 === 'incoming' && challenge) {
                chalLine.textContent = fill('chalLine', { t: challenge.best ? challenge.best.toFixed(1) : '—' });
                chalStart.style.display = '';
                state = 'challenge';
            } else {
                chalLine.textContent = T('shareNote');
                chalUrl.value = challengeLink();
                chalUrl.style.display = '';
                chalStart.style.display = 'none';
                state = 'challenge';
            }
            showPanel('challenge');
            if (mode2 !== 'incoming') {
                try { chalUrl.focus(); chalUrl.select(); } catch (e) { /* ignore */ }
                try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(chalUrl.value); } catch (e) { /* ignore */ }
            }
        }

        function showPanel(which) {
            startPanel.classList.toggle('on', which === 'menu');
            levelPanel.classList.toggle('on', which === 'levels');
            deadPanel.classList.toggle('on', which === 'dead');
            winPanel.classList.toggle('on', which === 'won');
            pausePanel.classList.toggle('on', which === 'paused');
            endingPanel.classList.toggle('on', which === 'ending');
            chalPanel.classList.toggle('on', which === 'challenge');
            dailyPanel.classList.toggle('on', which === 'daily');
            skinsPanel.classList.toggle('on', which === 'skins');
            medalsPanel.classList.toggle('on', which === 'medals');
            if (which === 'menu') refreshStart();
            hud.style.display = which === 'play' || which === 'dead' ? '' : 'none';
            bossBar.classList.toggle('on', !!boss && (which === null || which === 'paused' || which === 'dead'));
        }

        function buildGrid() {
            grid.textContent = '';
            tabs.textContent = '';
            WORLDS.forEach(function (wd, w) {
                var open = w === 0 || isCleared(w - 1, PER_WORLD - 1);
                var tb = el('button', 'gf-tab' + (w === selWorld ? ' on' : '') + (open ? '' : ' locked'), String(w + 1));
                tb.type = 'button';
                tb.addEventListener('click', function () {
                    if (!open) return;
                    selWorld = w;
                    buildGrid();
                });
                tabs.appendChild(tb);
            });
            for (var i = 0; i < PER_WORLD; i++) {
                (function (i) {
                    var b = el('button', 'gf-cell');
                    b.type = 'button';
                    var locked = !isUnlocked(selWorld, i);
                    var st3 = levelStars(selWorld, i);
                    if (locked) b.classList.add('locked');
                    if (isCleared(selWorld, i)) b.classList.add('done');
                    b.appendChild(el('span', null, String(i + 1)));
                    var row = el('span', 'gf-mini');
                    for (var k = 0; k < 3; k++) row.appendChild(el('span', 'gf-star' + (st3[k] ? '' : ' off'), '★'));
                    b.appendChild(row);
                    var best = progress.best[keyOf(selWorld, i)];
                    b.appendChild(el('small', null, locked ? T('locked') : (best ? best.toFixed(1) + T('sec') : '')));
                    b.addEventListener('click', function () {
                        if (locked) return;
                        startLevel(selWorld, i);
                    });
                    grid.appendChild(b);
                })(i);
            }
            var totStars = totalStars(), allStars = PER_WORLD * 3 * WORLDS.length;
            worldName.textContent = wname(selWorld) + ' · ' + totStars + ' ' + starsUnit(totStars) +
                (lang === 'ar' ? ' من ' : ' of ') + allStars;
            var mlist = medals().filter(function (m) { return m.id.slice(-1) === String(selWorld); });
            var gotM = mlist.filter(function (m) { return m.got; }).length;
            worldMedals.textContent = T('medals') + ': ' + gotM + '/' + mlist.length;
        }

        /* openMenu(w) shows world w; without an argument it shows the level just played. */
        function openMenu(w) {
            state = 'levels';
            selWorld = (typeof w === 'number' && w >= 0 && w < WORLDS.length) ? w : worldIdx;
            buildGrid();
            showPanel('levels');
        }

        function save() {
            store.save(progress);
        }

        function flip() {
            if (state !== 'play') return;
            startMusic();
            ship.dir *= -1;
            ship.on = null;
            flipped++;
            burst(shipWorldX(), ship.y, 5, '#f4d9a6', 0.55);
            blip(ship.dir < 0 ? 520 : 430);
        }

        function burst(x, y, n, color, spd) {
            if (progress.reduceMotion) n = Math.max(2, Math.round(n / 3));
            for (var i = 0; i < n; i++) {
                var a = Math.random() * TAU;
                var s = (0.4 + Math.random()) * view.ih * spd;
                particles.push({
                    x: x, y: y, vx: Math.cos(a) * s * 0.5 - view.ih * 0.12, vy: Math.sin(a) * s,
                    life: 0.45 + Math.random() * 0.35, max: 0.8, color: color,
                    r: view.ih * (0.004 + Math.random() * 0.006)
                });
            }
            if (particles.length > 220) particles.splice(0, particles.length - 220);
        }

        /* ---------- tiny audio (synthesised, no assets) ---------- */
        var actx = null;
        var noiseBuf = null;
        function getNoise() {
            if (noiseBuf || !actx) return noiseBuf;
            var n = Math.floor(actx.sampleRate * 0.22);
            noiseBuf = actx.createBuffer(1, n, actx.sampleRate);
            var d = noiseBuf.getChannelData(0);
            for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
            return noiseBuf;
        }

        var sfxBus = null, musicGain = null, musicOn = false, musicTimer = 0, musicStep = 0;

        function vol(k, dflt) {
            var v = progress[k];
            return (typeof v === 'number' && v >= 0 && v <= 1) ? v : dflt;
        }

        function ensureAudio() {
            if (audioOff()) return null;
            try {
                if (!actx) {
                    var AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return null;
                    actx = new AC();
                }
                if (actx.state === 'suspended') actx.resume();
                if (!sfxBus) {
                    sfxBus = actx.createGain();
                    sfxBus.gain.value = vol('sfxVol', 0.8);
                    sfxBus.connect(actx.destination);
                }
                return actx;
            } catch (e) { return null; }
        }

        /* A short ambient loop built from oscillators. Nothing starts until the first
           user gesture, because the browser will not allow it earlier. */
        function startMusic() {
            var ac = ensureAudio();
            if (!ac || musicOn) return;
            try {
                musicOn = true;
                if (!musicGain) {
                    musicGain = ac.createGain();
                    musicGain.connect(ac.destination);
                }
                musicGain.gain.value = vol('musicVol', 0.45) * 0.3;
                var scale = [0, 3, 5, 7, 10, 12];
                var root = 110;
                var next = ac.currentTime + 0.08;
                function note(freq, t0, dur, gain, type) {
                    var o = ac.createOscillator();
                    o.type = type || 'triangle';
                    o.frequency.value = freq;
                    var g = ac.createGain();
                    g.gain.setValueAtTime(0.0001, t0);
                    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.06);
                    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                    o.connect(g); g.connect(musicGain);
                    o.start(t0); o.stop(t0 + dur + 0.03);
                }
                function schedule() {
                    if (!musicOn) return;
                    while (next < ac.currentTime + 1.4) {
                        var step = musicStep++ % 8;
                        var semi = scale[step % scale.length];
                        note(root * Math.pow(2, semi / 12), next, 1.7, 0.085);
                        if (step % 4 === 0) note(root / 2, next, 1.0, 0.11, 'sine');
                        if (step === 6) note(root * 2 * Math.pow(2, 7 / 12), next + 0.2, 0.8, 0.04);
                        next += 0.46;
                    }
                    musicTimer = setTimeout(schedule, 320);
                }
                schedule();
            } catch (e) { musicOn = false; }
        }

        function stopMusic() {
            musicOn = false;
            if (musicTimer) { clearTimeout(musicTimer); musicTimer = 0; }
        }

        function setMusicVol(v) {
            progress.musicVol = v;
            save();
            if (musicGain) musicGain.gain.value = v * 0.3;
        }

        function setSfxVol(v) {
            progress.sfxVol = v;
            save();
            if (sfxBus) sfxBus.gain.value = v;
        }

        /* The death hit: a falling saw, a low thump and a noise smack.
           Peaks at 0.3 so it is clearly the loudest cue without hurting on headphones. */
        function sfxDeath() {
            var ac = ensureAudio();
            if (!ac) return;
            try {
                var now = ac.currentTime;
                var master = ac.createGain();
                master.gain.value = 0.3;
                var lp = ac.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(2400, now);
                lp.frequency.exponentialRampToValueAtTime(420, now + 0.34);
                master.connect(lp); lp.connect(sfxBus || ac.destination);

                var o = ac.createOscillator();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(300, now);
                o.frequency.exponentialRampToValueAtTime(58, now + 0.3);
                var og = ac.createGain();
                og.gain.setValueAtTime(0.0001, now);
                og.gain.exponentialRampToValueAtTime(0.95, now + 0.012);
                og.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
                o.connect(og); og.connect(master);
                o.start(now); o.stop(now + 0.4);

                var th = ac.createOscillator();
                th.type = 'sine';
                th.frequency.setValueAtTime(120, now);
                th.frequency.exponentialRampToValueAtTime(46, now + 0.22);
                var tg = ac.createGain();
                tg.gain.setValueAtTime(0.0001, now);
                tg.gain.exponentialRampToValueAtTime(0.8, now + 0.01);
                tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
                th.connect(tg); tg.connect(master);
                th.start(now); th.stop(now + 0.3);

                var nb = getNoise();
                if (nb) {
                    var src = ac.createBufferSource();
                    src.buffer = nb;
                    var ng = ac.createGain();
                    ng.gain.setValueAtTime(0.55, now);
                    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
                    src.connect(ng); ng.connect(master);
                    src.start(now);
                }
            } catch (e) { /* audio is optional */ }
        }

        /* Star pickup: two quick bright notes, well under the death hit. */
        function sfxStar() {
            var ac = ensureAudio();
            if (!ac) return;
            try {
                var now = ac.currentTime;
                [[784, 0], [1175, 0.065]].forEach(function (n) {
                    var o = ac.createOscillator();
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(n[0], now + n[1]);
                    var g = ac.createGain();
                    g.gain.setValueAtTime(0.0001, now + n[1]);
                    g.gain.exponentialRampToValueAtTime(0.16, now + n[1] + 0.012);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + n[1] + 0.17);
                    o.connect(g); g.connect(sfxBus || ac.destination);
                    o.start(now + n[1]); o.stop(now + n[1] + 0.19);
                });
            } catch (e) { /* audio is optional */ }
        }

        /* Boss cues: slam whoosh, a short bright hit, and a longer fall when it dies. */
        function sfxSlam() {
            var ac = ensureAudio();
            if (!ac) return;
            try {
                var now = ac.currentTime;
                var o = ac.createOscillator();
                o.type = 'sine';
                o.frequency.setValueAtTime(180, now);
                o.frequency.exponentialRampToValueAtTime(64, now + 0.22);
                var g = ac.createGain();
                g.gain.setValueAtTime(0.0001, now);
                g.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
                o.connect(g); g.connect(sfxBus || ac.destination);
                o.start(now); o.stop(now + 0.26);
                var nb = getNoise();
                if (nb) {
                    var src = ac.createBufferSource();
                    src.buffer = nb;
                    var ng = ac.createGain();
                    ng.gain.setValueAtTime(0.16, now);
                    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
                    src.connect(ng); ng.connect(sfxBus || ac.destination);
                    src.start(now);
                }
            } catch (e) { /* audio is optional */ }
        }

        function sfxBossHit() {
            var ac = ensureAudio();
            if (!ac) return;
            try {
                var now = ac.currentTime;
                [[523, 0], [880, 0.05]].forEach(function (n) {
                    var o = ac.createOscillator();
                    o.type = 'square';
                    o.frequency.setValueAtTime(n[0], now + n[1]);
                    var g = ac.createGain();
                    g.gain.setValueAtTime(0.0001, now + n[1]);
                    g.gain.exponentialRampToValueAtTime(0.11, now + n[1] + 0.01);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + n[1] + 0.13);
                    o.connect(g); g.connect(sfxBus || ac.destination);
                    o.start(now + n[1]); o.stop(now + n[1] + 0.15);
                });
            } catch (e) { /* audio is optional */ }
        }

        function sfxBossDown() {
            var ac = ensureAudio();
            if (!ac) return;
            try {
                var now = ac.currentTime;
                var o = ac.createOscillator();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(260, now);
                o.frequency.exponentialRampToValueAtTime(40, now + 0.8);
                var g = ac.createGain();
                g.gain.setValueAtTime(0.0001, now);
                g.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
                var lp = ac.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = 1800;
                o.connect(g); g.connect(lp); lp.connect(sfxBus || ac.destination);
                o.start(now); o.stop(now + 0.9);
            } catch (e) { /* audio is optional */ }
        }

        function blip(freq) {
            if (audioOff()) return;
            try {
                if (!actx) {
                    var AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    actx = new AC();
                }
                if (actx.state === 'suspended') actx.resume();
                var o = actx.createOscillator();
                var g = actx.createGain();
                o.type = 'sine';
                o.frequency.value = freq;
                g.gain.value = 0.045;
                o.connect(g); g.connect(actx.destination);
                var now = actx.currentTime;
                g.gain.setValueAtTime(0.045, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
                o.start(now); o.stop(now + 0.12);
            } catch (e) { /* audio is optional */ }
        }

        /* ---------- input ---------- */
        function onPointer(e) {
            var tgt = e.target;
            if (tgt && tgt.closest && tgt.closest('button')) return;
            if (e.cancelable) e.preventDefault();
            root.focus({ preventScroll: true });
            tap();
        }

        function tap() {
            if (state === 'play') flip();
            else if (state === 'dead') { if (mode === 'endless') startEndless(); else startLevel(worldIdx, levelIndex); }
            else if (state === 'won') { afterWin(); }
        }

        function afterWin() {
            if (dailyWon) { dailyWon = false; openDaily(); return; }
            var next = function () {
                if (levelIndex + 1 < PER_WORLD) { startLevel(worldIdx, levelIndex + 1); return; }
                openMenu(worldIdx + 1 < WORLDS.length ? worldIdx + 1 : worldIdx);
            };
            /* between levels is the only place an ad may appear; without a host the
               transition happens straight away */
            if (!H('adbreak', next)) next();
        }

        var lastKeyAt = 0;
        function onKey(e) {
            var k = e.key;
            if (e.repeat) return;                       // OS key repeat is not a new press
            var nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            if (nowMs - lastKeyAt < 60) return;         // one physical press, one flip
            lastKeyAt = nowMs;
            if (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'w' || k === 'W' || k === 'Enter') {
                if (e.cancelable) e.preventDefault();
                if (state === 'menu') { startLevel(0); return; }
                if (state === 'levels') return;
                tap();
            } else if (k === 'Escape') {
                if (state === 'play') pauseGame();
                else if (state === 'paused') resumeGame();
                else if (state === 'dead' || state === 'won' || state === 'levels') openMenu();
            }
        }

        root.addEventListener('pointerdown', onPointer);
        window.addEventListener('keydown', onKey);
        playBtn.addEventListener('click', function () {
            var cur = progress.current;
            if (cur && isUnlocked(cur.w, cur.i)) startLevel(cur.w, cur.i);
            else startLevel(0, 0);
        });
        levelsBtn.addEventListener('click', openMenu);
        backBtn.addEventListener('click', function () { state = 'menu'; showPanel('menu'); });
        endlessBtn.addEventListener('click', startEndless);
        langBtn.addEventListener('click', toggleLang);
        shareBtn.addEventListener('click', function () { openChallengePanel('share'); });
        chalStart.addEventListener('click', function () {
            if (!challenge) { state = 'menu'; showPanel('menu'); return; }
            startLevel(challenge.w, challenge.i);
        });
        chalBack.addEventListener('click', function () { state = 'menu'; showPanel('menu'); });
        dailyOpenBtn.addEventListener('click', openDaily);
        dailyBtn.addEventListener('click', startDaily);
        dailyBack.addEventListener('click', function () { state = 'menu'; showPanel('menu'); });
        musicSlider.value = String(Math.round(vol('musicVol', 0.45) * 100));
        sfxSlider.value = String(Math.round(vol('sfxVol', 0.8) * 100));
        musicSlider.addEventListener('input', function () { setMusicVol(+musicSlider.value / 100); });
        sfxSlider.addEventListener('input', function () { setSfxVol(+sfxSlider.value / 100); });
        muteBtn.addEventListener('click', function () {
            progress.muted = !progress.muted;
            save();
            if (progress.muted) { stopMusic(); if (actx && actx.state === 'running') actx.suspend(); }
            else { ensureAudio(); startMusic(); }
            applyLang();
        });
        function refreshAccess() {
            cbBtn.textContent = (progress.colorBlind ? '✓ ' : '') + T('cb');
            rmBtn.textContent = (progress.reduceMotion ? '✓ ' : '') + T('rm');
            lgBtn.textContent = (progress.largeText ? '✓ ' : '') + T('lg');
            root.classList.toggle('gf-lg', !!progress.largeText);
            root.classList.toggle('gf-rm', !!progress.reduceMotion);
        }
        cbBtn.addEventListener('click', function () { progress.colorBlind = !progress.colorBlind; save(); refreshAccess(); });
        rmBtn.addEventListener('click', function () { progress.reduceMotion = !progress.reduceMotion; save(); refreshAccess(); });
        lgBtn.addEventListener('click', function () { progress.largeText = !progress.largeText; save(); refreshAccess(); });
        medalsOpenBtn.addEventListener('click', openMedals);
        medalsBack.addEventListener('click', function () { state = 'menu'; showPanel('menu'); });
        skinsOpenBtn.addEventListener('click', openSkins);
        skinsBack.addEventListener('click', function () { state = 'menu'; showPanel('menu'); });
        langBtn2.addEventListener('click', toggleLang);
        endlessBtn2.addEventListener('click', startEndless);
        menuBtn2.addEventListener('click', function () { state = 'menu'; showPanel('menu'); });
        menuBtn.addEventListener('click', function (e) { e.stopPropagation(); pauseGame(); });
        resumeBtn.addEventListener('click', function () { resumeGame(); });
        retryBtn.addEventListener('click', function () { startLevel(worldIdx, levelIndex); });
        menuFromPause.addEventListener('click', function () { openMenu(); });
        resetBtn.addEventListener('click', function () {
            if (!resetBtn.dataset.armed) {
                resetBtn.dataset.armed = '1';
                resetBtn.textContent = T('armed');
                setTimeout(function () { resetBtn.dataset.armed = ''; resetBtn.textContent = T('reset'); }, 3200);
                return;
            }
            progress = { v: 2, cleared: {}, stars: {}, best: {}, current: null, muted: progress.muted };
            save();
            selWorld = 0; worldIdx = 0; levelIndex = 0;
            resetBtn.dataset.armed = '';
            resetBtn.textContent = T('reset');
            state = 'menu';
            showPanel('menu');
        });

        /* ---------- update ---------- */
        function update(dt) {
            if (state === 'play') {
                t += dt;
                worldX += speed * dt;

                // gravity
                var d = ship.dir;
                var dist = view.ih - shipH();
                var ft = FLIP_TIME * (worldRule === 1 ? 1.45 : 1);
                var g = (2 * dist) / (ft * ft);
                if (worldRule === 2) {
                    windT += dt;
                    wind = Math.sin(windT * 0.85) * 0.6 + Math.sin(windT * 0.33 + 1.1) * 0.4;
                }
                ship.vy += d * g * dt;
                if (worldRule === 2 && !ship.on) ship.vy += wind * g * 0.34 * dt;
                ship.y += ship.vy * dt;

                if (d > 0 && ship.y >= floorY()) {
                    if (!ship.on) { ship.squash = 1; }
                    ship.y = floorY(); ship.vy = 0; ship.on = 'f';
                } else if (d < 0 && ship.y <= ceilY()) {
                    if (!ship.on) { ship.squash = 1; }
                    ship.y = ceilY(); ship.vy = 0; ship.on = 'c';
                }

                runT += dt;
                ship.phase += dt * (7 + speed * 0.012);
                if (ship.happy > 0) ship.happy = Math.max(0, ship.happy - dt);
                ship.blink -= dt;
                if (ship.blink < -0.12) ship.blink = 2.2 + Math.random() * 2.2;

                var platWant = ship.on === 'c' ? 1 : 0;
                var platStep = dt / 0.15;
                if (ship.plat < platWant) ship.plat = Math.min(platWant, ship.plat + platStep);
                else if (ship.plat > platWant) ship.plat = Math.max(platWant, ship.plat - platStep);

                var target = ship.on ? 0 : (ship.dir > 0 ? 0.16 : -0.16);
                ship.angle += (target - ship.angle) * Math.min(1, dt * 11);
                ship.squash = Math.max(0, ship.squash - dt * 4);

                ghostAcc += dt;
                if (ghostAcc >= 0.1) {
                    ghostAcc -= 0.1;
                    if (ghostRec.length < 1200) {
                        ghostRec.push(Math.round(clamp(ship.y / view.ih, 0, 1) * 255));
                    }
                }

                // stars
                for (var si = 0; si < stars.length; si++) {
                    var st = stars[si];
                    if (st.taken) continue;
                    var dx = speed * st.at - worldX;
                    var dy = st.y - ship.y;
                    var reach = starR() + shipH() * 0.62;
                    if (dx * dx + dy * dy < reach * reach) {
                        st.taken = true;
                        ship.happy = 0.45;
                        updateHudStars();
                        burst(shipWorldX(), st.y, 12, '#f2cf87', 0.7);
                        burst(shipWorldX(), ship.y, 6, '#fff3cf', 0.35);
                        sfxStar();
                    }
                }

                if (mode === 'endless') {
                    if (t > endless.nextAt - 2.0) {   // schedule ahead so the run is always readable
                        var gap = Math.max(1.45, 2.7 - t * 0.011);
                        var hh = Math.min(0.58, 0.42 + t * 0.0018);
                        var sd = Math.random() < 0.5 ? 'c' : 'f';
                        L.obs.push({ at: endless.nextAt, len: 0.85 + Math.random() * 0.45, side: sd, h: hh });
                        if (t > 28 && Math.random() < 0.3) {
                            L.obs.push({ at: endless.nextAt + gap * 0.5, len: 0.8, side: sd, h: hh });
                        }
                        endless.nextAt += gap;
                        if (L.obs.length > 26) L.obs.splice(0, L.obs.length - 26);
                    }
                }
                if (boss) {
                    updateBoss(dt);
                } else {
                // obstacles
                var halfT = (shipW() / 2) / speed;
                for (var i = 0; i < L.obs.length; i++) {
                    var o = L.obs[i];
                    if (t < o.at - halfT || t > o.at + o.len + halfT) continue;
                    var ohNow = obsH(o, t);
                    var top = o.side === 'c' ? view.iy0 : view.iy1 - ohNow * view.ih;
                    var bot = o.side === 'c' ? view.iy0 + ohNow * view.ih : view.iy1;
                    var sh = shipH() / 2 * 0.86;
                    if (ship.y + sh > top && ship.y - sh < bot) { die(); break; }
                }

                // finish
                if (worldX >= speed * L.dur) win();
                }

                // trail
                ship.trail.push({ x: shipWorldX(), y: ship.y, a: 1 });
                if (ship.trail.length > 7) ship.trail.shift();
                for (var j = 0; j < ship.trail.length; j++) ship.trail[j].a -= dt * 4.2;
            } else if (state === 'dead') {
                deadAt += dt;
            } else if (state === 'ending') {
                endingT += dt;
                ship.angle += (0 - ship.angle) * Math.min(1, dt * 9);
                ship.phase += dt * 9;
                if (Math.random() < dt * 5) {
                    burst(worldX + Math.random() * view.viewW, view.iy0 + Math.random() * view.ih, 1, '#f2cf87', 0.6);
                }
                if (!endingShown && endingT > 2.1) {
                    endingShown = true;
                    endingPanel.classList.add('on');
                    blip(660);
                    setTimeout(function () { blip(990); }, 120);
                }
            } else if (state === 'won') {
                // settle upright for the celebration hop
                ship.angle += (0 - ship.angle) * Math.min(1, dt * 9);
                ship.phase += dt * 9;
            }

            for (var p = particles.length - 1; p >= 0; p--) {
                var q = particles[p];
                q.x += q.vx * dt; q.y += q.vy * dt;
                q.vy += view.ih * 0.9 * dt;
                q.life -= dt;
                if (q.life <= 0) particles.splice(p, 1);
            }
            if (flash > 0) flash = Math.max(0, flash - dt * 3);
        }


        /* ---------- boss fight ---------- */
        function bossMid() { return view.iy0 + view.ih / 2; }
        function bossCoreR() { return view.ih * 0.095; }
        function bossWallY(side) { return side > 0 ? view.iy1 - bossCoreR() * 1.15 : view.iy0 + bossCoreR() * 1.15; }
        function bossBodyX() { return view.viewW * 0.72; }
        function bossBodyY() { return bossMid() + (boss.coreY - bossMid()) * 0.5; }

        function updateBoss(dt) {
            var b = boss, d = b.def, mid = bossMid(), cr = bossCoreR();
            b.pt += dt * (1 + (1 - b.hp / b.max) * 0.3);
            if (b.hitFx > 0) b.hitFx = Math.max(0, b.hitFx - dt * 2.2);

            if (b.phase === 'dying') {
                b.coreY += (mid - b.coreY) * Math.min(1, dt * 2);
                if (Math.random() < dt * 10) burst(bossBodyX() + worldX, bossBodyY(), 2, '#ffd9a0', 0.6);
                if (b.pt > 1.3) win();
                return;
            }
            if (b.phase === 'idle') {
                b.coreY += (mid - b.coreY) * Math.min(1, dt * 6);
                if (b.pt >= 0.95) {
                    var onFloor = ship.y > mid;
                    b.slamSide = (Math.random() < 0.65 ? onFloor : !onFloor) ? 1 : -1;
                    b.coreSide = Math.random() < 0.5 ? 1 : -1;
                    b.hitLock = false;
                    b.phase = 'aim'; b.pt = 0;
                }
            } else if (b.phase === 'aim') {
                b.coreY += (mid - b.coreY) * Math.min(1, dt * 6);
                if (b.pt >= d.aim) { b.phase = 'slam'; b.pt = 0; sfxSlam(); }
            } else if (b.phase === 'slam') {
                b.coreY += (bossWallY(b.slamSide) - b.coreY) * Math.min(1, dt * 10);
                if (b.pt >= d.slam) { b.phase = 'open'; b.pt = 0; b.hitLock = false; }
            } else if (b.phase === 'open') {
                b.coreY += (bossWallY(b.coreSide) - b.coreY) * Math.min(1, dt * 8);
                if (b.pt >= d.open) { b.phase = 'close'; b.pt = 0; }
            } else if (b.phase === 'recover') {
                b.coreY += (mid - b.coreY) * Math.min(1, dt * 5);
                if (b.pt >= 0.85) { b.phase = 'idle'; b.pt = 0; }
            } else if (b.phase === 'close') {
                b.coreY += (mid - b.coreY) * Math.min(1, dt * 5);
                if (b.pt >= 0.6) { b.phase = 'idle'; b.pt = 0; }
            }

            var sh = shipH() / 2 * 0.86;
            if (b.phase === 'slam') {
                var bandH = view.ih * 0.62;
                var y0 = b.slamSide > 0 ? view.iy1 - bandH : view.iy0;
                var y1 = b.slamSide > 0 ? view.iy1 : view.iy0 + bandH;
                if (ship.y + sh > y0 && ship.y - sh < y1) { die(); return; }
            } else if (b.phase === 'open' && !b.hitLock) {
                if (Math.abs(ship.y - bossWallY(b.coreSide)) < cr + shipH() * 0.5) bossHit();
            }
        }

        function bossHit() {
            var b = boss;
            if (b.hitLock || b.phase !== 'open') return;
            b.hitLock = true;
            b.hp -= 1;
            b.hitFx = 1;
            bossFill.style.width = Math.max(0, (b.hp / b.max) * 100) + '%';
            burst(shipWorldX(), ship.y, 14, '#ffd9a0', 0.75);
            if (b.hp <= 0) {
                b.phase = 'dying'; b.pt = 0;
                burst(bossBodyX() + worldX, bossBodyY(), 30, '#ffd9a0', 1);
                bossBar.classList.remove('on');
                sfxBossDown();
            } else {
                b.phase = 'recover'; b.pt = 0;
                sfxBossHit();
            }
        }

        function drawBoss(s) {
            var b = boss;
            if (!b) return;
            var PAL = WORLDS[worldIdx] || WORLDS[0];
            var cr = bossCoreR() * s;
            var bx = bossBodyX() * s, by = bossBodyY() * s;
            var bw = view.ih * 0.40 * s, bh = view.ih * 0.34 * s;
            var acc = ship.accent;
            var viewW = view.viewW * s;
            var bandHs = view.ih * 0.62 * s;

            if (b.phase === 'aim' || b.phase === 'slam') {
                var pulse = 0.35 + Math.sin(b.pt * 22) * 0.25;
                var wash = b.phase === 'aim' ? (0.07 + pulse * 0.11) : 0.24;
                var ty0 = b.slamSide > 0 ? view.iy1 * s - bandHs : view.iy0 * s;
                ctx.fillStyle = 'rgba(224,108,82,' + wash.toFixed(3) + ')';
                ctx.fillRect(0, ty0, viewW, bandHs);
                ctx.strokeStyle = 'rgba(242,158,118,' + (b.phase === 'aim' ? (0.3 + pulse * 0.4) : 0.8).toFixed(3) + ')';
                ctx.lineWidth = 3;
                var ly = b.slamSide > 0 ? view.iy1 * s - 2 : view.iy0 * s + 2;
                ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(viewW, ly); ctx.stroke();
            }

            if (b.phase === 'slam') {
                var fistX = SHIP_X * view.viewW * s;
                var wallY = b.slamSide > 0 ? view.iy1 * s : view.iy0 * s;
                var dirIn = b.slamSide > 0 ? -1 : 1;
                var fistCy = wallY + dirIn * bandHs * 0.40;
                ctx.fillStyle = PAL.blockB;
                ctx.beginPath();
                ctx.moveTo(bx - bw * 0.28, by - bh * 0.2);
                ctx.lineTo(fistX + bw * 0.12, fistCy - bandHs * 0.26);
                ctx.lineTo(fistX + bw * 0.12, fistCy + bandHs * 0.26);
                ctx.lineTo(bx - bw * 0.28, by + bh * 0.2);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = PAL.blockA;
                rrect(fistX - bw * 0.3, fistCy - bandHs * 0.42, bw * 0.56, bandHs * 0.84, bh * 0.2);
                ctx.fill();
                ctx.strokeStyle = withAlpha(acc, 0.75);
                ctx.lineWidth = Math.max(2, bh * 0.022);
                ctx.stroke();
            }

            var open = b.phase === 'open';
            var coreOnWall = open || b.phase === 'close' || b.phase === 'dying';
            var coreX = coreOnWall ? SHIP_X * view.viewW * s : bx;
            var coreY2 = coreOnWall ? bossWallY(b.coreSide) * s : by;

            if (coreOnWall && open) {
                ctx.strokeStyle = withAlpha(acc, 0.45);
                ctx.lineWidth = Math.max(2, view.ih * 0.013 * s);
                ctx.beginPath(); ctx.moveTo(bx - bw * 0.25, by); ctx.lineTo(coreX, coreY2); ctx.stroke();
            }

            ctx.save();
            ctx.translate(bx, by);
            var bodyFill = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
            bodyFill.addColorStop(0, PAL.wall1);
            bodyFill.addColorStop(1, PAL.blockB);
            ctx.fillStyle = bodyFill;
            ctx.strokeStyle = withAlpha(acc, 0.9);
            ctx.lineWidth = Math.max(2, bh * 0.03);
            if (b.kind === 0) {
                rrect(-bw / 2, -bh / 2, bw, bh, bh * 0.24);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = withAlpha(acc, 0.9);
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
                    ctx.beginPath();
                    ctx.arc(c[0] * bw * 0.36, c[1] * bh * 0.34, bh * 0.05, 0, TAU);
                    ctx.fill();
                });
            } else if (b.kind === 1) {
                ctx.beginPath();
                ctx.moveTo(0, -bh / 2); ctx.lineTo(bw / 2, 0);
                ctx.lineTo(0, bh / 2); ctx.lineTo(-bw / 2, 0);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = withAlpha(acc, 0.45);
                ctx.lineWidth = Math.max(1.5, bh * 0.018);
                ctx.beginPath(); ctx.arc(0, 0, bh * 0.3, t * 1.4, t * 1.4 + 2.2); ctx.stroke();
                ctx.beginPath(); ctx.arc(0, 0, bh * 0.42, -t * 1.1, -t * 1.1 + 1.6); ctx.stroke();
            } else {
                ctx.beginPath(); ctx.arc(0, 0, bh * 0.5, 0, TAU);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = withAlpha(acc, 0.8);
                for (var q = 0; q < 3; q++) {
                    var ang = t * 1.3 + q * TAU / 3;
                    var rr = bh * 0.66;
                    ctx.beginPath();
                    ctx.arc(Math.cos(ang) * rr, Math.sin(ang) * rr, bh * 0.07, 0, TAU);
                    ctx.fill();
                }
            }
            ctx.fillStyle = '#f6efe4';
            ctx.beginPath(); ctx.arc(-bw * 0.14, -bh * 0.1, bh * 0.085, 0, TAU); ctx.fill();
            ctx.fillStyle = '#20181b';
            ctx.beginPath(); ctx.arc(-bw * 0.16, -bh * 0.1, bh * 0.038, 0, TAU); ctx.fill();
            if (b.hitFx > 0) {
                ctx.globalAlpha = b.hitFx * 0.5;
                ctx.fillStyle = '#fff3d6';
                ctx.beginPath(); ctx.arc(0, 0, bh * 0.55, 0, TAU); ctx.fill();
                ctx.globalAlpha = 1;
            }
            ctx.restore();

            var cp = 1 + Math.sin(t * (open ? 12 : 3)) * (open ? 0.14 : 0.05);
            ctx.save();
            ctx.globalAlpha = open ? 0.28 : 0.16;
            ctx.fillStyle = open ? '#ffd9a0' : acc;
            ctx.beginPath(); ctx.arc(coreX, coreY2, cr * 2.2 * cp, 0, TAU); ctx.fill();
            ctx.restore();
            ctx.fillStyle = open ? '#ffe6b8' : '#241b20';
            ctx.beginPath(); ctx.arc(coreX, coreY2, cr * cp, 0, TAU); ctx.fill();
            ctx.strokeStyle = open ? '#fff4d8' : withAlpha(acc, 0.9);
            ctx.lineWidth = Math.max(2, cr * 0.16);
            ctx.stroke();
            if (open) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(coreX, coreY2, cr * 0.4, 0, TAU); ctx.fill();
            }
        }

        function die() {
            if (state !== 'play') return;
            state = 'dead';
            H('stop');
            deadAt = 0;
            flash = 1;
            burst(shipWorldX(), ship.y, 26, '#e88f6b', 0.9);
            sfxDeath();
            if (mode === 'level') {
                if (!progress.worldDeaths) progress.worldDeaths = {};
                progress.worldDeaths[worldIdx] = (progress.worldDeaths[worldIdx] || 0) + 1;
                save();
            }
            if (mode === 'endless') {
                var sc = Math.round(runT * 10) / 10;
                var pb = progress.endless || 0;
                if (sc > pb) { progress.endless = sc; save(); }
                lastDeath = { endless: true, score: sc.toFixed(1), best: Math.max(pb, sc).toFixed(1) };
            } else {
                lastDeath = { endless: false };
            }
            renderDead();
            deadPanel.classList.add('on');
            hud.style.display = '';
        }

        function win() {
            if (state !== 'play') return;
            state = 'won';
            H('stop');
            var k = keyOf(worldIdx, levelIndex);
            var got;
            if (L.boss != null) {
                var parT = BOSSES[L.boss].par;
                got = runT <= parT ? 3 : (runT <= parT * 1.3 ? 2 : 1);
            } else {
                got = stars.filter(function (st) { return st.taken; }).length;
            }
            var now = Math.round(runT * 10) / 10;
            var prevBest = progress.best[k];
            var wasDaily = !!dailyRun;
            var dailyKey = dailyRun;
            if (!wasDaily) {                       // a daily run must never touch level progress
                var arr = levelStars(worldIdx, levelIndex).slice();
                for (var i = 0; i < got; i++) arr[i] = true;
                progress.stars[k] = arr;
                progress.cleared[k] = 1;
                if (!prevBest || now < prevBest) {
                    progress.best[k] = now;
                    if (mode === 'level' && ghostRec.length > 4) {
                        if (!progress.ghost) progress.ghost = {};
                        progress.ghost[k] = String.fromCharCode.apply(null, ghostRec);
                    }
                }
            }
            var nw = worldIdx, ni = levelIndex + 1;
            if (ni >= PER_WORLD) { nw = worldIdx + 1; ni = 0; }
            if (dailyRun) {
                var info = dailyInfo();
                if (!info.rec) progress.daily = { key: dailyRun, best: now };
                dailyRun = null;
            }
            if (!wasDaily) {
                if (levelIndex + 1 >= PER_WORLD && (progress.worldDeaths ? (progress.worldDeaths[worldIdx] || 0) : 0) === 0) {
                    if (!progress.noDeath) progress.noDeath = {};
                    progress.noDeath[worldIdx] = 1;
                }
                progress.current = nw < WORLDS.length ? { w: nw, i: ni } : null;
            }
            if (L.boss != null && worldIdx === WORLDS.length - 1 && levelIndex === PER_WORLD - 1) {
                progress.endlessUnlocked = 1;
                save();
                H('ending');
                state = 'ending';
                endingT = 0;
                endingShown = false;
                hud.style.display = 'none';
                boss = null;
                showPanel(null);
                return;
            }
            save();
            updateHudStars();
            H('win', { w: worldIdx, i: levelIndex, stars: got, time: now, boss: L.boss != null,
                daily: wasDaily, worldDone: levelIndex + 1 >= PER_WORLD });
            if (wasDaily) dailyWon = true;
            lastWin = {
                daily: wasDaily, key: dailyKey, got: got, time: now.toFixed(1), nowVal: now, prevBest: prevBest,
                boss: L.boss == null ? null : L.boss, world: worldIdx, level: levelIndex,
                worldDone: levelIndex + 1 >= PER_WORLD, lastWorld: worldIdx + 1 >= WORLDS.length
            };
            renderWin();

            winPanel.classList.add('on');
            blip(660);
            setTimeout(function () { blip(990); }, 90);
        }

        /* The win banner is rebuilt from the stored result, so a language change
           while it is on screen rewrites every line instead of half of them. */
        function renderWin() {
            if (!lastWin) return;
            var w = lastWin;
            shareBtn.style.display = w.daily ? 'none' : '';
            if (w.daily) {
                winTitle.textContent = fill('dailyWinTitle', { d: w.key });
                winLine.textContent = fill('dailyWinLine', { n: w.got, t: w.time });
                return;
            }
            if (w.boss != null) winTitle.textContent = fill('bossCleared', { b: bname(w.boss) });
            else winTitle.textContent = w.worldDone
                ? (w.lastWorld ? T('allCleared') : fill('worldCleared', { w: wname(w.world) }))
                : fill('levelCleared', { n: w.level + 1 });
            var timeTxt = fill('time', { t: w.time }) + (w.prevBest && w.prevBest < w.nowVal ? ' · ' + fill('best', { t: w.prevBest.toFixed(1) }) : '');
            winLine.textContent = fill('starsLine', { n: w.got, t: timeTxt });
        }

        function renderDead() {
            deadLine.textContent = (lastDeath && lastDeath.endless)
                ? fill('lasted', { s: lastDeath.score, b: lastDeath.best })
                : T('deadLine');
        }

        /* ---------- draw ---------- */
        function rrect(x, y, w, h, r) {
            r = Math.min(r, w / 2, h / 2);
            ctx.beginPath();
            if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
            ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
            ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
        }

        function starPath(cx, cy, R, rot) {
            ctx.beginPath();
            for (var i = 0; i < 10; i++) {
                var rad = i % 2 === 0 ? R : R * 0.44;
                var a = rot + (i * Math.PI) / 5 - Math.PI / 2;
                var x = cx + Math.cos(a) * rad;
                var y = cy + Math.sin(a) * rad;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
        }


        function withAlpha(hex, a) {
            var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
            return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
        }

        /* The character: an original cartoon cat, built only from canvas paths.
           Faces +x, body centre at the origin, box w x h in pixels. */
        function drawCat(w, h, o) {
            var fur = o.fur, ink = '#131c26';
            var dead = o.pose === 'dead', win = o.pose === 'win', blink = o.blink;
            var happy = !!o.happy;
            var ph = o.phase;
            var lw = Math.max(1.1, h * 0.07);
            var hx = w * 0.25, hy = -h * 0.18, hr = h * 0.34;

            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            // tail, behind the body
            var wag = dead ? 0 : Math.sin(ph * 0.85) * h * (win || happy ? 0.22 : 0.12);
            var tailUp = (win || happy) ? h * 0.10 : 0;
            ctx.beginPath();
            ctx.moveTo(-w * 0.28, h * 0.04);
            ctx.quadraticCurveTo(-w * 0.60, h * 0.02 + wag, -w * 0.54, -h * 0.42 + wag * 1.4 - tailUp);
            ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2.2, h * 0.19); ctx.stroke();
            ctx.strokeStyle = fur; ctx.lineWidth = Math.max(1.2, h * 0.12); ctx.stroke();

            function bodyPath() { ctx.beginPath(); ctx.ellipse(-w * 0.05, h * 0.04, w * 0.38, h * 0.31, 0, 0, TAU); }
            function headPath() { ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); }
            function earPath(sg) {
                var ex = hx + sg * h * 0.15;
                ctx.beginPath();
                ctx.moveTo(ex - h * 0.14, hy - hr * 0.62);
                ctx.lineTo(ex + sg * h * 0.05, hy - hr * 1.46);
                ctx.lineTo(ex + h * 0.14, hy - hr * 0.55);
                ctx.closePath();
            }

            // a single outline around the union: wide stroke first, fills on top
            ctx.strokeStyle = ink;
            ctx.lineWidth = lw * 2;
            bodyPath(); ctx.stroke();
            headPath(); ctx.stroke();
            earPath(-1); ctx.stroke();
            earPath(1); ctx.stroke();

            ctx.fillStyle = fur;
            bodyPath(); ctx.fill();
            headPath(); ctx.fill();
            earPath(-1); ctx.fill();
            earPath(1); ctx.fill();

            // inner ears
            ctx.fillStyle = 'rgba(226,150,150,0.55)';
            [-1, 1].forEach(function (sg) {
                var ex = hx + sg * h * 0.15;
                ctx.beginPath();
                ctx.moveTo(ex - h * 0.07, hy - hr * 0.66);
                ctx.lineTo(ex + sg * h * 0.03, hy - hr * 1.16);
                ctx.lineTo(ex + h * 0.07, hy - hr * 0.60);
                ctx.closePath(); ctx.fill();
            });

            // legs
            var legs = [[-0.26, 0.0], [-0.02, 2.1], [0.19, 4.2]];
            for (var li = 0; li < 3; li++) {
                var ph2 = ph * 2.1 + legs[li][1];
                var swing = dead ? 0 : Math.sin(ph2) * h * 0.11;
                var lift = dead ? 0 : Math.max(0, Math.sin(ph2 + 0.6)) * h * 0.12;
                var lx = w * legs[li][0];
                ctx.beginPath();
                ctx.moveTo(lx, h * 0.16);
                ctx.lineTo(lx + swing, h * 0.37 - lift + (win ? Math.sin(ph * 3 + li) * h * 0.05 : 0));
                ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2.6, h * 0.19); ctx.stroke();
                ctx.strokeStyle = fur; ctx.lineWidth = Math.max(1.4, h * 0.12); ctx.stroke();
            }

            // face
            var ex1 = hx + hr * 0.08, ex2 = hx + hr * 0.62;
            var ey = hy - hr * 0.02;
            var er = Math.max(1.3, h * 0.055);
            ctx.strokeStyle = ink; ctx.fillStyle = ink;
            if (dead) {
                ctx.lineWidth = Math.max(1.3, h * 0.042);
                [ex1, ex2].forEach(function (x) {
                    var q = er * 1.2;
                    ctx.beginPath();
                    ctx.moveTo(x - q, ey - q); ctx.lineTo(x + q, ey + q);
                    ctx.moveTo(x + q, ey - q); ctx.lineTo(x - q, ey + q);
                    ctx.stroke();
                });
            } else if (win || happy) {
                ctx.lineWidth = Math.max(1.3, h * 0.042);
                [ex1, ex2].forEach(function (x) {
                    ctx.beginPath();
                    ctx.arc(x, ey + er * 0.55, er * 1.15, Math.PI * 1.12, Math.PI * 1.88);
                    ctx.stroke();
                });
            } else if (blink) {
                ctx.lineWidth = Math.max(1.1, h * 0.035);
                [ex1, ex2].forEach(function (x) {
                    ctx.beginPath(); ctx.moveTo(x - er * 0.9, ey); ctx.lineTo(x + er * 0.9, ey); ctx.stroke();
                });
            } else {
                [ex1, ex2].forEach(function (x) {
                    ctx.beginPath(); ctx.arc(x, ey, er, 0, TAU); ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.85)';
                    ctx.beginPath(); ctx.arc(x + er * 0.3, ey - er * 0.35, er * 0.34, 0, TAU); ctx.fill();
                    ctx.fillStyle = ink;
                });
            }

            // nose and mouth
            var nx = hx + hr * 0.88, ny = hy + hr * 0.18;
            ctx.fillStyle = '#d98a8a';
            ctx.beginPath();
            ctx.moveTo(nx - h * 0.035, ny - h * 0.028);
            ctx.lineTo(nx + h * 0.035, ny - h * 0.028);
            ctx.lineTo(nx, ny + h * 0.022);
            ctx.closePath(); ctx.fill();

            ctx.strokeStyle = ink;
            ctx.lineWidth = Math.max(1, h * 0.028);
            if (win || happy) {
                ctx.beginPath(); ctx.arc(nx, ny + h * 0.07, h * 0.075, 0, Math.PI); ctx.stroke();
            } else if (dead) {
                ctx.beginPath();
                ctx.moveTo(nx - h * 0.05, ny + h * 0.08);
                ctx.quadraticCurveTo(nx, ny + h * 0.15, nx + h * 0.05, ny + h * 0.07);
                ctx.stroke();
            }

            // whiskers, only where there is room for them
            if (h > 34) {
                ctx.strokeStyle = 'rgba(19,28,38,0.5)';
                ctx.lineWidth = Math.max(0.8, h * 0.02);
                for (var wi = 0; wi < 2; wi++) {
                    ctx.beginPath();
                    ctx.moveTo(nx - h * 0.01, ny + h * 0.02 + wi * h * 0.06);
                    ctx.lineTo(nx + h * 0.26, ny - h * 0.05 + wi * h * 0.13);
                    ctx.stroke();
                }
            }

            /* ---------- skins: an accessory only, so the per-level fur colour and the
               contrast rules never change ---------- */
            var sk = o.skin || 0;
            var neckY = hy + hr * 0.78;
            if (sk === 1) {
                ctx.fillStyle = '#e0685f';
                ctx.strokeStyle = ink;
                ctx.lineWidth = Math.max(1, h * 0.03);
                ctx.beginPath();
                ctx.moveTo(hx - hr * 0.95, neckY - h * 0.02);
                ctx.quadraticCurveTo(hx + hr * 0.15, neckY + h * 0.10, hx + hr * 0.95, neckY - h * 0.02);
                ctx.quadraticCurveTo(hx + hr * 0.15, neckY + h * 0.22, hx - hr * 0.95, neckY - h * 0.02);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(hx - hr * 0.55, neckY + h * 0.06);
                ctx.lineTo(hx - hr * 0.75, neckY + h * 0.30);
                ctx.lineTo(hx - hr * 0.40, neckY + h * 0.16);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            } else if (sk === 2) {
                ctx.strokeStyle = '#e8b45c';
                ctx.lineWidth = Math.max(2, h * 0.055);
                ctx.beginPath();
                ctx.moveTo(hx - hr * 0.85, neckY);
                ctx.quadraticCurveTo(hx + hr * 0.1, neckY + h * 0.10, hx + hr * 0.85, neckY);
                ctx.stroke();
                ctx.fillStyle = '#f2d07a';
                ctx.strokeStyle = ink;
                ctx.lineWidth = Math.max(1, h * 0.025);
                ctx.beginPath(); ctx.arc(hx + hr * 0.08, neckY + h * 0.10, h * 0.055, 0, TAU); ctx.fill(); ctx.stroke();
            } else if (sk === 3) {
                ctx.strokeStyle = '#2a3644';
                ctx.lineWidth = Math.max(1.4, h * 0.038);
                ctx.beginPath(); ctx.arc(ex1, ey, er * 2.0, 0, TAU); ctx.stroke();
                ctx.beginPath(); ctx.arc(ex2, ey, er * 2.0, 0, TAU); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(ex1 + er * 2.0, ey); ctx.lineTo(ex2 - er * 2.0, ey); ctx.stroke();
                ctx.fillStyle = 'rgba(190,225,255,0.22)';
                ctx.beginPath(); ctx.arc(ex1, ey, er * 1.85, 0, TAU); ctx.fill();
                ctx.beginPath(); ctx.arc(ex2, ey, er * 1.85, 0, TAU); ctx.fill();
            } else if (sk === 4) {
                ctx.fillStyle = '#5b6f8c';
                ctx.strokeStyle = ink;
                ctx.lineWidth = Math.max(1, h * 0.03);
                ctx.beginPath();
                ctx.moveTo(hx - hr * 0.55, hy - hr * 0.85);
                ctx.lineTo(hx + hr * 0.55, hy - hr * 0.85);
                ctx.lineTo(hx + hr * 0.32, hy - hr * 1.75);
                ctx.lineTo(hx - hr * 0.32, hy - hr * 1.75);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(hx - hr * 0.85, hy - hr * 0.85);
                ctx.lineTo(hx + hr * 0.85, hy - hr * 0.85);
                ctx.stroke();
            } else if (sk === 5) {
                ctx.fillStyle = '#f2cf87';
                ctx.strokeStyle = ink;
                ctx.lineWidth = Math.max(1, h * 0.025);
                var bxp = -w * 0.06, byp = h * 0.02, br = h * 0.12;
                ctx.beginPath();
                for (var sp = 0; sp < 10; sp++) {
                    var ang2 = -Math.PI / 2 + sp * Math.PI / 5;
                    var rad2 = sp % 2 ? br * 0.45 : br;
                    if (sp === 0) ctx.moveTo(bxp + Math.cos(ang2) * rad2, byp + Math.sin(ang2) * rad2);
                    else ctx.lineTo(bxp + Math.cos(ang2) * rad2, byp + Math.sin(ang2) * rad2);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        }

        function draw() {
            var PAL = WORLDS[worldIdx] || WORLDS[0];
            var s = view.scale;
            var W = view.W, H = view.H;
            ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
            var shake = (state === 'dead' && !progress.reduceMotion) ? Math.max(0, 0.22 - deadAt) : 0;
            if (shake > 0) {
                ctx.translate((Math.random() - 0.5) * shake * 90, (Math.random() - 0.5) * shake * 90);
            }

            // ground
            ctx.fillStyle = PAL.ground;
            ctx.fillRect(-40, -40, W + 80, H + 80);

            // interior
            var g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, PAL.bg0);
            g.addColorStop(0.5, PAL.bg1);
            g.addColorStop(1, PAL.bg0);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);

            // parallax dust
            var span = view.viewW + 160;
            ctx.fillStyle = 'rgba(140,170,195,0.16)';
            for (var i = 0; i < 26; i++) {
                var seedX = (i * 137.5) % span;
                var px = ((seedX - worldX * 0.35) % span + span) % span - 80;
                var py = view.iy0 + ((i * 97.3) % view.ih);
                var r = (i % 3 === 0 ? 1.8 : 1.1) * Math.max(0.6, s);
                ctx.beginPath();
                ctx.arc(px * s, py * s, r, 0, TAU);
                ctx.fill();
            }

            // wind streaks in world 3
            if (worldRule === 2 && Math.abs(wind) > 0.22 && state === 'play') {
                var wa = Math.min(1, (Math.abs(wind) - 0.22) * 2.2);
                ctx.strokeStyle = 'rgba(210,220,255,' + (0.10 * wa).toFixed(3) + ')';
                ctx.lineWidth = Math.max(1, 1.6 * s);
                for (var wi2 = 0; wi2 < 9; wi2++) {
                    var wy = view.iy0 + ((wi2 * 61 + (t * 190 * Math.sign(wind)) % view.ih) % view.ih);
                    var wx0 = ((wi2 * 137 - worldX * 0.5) % view.viewW + view.viewW) % view.viewW;
                    ctx.beginPath();
                    ctx.moveTo(wx0 * s, wy * s);
                    ctx.lineTo((wx0 + 26) * s, wy * s);
                    ctx.stroke();
                }
            }

            // moving grid
            var step = 150;
            var first = Math.floor(worldX / step) * step;
            ctx.strokeStyle = 'rgba(120,150,175,0.07)';
            ctx.lineWidth = 1;
            for (var k = 0; k < 12; k++) {
                var gx = (first + k * step - worldX) * s;
                if (gx < -4 || gx > W + 4) continue;
                ctx.beginPath();
                ctx.moveTo(gx, view.iy0 * s);
                ctx.lineTo(gx, view.iy1 * s);
                ctx.stroke();
            }

            // walls
            var wg = ctx.createLinearGradient(0, 0, 0, view.iy0 * s);
            wg.addColorStop(0, PAL.wall0);
            wg.addColorStop(1, PAL.wall1);
            ctx.fillStyle = wg;
            ctx.fillRect(0, 0, W, view.iy0 * s);
            var wg2 = ctx.createLinearGradient(0, view.iy1 * s, 0, H);
            wg2.addColorStop(0, PAL.wall1);
            wg2.addColorStop(1, PAL.wall0);
            ctx.fillStyle = wg2;
            ctx.fillRect(0, view.iy1 * s, W, H - view.iy1 * s);
            ctx.fillStyle = withAlpha(ship.accent, 0.62);
            ctx.fillRect(0, view.iy0 * s - 2, W, 2);
            ctx.fillRect(0, view.iy1 * s, W, 2);
            ctx.fillStyle = withAlpha(ship.accent, 0.12);
            ctx.fillRect(0, view.iy0 * s, W, Math.max(2, view.ih * s * 0.035));
            ctx.fillRect(0, view.iy1 * s - Math.max(2, view.ih * s * 0.035), W, Math.max(2, view.ih * s * 0.035));
            // wall ticks
            ctx.fillStyle = withAlpha(ship.accent, 0.2);
            var tick = 60;
            var t0 = Math.floor(worldX / tick) * tick;
            for (var m = 0; m < 30; m++) {
                var tx = (t0 + m * tick - worldX) * s;
                if (tx < -4 || tx > W + 4) continue;
                ctx.fillRect(tx, 0, 1, view.iy0 * s * 0.5);
                ctx.fillRect(tx, view.iy1 * s + (H - view.iy1 * s) * 0.5, 1, (H - view.iy1 * s) * 0.5);
            }

            // gate
            var gxw = (boss || mode === 'endless') ? -999 : gateX() - worldX;
            if (gxw > -40 && gxw < view.viewW + 60) {
                var gxs = gxw * s;
                ctx.fillStyle = withAlpha(ship.accent, 0.9);
                ctx.fillRect(gxs - 2, view.iy0 * s, 4, view.ih * s);
                ctx.fillStyle = withAlpha(ship.accent, 0.2);
                ctx.fillRect(gxs - 12, view.iy0 * s, 24, view.ih * s);
            }

            // obstacles
            for (var o = 0; o < L.obs.length; o++) {
                var ob = L.obs[o];
                var ox = (SHIP_X * view.viewW + speed * ob.at - worldX) * s;
                var ow = speed * ob.len * s;
                if (ox > W + 20 || ox + ow < -20) continue;
                var oh = obsH(ob, t) * view.ih * s;
                var oy = ob.side === 'c' ? view.iy0 * s : view.iy1 * s - oh;
                var cb = !!progress.colorBlind;
                var og = ctx.createLinearGradient(0, oy, 0, oy + oh);
                if (cb) {
                    og.addColorStop(0, ob.side === 'c' ? '#2f6fd0' : '#e0802a');
                    og.addColorStop(1, ob.side === 'c' ? '#1f4f9e' : '#b8631c');
                } else {
                    og.addColorStop(0, ob.side === 'c' ? PAL.blockA : PAL.blockB);
                    og.addColorStop(1, ob.side === 'c' ? PAL.blockB : PAL.blockA);
                }
                ctx.fillStyle = og;
                rrect(ox, oy, ow, oh, Math.min(10 * Math.max(0.7, s), ow / 2.4));
                ctx.fill();
                ctx.fillStyle = 'rgba(238,180,170,0.34)';
                if (ob.side === 'c') ctx.fillRect(ox + 3, oy + oh - 3, ow - 6, 3);
                else ctx.fillRect(ox + 3, oy, ow - 6, 3);
                if (cb) {
                    ctx.fillStyle = 'rgba(255,255,255,0.55)';
                    if (ob.side === 'c') {
                        var tri = Math.min(ow / 4, oh * 0.32);
                        for (var k2 = 0; k2 < 3; k2++) {
                            var tx2 = ox + ow * (0.22 + k2 * 0.28);
                            var ty2 = oy + oh - tri * 1.5;
                            ctx.beginPath();
                            ctx.moveTo(tx2 - tri * 0.5, ty2);
                            ctx.lineTo(tx2 + tri * 0.5, ty2);
                            ctx.lineTo(tx2, ty2 + tri);
                            ctx.closePath(); ctx.fill();
                        }
                    } else {
                        var bw2 = Math.min(ow * 0.6, ow - 8);
                        for (var k3 = 0; k3 < 3; k3++) {
                            ctx.fillRect(ox + (ow - bw2) / 2, oy + oh * (0.25 + k3 * 0.22), bw2, Math.max(2, oh * 0.06));
                        }
                    }
                }
            }

            // stars
            for (var si = 0; si < stars.length; si++) {
                var st = stars[si];
                if (st.taken) continue;
                var sx = (SHIP_X * view.viewW + speed * st.at - worldX) * s;
                if (sx > -60 && sx < W + 60) {
                    var pulse = 1 + Math.sin(t * 4) * 0.06;
                    var R = starR() * s * pulse;
                    ctx.save();
                    ctx.globalAlpha = 0.18;
                    ctx.fillStyle = '#f2cf87';
                    ctx.beginPath(); ctx.arc(sx, st.y * s, R * 1.9, 0, TAU); ctx.fill();
                    ctx.restore();
                    ctx.fillStyle = '#f4d58d';
                    starPath(sx, st.y * s, R, t * 1.2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,248,225,0.75)';
                    starPath(sx, st.y * s, R * 0.5, t * 1.2);
                    ctx.fill();
                }
            }

            // ship trail
            for (var tr = 0; tr < ship.trail.length; tr++) {
                var tp = ship.trail[tr];
                if (tp.a <= 0) continue;
                var txs = (tp.x - worldX) * s;
                ctx.globalAlpha = Math.max(0, tp.a) * 0.16;
                ctx.fillStyle = ship.fur;
                ctx.beginPath();
                ctx.arc(txs, tp.y * s, shipH() * s * 0.16, 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = 1;

            if (boss && (state === 'play' || state === 'dead' || state === 'won' || state === 'paused')) drawBoss(s);

            // ceiling ledge: a soft accent strip under the paws, clipped to the tunnel
            if (ship.plat > 0.01 && (state === 'play' || state === 'dead' || state === 'won' || state === 'ending')) {
                var pl = ship.plat;
                var pw = shipW() * s * 1.6, ph2 = Math.max(3, view.ih * 0.022 * s);
                var pxc = ((state === 'won' || state === 'ending') ? view.W * 0.5 : SHIP_X * view.W);
                var pyc = ship.y * s + shipH() * s * 0.46;
                ctx.save();
                ctx.beginPath();
                ctx.rect(0, view.iy0 * s, W, view.ih * s);
                ctx.clip();
                ctx.globalAlpha = pl;
                ctx.fillStyle = withAlpha(ship.accent, 0.2);
                rrect(pxc - pw * 0.62, pyc - ph2 * 1.1, pw * 1.24, ph2 * 2.6, ph2 * 1.2);
                ctx.fill();
                ctx.fillStyle = withAlpha(ship.accent, 0.92);
                rrect(pxc - pw / 2, pyc, pw, ph2, ph2 / 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,255,255,0.55)';
                rrect(pxc - pw * 0.34, pyc + ph2 * 0.28, pw * 0.68, Math.max(1, ph2 * 0.22), ph2 * 0.1);
                ctx.fill();
                ctx.restore();
            }

            // the ghost of the best run: drawn only, never touched by physics or collision
            if (ghostArr && ghostArr.length && state === 'play' && mode === 'level') {
                var gi = Math.floor(t / 0.1);
                if (gi >= 0 && gi < ghostArr.length) {
                    var gy = (ghostArr.charCodeAt(gi) / 255) * view.ih;
                    var gw = shipW() * s, gh = shipH() * s;
                    ctx.save();
                    ctx.globalAlpha = 0.30;
                    ctx.translate(SHIP_X * view.W, gy * s);
                    drawCat(gw, gh, { fur: '#cfe3ff', phase: t * 9, pose: 'run', blink: false, happy: false });
                    ctx.restore();
                }
            }

            // the cat
            if (state === 'play' || state === 'won' || state === 'dead' || state === 'ending') {
                var shw = shipW() * s, shh = shipH() * s;
                var sq = 1 + ship.squash * 0.18;
                var fade = state === 'dead' ? Math.max(0, 1 - deadAt / 0.7) : 1;
                if (fade > 0.02) {
                    ctx.save();
                    ctx.globalAlpha = fade;
                    var cx = state === 'ending' ? view.W * 0.16 : state === 'won' ? view.W * 0.5 : SHIP_X * view.W;
                    var bob = state === 'play' ? Math.abs(Math.sin(ship.phase * 2.1)) * shh * 0.06 : 0;
                    if (state !== 'won') {
                        if (ship.on === 'c') bob -= shh * 0.20;
                        else if (ship.on === 'f') bob += shh * 0.10;
                    }
                    if (ship.happy > 0) bob += Math.sin((1 - ship.happy / 0.45) * Math.PI) * shh * 0.16;
                    var cy = state === 'ending' ? H * 0.52 - Math.abs(Math.sin(t * 6.5)) * shh * 0.35
                        : state === 'won' ? H * 0.44 - Math.abs(Math.sin(t * 6.5)) * shh * 0.42
                        : ship.y * s - bob;
                    ctx.translate(cx, cy);
                    ctx.rotate(ship.angle + (state === 'dead' ? -0.3 : 0));
                    if (state === 'dead') ctx.scale(1.2, 0.74);
                    else ctx.scale(1, 1 / sq);
                    var sg = ctx.createRadialGradient(0, 0, shh * 0.25, 0, 0, shh * 1.2);
                    sg.addColorStop(0, withAlpha(ship.fur, 0.13));
                    sg.addColorStop(1, withAlpha(ship.fur, 0));
                    ctx.fillStyle = sg;
                    ctx.beginPath(); ctx.arc(0, 0, shh * 1.05, 0, TAU); ctx.fill();
                    drawCat(shw, shh, {
                        fur: ship.fur,
                        phase: ship.phase,
                        pose: state === 'dead' ? 'dead' : state === 'won' ? 'win' : 'run',
                        blink: ship.blink < 0,
                        happy: ship.happy > 0,
                        skin: progress.skin || 0
                    });
                    ctx.restore();
                }
            }

            // particles
            for (var pi = 0; pi < particles.length; pi++) {
                var pp = particles[pi];
                ctx.globalAlpha = Math.max(0, pp.life / pp.max);
                ctx.fillStyle = pp.color;
                ctx.beginPath();
                ctx.arc((pp.x - worldX) * s, pp.y * s, Math.max(0.7, pp.r * s), 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = 1;

            // crash flash
            if (flash > 0) {
                ctx.fillStyle = 'rgba(232,143,107,' + (flash * 0.35).toFixed(3) + ')';
                ctx.fillRect(0, 0, W, H);
            }
        }

        /* ---------- loop ---------- */
        function frame(now) {
            raf = requestAnimationFrame(frame);
            if (!last) last = now;
            var dt = (now - last) / 1000;
            last = now;
            if (dt > 0.05) dt = 0.05;
            if (dt <= 0) return;
            if (state === 'play' || state === 'dead' || state === 'won' || state === 'menu' || state === 'levels' || state === 'ending') {
                update(dt);
                draw();
            }
        }

        function onResize() {
            measure();
            if (state === 'play' || state === 'dead') {
                speed = (view.viewW / LOOK_AHEAD) * L.speed;
            }
        }

        var ro = null;
        if (window.ResizeObserver) {
            ro = new ResizeObserver(onResize);
            ro.observe(root);
        } else {
            window.addEventListener('resize', onResize);
        }
        document.addEventListener('visibilitychange', function () {
            if (document.hidden && state === 'play') pauseGame();
            last = 0;
        });
        window.addEventListener('blur', function () { if (state === 'play') pauseGame(); });

        measure();
        applyLang();          // language is applied before the first frame is drawn
        challenge = parseChallenge();
        if (challenge) openChallengePanel('incoming');
        else showPanel('menu');
        buildGrid();
        hudLevel.textContent = '';
        hudName.textContent = '';
        draw();
        raf = requestAnimationFrame(frame);

        return {
            /* hooks for the host page (CrazyGames bridge) */
            setSdkMuted: function (v) {
                sdkMuted = !!v;
                if (sdkMuted) {
                    stopMusic();
                    if (actx && actx.state === 'running') actx.suspend();
                }
            },
            setLang: function (l) {
                var nl = (l === 'en') ? 'en' : 'ar';
                if (nl === lang) return;
                lang = nl; progress.lang = lang; save(); applyLang();
            },
            langChosen: function () { return progress.lang === 'ar' || progress.lang === 'en'; },
            progress: function () { return progress; },
            destroy: function () {
                cancelAnimationFrame(raf);
                window.removeEventListener('keydown', onKey);
                window.removeEventListener('resize', onResize);
                root.removeEventListener('pointerdown', onPointer);
                if (ro) ro.disconnect();
                root.textContent = '';
            },
            debug: {
                levels: LEVELS,
                state: function () {
                    return {
                        state: state, world: worldIdx, level: levelIndex, t: t, worldX: worldX, speed: speed, runT: runT,
                        y: ship.y, dir: ship.dir, on: ship.on, alive: state === 'play',
                        starTaken: stars.filter(function (st) { return st.taken; }).length,
                        starsTaken: stars.map(function (st) { return st.taken; }),
                        ih: view.ih, viewW: view.viewW,
                        next: (function () {
                            for (var i = 0; i < L.obs.length; i++) {
                                if (t < L.obs[i].at) return { at: L.obs[i].at, side: L.obs[i].side, len: L.obs[i].len };
                            }
                            return null;
                        })(),
                        star: stars.length ? { at: stars[0].at, y: L.stars[0].y } : { at: 0, y: 0 },
                        geo: {
                            ih: view.ih, shipH: shipH(), starR: starR(), reach: starR() + shipH() * 0.62,
                            floorY: floorY(), ceilY: ceilY(), iy0: view.iy0, iy1: view.iy1,
                            stars: stars.map(function (st) { return { at: st.at, y: st.y }; })
                        },
                        boss: boss ? {
                            phase: boss.phase, pt: boss.pt, hp: boss.hp, max: boss.max,
                            slamSide: boss.slamSide, coreSide: boss.coreSide, hitLock: boss.hitLock
                        } : null
                    };
                },
                start: function (w, i) { startLevel(w || 0, i || 0); },
                startEndless: function () { startEndless(); },
                lang: function () { return lang; },
                setLang: function (l) { lang = (l === 'en' ? 'en' : 'ar'); progress.lang = lang; save(); applyLang(); },
                forceEnding: function () {
                    worldIdx = 2; levelIndex = PER_WORLD - 1;
                    L = LEVELS[2 * PER_WORLD + PER_WORLD - 1];
                    progress.endlessUnlocked = 1; save();
                    state = 'ending'; endingT = 0; endingShown = false;
                    hud.style.display = 'none';
                    showPanel(null);
                },
                mode: function () { return mode; },
                audio: function () {
                    return { on: musicOn, ctx: actx ? actx.state : null,
                        music: musicGain ? +musicGain.gain.value.toFixed(4) : null,
                        sfx: sfxBus ? +sfxBus.gain.value.toFixed(4) : null, muted: !!progress.muted };
                },
                parts: function () { return particles.length; },
                kill: function () { if (state === 'play') die(); },
                bossHp: function (n) { if (boss) { boss.hp = n; bossFill.style.width = Math.max(0, (boss.hp / boss.max) * 100) + '%'; } },
                bossBar: function () { return getComputedStyle(bossBar).display; },
                progress: function () { return progress; },
                unlockAll: function () {
                    for (var w = 0; w < WORLDS.length; w++) for (var i = 0; i < PER_WORLD; i++) progress.cleared[keyOf(w, i)] = 1;
                    save();
                },
                progress: function () { return progress; }
            }
        };
    }

    if (typeof window !== 'undefined') window.GravityFlip = { mount: mount, levels: LEVELS };
})();
