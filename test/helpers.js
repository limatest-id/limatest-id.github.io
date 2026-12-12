// Util bersama untuk test Firestore Security Rules (jalan di emulator, lihat README bagian "Menjalankan test").
const { readFileSync } = require("fs");
const { initializeTestEnvironment } = require("@firebase/rules-unit-testing");

const PROJECT_ID = "limatest-rules-test";

// Inisialisasi Firebase Emulator pada Windows dapat melebihi timeout default Jest.
jest.setTimeout(20000);

function buatTestEnv() {
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(__dirname + "/../firestore.rules", "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  });
}

// Konteks tanpa aturan, dipakai untuk menyiapkan data awal sebelum tiap test.
async function seed(testEnv, fn) {
  await testEnv.withSecurityRulesDisabled(fn);
}

module.exports = { buatTestEnv, seed, PROJECT_ID };
