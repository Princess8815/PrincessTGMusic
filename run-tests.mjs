// Run only real test files, not browser modules named *-test.js.
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));
const emulatorTest = "tests/rpg-save-rules.test.mjs";
const mode = process.argv[2] || "unit";
if (!["unit", "rules", "all"].includes(mode)) {
  console.error("Usage: node run-tests.mjs [unit|rules|all]");
  process.exit(2);
}
function discover(directory) {
  return readdirSync(path.join(root, directory), { withFileTypes: true })
    .flatMap(entry => {
      const filename = directory + "/" + entry.name;
      if (entry.isDirectory()) return discover(filename);
      return /\.test\.(?:mjs|cjs|js)$/.test(entry.name) ? [filename] : [];
    });
}
function run(files) {
  const result = spawnSync(process.execPath, ["--test", ...files], { cwd: root, stdio: "inherit" });
  if (result.error) console.error(result.error.message);
  return result.status ?? 1;
}
let status = 0;
if (mode !== "rules") {
  const files = [...discover("tests"), ...discover("workers/cd-store/tests")]
    .filter(filename => filename !== emulatorTest).sort();
  if (!files.length) throw Error("No unit tests found.");
  console.log("Running " + files.length + " unit test files.");
  status = run(files);
}
if (mode !== "unit") {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    console.error("Firestore emulator required. Run the documented rules-test command from the repository root.");
    status = 1;
  } else {
    const rulesStatus = run([emulatorTest]);
    if (rulesStatus !== 0) status = rulesStatus;
  }
} else {
  console.log("RPG Firestore rules tests are separate and require a local emulator. Run the rules-test command in documentation/TESTING.md.");
}
process.exitCode = status;
