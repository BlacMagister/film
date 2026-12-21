import React from 'react'
import {Composition,registerRoot,useCurrentFrame} from 'remotion'
import {frame} from './art'
const Movie=()=>{const n=useCurrentFrame(),ref=React.useRef<HTMLCanvasElement>(null);React.useLayoutEffect(()=>{const c=ref.current!.getContext('2d')!;c.setTransform(2,0,0,2,0,0);frame(c,n)},[n]);return <canvas width={1920} height={1080} ref={ref}/>}
registerRoot(()=> <Composition id="Film" width={1920} height={1080} fps={30} durationInFrames={14220} component={Movie}/>)
