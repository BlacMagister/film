import {createCanvas} from '@napi-rs/canvas'
import * as art from './art'
import fs from 'node:fs'
const canvas=createCanvas(1920,1080),ctx=canvas.getContext('2d')
ctx.scale(2,2);art.sheet(ctx)
fs.writeFileSync('output/karakter.png',canvas.toBuffer('image/png'))
