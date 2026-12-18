(() => {
    const radar = document.getElementById("typeRadar");
    const canvas = radar.querySelector("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer, pixels, phase = 0;

    function project() {
        // Rasterize once, then map each point on the visible hemisphere back
        // to its latitude and longitude. Rotation only changes longitude.
        const map = document.createElement("canvas");
        map.width = 360;
        map.height = 180;
        const ctx = map.getContext("2d");
        ctx.fill(new Path2D(radarLand), "evenodd");
        const land = ctx.getImageData(0, 0, 360, 180).data;
        const size = canvas.width;
        const frame = context.createImageData(size, size);
        const lookup = [];
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const u = (2*x + 1) / size - 1, v = (2*y + 1) / size - 1;
                const depth = 1 - u*u - v*v;
                if (depth <= 0) continue;
                const lat = Math.floor(90 + Math.asin(v) * 180 / Math.PI);
                const lon = Math.floor(200 + Math.atan2(u, Math.sqrt(depth)) * 180 / Math.PI);
                const i = 4 * (size*y + x);
                frame.data.set([70, 158, 126], i);
                lookup.push([i+3, lat*360, lon]);
            }
        }
        return () => {
            for (const [alpha, row, lon] of lookup) {
                frame.data[alpha] = land[4*(row + (lon + phase) % 360) + 3];
            }
            context.putImageData(frame, 0, 0);
        };
    }

    function sync() {
        clearInterval(timer);
        if (radar.hidden || document.hidden) return;
        pixels ??= project();
        pixels();
        if (!reduced.matches) {
            timer = setInterval(() => {
                phase = (phase + 1) % 360;
                pixels();
            }, 100);
        }
    }
    new MutationObserver(sync).observe(radar, {attributes:true, attributeFilter:["hidden"]});
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    sync();
})();
