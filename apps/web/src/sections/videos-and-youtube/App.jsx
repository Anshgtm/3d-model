"use client";
import {useEffect,useRef} from 'react';
import videos from './videos.json';

export default function App(){
 const track=useRef(null), state=useRef({x:-73, target:-73, down:false, hover:false, next:performance.now()+4000, velocity:0});
 const ordered=[videos[16],videos[17],...videos.slice(0,16)];
 useEffect(()=>{
  let frame,last=performance.now(); const s=state.current;
  const tick=(now)=>{const dt=Math.min((now-last)/16.667,3);last=now;
   if(!s.down){if(!s.hover && now>s.next){s.target-=270;s.next=now+4000;}const diff=s.target-s.x;s.x+=diff*(1-Math.pow(.78,dt));if(Math.abs(diff)<.005)s.x=s.target;}
   const cycle=ordered.length*270;
   if(s.x < -cycle){s.x+=cycle;s.target+=cycle;}if(s.x>0){s.x-=cycle;s.target-=cycle;}
   if(track.current)track.current.style.transform=`translate3d(${s.x}px,0,0)`;
   frame=requestAnimationFrame(tick);
  };frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[]);
 const start=e=>{if(e.button!==0)return;const s=state.current;s.down=true;s.start=e.clientX;s.last=e.clientX;s.origin=s.x;s.moved=false;s.velocity=0;};
 const move=e=>{const s=state.current;if(!s.down)return;const dx=e.clientX-s.start;if(Math.abs(dx)>4&&!s.moved){s.moved=true;e.currentTarget.setPointerCapture(e.pointerId);}s.velocity=e.clientX-s.last;s.last=e.clientX;s.x=s.origin+dx;s.target=s.x;};
 const end=()=>{const s=state.current;if(!s.down)return;s.down=false;s.target=s.x+s.velocity*10;s.next=performance.now()+4000;};
 return <main className="videos-section" aria-label="Videos and YouTube">
  <img className="background" src="https://assets.21st.dev/42nd/studio/5b98c8c6c10f6bca6113fc8a38701857250718d65475f1951d3fad998847e2cf/assets/background.webp" alt=""/>
  <div className="carousel-area"><div className="ticker" onPointerEnter={()=>{state.current.hover=true}} onPointerLeave={()=>{state.current.hover=false;state.current.next=performance.now()+4000}}>
   <div className="carousel" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onDragStart={e=>e.preventDefault()} onClickCapture={e=>{if(state.current.moved){e.preventDefault();state.current.moved=false}}}>
    <div className="track" ref={track}>{[...ordered,...ordered].map((v,i)=><article className="video-card" key={i}>
     <a className="thumbnail" href={v.url} target="_blank" rel="noreferrer" aria-label={v.title}><img draggable="false" src={v.image} alt={v.title}/></a><p>{v.title}</p>
    </article>)}</div>
   </div>
  </div></div>
  <footer><p>Check out our YouTube channel to learn about features you didn’t even know existed.</p><a className="channel" href="https://www.youtube.com/@raycastapp" aria-label="Raycast on YouTube"><img src="https://assets.21st.dev/42nd/studio/5b98c8c6c10f6bca6113fc8a38701857250718d65475f1951d3fad998847e2cf/assets/youtube.svg" alt="YouTube"/><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m9.75 4.75 3.5 3.25-3.5 3.25M13.25 8H2.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></a></footer>
 </main>
}
