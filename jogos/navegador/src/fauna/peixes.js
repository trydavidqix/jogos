import * as T from 'three'

// Perfis medidos da cauda à boca. O pedúnculo fica estreito, ao contrário
// da região branquial. As nadadeiras têm raios em leque e a cauda é bifurcada.
export function corpoPeixe(){
  const pos=[],idx=[],cores=[],uv=[]
  const perfis=[
    [-.345,.012,.026,.004],[-.295,.019,.032,.006],[-.22,.034,.054,.006],
    [-.13,.061,.092,.008],[-.02,.083,.119,.012],[.074,.089,.125,.009],
    [.15,.083,.111,.008],[.215,.066,.082,.007],[.27,.044,.049,.004],
    [.31,.021,.022,-.006],[.323,.003,.004,-.009]
  ]
  function ponto(x,y,z,parte,u,v){
    pos.push(x,y,z);cores.push(1,parte,0);uv.push(u,v)
  }
  for(const [z,w,h,c] of perfis){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,k=pos.length/3,j=i===15?k-15:k+1
      ponto(w*Math.cos(a),c+h*Math.sin(a),z,0,z,Math.sin(a))
      if(k>=16)idx.push(k-16,j-16,k,k,j-16,j)
    }
  }
  function leque(base,borda){
    for(let i=0;i<borda.length;i++){
      const k=pos.length/3,t=i/(borda.length-1)
      ponto(...base(t),.5,t,0);ponto(...borda[i],.5,t,1)
      if(i)idx.push(k-2,k-1,k,k,k-1,k+1)
    }
  }
  leque(t=>[0,.045*t-.021,-.327],[
    [0,-.139,-.495],[0,-.102,-.48],[0,-.05,-.424],[0,0,-.396],
    [0,.05,-.425],[0,.113,-.485],[0,.151,-.503]
  ])
  leque(t=>[0,.099-.065*t,.135-.36*t],[
    [0,.122,.136],[0,.168,.072],[0,.181,.009],[0,.16,-.048],
    [0,.14,-.143],[0,.081,-.231]
  ])
  for(const s of [-1,1]){
    leque(t=>[.079*s,-.033*t,.107],[
      [.138*s,.003,.022],[.178*s,-.038,-.012],[.175*s,-.063,-.012],
      [.153*s,-.079,.004],[.116*s,-.076,.046]
    ])
    leque(t=>[.024*s,-.091,.035-.09*t],[
      [.032*s,-.119,-.02],[.036*s,-.149,-.092],[.024*s,-.105,-.121]
    ])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  return geo
}

export const aleteo=`
  vPele=position;vTipo=color.b>0.?1.:color.g;vRaio=uv;
  variedade=especie;
  float rabo=smoothstep(.15,.83,.33-position.z);
  float tempoCauda=fase*(8.4+1.4*sin(float(gl_InstanceID)*4.7));
  transformed.x+=sin(tempoCauda+position.z*7.7)*(.006+.112*rabo*rabo);
  transformed.y+=sin(tempoCauda*.72)*max(0.,abs(position.x)-.09)*.59;
  transformed.y*=variedade>4.5?.62:variedade>3.5?1.51:variedade>2.5?1.04:variedade>1.5?1.32:(variedade>.5?.77:1.);
  if(variedade>4.5)transformed.z*=1.24;
`

export function escamas(s){
  const vary='varying float variedade, vTipo; varying vec3 vPele; varying vec2 vRaio;\n'
  s.vertexShader='attribute float especie;\n'+vary+s.vertexShader
  s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(vTipo<.65){
      float z=vPele.z,y=vPele.y;
      float faixa=z+.43*y*y+.008*sin(41.*y+15.*z);
      vec3 sombra=vec3(.008,.025,.052);
      vec3 ouro=vec3(.99,.52,.034);
      vec3 c;
      if(variedade<.5){
        float lista=min(abs(faixa-.121),min(abs(faixa+.083),abs(faixa+.257)));
        c=mix(vec3(1.,.165,.018),sombra,1.-smoothstep(.043,.049,lista));
        c=mix(c,vec3(1.,.91,.73),1.-smoothstep(.024,.036,lista));
      }else if(variedade<1.5){
        c=mix(vec3(.76,.88,.79),vec3(.008,.18,.38),smoothstep(-.07,.09,y));
        c=mix(c,vec3(.025,.69,.97),1.-smoothstep(.009,.021,abs(y-.004-.017*sin(z*9.))));
        c=mix(c,ouro,1.-smoothstep(-.34,-.24,z));
      }else if(variedade<2.5){
        c=mix(ouro,vec3(1.,.93,.44),smoothstep(-.1,.09,-y));
        float listas=min(abs(faixa-.193),min(abs(faixa+.028),abs(faixa+.212)));
        c=mix(c,sombra,1.-smoothstep(.023,.037,listas));
      }else if(variedade<3.5){
        // Cirurgião-patela, dorso azul com faixa escura e cauda amarela.
        c=mix(vec3(.015,.13,.92),sombra,smoothstep(.021,.036,y+.035*sin(16.*z)));
        c=mix(c,ouro,1.-smoothstep(-.34,-.21,z));
      }else if(variedade<4.5){
        // Peixe-anjo, barras curvas que acompanham as brânquias.
        c=mix(vec3(.021,.08,.28),ouro,smoothstep(-.1,.32,sin(110.*(z+3.1*y*y))));
        c=mix(c,vec3(.014,.54,.73),smoothstep(.13,.21,z));
      }else{
        // Bodião de listras iridescentes.
        c=mix(vec3(.012,.56,.39),vec3(.97,.077,.102),smoothstep(.53,.87,sin(161.*y+15.*z)));
        c=mix(c,vec3(.025,.75,.91),smoothstep(.08,.11,y));
      }
      if(vTipo>.3){
        float raios=.65+.35*pow(abs(sin(vRaio.x*37.)),3.);
        c=mix(c,ouro,.46)*raios;
        c=mix(c,sombra,smoothstep(.79,.99,vRaio.y)*.87);
      }else{
        float escama=cos(420.*z+1.45*sin(y*245.))*cos(305.*y);
        float perto=1.-smoothstep(.004,.016,fwidth(z));
        c*=.98+.15*escama*perto;
        c*=1.-.52*smoothstep(.026,.13,y);
        c*=.76+.24*smoothstep(.0,.009,abs(z-.158+4.*y*y));
        c=mix(c,vec3(.85,.91,.86),.52*smoothstep(.045,.127,-y));
        if(z>.282 && abs(y+.009)<.003)c*=.13;
      }
      diffuseColor.rgb=c;
    }
  `)
}
