function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Extracts dominant primary and accent colors from an uploaded dress image
 * using an offscreen HTML5 Canvas (100% client-side, free, instant).
 */
export function extractDressColors(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);

        // Focus slightly toward center to capture the outfit instead of edges
        const start = Math.floor(size * 0.2);
        const span = Math.floor(size * 0.6);
        const { data } = ctx.getImageData(start, start, span, span);

        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = Math.round(data[i] / 24) * 24;
          const g = Math.round(data[i + 1] / 24) * 24;
          const b = Math.round(data[i + 2] / 24) * 24;
          const key = `${r},${g},${b}`;
          buckets.set(key, (buckets.get(key) || 0) + 1);
        }

        const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]);
        const primaryParts = (sorted[0]?.[0] || "99,102,241").split(",").map(Number);
        let accentParts = [224, 231, 255];

        for (let i = 1; i < sorted.length; i++) {
          const candidate = sorted[i][0].split(",").map(Number);
          const dist = Math.hypot(
            candidate[0] - primaryParts[0],
            candidate[1] - primaryParts[1],
            candidate[2] - primaryParts[2]
          );
          if (dist > 65) {
            accentParts = candidate;
            break;
          }
        }

        resolve({
          dataUrl: reader.result,
          primaryColor: rgbToHex(...primaryParts),
          secondaryColor: rgbToHex(...accentParts)
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
