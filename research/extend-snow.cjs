// Extend only the airborne particles and environment uniforms. The upstream
// tree, continuous ribbons, star and galaxy generation are left intact.
module.exports=({body,draw,shaders,change})=>{
 body=change(body,'gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);','gl.bufferData(gl.ARRAY_BUFFER,rawData.byteLength,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);');
 body=change(body,'function matrix(aspect){let cp=','function matrix(aspect,viewPitch=style.sceneTilt/100,viewZoom=1){distance=defaultDistance()/(viewZoom*(style.sceneZoom/100));pitch=viewPitch;let cp=');
 draw=change(draw,"f1(prog,'u_stage',stage);",`f1(prog,'u_particle_time',particleTime);f1(prog,'u_galaxy_time',galaxyTime);f1(prog,'u_wind_offset',windOffset);f1(prog,'u_snow_view_angle',yaw+Math.PI/2);f1(prog,'u_particle_depth',style.particleDepth/100);f1(prog,'u_stage',stage);`);
 draw=change(draw,"f1(composeProg,'u_aspect',renderW/renderH);",`f1(composeProg,'u_aspect',renderW/renderH);gl.uniform3fv(uniform(composeProg,'u_background'),rgb(style.sceneBackground));gl.uniform3fv(uniform(composeProg,'u_haze_tint'),tint(style.sceneHazeColor,'#6c3a21'));f1(composeProg,'u_haze_strength',style.sceneHaze/100);`);
 shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'uniform float u_stage;','uniform float u_stage;\nuniform float u_particle_time,u_galaxy_time,u_wind_offset,u_particle_depth,u_snow_view_angle;');
 shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'    vec3 p = in_pos;',`    vec3 p = in_pos;
    if(kind>=15&&kind<=17){
      p.z=mod(in_pos.z-u_particle_time*in_speed+47.,40.)-7.;
      p.y=mix(5.,in_pos.y,u_particle_depth);
      p.x+=sin(u_particle_time*.39+in_phase)*.40+u_wind_offset*(.65+fract(in_phase)*.55);
      p.x=mod(p.x+45.,90.)-45.;
      p.xy=mat2(cos(u_snow_view_angle),sin(u_snow_view_angle),-sin(u_snow_view_angle),cos(u_snow_view_angle))*p.xy;
      vec4 snowClip=u_mvp*vec4(p,1.);gl_Position=snowClip;
      float snowSize=in_size*u_pixel_scale/max(snowClip.w,.1);
      gl_PointSize=clamp(snowSize,(kind==15?1.1:kind==16?1.8:4.)*u_sample_scale,(kind==17?52.:24.)*u_sample_scale);
      v_color=in_color*smoothstep(2.9,4.,u_stage);v_phase=in_phase;v_speed=in_speed;v_kind=kind;return;
    }
    if(kind==18){
      float a=u_galaxy_time*.014;p.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xy;
      p.xy+=.025*vec2(sin(u_galaxy_time*.31+in_phase),cos(u_galaxy_time*.26+in_phase));
      vec4 groundClip=u_mvp*vec4(p,1.);gl_Position=groundClip;
      gl_PointSize=clamp(in_size*u_pixel_scale/max(groundClip.w,.1),1.2*u_sample_scale,12.*u_sample_scale);
      v_color=in_color*smoothstep(2.9,4.,u_stage);v_phase=in_phase;v_speed=in_speed;v_kind=kind;return;
    }`);
 shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'float a = u_time * ((p.z < .40) ? .014 : .065);','float a = p.z<.40?u_galaxy_time*.014:u_time*.065;');
 shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'float a = u_time * 0.014;','float a = u_galaxy_time * 0.014;');
 shaders.PARTICLE_FS=change(shaders.PARTICLE_FS,'uniform float u_stage,u_topper,u_topglow;','uniform float u_particle_time;\nuniform float u_stage,u_topper,u_topglow;');
 shaders.PARTICLE_FS=change(shaders.PARTICLE_FS,'    float rr = dot(p,p);',`    float rr = dot(p,p);
    if(v_kind>=15){
      if(rr>1.)discard;
      float flake;
      if(v_kind==18)flake=.72*exp(-rr*9.)+.015*exp(-rr*3.);
      else if(v_kind==15)flake=exp(-rr*7.5)*(1.-smoothstep(.65,1.,rr));
      else if(v_kind==17)flake=exp(-rr*3.1)*(1.-smoothstep(.62,1.,rr))*.42;
      else{
        float a=v_phase+u_particle_time*(.12+v_speed*.08);
        vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
        flake=.68*exp(-dot(q*vec2(.95,1.18),q*vec2(.95,1.18))*8.);
        flake+=.32*exp(-dot(q-vec2(.22,.08),q-vec2(.22,.08))*20.);
        flake+=.27*exp(-dot(q+vec2(.13,.20),q+vec2(.13,.20))*24.);
        flake*=1.-smoothstep(.65,1.,rr);
      }
      // Diffuse snow has stable brightness: no sparkle pulse or star rays.
      frag=vec4(v_color*flake,1.);return;
    }`);
 shaders.COMPOSITE_FS=change(shaders.COMPOSITE_FS,'uniform float u_bloom_strength;','uniform vec3 u_background,u_haze_tint;uniform float u_haze_strength;\nuniform float u_bloom_strength;');
 shaders.COMPOSITE_FS=change(shaders.COMPOSITE_FS,'vec3(0.013, 0.007, 0.004) * exp(-dot(uv, uv) * 1.3);','vec3(0.013, 0.007, 0.004) * exp(-dot(uv, uv) * 1.3)*u_haze_tint*u_haze_strength;\n    sky+=u_background-vec3(4./255.,3./255.,6./255.);');
 shaders.COMPOSITE_FS=change(shaders.COMPOSITE_FS,'sky += vec3(.028,.015,.007) * haze;','sky += vec3(.028,.015,.007) * haze*u_haze_tint*u_haze_strength;');
 // Keep source motes on their independent clocks too. Snow remains the default.
 for(const name of ['PARTICLE_VS','PARTICLE_FS']){
   const at=shaders[name].indexOf('void main()');
   let main=shaders[name].slice(at).replaceAll('u_time','effectTime');
   const kind=name==='PARTICLE_VS'?'kind':'v_kind';
   const timing='float effectTime=('+kind+'==4||'+kind+'==5||'+kind+'==12||'+kind+'==14)?u_particle_time:('+kind+'==0||'+kind+'==6||'+kind+'==7||'+kind+'==13)?u_galaxy_time:u_time;';
   if(name==='PARTICLE_VS')main=change(main,'    vec3 p = in_pos;','    '+timing+'\n    vec3 p = in_pos;');
   else main=main.replace('void main() {','void main() {\n    '+timing);
   shaders[name]=shaders[name].slice(0,at)+main;
 }
 shaders.PARTICLE_FS=shaders.PARTICLE_FS.replace('uniform float u_particle_time;','uniform float u_particle_time,u_galaxy_time;');
 shaders.PARTICLE_VS=change(shaders.PARTICLE_VS,'    bool treePart=', '    if(kind==4||kind==5||kind==12||kind==14){p.x+=u_wind_offset*(.65+fract(in_phase)*.55);p.y=mix(5.,p.y,u_particle_depth);p.xy=mat2(cos(u_snow_view_angle),sin(u_snow_view_angle),-sin(u_snow_view_angle),cos(u_snow_view_angle))*p.xy;}\n    bool treePart=');
 return {body,draw};
};
