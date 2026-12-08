// Lint untuk menangkap bug nyata (variabel tak dikenal, variabel tak terpakai, dll),
// bukan untuk memaksa gaya penulisan ulang file yang sudah ada.
const globals = require("globals");

module.exports = [
  {
    ignores: ["node_modules/**", "android/**", "unduh/**", "coverage/**"],
  },
  {
    files: ["eslint.config.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
  },
  {
    files: ["*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        ...globals.browser,
        firebase: "readonly",
        KaTeX: "readonly",
        renderMathInElement: "readonly",
        LT: "writable",
        qrcode: "readonly",
        JsBarcode: "readonly",
        JSZip: "readonly",
      },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
      "no-redeclare": "error",
      "no-dupe-keys": "error",
      "no-dupe-args": "error",
      "no-const-assign": "error",
      "no-unreachable": "error",
    },
  },
  {
    files: ["sw.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: { ...globals.serviceworker },
    },
  },
  {
    files: ["test/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: { ...globals.node, ...globals.jest },
    },
  },
];
