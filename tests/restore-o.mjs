import { readFileSync } from 'node:fs'
import { replayO } from '../examples/cnc-manufacturing/test-no.mjs'
console.log(JSON.stringify(replayO(JSON.parse(readFileSync(process.argv[2])))))
