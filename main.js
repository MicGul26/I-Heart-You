/* EverBloom — dependency-free GPU-generated particle sculpture.
   All geometry is procedural; no images, models, or prerecorded video. */
(() => {
  'use strict';
  const canvas = document.querySelector('#canvas');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, powerPreference:'high-performance'});
  const fallback = document.querySelector('#fallback');
  const soundtrack = document.querySelector('#soundtrack');
  const accentEnvelope = window.EVERBLOOM_AUDIO_CUES || [];
  const DURATION = 41.14;
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const density = mobile ? .67 : 1; // Fixed per session: never drops while zooming.
  const TAU = 2*Math.PI;
  const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
  const mix = (a,b,t)=>a+(b-a)*t;
  const smooth = (a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  let seed = 72415;
  const rand = ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  const signed = ()=>rand()*2-1;
  const add = (a,b)=>a.map((x,i)=>x+b[i]);
  const mul = (a,s)=>a.map(x=>x*s);
  const sub = (a,b)=>a.map((x,i)=>x-b[i]);
  const norm = a=>mul(a,1/(Math.hypot(...a)||1));
  const cross = (a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const blend = (a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
  const pick = (...colors)=>colors[Math.floor(rand()*colors.length)];
  const pink=[1,.17,.37], rose=[1,.34,.59], blush=[1,.66,.81], ivory=[1,.88,.82], crimson=[.69,.035,.16], gold=[1,.57,.19], violet=[.72,.20,.62], leaf=[.3,.69,.51];

  if(!gl){fallback.hidden=false;return}
  const vertex = `
    precision highp float;
    attribute vec3 aTarget,aStart,aColor;
    attribute vec4 aData; // birth, duration, size, category
    attribute float aSeed;
    attribute vec2 aPath;
    uniform float uTime,uLife,uYaw,uPitch,uDistance,uAspect,uScale,uPixel,uCenter,uReduced,uPointBoost,uMusicPulse,uMobile,uSceneTime,uMessageLayout,uIntroY,uViewportH,uIntroBlast;
    varying vec3 vColor;
    varying float vAlpha,vKind,vShine;
    vec3 contour(float a,float r){return vec3(2.112*pow(abs(sin(a)),3.0)*sign(sin(a))*r,.132*(13.0*cos(a)-5.0*cos(2.0*a)-2.0*cos(3.0*a)-cos(4.0*a))*r+.32,0.0);}
    float ease(float x){x=clamp(x,0.0,1.0);return x*x*(3.0-2.0*x);}
    mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
    void main(){
      float kind=aData.w; float r=aSeed;
      // The opening invitation is made of the same individually rendered
      // grains as the dedication. After activation it bursts and dissolves.
      if(kind>14.5){
        if(uIntroBlast>=.999){gl_Position=vec4(2.0,2.0,0.0,1.0);gl_PointSize=1.0;vColor=aColor;vAlpha=0.0;vKind=kind;vShine=0.0;return;}
        float burst=ease(uIntroBlast);
        vec2 q=aTarget.xy+aStart.xy*burst;
        q.y+=.065*sin(uLife*.7+r*6.2831853)*burst;
        float em=2.0*mix(20.0,19.0,uMobile)/uViewportH;
        vec2 screen=vec2(q.x*em/uAspect,uIntroY-104.0/uViewportH+q.y*em);
        gl_Position=vec4(screen,0.0,1.0);
        gl_PointSize=clamp(aData.z*uPixel,.75*uPixel,2.1*uPixel);
        vColor=aColor;vKind=kind;vShine=1.0;
        vAlpha=(.78+.22*sin(r*91.0+uLife*.9))*(1.0-ease(uIntroBlast));
        return;
      }
      // The dedication is a separate, camera-facing sculpture of real
      // three-dimensional particles. It stays readable as the larger heart orbits.
      if(kind>9.5){
        float msgAge=(uReduced>.5?80.0:uSceneTime)-aData.x;
        if(msgAge<-.06){gl_Position=vec4(2.0,2.0,0.0,1.0);gl_PointSize=1.0;vColor=aColor;vAlpha=0.0;vKind=kind;vShine=0.0;return;}
        float progress=ease(msgAge/aData.y);
        float remaining=1.0-progress;
        vec3 q=mix(aStart,aTarget,progress);
        float alpha=ease((msgAge+.06)/.23)*mix(.36,.98,progress);
        if(kind<10.5||(kind>11.5&&kind<12.5)){
          // Loose grains spiral around the pen stroke, then settle without
          // becoming a solid neon line. The small heart's rim uses the same.
          float phase=remaining*21.0+aSeed*6.2831853+aTarget.x*12.0;
          float radius=(.075+.075*r)*pow(remaining,.85);
          q.xy+=aPath*radius*cos(phase);
          q.z+=radius*sin(phase);
          q.xy+=vec2(sin(uLife*.9+r*87.0),cos(uLife*.73+r*54.0))*.004*progress*(1.0-uReduced);
          if(kind>11.5)alpha*=1.12;
        }else if(kind<11.5){
          // Velvet rose petals uncurl from individual buds.
          q.xy=aStart.xy+rot(remaining*.82)*(q.xy-aStart.xy);
          alpha*=.78;
        }else if(kind<13.5){
          // Two tiny comets leave the upper cleft, winding along both sides
          // of the same parametric heart curve as the main sculpture.
          if(msgAge>aData.y+.62){gl_Position=vec4(2.0,2.0,0.0,1.0);gl_PointSize=1.0;vColor=aColor;vAlpha=0.0;vKind=kind;vShine=0.0;return;}
          float head=clamp(msgAge/aData.y,0.0,1.0)*3.14159265;
          float side=aTarget.z,lag=aStart.x,t=side*max(.001,head-lag);
          float trail=clamp(1.0-lag/.95,0.0,1.0);
          vec3 mid=contour(t,1.0)*aPath.x+vec3(aTarget.xy,0.0);
          vec3 tan=normalize(contour(t+.018*side,1.0)-contour(t-.018*side,1.0)+vec3(.001,.001,0.0));
          vec3 normal=vec3(-tan.y,tan.x,0.0);
          float phase=side*(abs(t)*24.0-uLife*4.0)+aStart.y;
          float radius=(.025+.055*trail)*aStart.z;
          q=mid+radius*(cos(phase)*normal+sin(phase)*vec3(0.0,0.0,1.0));
          alpha=.73*pow(trail,.66)*ease((head-lag)/.10)*(1.0-ease((msgAge-aData.y)/.62))*ease(msgAge/.25);
        }else{
          // Hollow heart then nested spinning cross sections, like the
          // full-sized heart, at a smaller scale.
          float angle=aPath.x-remaining*(6.2831853+r*1.4);
          vec3 cur=contour(angle,aPath.y*progress)*.196+vec3(aStart.xy,0.0);
          cur.z=aTarget.z*progress+.095*sin(angle*1.5+r*5.0)*remaining;
          q=mix(cur,aTarget,progress*progress);
          alpha*=.80;
        }
        float cap=min(.166,1.72*uAspect/7.60);
        float baseline=mix(-.56,-.675,ease((uAspect-.50)/.80));
        float perspective=1.0+.045*q.z;
        vec2 screen=vec2(q.x*cap/uAspect*perspective,baseline+q.y*cap*perspective);
        gl_Position=vec4(screen,0.0,1.0);
        float shimmer=.77+.23*sin(r*91.0+uLife*(.60+1.2*r)*(1.0-uReduced));
        float pointPx=aData.z*mix(.91,1.0,uMobile);
        gl_PointSize=clamp(pointPx*uPixel,.75*uPixel,3.0*uPixel);
        vAlpha=alpha*shimmer*(1.0+uMusicPulse*.10);
        vColor=aColor;vKind=kind;vShine=1.0;
        return;
      }
      float age=uTime-aData.x;
      // Skip invisible particles early; the fixed buffer and draw count are still preserved.
      bool dormant=((kind<2.5||(kind>6.5&&kind<7.5))&&age<-.08)
        ||(kind>4.5&&kind<5.5&&uSceneTime<aData.x)
        ||(kind>5.5&&kind<6.5&&uTime>6.35)
        ||(kind>7.5&&kind<8.5&&(uTime<6.65||uTime>19.7))
        ||(kind>8.5&&uTime>.92);
      if(dormant){gl_Position=vec4(2.0,2.0,0.0,1.0);gl_PointSize=1.0;vColor=aColor;vAlpha=0.0;vKind=kind;vShine=0.0;return;}
      float p=ease(age/aData.y);
      vec3 q=mix(aStart,aTarget,p);
      float alpha=1.0;
      float wave=uLife*(1.0-uReduced);
      float heartBeat=pow(max(0.0,sin(wave*2.15)),10.0)*0.017+pow(max(0.0,sin(wave*2.15-.72)),14.0)*0.008+uMusicPulse*.019;
      if(kind<.5){
        // Twin sweeps leave a crisp hollow outline, flowing outward from the cleft.
        float before=1.0-p;
        // The opening flourish stays wide for 1.5s, then curls tightly onto the rim.
        float cinch=ease((uTime-1.50)/.65);
        float side=aPath.x<=3.14159265?1.0:-1.0;
        float extent=side>0.0?aPath.x:6.2831853-aPath.x;
        // The deposited particles corkscrew into the line over several turns.
        // They arrive in three narrow filaments instead of a featureless cloud.
        float angle=side*max(.001,extent-before*mix(.16+r*.34,.045+r*.105,cinch));
        vec3 line=contour(angle,aPath.y);
        vec3 tangent=normalize(contour(angle+.015*side,aPath.y)-contour(angle-.015*side,aPath.y)+vec3(.001,.0001,0.0));
        vec3 n=vec3(-tangent.y,tangent.x,0.0);
        float strand=floor(r*3.0)*2.0943951;
        float twist=side*(extent*19.0+before*21.0)+strand+(fract(r*3.0)-.5)*.46;
        float radius=mix(.235+.16*r,.042+.041*r,cinch)*pow(before,.76);
        q=line+radius*(n*cos(twist)+vec3(0.0,0.0,sin(twist)));
        q=mix(q,aTarget,p*p);
        q+=vec3(sin(wave*.6+r*75.0),cos(wave*.49+r*52.0),sin(wave*.7+r*9.0))*.010*p;
        q*=1.0+heartBeat*ease((uTime-15.0)/3.0);
        alpha=ease((age+.06)/.25)*mix(.28,1.0,p);
      }else if(kind<2.5){
        // Stems unfurl and each petal expands from its own bud.
        q.x+=sin(wave*.55+aTarget.y*1.35+aTarget.z*.6)*.025*p;
        q.z+=cos(wave*.37+aTarget.x)*.027*p;
        alpha=ease((age+.03)/max(.42,aData.y*.5));
        if(kind>1.5){
          alpha*=.90;
          float opening=1.0-p;
          // Petals unfurl smoothly from the closed bud, rather than flying into it.
          q.xy+=vec2(cos(wave*.8+r*19.0),sin(wave*.8+r*19.0))*.026*opening;
        }
      }else if(kind<3.5){
        // Distant field: continuous gentle parallax in world space.
        q=aTarget; q.xy=rot(wave*.009)*q.xy;
        q.y+=sin(wave*.19+r*19.0)*.16;
        alpha=.58+sin(wave*.85+r*63.0)*.25;
      }else if(kind<4.5){
        // Orbiting dust flows around the sculpture.
        q=aTarget; q.xz=rot(wave*(.07+.065*r))*q.xz;
        q.y+=sin(wave*.45+r*28.0)*.22;
        alpha=(.35+.38*pow(max(0.0,sin(wave*.85+r*77.0)),3.0))*ease((uTime-1.0)/4.0);
      }else if(kind<5.5){
        // Each release is a cohesive curved petal, not a loose single spark.
        // Points in the same petal share an anchor, spin, release time and drift.
        float elapsed=uSceneTime-aData.x;
        float cycle=aData.y+8.0+mod(aPath.x*3.7,5.0);
        float released=mod(max(elapsed,0.0),cycle);
        float fall=clamp(released/aData.y,0.0,1.0);
        float phase=aPath.x;
        vec3 local=aTarget;
        local.xy=rot(phase+fall*(2.8+aPath.y))*local.xy;
        local.xz=rot(phase*.82+fall*4.3)*local.xz;
        local.yz=rot(phase*.51+fall*3.2)*local.yz;
        float sway=sin(fall*4.6+phase)-sin(phase);
        q=aStart+local+vec3(cos(phase)*fall*.64+sway*.31,-fall*(.75+aPath.y*.42),sin(phase)*fall*.85+.17*sin(fall*6.0));
        alpha=ease(elapsed/.19)*ease(released/.28)*(1.0-ease((released-aData.y*.73)/(aData.y*.27)));
      }else if(kind<6.5){
        // Two mirrored, three-dimensional corkscrews ride the heart's contour.
        // Their clearly separated ribbon turns wrap around each moving centerline,
        // with isolated sparks peeling away and curving back toward the sculpture.
        float cinch=ease((uTime-1.50)/.65);
        float head=clamp((uTime-.20)/5.05,0.0,1.0)*3.14159265;
        float side=aTarget.x;
        float lag=aTarget.y;
        float t=side*max(.006,head-lag);
        float tr=clamp(1.0-lag/1.17,0.0,1.0);
        vec3 mid=contour(t,aStart.x);
        vec3 tang=normalize(contour(t+.02*side,aStart.x)-contour(t-.02*side,aStart.x)+vec3(.001,.001,0.0));
        vec3 perpendicular=vec3(-tang.y,tang.x,0.0);
        float phi=side*(abs(t)*mix(20.0,29.0,cinch)-wave*5.0)+aStart.y;
        float fan=ease((head-lag)/.12);
        float belly=sin(3.14159265*clamp(lag/1.17,0.0,1.0));
        float tail=ease(tr/.20);
        float radius=mix((.22+.21*belly)*(.85+.42*aStart.z),
          (.041+.049*belly)*(.90+.18*aStart.z),cinch)*tail;
        if(aPath.x>.5){
          // The thin peripheral stream periodically breaks up into twinkling,
          // outward-flying sparks. Their trajectories still hug the heart.
          float flutter=sin(wave*(2.2+2.0*r)+r*42.0);
          phi+=r*6.2831853+flutter*.65;
          radius=mix((.20+.28*belly)*(.63+.64*aStart.z),
            (.052+.063*belly)*(.68+.26*aStart.z),cinch)*tail;
          mid+=tang*mix(.10+.12*r,.02+.04*r,cinch)*sin(phi*.63+r*7.0)*belly;
          radius*=1.0+.12*sin(phi*4.0);
        }
        q=mid+radius*(cos(phi)*perpendicular+sin(phi)*vec3(0.0,0.0,1.0))*fan;
        float strength=aPath.x>.5?.57:1.13;
        alpha=strength*pow(tr,.58)*fan*(1.0-ease((uTime-5.10)/1.25))*ease(uTime/.42);
      }else if(kind<7.5){
        // Inside-out volumetric fill: particles corkscrew around a depth axis
        // as the heart's concentric cross-sections expand.
        float spin=1.0-p;
        float rr=aPath.y*ease(age/aData.y);
        float angle=aPath.x-spin*(3.14159265*2.0+1.3*r);
        vec3 spiral=contour(angle,rr);
        spiral.z=(aTarget.z*p+sin(angle*1.4+r*9.0)*(.25+.7*aPath.y)*spin)*ease(age/.75);
        q=mix(spiral,aTarget,p*p);
        q+=vec3(sin(wave*.45+r*72.0),cos(wave*.5+r*37.0),sin(wave*.62+r*51.0))*.013*p;
        q*=1.0+heartBeat*ease((uTime-15.0)/3.0);
        alpha=ease(age/.75)*mix(.56,1.0,p);
      }else if(kind<8.5){
        // Three fine, three-dimensional luminous spiral ribbons grow from
        // the center into the heart's outer wall before merging into the volume.
        float head=ease((uTime-6.7)/11.1);
        float radial=max(0.0,head-aTarget.y);
        float arc=aTarget.x*2.0943951+radial*9.7-wave*.68;
        float tail=clamp(1.0-aTarget.y/.46,0.0,1.0);
        vec3 line=contour(arc,radial);
        float bulge=sqrt(max(0.0,1.0-radial*radial));
        line.z=sin(arc*.78+aTarget.x*1.67)*bulge*1.03;
        vec3 tangent=normalize(contour(arc+.016,max(.01,radial))-contour(arc-.016,max(.01,radial))+vec3(.01,.01,0.0));
        vec3 n=vec3(-tangent.y,tangent.x,0.0);
        float twist=aStart.y+arc*4.0+wave*1.3;
        q=line+(sin(twist)*n+vec3(0.0,0.0,cos(twist)))*(.018+.070*tail)*aStart.z;
        alpha=ease((head-aTarget.y)/.045)*pow(tail,.7)*(1.0-ease((uTime-17.3)/2.3))*ease((uTime-6.7)/.7);
      }else{
        // A small living spark is visible while a browser waits for a tap to enable audio.
        q=aTarget;
        q.xy=contour(0.0,1.0).xy+rot(wave*.62+r*.5)*(q.xy-contour(0.0,1.0).xy);
        alpha=(.55+.42*sin(wave*2.7+r*3.14159))*(1.0-ease(uTime/.9));
      }
      // A real perspective camera, with scene rotation for mouse orbit.
      q.xz=rot(uYaw)*q.xz;
      q.yz=rot(uPitch)*q.yz;
      q.y-=uCenter;
      float depth=uDistance-q.z;
      float sizeScale=uScale/max(1.1,depth);
      vec2 screen=vec2(q.x*sizeScale/uAspect,q.y*sizeScale);
      // Slowly reserve a little space underneath for the personal inscription.
      if(kind<2.5||kind>4.5)screen.y+=uMessageLayout*mix(.105,.195,ease((uAspect-.50)/.80));
      // Both mouse and touch gestures orbit the entire sculpture. No point displacement.
      if(kind>0.5&&kind<2.5){
        // The viewing-side roses get the light; the opposite side remains softly visible.
        float face=clamp(.62+.38*aPath.x*cos(uYaw)*cos(uPitch),.24,1.0);
        alpha*=face;
      }
      gl_Position=vec4(screen,0.0,1.0);
      if(depth<.4)alpha=0.0;
      float shimmer=.72+.28*sin(r*87.0+wave*(.8+2.0*r));
      float focus=clamp(1.0-abs(depth-uDistance)*.12,.48,1.0);
      float ps=aData.z*(9.4/max(depth,1.8))*uPixel*uPointBoost;
      if(kind>2.5&&kind<3.5)ps*=1.12;
      // Screen-space floor prevents tiny points from vanishing at wide zoom.
      float isPetal=(kind>1.5&&kind<2.5||kind>4.5&&kind<5.5)?1.0:0.0;
      float floorPx=mix(1.57,1.92,uMobile);
      floorPx=mix(floorPx,mix(1.28,1.60,uMobile),isPetal);
      float detailFloor=max(floorPx,aData.z*mix(.88,1.02,uMobile));
      gl_PointSize=clamp(max(ps,detailFloor*uPixel),floorPx*uPixel,14.0*uPixel);
      float accent=(kind<2.5||kind>5.5)?1.0+uMusicPulse*.18:1.0+uMusicPulse*.09;
      vAlpha=alpha*mix(.68,1.0,focus)*shimmer*accent;
      vColor=aColor;vKind=kind;vShine=focus;
    }
  `;
  const fragment = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha,vKind,vShine;
    void main(){
      vec2 p=gl_PointCoord*2.0-1.0;
      float r=dot(p,p);
      if(r>1.0)discard;
      if(vKind>9.5){
        // Small sharp points and a restrained halo, not an overexposed
        // white stroke. Preserve the individual pink/crimson/gold grains.
        float grain=exp(-r*5.4)*1.02+exp(-r*2.7)*.27;
        gl_FragColor=vec4(vColor,grain*(1.0-smoothstep(.65,1.0,r))*vAlpha);
        return;
      }
      float glow=exp(-r*3.6)*.65;
      float core=exp(-r*13.0)*.85;
      float edge=1.0-smoothstep(.55,1.0,r);
      float alpha=(glow+core)*edge*vAlpha;
      if(vKind>2.5&&vKind<3.5)alpha*=.65;
      float petal=(vKind>1.5&&vKind<2.5||vKind>4.5&&vKind<5.5||vKind>10.5)?1.0:0.0;
      vec3 color=mix(vColor,vec3(1.0,.9,.95),core*mix(.26,.073,petal));
      gl_FragColor=vec4(color,alpha);
    }
  `;
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  let program;
  try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program)}
  catch(err){fallback.hidden=false;console.error(err);return}
  const targets=[],starts=[],colors=[],data=[],seeds=[],paths=[];
  function point(pos,origin,col,birth,duration,size,type,path=[0,1]){
    targets.push(...pos);starts.push(...origin);colors.push(...col);data.push(birth,duration,size,type);seeds.push(rand());paths.push(...path);
  }
  function heart(t,scale=1){
    return [16*Math.sin(t)**3*.132*scale,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*.132*scale+.32,0];
  }
  // Weighted curve sampling avoids crowding near the heart cleft and point.
  function buildSampler(mode){
    const cdf=[0];let total=0;
    for(let i=0;i<1024;i++){
      const t=(i+.5)/1024*TAU, a=heart(t-.001),b=heart(t+.001),q=heart(t);
      const dx=(b[0]-a[0])/.002,dy=(b[1]-a[1])/.002;
      total+=mode==='rim'?Math.hypot(dx,dy):Math.abs(q[0]*dy-(q[1]-.32)*dx);
      cdf.push(total);
    }
    return ()=>{const v=rand()*total;let lo=0,hi=1024;while(hi-lo>1){const m=(hi+lo)>>1;if(cdf[m]<v)lo=m;else hi=m}return (lo+rand())/1024*TAU};
  }
  const sampleRim=buildSampler('rim'),sampleArea=buildSampler('area');
  // Star field and foreground bokeh: procedurally distributed at true depth.
  for(let i=0;i<Math.floor(2200*density);i++){
    const p=[signed()*13,signed()*9,-7+rand()*10];
    point(p,p,blend([.42,.27,.45],pick(rose,ivory,violet),rand()*.55),0,1,.9+rand()**5*7.4,3);
  }
  // A delicate seed glows at the drawing point until the soundtrack can start.
  for(let i=0;i<Math.floor(680*density);i++){
    const a=rand()*TAU,rad=rand()**1.8*.115,seedPoint=heart(0);
    const q=add(seedPoint,[Math.cos(a)*rad,Math.sin(a)*rad,signed()*.09]);
    point(q,q,pick(blush,ivory,gold),0,1,.9+rand()**2*2.8,9);
  }
  // Stage 1: a sharply defined hollow outline, with fine parallel strands.
  for(let i=0;i<Math.floor(12500*density);i++){
    const t=sampleRim();
    const rad=.985+signed()*.014;
    const q=heart(t,rad);
    q[0]+=signed()*.013;q[1]+=signed()*.013;q[2]=signed()*.075;
    let col=blend(rose,blush,.35+rand()*.5);
    if(rand()<.085)col=pick(ivory,gold,blush);
    const birth=.18+Math.min(t,TAU-t)/Math.PI*4.9+rand()*.21;
    point(q,heart(t,rad),col,birth,.95+rand()*.65,1.25+rand()**2*1.35,0,[t,rad]);
  }
  for(let i=0;i<Math.floor(12200*density);i++){
    const side=i%2===0?1:-1,lag=rand()**1.05*1.17,strand=Math.floor(rand()*3);
    const halo=i%4===0;
    const spread=halo?.83+rand()*1.25:.14+rand()*.65;
    point([side,lag,0],[.987+signed()*(halo?.030:.012),strand*TAU/3+signed()*(halo?.55:.13),spread],
      halo?blend(rose,blush,rand()*.55):pick(blush,ivory,rose,gold),0,1,halo?.72+rand()*.82:1.03+rand()**2*1.22,6,[halo?1:0,0]);
  }
  // Stage 2: a fully volumetric heart grows in nested, rotating cross-sections.
  const N=Math.floor(36800*density);
  for(let i=0;i<N;i++){
    const t=sampleArea(),rad=Math.sqrt(rand())*.971;
    const q=heart(t,rad);
    const bulge=Math.sqrt(Math.max(0,1-rad*rad))*1.12;
    // Surface layers plus a sparse central volume create real depth from every angle.
    const z=(rand()<.51?-1:1)*bulge*(rand()<.72?.68+rand()*.32:rand()*.68);
    q[0]+=signed()*.019;q[1]+=signed()*.019;q[2]=z+signed()*.024;
    const front=(z+1.12)/2.24;
    let col=blend(crimson,rose,.31+front*.25+rand()*.27);
    if(rand()<.045)col=pick(blush,ivory,gold);
    // No fill particles before the hollow hold. Radial order reads as expansion.
    const birth=6.85+rad*8.5+rand()*.95;
    point(q,[0,.32,0],col,birth,2.4+rand()*1.8,1.26+rand()**2*1.35,7,[t,rad]);
  }
  // Thin nested filaments settle into the thicker heart, adding depth and texture.
  for(let i=0;i<Math.floor(5600*density);i++){
    const t=sampleRim(),strand=Math.floor(rand()*10),rad=.18+strand*.078;
    const q=heart(t,rad);q[2]=Math.sin(t*2.8+strand*.85)*Math.sqrt(1-rad*rad)*.94;
    q[0]+=signed()*.010;q[1]+=signed()*.010;
    point(q,[0,.32,0],blend(rose,blush,.20+rand()*.5),6.7+rad*8.6+rand()*.6,2.8+rand()*.8,1.25+rand()*.8,7,[t,rad]);
  }
  for(let i=0;i<Math.floor(5400*density);i++){
    const spiral=i%3,lag=rand()**1.15*.46, strand=Math.floor(rand()*5);
    point([spiral,lag,0],[0,strand*TAU/5+signed()*.18,.25+rand()*.75],pick(rose,blush,ivory,gold),0,1,1.15+rand()**2*1.7,8);
  }
  // Velvet roses: broad, cupped, overlapping petals with thick sculptural edges.
  // Front and rear blossoms are independently attached to the heart's real surface.
  const wine=[.47,.018,.095], ruby=[.78,.045,.17], velvet=[.64,.045,.20], redRose=[.90,.09,.22], raspberry=[.78,.11,.30], petalEdge=[1,.42,.52];
  const blooms=[
    {t:.77,rad:.98,size:.56,z:.23,delay:0,color:velvet},
    {t:5.49,rad:.98,size:.58,z:.21,delay:1.0,color:ruby},
    {t:1.34,rad:.99,size:.66,z:.15,delay:2.1,color:redRose},
    {t:4.95,rad:.99,size:.63,z:.18,delay:3.0,color:raspberry},
    {t:1.95,rad:.98,size:.54,z:.20,delay:4.0,color:velvet},
    {t:4.33,rad:.98,size:.56,z:.24,delay:5.0,color:ruby},
    {t:2.47,rad:.97,size:.43,z:.18,delay:6.1,color:raspberry},
    {t:3.80,rad:.97,size:.43,z:.20,delay:7.0,color:velvet},
    {t:3.11,rad:.99,size:.43,z:.14,delay:8.2,color:ruby},
    // An irregular garden across the front rather than mirrored pairs.
    {t:5.28,rad:.64,size:.46,z:.82,delay:9.9,color:velvet},
    {t:.94,rad:.43,size:.32,z:.94,delay:10.6,color:redRose},
    {t:4.62,rad:.30,size:.27,z:.99,delay:11.5,color:ruby},
    {t:1.98,rad:.66,size:.40,z:.79,delay:12.3,color:raspberry},
    {t:3.55,rad:.52,size:.29,z:.90,delay:13.1,color:velvet},
    // Rear-facing crown, perimeter and interior; offset so the two sides read as distinct.
    {t:.60,rad:.97,size:.42,z:-.27,delay:1.6,color:ruby},
    {t:5.69,rad:.96,size:.43,z:-.27,delay:2.7,color:velvet},
    {t:1.54,rad:.99,size:.52,z:-.30,delay:4.2,color:redRose},
    {t:4.78,rad:.98,size:.53,z:-.29,delay:5.2,color:raspberry},
    {t:2.25,rad:.99,size:.38,z:-.25,delay:6.7,color:velvet},
    {t:4.03,rad:.98,size:.40,z:-.25,delay:7.7,color:ruby},
    // A distinct unbalanced constellation on the reverse.
    {t:1.17,rad:.64,size:.45,z:-.79,delay:9.9,color:raspberry},
    {t:5.49,rad:.42,size:.30,z:-.94,delay:10.8,color:redRose},
    {t:1.85,rad:.29,size:.25,z:-.99,delay:11.5,color:ruby},
    {t:4.33,rad:.66,size:.39,z:-.80,delay:12.3,color:velvet},
    {t:2.84,rad:.51,size:.32,z:-.91,delay:13.4,color:ruby}
  ];
  for(let k=0;k<blooms.length;k++){
    const b=blooms[k],root=heart(b.t,b.rad);
    root[2]=b.z;
    const out=norm([root[0],root[1]-.25,0]);
    const tangent=[-out[1],out[0],0];
    const facing=b.z<0?-1:1;
    const outer=b.rad>.9;
    const length=outer?.21+.055*rand():.13+.05*rand();
    const axis=norm([out[0]*(outer?1:.20),out[1]*(outer?1:.20),facing*(outer?.58:1)]);
    const tip=add(root,mul(axis,length));
    const blossomTime=17.14+Math.floor(b.delay/2.8)*3.428+(b.delay%2.8)*.31;
    const stemTime=blossomTime-1.12;
    // Compact green stalks and leaves stay close to the heart.
    for(let j=0;j<Math.floor(190*density);j++){
      const u=rand(),q=add(add(root,mul(axis,length*u)),mul(tangent,.028*Math.sin(Math.PI*u)));
      q[0]+=signed()*.011;q[1]+=signed()*.011;q[2]+=signed()*.011;
      point(q,root,blend([.16,.32,.13],pick([.46,.70,.29],gold,leaf),.40+rand()*.27),stemTime+u*.9,.7,1.10+rand()*.7,1,[facing,0]);
    }
    for(let l=0;l<2;l++){
      const base=add(root,mul(axis,length*(.36+.28*l)));
      const dir=norm(add(mul(tangent,l===0?.85:-.85),mul(out,.6))),across=norm(cross(dir,[0,0,1]));
      const leafLen=b.size*(.67+rand()*.24);
      for(let j=0;j<Math.floor(128*density);j++){
        const u=rand(),v=signed(),w=Math.sin(Math.PI*u)*b.size*.19;
        const q=add(add(base,mul(dir,u*leafLen)),add(mul(across,v*w),[0,0,facing*.065*Math.sin(Math.PI*u)*(1-v*v)]));
        point(q,base,blend(Math.abs(v)<.12?[.65,.61,.26]:[.09,.26,.13],[.35,.62,.31],.30+rand()*.56),stemTime+.4,1.4,1.05+rand()*.76,1,[facing,0]);
      }
    }
    // Rose cups open away from the heart, on both sides with a genuine 3D depth.
    const normal=norm([out[0]*(outer?.57:.17),out[1]*(outer?.50:.17),facing]);
    const right=norm(cross([0,1,0],normal)),up=cross(normal,right);
    const flowerPos=(x,y,z)=>add(tip,add(add(mul(right,x),mul(up,y)),mul(normal,z)));
    const layers=[
      {num:3,base:.025,r:.23,bot:.18,cup:.59,w:1.36},
      {num:4,base:.075,r:.37,bot:.12,cup:.58,w:1.39},
      {num:5,base:.13,r:.53,bot:.055,cup:.50,w:1.39},
      {num:6,base:.20,r:.69,bot:.010,cup:.39,w:1.35},
      {num:7,base:.30,r:.86,bot:-.018,cup:.28,w:1.34},
      {num:8,base:.39,r:1.00,bot:-.03,cup:.16,w:1.28}
    ];
    for(let ring=0;ring<layers.length;ring++){
      const L=layers[ring];
      for(let petal=0;petal<L.num;petal++){
        const a=petal*TAU/L.num+ring*1.21+k*1.16;
        const n=Math.floor((ring<2?160:228)*density);
        // Petal interiors are velvet red; outer lips have a warmer pink rim.
        const shade=.78+.22*(.5+.5*Math.cos(petal*2.11+ring*.81));
        for(let j=0;j<n;j++){
          const r=rand(),u=r<.24?.84+rand()*.16:rand(),v=rand()<.17?(rand()<.5?-1:1)*(.82+rand()*.18):signed();
          const edge=Math.abs(v);
          const width=Math.sin(Math.PI*(u*.76+.10))**.62;
          // Wider, rounded spoon-shaped petals with curved, thickened lips.
          let radial=b.size*(L.base+(L.r-L.base)*u-.10*L.r*v*v*u*u);
          const lateral=b.size*L.r*Math.sin(Math.PI/L.num)*L.w*width*v;
          radial+=signed()*.007;
          const cup=b.size*(L.bot+L.cup*Math.sin(u*1.62)+.17*edge*edge*u-.145*u**6+.020*Math.sin(v*7.0+u*5.0)*u*u);
          const thickness=b.size*(.017+.014*(u>.82?1:0));
          const q=flowerPos(Math.cos(a)*radial-Math.sin(a)*lateral,Math.sin(a)*radial+Math.cos(a)*lateral,cup+signed()*thickness);
          let c=blend(wine,b.color,.40+.60*u);
          const lip=Math.min(.94,.66*u**10+.22*edge**8);
          c=blend(c,petalEdge,lip);
          c=mul(c,shade*(.65+.35*Math.sin(u*Math.PI*.80)));
          if((u>.92&&rand()<.20)||(edge>.92&&rand()<.07))c=blend(petalEdge,[1,.64,.69],rand()*.4);
          const size=1.02+rand()**2*1.30+(u>.91?.24:0);
          point(q,tip,c,blossomTime+ring*.43+rand()*.24,2.6+rand()*.6,size,2,[facing,0]);
        }
      }
    }
    // A tucked, dark spiral center instead of a bright exposed daisy-like stamen.
    for(let j=0;j<Math.floor(220*density);j++){
      const a=rand()*TAU,r=b.size*(.03+.112*Math.sqrt(rand()));
      const q=flowerPos(Math.cos(a)*r,Math.sin(a)*r,b.size*(.65+.06*Math.cos(a*2)+signed()*.025));
      point(q,tip,blend(b.color,petalEdge,.12+rand()*.48),blossomTime+.65,1.8,1.07+rand()*.87,2,[facing,0]);
    }
    // A few whole curved petals detach as each flower unfurls.
    for(let f=0;f<(outer?3:2);f++){
      const theta=k*1.7+f*2.06+rand()*.6,release=blossomTime+2.4+f*.58+rand()*.36;
      const anchor=flowerPos(Math.cos(theta)*b.size*.81,Math.sin(theta)*b.size*.81,b.size*.17);
      const phase=rand()*TAU,drift=.3+rand()*.85,duration=4.4+rand()*2.1;
      const sz=b.size*(.28+rand()*.11);
      for(let j=0;j<Math.floor(145*density);j++){
        const u=rand(),v=signed();
        const px=v*sz*.65*Math.sin(Math.PI*u)**.67;
        const py=sz*(u-.50)*1.35;
        const pz=sz*(.23*Math.sin(Math.PI*u)+.26*v*v*u)+signed()*.007;
        const tone=blend(b.color,petalEdge,.08+u**6*.45+Math.abs(v)**7*.23);
        point([px,py,pz],anchor,tone,release,duration,1.12+rand()*.72,5,[phase,drift]);
      }
    }
  }
  // Floating dust, halo wisps, and tiny escaping motes.
  for(let i=0;i<Math.floor(3500*density);i++){
    const a=rand()*TAU,r=2.0+rand()**.65*3.3;
    const p=[Math.cos(a)*r,(rand()-.5)*5.9,Math.sin(a)*r*.65];
    point(p,p,blend(violet,pick(pink,rose,ivory,gold),rand()*.65),0,1,1.1+rand()**4*6.5,4);
  }

  // Finale dedication: bespoke, lightly slanted hand-lettered vector strokes.
  // A point in every stroke gets its own flight phase and leaves a lasting trace.
  // No SVG, image, font, or visible UI text is composited on top of the scene.
  const glyph={
    I:{w:.84,s:[[[.395,.55],[.23,.48,.20,.70,.40,.83],[.55,.94,.70,.87,.82,.97],[.92,1.07,.85,1.14,.75,1.08],[.63,1.00,.60,.83,.54,.67],[.46,.44,.39,.15,.21,.055],[.025,-.045,-.055,.14,.035,.26],[.085,.36,.18,.41,.255,.385]]]},
    yLead:{w:.82,exit:[.82,.49],s:[[[.015,.13],[.15,.30,.27,.58,.43,.69],[.55,.78,.54,.65,.40,.45],[.24,.24,.07,.035,.205,.06],[.37,.10,.58,.40,.70,.71]],[[.70,.71],[.63,.44,.49,-.12,.24,-.39],[-.04,-.70,-.39,-.60,-.29,-.39],[-.18,-.16,.22,-.105,.58,-.15],[.84,-.19,.90,-.34,.72,-.40]],[[.60,.40],[.67,.44,.75,.45,.82,.49]]]},
    o:{w:.62,exit:[.62,.47],s:[[[0,.49],[.10,.59,.21,.72,.35,.69],[.17,.72,.03,.52,.055,.30],[.06,.09,.25,.06,.40,.20],[.53,.33,.56,.57,.41,.66],[.32,.70,.32,.49,.45,.42],[.51,.38,.57,.44,.62,.47]]]},
    u:{w:.70,s:[[[0,.47],[.10,.54,.17,.67,.22,.70],[.16,.52,.065,.20,.17,.10],[.31,-.015,.45,.34,.51,.65],[.47,.49,.34,.18,.48,.09],[.59,.005,.78,.21,.80,.51],[.81,.60,.77,.65,.75,.67]]]},
    A:{w:.87,exit:[.87,.23],s:[[[.00,.055],[.12,.18,.25,.70,.48,.98],[.58,1.08,.68,1.03,.64,.84],[.60,.59,.52,.22,.64,.085],[.72,-.02,.82,.105,.87,.23]],[[.09,.336],[.19,.44,.34,.49,.51,.405],[.62,.35,.72,.345,.77,.41]]]},
    l:{w:.40,exit:[.40,.22],s:[[[0,.23],[.10,.34,.17,.60,.24,.855],[.31,1.11,.48,1.08,.395,.82],[.33,.59,.17,.42,.105,.225],[.043,.056,.15,-.025,.29,.095],[.34,.13,.38,.19,.40,.22]]]},
    l2:{w:.37,exit:[.37,.26],s:[[[0,.22],[.11,.35,.15,.66,.21,.815],[.28,1.015,.42,1.035,.36,.80],[.3,.59,.16,.43,.10,.22],[.05,.06,.19,-.015,.29,.135],[.32,.17,.34,.22,.37,.26]]]},
    yTail:{w:.69,s:[[[0,.26],[.10,.42,.13,.60,.19,.67],[.16,.47,.04,.17,.18,.095],[.33,-.035,.47,.37,.54,.66],[.49,.34,.39,-.045,.24,-.245],[.11,-.42,-.075,-.28,.025,-.14],[.14,.00,.47,.035,.60,.14],[.71,.21,.77,.33,.76,.43]]]},
    v:{w:.63,exit:[.63,.46],s:[[[0,.47],[.09,.56,.18,.72,.25,.69],[.19,.52,.11,.24,.21,.10],[.33,-.06,.51,.27,.53,.54],[.57,.79,.43,.75,.47,.55],[.49,.44,.56,.43,.63,.46]]]},
    e:{w:.53,exit:[.53,.23],s:[[[0,.46],[.14,.43,.30,.46,.35,.60],[.43,.77,.22,.78,.12,.56],[.014,.37,.05,.14,.22,.09],[.35,.045,.46,.15,.53,.23]]]},
    b:{w:.65,exit:[.65,.39],s:[[[0,.25],[.11,.40,.15,.68,.22,.89],[.28,1.08,.42,1.05,.36,.85],[.30,.61,.16,.41,.115,.225],[.085,.10,.23,.045,.36,.12],[.54,.22,.61,.53,.47,.59],[.36,.64,.24,.47,.31,.33],[.39,.26,.54,.31,.65,.39]]]},
    f:{w:.60,s:[[[0,.39],[.13,.54,.20,.81,.30,.95],[.41,1.12,.56,1.04,.47,.85],[.34,.60,.19,.34,.14,.06],[.085,-.17,.15,-.32,.29,-.235],[.41,-.10,.28,.11,.22,.24],[.15,.36,.36,.40,.58,.30]]]},
    '~':{w:.64,s:[[[.018,.34],[.145,.43,.25,.405,.35,.365],[.45,.322,.56,.348,.63,.405]]]}
  };
  function flatten(stroke){
    const pts=[stroke[0]];
    for(let j=1;j<stroke.length;j++){
      const from=pts[pts.length-1],seg=stroke[j];
      if(seg.length===2){pts.push(seg);continue}
      for(let i=1;i<=24;i++){
        const t=i/24,v=1-t;
        pts.push([v*v*v*from[0]+3*v*v*t*seg[0]+3*v*t*t*seg[2]+t*t*t*seg[4],
          v*v*v*from[1]+3*v*v*t*seg[1]+3*v*t*t*seg[3]+t*t*t*seg[5]]);
      }
    }
    return pts;
  }
  function arcLengths(points){
    let total=0;const c=[0];
    for(let i=1;i<points.length;i++){total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);c.push(total);}
    return {c,total};
  }
  function atLength(points,arc,t){
    const d=clamp(t,0,1)*arc.total;let lo=0,hi=arc.c.length-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(arc.c[m]<d)lo=m;else hi=m}
    const a=points[lo],b=points[hi],frac=(d-arc.c[lo])/Math.max(.00001,arc.c[hi]-arc.c[lo]);
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
    return {pos:[a[0]+dx*frac,a[1]+dy*frac,0],normal:[-dy/len,dx/len]};
  }
  function writeStroke(pts,birth,duration,width=.051,shade=0,rate=850,kind=10){
    const arc=arcLengths(pts),n=Math.max(60,Math.floor(arc.total*rate*density));
    for(let i=0;i<n;i++){
      const t=(i+rand())/n,at=atLength(pts,arc,t),behind=atLength(pts,arc,Math.max(0,t-.090-rand()*.095));
      const halo=rand()<.14;
      const offset=signed()*width*(halo?1.9+rand()*.75:(.35+.65*rand()))*(.58+.82*Math.abs(at.normal[0])),z=signed()*.075;
      const target=[at.pos[0]+at.normal[0]*offset,at.pos[1]+at.normal[1]*offset,z];
      const palette=shade===1?blend([.91,.16,.43],blush,.13+rand()*.80):blend([.96,.41,.62],[1,.81,.88],.24+rand()*.70);
      const col=rand()<.095?pick([1,.79,.88],[1,.62,.31],blush):palette;
      const size=(halo?.90:1.12)+rand()**2*.62+(rand()<.035?.36:0);
      point(target,[behind.pos[0],behind.pos[1],signed()*.055],col,birth+t*duration+rand()*.10,.60+rand()*.64,size,kind,at.normal);
    }
  }
  function miniRose(anchor,birth,size,phase,tone=0){
    // The same broad curling cups as the large roses, scaled to an inscription.
    const layers=[{n:3,r:.25,w:1.30,c:.59},{n:4,r:.46,w:1.36,c:.49},{n:5,r:.70,w:1.37,c:.36},{n:7,r:1.0,w:1.32,c:.20}];
    const tones=[[.90,.075,.27],[.69,.035,.16],[.99,.19,.42],[.79,.08,.30]];
    const tint=tones[tone%tones.length];
    for(let ring=0;ring<layers.length;ring++){
      const L=layers[ring];
      for(let k=0;k<L.n;k++){
        const angle=k*TAU/L.n+ring*1.22+phase;
        // Proportion the grains to the bloom's physical size, keeping tiny
        // roses distinct and larger ones detailed instead of saturated blobs.
        for(let j=0;j<Math.max(18,Math.floor(47*density*clamp(size/.104,.44,1.32)));j++){
          const u=rand(),v=signed(),edge=Math.abs(v),base=.035+ring*.075;
          const rr=size*(base+(L.r-base)*u-.09*L.r*v*v*u*u);
          const lateral=size*L.r*Math.sin(Math.PI/L.n)*L.w*Math.sin(Math.PI*(u*.76+.10))**.62*v;
          const z=size*(L.c*Math.sin(u*1.62)+.12*edge*edge*u-.11*u**6);
          const x=Math.cos(angle)*rr-Math.sin(angle)*lateral,y=Math.sin(angle)*rr+Math.cos(angle)*lateral;
          let col=blend([.40,.018,.084],tint,.30+.70*u);
          col=blend(col,[1,.49,.65],.72*u**8+.23*edge**7);
          col=mul(col,.84+.16*Math.cos(k*1.79+ring*.85+phase));
          point([anchor[0]+x,anchor[1]+y,.08+z],[anchor[0],anchor[1],0],col,birth+ring*.26+rand()*.14,.90+rand()*.52,.78+rand()**2*.68,11,[0,0]);
        }
      }
    }
  }
  const word=[
    {g:'I',gap:.19,t:31.35,d:1.05,buds:[[0,.18,.069,-.038,.15,1],[0,.81,.119,.064,.33,0]]},
    {g:'heart',w:1.11,gap:.20,t:32.60,d:1.58},
    {g:'yLead',gap:.02,t:34.25,d:1.25,join:true,buds:[[0,.23,.073,.045,.26,2],[1,.47,.126,-.068,.45,0],[1,.81,.057,.028,.67,1]]},
    {g:'o',gap:.025,t:35.60,d:.76,join:true,buds:[[0,.61,.093,.057,.27,3]]},
    {g:'u',gap:.39,t:36.44,d:.82,buds:[[0,.19,.063,.037,.13,2],[0,.80,.096,-.051,.36,0]]},
    {g:'A',gap:.024,t:37.38,d:.98,join:true,buds:[[0,.16,.123,-.054,.42,3],[0,.63,.062,.036,.20,1],[1,.66,.067,-.038,.58,2]]},
    {g:'l',gap:.024,t:38.44,d:.60,join:true,buds:[[0,.29,.089,-.045,.29,2]]},
    {g:'l2',gap:.028,t:39.10,d:.59,join:true,buds:[[0,.78,.106,.052,.44,1]]},
    {g:'yTail',gap:0,t:39.77,d:1.00,buds:[[0,.37,.066,-.032,.22,2],[0,.73,.117,.060,.54,0]]}
  ];
  const span=word.reduce((a,g)=>a+(g.w||glyph[g.g].w)+g.gap,0);
  let cursor=-span/2;
  const slant=.19;
  function drawLetter(g,x,y,scale,birth,duration,buds=[]){
    const strokes=g.s.map(st=>flatten(st).map(([px,py])=>[x+(px+slant*py)*scale,y+py*scale]));
    const lengths=strokes.map(st=>arcLengths(st).total),sum=lengths.reduce((a,b)=>a+b,0);
    let elapsed=0;
    for(let i=0;i<strokes.length;i++){
      const d=duration*lengths[i]/sum;
      writeStroke(strokes[i],birth+elapsed,d,.052*scale,0,scale<.8?1100:850);elapsed+=d;
    }
    for(const [index,frac,radius,offset,delay,tone] of buds){
      const stroke=strokes[index],at=atLength(stroke,arcLengths(stroke),frac);
      const until=lengths.slice(0,index).reduce((a,v)=>a+v,0)+lengths[index]*frac;
      // A blossom starts from the stroke as the particle pen passes, and
      // its petals curl outward to one side, never blocking the entire glyph.
      const anchor=[at.pos[0]+at.normal[0]*offset*scale,at.pos[1]+at.normal[1]*offset*scale];
      miniRose(anchor,birth+duration*until/sum+.25+delay,radius*scale,rand()*TAU,tone);
    }
  }
  for(let wi=0;wi<word.length;wi++){
    const item=word[wi];
    if(item.g==='heart'){
      const cx=cursor+item.w*.5+.10,cy=.48,scale=.196;
      const smallHeart=t=>{const h=heart(t);return [cx+h[0]*scale,cy+h[1]*scale]};
      const right=[],left=[];
      for(let j=0;j<=100;j++){right.push(smallHeart(Math.PI*j/100));left.push(smallHeart(-Math.PI*j/100));}
      // Leave the outline hollow for a short beat, starting at the upper
      // cleft and tracing both halves simultaneously.
      writeStroke(right,item.t,item.d,.042,1,1650,12);
      writeStroke(left,item.t,item.d,.042,1,1650,12);
      for(let j=0;j<Math.floor(2200*density);j++){
        const side=j%2===0?1:-1,lag=rand()**1.12*.95,strand=Math.floor(rand()*3);
        const halo=j%5===0,spread=halo?.85+rand()*.60:.54+rand()*.40;
        point([cx,cy,side],[lag,strand*TAU/3+signed()*.19,spread],pick(blush,rose,[1,.73,.83],gold),
          item.t,item.d,.88+rand()**2*.75,13,[scale,0]);
      }
      // Inside-out corkscrew fill, sparse and genuinely volumetric rather
      // than a flat or solid white heart character.
      for(let j=0;j<Math.floor(2600*density);j++){
        const t=sampleArea(),r=Math.sqrt(rand())*.94,h=heart(t,r),bulge=Math.sqrt(1-r*r)*.15;
        const q=[cx+h[0]*scale+signed()*.008,cy+h[1]*scale+signed()*.008,signed()*bulge];
        const shade=rand()<.075?pick(blush,rose,gold):blend([.57,.023,.15],[.99,.20,.47],.28+rand()*.45);
        point(q,[cx,cy,0],shade,item.t+item.d+.22+r*.88+rand()*.15,.85+rand()*.50,.82+rand()**2*.76,14,[t,r]);
      }
      // Organic swathe of flowers: an uneven outward cluster on the
      // upper left, a single prominent bloom low on the right, and small
      // accents nestled in the volume. No matched pairs.
      const miniBlooms=[
        [5.54,1.0,.132,0,.046,0],
        [4.67,.96,.078,.38,.035,1],
        [.92,.99,.071,.68,.028,2],
        [2.08,1.0,.120,.92,.042,3],
        [3.35,.94,.059,1.35,.025,2],
        [1.38,.43,.093,1.64,0,1],
        [5.08,.40,.058,1.94,0,3]
      ];
      for(let k=0;k<miniBlooms.length;k++){
        const [t,r,size,delay,ext,tone]=miniBlooms[k],h=heart(t,r);
        const out=norm([h[0],h[1]-.32,0]);
        miniRose([cx+h[0]*scale+out[0]*ext,cy+h[1]*scale+out[1]*ext],item.t+item.d+.85+delay,size,k*1.37,tone);
      }
    }else{
      drawLetter(glyph[item.g],cursor,0,1,item.t,item.d,item.buds);
      if(item.join){
        const g=glyph[item.g],next=word[wi+1],exitPos=g.exit||[g.w,.25],exit=[cursor+exitPos[0]+slant*exitPos[1],exitPos[1]];
        const entryY=glyph[next.g].s[0][0][1],entry=[cursor+g.w+item.gap+slant*entryY,entryY];
        writeStroke([exit,entry],next.t-.10,.11,.044,0,1150);
      }
    }
    cursor+=(item.w||glyph[item.g].w)+item.gap;
  }
  // Same scale and style as the original signature. The added word is
  // written by the same grain-by-grain pen before the unchanged b and f.
  const signature=[
    {g:'~',gap:.18,t:41.28,d:.40,buds:[[0,.36,.085,.024,.25,3]]},
    {g:'l',gap:.018,t:41.78,d:.55,join:true,buds:[[0,.39,.088,-.041,.28,2]]},
    {g:'o',gap:.018,t:42.38,d:.59,join:true,buds:[[0,.62,.099,.048,.27,0]]},
    {g:'v',gap:.016,t:43.02,d:.55,join:true,buds:[[0,.54,.073,-.036,.21,1]]},
    {g:'e',gap:.018,t:43.62,d:.50,join:true,buds:[[0,.73,.079,.045,.27,3]]},
    {g:'l2',gap:.018,t:44.17,d:.53,join:true,buds:[[0,.23,.088,-.041,.29,2]]},
    {g:'yTail',gap:.40,t:44.75,d:.76,buds:[[0,.74,.117,.060,.35,0]]},
    {g:'b',gap:.025,t:45.66,d:.85,buds:[[0,.62,.126,.060,.32,0]],join:true},
    {g:'f',gap:0,t:46.63,d:.86,buds:[[0,.22,.073,-.047,.29,2],[0,.77,.097,.047,.54,1]]}
  ];
  const sigScale=.57,sigSpan=signature.reduce((a,v)=>a+glyph[v.g].w+v.gap,0)*sigScale;
  cursor=-sigSpan/2+.08;
  for(let si=0;si<signature.length;si++){
    const item=signature[si],g=glyph[item.g];
    drawLetter(g,cursor,-1.38,sigScale,item.t,item.d,item.buds);
    if(item.join){
      const next=signature[si+1],exit=g.exit||[g.w,.25], entry=glyph[next.g].s[0][0];
      const a=[cursor+(exit[0]+slant*exit[1])*sigScale,-1.38+exit[1]*sigScale];
      const b=[cursor+(g.w+item.gap+entry[0]+slant*entry[1])*sigScale,-1.38+entry[1]*sigScale];
      writeStroke([a,b],next.t-.09,.11,.034,0,1300);
    }
    cursor+=(g.w+item.gap)*sigScale;
  }
  // A smaller, lightly slanted handwritten invitation. Open, individually
  // recognizable glyphs retain the original fine-grain particle treatment.
  const invitationGlyph={
    C:{w:.76,exit:[.71,.18],s:[[[.71,.80],[.62,1.04,.28,1.05,.105,.73],[.005,.54,.02,.26,.18,.13],[.34,-.02,.60,.04,.71,.18]]]},
    l:{w:.28,exit:[.26,.14],s:[[[.12,1.04],[.10,.82,.07,.40,.07,.20],[.07,.07,.15,.06,.26,.14]]]},
    i:{w:.27,exit:[.25,.12],s:[[[.10,.64],[.08,.46,.06,.24,.08,.15],[.10,.059,.17,.07,.25,.12]],[[.13,.86],[.14,.88]]]},
    c:{w:.47,exit:[.45,.16],s:[[[.43,.57],[.31,.73,.10,.64,.055,.42],[.014,.21,.13,.08,.28,.09],[.36,.09,.42,.13,.45,.16]]]},
    k:{w:.53,exit:[.52,.10],s:[[[.09,1.04],[.08,.74,.075,.33,.06,.10]],[[.48,.65],[.36,.53,.24,.42,.10,.30],[.27,.31,.37,.18,.52,.10]]]},
    M:{w:.90,exit:[.86,.10],s:[[[.055,.10],[.075,.38,.085,.78,.10,1.02],[.16,.94,.32,.49,.445,.27],[.54,.50,.70,.87,.78,1.02],[.80,.72,.84,.34,.86,.10]]]},
    e:{w:.49,exit:[.47,.14],s:[[[.055,.34],[.20,.31,.46,.36,.43,.52],[.41,.69,.15,.71,.075,.49],[.003,.29,.08,.10,.27,.09],[.37,.07,.43,.11,.47,.14]]]}
  };
  const invitation=[{g:'C',gap:.075},{g:'l',gap:.045},{g:'i',gap:.065},{g:'c',gap:.065},{g:'k',gap:.34},{g:'M',gap:.085},{g:'e',gap:0}];
  const invitationSlant=.105;
  const invSpan=invitation.reduce((w,it)=>w+invitationGlyph[it.g].w+it.gap,0);
  let invX=-invSpan/2;
  function invitationStroke(pts){
    const arc=arcLengths(pts),n=Math.max(10,Math.floor(arc.total*158));
    for(let i=0;i<n;i++){
      const at=atLength(pts,arc,(i+rand())/n),spread=signed()*.042;
      const x=at.pos[0]+at.normal[0]*spread,y=at.pos[1]+at.normal[1]*spread;
      const a=rand()*TAU,r=.30+rand()*.95;
      const velocity=[x*.32+Math.cos(a)*r,(y-.42)*.65+Math.sin(a)*r,0];
      const color=rand()<.12?pick(rose,ivory,gold):blend([.92,.37,.59],[1,.81,.88],.32+rand()*.66);
      point([x,y,0],velocity,color,0,1,.82+rand()**2*.75,15);
    }
  }
  for(let i=0;i<invitation.length;i++){
    const it=invitation[i],g=invitationGlyph[it.g];
    for(const stroke of g.s)invitationStroke(flatten(stroke).map(([x,y])=>[invX+x+invitationSlant*y,y]));
    if(it.join){
      const entry=invitationGlyph[invitation[i+1].g].s[0][0],exit=g.exit;
      invitationStroke([[invX+exit[0]+invitationSlant*exit[1],exit[1]],
        [invX+g.w+it.gap+entry[0]+invitationSlant*entry[1],entry[1]]]);
    }
    invX+=g.w+it.gap;
  }
  const attr=(name,arr,size)=>{
    const loc=gl.getAttribLocation(program,name),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);
  };
  attr('aTarget',targets,3);attr('aStart',starts,3);attr('aColor',colors,3);attr('aData',data,4);attr('aSeed',seeds,1);attr('aPath',paths,2);
  const count=seeds.length;
  const ul={};for(const key of ['Time','Life','Yaw','Pitch','Distance','Aspect','Scale','Pixel','Center','Reduced','PointBoost','MusicPulse','Mobile','SceneTime','MessageLayout','IntroY','ViewportH','IntroBlast'])ul[key]=gl.getUniformLocation(program,'u'+key);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.disable(gl.DEPTH_TEST);gl.clearColor(.014,.004,.017,1);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time=0,life=0,autoSpin=0,playing=!reduced,last=performance.now(),yaw=0,pitch=0,zoom=1,targetYaw=0,targetPitch=0,targetZoom=1,pixel=1;
  let started=false,activated=false,audioDriven=false,pendingPlayback=false,musicPulse=0,afterReveal=0,instrumentalMode=false;
  let introBlast=0,introY=0;
  // A real, accessible target over the projected spark and its invitation. No visible
  // button chrome; the WebGL particles themselves are the visual invitation.
  const scene=document.querySelector('#scene');
  const sparkButton=document.createElement('button');
  sparkButton.type='button';sparkButton.className='spark-start';
  sparkButton.setAttribute('aria-label','Click Me — start the particle heart');
  scene.appendChild(sparkButton);
  for(const name of ['contextmenu','selectstart','dragstart']){
    scene.addEventListener(name,e=>e.preventDefault());
  }
  function beginExperience(withAudio){
    started=true;audioDriven=withAudio;pendingPlayback=false;
    sparkButton.hidden=true;scene.classList.add('has-started');
    if(reduced){time=DURATION;introBlast=1;}
  }
  const INSTRUMENTAL_URL="instrumental-loop.wav";
  const LOOP_START=1.0449886621; // Exact matched-sustain sample in instrumental-phrase.wav.
  const loopWave=typeof fetch==='function'
    ? fetch("instrumental-phrase.wav").then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
    : Promise.resolve(null);
  let loopContext=null,loopBuffer=null,loopPreparing=false,loopSource=null,loopClock=0,gapless=false;
  function prepareInstrumental(){
    const AudioContextCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextCtor)return;
    try{
      if(!loopContext)loopContext=new AudioContextCtor();
      if(loopContext.state==='suspended')loopContext.resume()?.catch(()=>{});
      if(!loopBuffer&&!loopPreparing){
        loopPreparing=true;
        loopWave.then(bytes=>bytes?loopContext.decodeAudioData(bytes):null)
          .then(buffer=>{loopBuffer=buffer;loopPreparing=false})
          .catch(()=>{loopPreparing=false});
      }
    }catch(err){/* Native WAV loop remains the fallback. */}
  }
  function playInstrumental(){
    // Web Audio loops the decoded samples on its own audio clock. There is no
    // seek, reload, pause, or JavaScript timing callback at each repetition.
    if(loopContext?.state==='running'&&loopBuffer&&loopBuffer.duration>LOOP_START){
      try{
        loopSource=loopContext.createBufferSource();
        loopSource.buffer=loopBuffer;loopSource.loop=true;
        loopSource.loopStart=LOOP_START;loopSource.loopEnd=loopBuffer.duration;
        loopSource.connect(loopContext.destination);
        loopClock=loopContext.currentTime;
        loopSource.start(0);
        gapless=true;
        return;
      }catch(err){gapless=false;}
    }
    // Same-media-element fallback for browsers with restricted Web Audio.
    soundtrack.src=INSTRUMENTAL_URL;
    soundtrack.loop=true;
    soundtrack.play()?.catch(()=>{});
  }
  // The user must activate the spark or its invitation, never an arbitrary point on the
  // background. The click (including keyboard activation of the button)
  // is the trusted gesture that unlocks audio on mobile browsers.
  function startSound(){
    if(started||pendingPlayback)return;
    activated=true;
    prepareInstrumental();
    if(!soundtrack||soundtrack.error){beginExperience(false);return;}
    pendingPlayback=true;
    let promise;
    try{promise=soundtrack.play();}
    catch(err){pendingPlayback=false;beginExperience(false);return;}
    if(!promise){beginExperience(true);prepareInstrumental();return;}
    promise.then(()=>{beginExperience(true);prepareInstrumental()})
      .catch(err=>{
        pendingPlayback=false;
        if(soundtrack.error||err.name==='NotSupportedError')beginExperience(false);
        // A browser that rejects playback leaves the spark available to retry.
      });
  }
  sparkButton.addEventListener('click',startSound);
  soundtrack?.addEventListener('error',()=>{
    if(activated&&!started)beginExperience(false);
    else if(started){audioDriven=false;pendingPlayback=false;}
  });
  // The vocal track flows into the instrumental only once per page load.
  soundtrack?.addEventListener('ended',()=>{
    if(!started||instrumentalMode)return;
    instrumentalMode=true;audioDriven=false;time=DURATION;
    playInstrumental();
  });
  // Existing post-start interaction can resume interrupted instrumental
  // playback, but cannot trigger or restart the opening animation.
  function resumeSound(){
    if(!started)return;
    if(loopContext?.state==='suspended')loopContext.resume()?.catch(()=>{});
    if(instrumentalMode&&!gapless&&soundtrack?.paused&&!soundtrack.error)soundtrack.play()?.catch(()=>{});
  }
  addEventListener('pointerdown',resumeSound,{capture:true});
  addEventListener('keydown',resumeSound,{capture:true});
  function resize(){
    pixel=Math.min(devicePixelRatio||1,mobile?1.45:1.8);
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*pixel));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*pixel));
    gl.viewport(0,0,canvas.width,canvas.height);
    // Match the GLSL opening camera at time=0 exactly, including portrait fit.
    const aspect=canvas.width/canvas.height,seedY=heart(0)[1],pitch0=.045;
    const depth=6.55*Math.max(1,.84/aspect)+Math.sin(pitch0)*seedY;
    introY=(Math.cos(pitch0)*seedY-.09)*2.42/depth;
    sparkButton.style.left='50%';
    sparkButton.style.top=((1-introY)*50)+'%';
  }
  addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);resize();
  const pointers=new Map();
  let previousGesture=null;
  function gesture(){const [a,b]=[...pointers.values()];return{distance:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
  canvas.addEventListener('pointerdown',e=>{
    if(!started)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});
    previousGesture=pointers.size===2?gesture():null;
  });
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});
    if(pointers.size===1){
      const dx=e.clientX-old.x,dy=e.clientY-old.y;
      const sensitivity=e.pointerType==='touch'?.0075:.006;
      targetYaw+=dx*sensitivity;targetPitch=clamp(targetPitch-dy*(sensitivity*.67),-1.10,1.10);
    }else if(pointers.size===2){
      const g=gesture(),prev=previousGesture;
      if(prev&&g.distance>0&&prev.distance>0){
        targetZoom=clamp(targetZoom*prev.distance/g.distance,.48,2.3);
        let angle=g.angle-prev.angle;if(angle>Math.PI)angle-=TAU;if(angle<-Math.PI)angle+=TAU;
        targetYaw+=angle*1.4+(g.x-prev.x)*.003;
        targetPitch=clamp(targetPitch-(g.y-prev.y)*.003,-1.10,1.10);
      }
      previousGesture=g;
    }
  });
  function pointerEnd(e){pointers.delete(e.pointerId);previousGesture=pointers.size===2?gesture():null}
  canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);canvas.addEventListener('lostpointercapture',pointerEnd);
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(!started)return;targetZoom=clamp(targetZoom*Math.exp(e.deltaY*.001),.48,2.3)},{passive:false});
  function render(now){
    const dt=Math.min(.25,(now-last)/1000);last=now;
    if(playing){
      life+=dt;
      if(started){
        if(audioDriven&&!soundtrack.ended)time=Math.min(DURATION,soundtrack.currentTime);
        else time=Math.min(DURATION,time+dt);
      }
    }
    // Use the actual supplied track's analyzed accents and playback clock.
    if(playing&&started&&time>=DURATION-.015)afterReveal+=dt;
    if(started)introBlast=Math.min(1,introBlast+dt/.78);
    const cueIndex=clamp(Math.floor(time*30),0,Math.max(0,accentEnvelope.length-1));
    const beatPhase=(time/.85715)%1;
    const loopTime=gapless?Math.max(0,loopContext.currentTime-loopClock):(instrumentalMode?soundtrack.currentTime:0);
    const loopPhase=(loopTime/.85715)%1;
    const loopAudible=instrumentalMode&&(gapless?loopContext.state==='running':!soundtrack.paused);
    const musical=started&&time<DURATION?(.68*(accentEnvelope[cueIndex]||0)+.32*Math.exp(-beatPhase*9.0)):
      (loopAudible ? .28*Math.exp(-loopPhase*9.0) : 0);
    musicPulse=mix(musicPulse,musical,1-Math.exp(-dt*10));
    const damp=1-Math.exp(-dt*8);
    yaw=mix(yaw,targetYaw,damp);pitch=mix(pitch,targetPitch,damp);zoom=mix(zoom,targetZoom,damp);
    const aspect=canvas.width/canvas.height;
    // Unbroken macro-to-wide cinematic pullback, staged to give new blooms room.
    const baseDistance=6.55+.25*smooth(0,6.5,time)+.30*smooth(6.8,18,time)+2.55*smooth(17,39,time);
    const fit=Math.max(1,.84/aspect);
    // A restrained left-right-left camera sweep during formation.
    // Once the reveal finishes, smoothly resume the familiar horizontal
    // automatic rotation, without rocking or tilting vertically.
    const idleBlend=smooth(0,4,afterReveal);
    if(playing&&started&&pointers.size===0){
      autoSpin=(autoSpin+dt*.073*idleBlend)%TAU;
    }
    const autoYaw=-.06-.14*smooth(0,9,time)+.36*smooth(9,24,time)-.32*smooth(24,40,time)
      +.065*Math.sin(life*.15)*idleBlend+autoSpin;
    const autoPitch=.045*(1-smooth(0,12,time))+.07*(smooth(7,17,time)-smooth(17,39,time));
    const messageLayout=smooth(30.2,34.1,time);
    const dist=baseDistance*fit*zoom*(1+messageLayout*mix(.035,.075,smooth(.50,1.30,aspect)));
    const center=mix(.09,.02,smooth(0,18,time));
    gl.clear(gl.COLOR_BUFFER_BIT);
    const vals={Time:time,Life:life,Yaw:yaw+autoYaw,Pitch:pitch+autoPitch,Distance:dist,Aspect:aspect,Scale:2.42,Pixel:pixel,Center:center,Reduced:reduced&&started?1:0,PointBoost:mix(1.20,1,smooth(.45,1.0,aspect)),MusicPulse:musicPulse,Mobile:mobile?1:0,SceneTime:time+afterReveal,MessageLayout:messageLayout,IntroY:introY,ViewportH:Math.max(1,canvas.clientHeight),IntroBlast:introBlast};
    for(const k in vals)gl.uniform1f(ul[k],vals[k]);
    gl.drawArrays(gl.POINTS,0,count);
    requestAnimationFrame(render);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback.hidden=false;fallback.setAttribute('aria-label','Graphics context lost. Reload to restore the animation.')});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  requestAnimationFrame(render);
})();
