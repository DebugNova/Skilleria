import {readFileSync} from 'node:fs'
import {report} from '../src/domain/pilot.ts'
try {
  const {results,paise,...cohort}=report(JSON.parse(readFileSync(0,'utf8')),process.argv.includes('--drill')?'drill':'pilot')
  console.log(cohort)
  console.table(results)
  console.log('INR paise',paise)
} catch {
  console.error('Invalid or conflicting cohort. No report produced.')
  process.exitCode=1
}
