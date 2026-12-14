const fs = require("fs");
const vm = require("vm");
const path = require("path");

describe("inline JavaScript pada halaman yang diubah", () => {
  for (const nama of ["sesi.html", "monitor.html"]) {
    test(nama + " memiliki inline script yang valid secara sintaks", () => {
      const html = fs.readFileSync(path.join(__dirname, "..", nama), "utf8");
      const scripts = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)]
        .map(m => m[1])
        .filter(s => s.trim());
      expect(scripts.length).toBeGreaterThan(0);
      scripts.forEach((source, i) => {
        expect(() => new vm.Script(source, { filename: nama + "#script-" + i })).not.toThrow();
      });
    });
  }
});
