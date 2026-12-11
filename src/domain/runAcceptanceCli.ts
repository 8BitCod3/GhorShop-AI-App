import { runAllAcceptanceTests } from './acceptanceTests';

async function main() {
  const results = await runAllAcceptanceTests();
  let failures = 0;
  for (const r of results) {
    console.log(`[${r.passed ? 'PASS' : 'FAIL'}] ${r.id}. ${r.name} — ${r.detail}`);
    if (!r.passed) failures += 1;
  }
  console.log(`\nSummary: ${results.length - failures}/${results.length} passed.`);
  if (failures > 0) process.exit(1);
}

main();
