"use client";
import React,{useEffect,useRef} from 'react';
// Procedural glass bands with animated color, grain, and pointer-driven displacement.
// Geometry, color, motion and sampling controls remain editable here.
const fragment=`precision highp float;
uniform vec2 resolution;uniform float time;uniform vec2 pointer;uniform float intro;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
vec2 p=(gl_FragCoord.xy/resolution-.5)*vec2(resolution.x/resolution.y,1.)*967.;p.y=-p.y;
float c=cos(.73),s=sin(.73);float u=c*p.x-s*p.y;float v=s*p.x+c*p.y;
float stripe=floor(u/93.+.5);float f=fract(u/93.+.5);float local=(f-.5)*93.;
float offset=pointer.x*30.+pointer.y*30.;float wave=sin(time*.35+stripe*.4)*28.;
float start=-310.+max(0.,-stripe-0.2)*112.;float end=330.+min(0.,stripe)*70.-max(0.,stripe-.2)*113.;
start+=max(0.,stripe)*95.+offset+stripe*pointer.x*15.+wave;end+=-offset+stripe*pointer.y*15.+wave;
float n=hash(gl_FragCoord.xy+floor(time*12.)*.007);float grain=(n-.5)*64.;
// A glass band displaces and softens the image behind it. The irregular ends
// are sampled independently, producing fine grain rather than a static texture.
float curve=pow(abs((f-.52)*2.),3.);float bend=curve*43.;
float top=smoothstep(start-40.,start+40.,v+grain-bend);
float bottom=1.-smoothstep(end-40.,end+40.,v+grain+bend);
float edge=smoothstep(0.,.014,f)*(1.-smoothstep(.986,1.,f));
float visible=top*bottom*edge;
float light=1.0+.08*sin(time*.3+stripe*.6)+.04*(f-.5);
vec3 bg=vec3(7.,9.,10.)/255.;vec3 red=vec3(.98,.07,.20)*light;
vec3 color=mix(bg,red,visible*intro);
// Subtle chromatic edges remain visible outside the central red shape.
float rim=exp(-pow((f-.02)*110.,2.))*.07;
float envelope=exp(-pow(v/650.,4.))*exp(-pow(u/560.,4.));
color+=vec3(.23,.13,.3)*rim*envelope;
color+=vec3(.006,.025,.047)*pow(1.-f,4.)*envelope*(1.-visible);
float falloff=1.-smoothstep(410.,620.,length(p*vec2(.85,1.)));
color=mix(bg,color,falloff);color*=.985+n*.03;
gl_FragColor=vec4(color,1.);
}`;
// GLSL ES 1 has no transpose builtin.
const shader=fragment;
export default function Background(){const ref=useRef();useEffect(()=>{const canvas=ref.current,gl=canvas.getContext('webgl',{alpha:false});if(!gl)return;const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s;};const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,'attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}'));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,shader));gl.linkProgram(p);gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(p,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);const u=Object.fromEntries(['resolution','time','pointer','intro'].map(k=>[k,gl.getUniformLocation(p,k)]));let frame,start=performance.now(),x=0,y=0,tx=0,ty=0;const move=e=>{tx=e.clientX/innerWidth*2-1;ty=1-e.clientY/innerHeight*2;};window.addEventListener('mousemove',move);const render=now=>{const w=canvas.clientWidth,h=canvas.clientHeight,dpr=2;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height);}x+=(tx-x)*.045;y+=(ty-y)*.045;gl.uniform2f(u.resolution,canvas.width,canvas.height);gl.uniform1f(u.time,(now-start)/1000);gl.uniform2f(u.pointer,x,y);gl.uniform1f(u.intro,1-Math.exp(-(now-start)/500));gl.drawArrays(gl.TRIANGLES,0,6);frame=requestAnimationFrame(render);};frame=requestAnimationFrame(render);return()=>{cancelAnimationFrame(frame);window.removeEventListener('mousemove',move);gl.deleteProgram(p);};},[]);return <div className="background"><canvas ref={ref}/><div className="fade"/></div>;}
