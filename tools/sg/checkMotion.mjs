import {run} from './harness.mjs'
import assert from 'node:assert/strict'
await run('tools/sg/movingPixels.ts',async p=>{
 const [camera,rigid,blur,ghost,glass,trail,shimmer]=await p.evaluate(()=>window.motionReport)
 console.log('Moving edge mean absolute error',JSON.stringify({camera,rigid,blur,ghost,glass,trail,shimmer}))
 assert.ok(camera>.02&&rigid<.021&&rigid<camera*.28)
 assert.ok(shimmer<.53,'a stationary vehicle window still flickers')
 assert.ok(blur>.012&&ghost>.002)
 assert.ok(glass<blur*.13&&glass<.013&&trail<ghost*.16&&trail<.009)
},144,64,'velocity',{args:['--enable-gpu','--ignore-gpu-blocklist']})

await run('tools/sg/edgePixels.ts',async p=>{
 const [spatial,temporal]=await p.evaluate(()=>window.gradeReport)
 console.log('Line coverage RMS',JSON.stringify({spatial,temporal}))
 const [vertical,glass,trim,paint]=spatial
 // Check high contrast edges at 16 angles over a 1.8 pixel movement.
 // Unfiltered and blurred results can look similar when judged only by
 // temporal variance. Also bound coverage error and spill past the edge.
 assert.ok(glass.error<glass.raw*.55&&glass.bleed<.004,'oblique window frame washed out')
 assert.ok(trim.delta<trim.rawDelta*.58&&trim.error<trim.raw*.61,'moving trim lost definition')
 assert.ok(paint.error<paint.raw*.665&&paint.delta<paint.rawDelta*.65,'single pixel paint still flickers')
 assert.ok(vertical.error<vertical.raw*.84&&glass.delta<glass.rawDelta*.52)
 assert.ok(temporal.every(line=>line.error<.016),'double filtering softened the temporal resolve')
},768,144,'edge-coverage',{args:['--enable-gpu','--ignore-gpu-blocklist']})
