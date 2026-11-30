const L=(x,y,s,r,c='')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="a ${c}"><use href="#lou"/></g></g>`;
const strands=(xs,y1,y2,col,w)=>xs.map((x,i)=>`<path d="M${x} ${y1} C${x+(i%2?18:-18)} ${y1+(y2-y1)*.35} ${x+(i%2?-14:14)} ${y1+(y2-y1)*.7} ${x+4} ${y2}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join('');
const scalp=y=>`<rect x="-50" y="${y}" width="900" height="200" fill="#f2a48c"/><path d="M-50 ${y} Q200 ${y-14} 400 ${y} T850 ${y}" fill="#f2a48c"/>`+[60,150,250,330,470,560,690,750].map((x,i)=>`<circle cx="${x}" cy="${y+30+(i%3)*22}" r="3" fill="#d97f68"/>`).join('');
const head=(cx,flip)=>`<circle cx="${cx}" cy="380" r="168" fill="#2b1a12"/><ellipse cx="${cx}" cy="430" rx="132" ry="125" fill="#f1b89b"/><circle cx="${cx+(flip?-40:40)}" cy="410" r="13" fill="#1d1410"/><circle cx="${cx+(flip?-40:40)+(flip?-4:4)}" cy="406" r="4" fill="#fff"/><path d="M${cx+(flip?-80:30)} 448 q25 22 50 0" stroke="#1d1410" stroke-width="6" fill="none" stroke-linecap="round"/>`;

const S=[
{t:'Meet Lou',bg:'#ffb347',
line:"HELLOOO, buffet owner! I'm Lou, a head louse. Six legs, zero wings, big eyes and ONE dream: your scalp. Buckle up, this is my life story!",
facts:['Adult head lice are about 2–3 mm long, roughly a sesame seed.','They live only on human heads. Dogs and cats don\'t carry them.','Their full name is <i>Pediculus humanus capitis</i>.'],
svg:()=>`<rect width="800" height="450" fill="#ffb347"/>`+[...Array(14)].map((_,i)=>`<path d="M400 225 L${400+700*Math.cos(i*Math.PI/7)} ${225+700*Math.sin(i*Math.PI/7)} L${400+700*Math.cos((i+.5)*Math.PI/7)} ${225+700*Math.sin((i+.5)*Math.PI/7)}Z" fill="#ffc46b"/>`).join('')+L(400,215,2.4,-8,'bob')+`<ellipse cx="400" cy="395" rx="120" ry="12" fill="#1d1410" opacity=".15"/>`},
{t:'The great head bonk',bg:'#8fd8ff',
line:"Jump? Fly? Pfff, I'm a WALKER, baby. When your head bonks your bestie's head for a selfie, I stroll across the hair bridge like a celebrity on a red carpet.",
facts:['Lice can\'t jump or fly. They only crawl.','Most spread happens through direct head-to-head contact.','Sharing hats, brushes or pillows can spread them too, but much less often.'],
svg:()=>`<rect width="800" height="450" fill="#8fd8ff"/><circle cx="680" cy="80" r="44" fill="#fff6a8"/><g class="inL">${head(250,false)}</g><g class="inR">${head(550,true)}</g>
<g><g transform="scale(.42)"><use href="#lou"/></g><animateMotion dur="7s" repeatCount="indefinite" rotate="auto" keyPoints="0;0;1;1" keyTimes="0;.3;.82;1" calcMode="linear" path="M250 210 Q340 212 400 298 Q460 212 550 210"/><animate attributeName="opacity" dur="7s" repeatCount="indefinite" values="0;0;1;1;0" keyTimes="0;.2;.24;.86;1"/></g>
<g class="a bonk"><path d="M400 250 l18 -40 l8 34 l40 -14 l-26 30 l36 18 l-42 4 l6 40 l-28 -28 l-22 34 l-4 -40 l-38 10 l30 -26 l-30 -24 l40 4z" fill="#ffe14d" stroke="#1d1410" stroke-width="4"/><text x="400" y="267" font-size="26" text-anchor="middle" fill="#ff4f2e" stroke="#fff" stroke-width="5">BONK!</text></g>`},
{t:'The death grip',bg:'#3b2416',
line:"See these claws? Custom-made for EXACTLY the thickness of a human hair. Wind? Shampoo? Dramatic hair flip? I hold on like it's the world's best roller coaster. WHEEE!",
facts:['Each leg ends in a hook-shaped claw that clamps around a hair shaft.','Normal shampooing or swimming won\'t wash them off.','They crawl fast, about 23 cm (9 in) a minute, but hate bright light, so they hide.'],
svg:()=>`<rect width="800" height="450" fill="#3b2416"/>`+[0,1,2,3,4].map(i=>`<path class="wind" style="animation-delay:${i*.32}s" d="M0 ${70+i*80} h${90+i*20}" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>`).join('')+`<g class="sway">${strands([80,190,300,410,520,630,740],-20,470,'#8a5a35',18)}${L(410,230,1.8,-90,'')}</g><text x="610" y="120" font-size="44" fill="#ffe14d" stroke="#1d1410" stroke-width="8" transform="rotate(-8 610 120)">WHEEE!</text>`},
{t:'Lunch is served',bg:'#ffd2c2',
line:"Lunch time! I sip a teeny drop of blood, a few times a day, every day. My spit makes your scalp go itchy-itchy. Sorry, not sorry. Oh no, here comes THE FINGERNAIL!",
facts:['Lice feed on blood several times a day.','The itch is an allergic reaction to louse saliva. The first time, it can take 4–6 weeks to start.','Head lice are not known to spread disease, but scratching can lead to skin infections.'],
svg:()=>`<rect width="800" height="450" fill="#ffd2c2"/>${strands([120,230,320,500,590,700],345,-20,'#3b2416',12)}${scalp(345)}${L(400,268,1.6,90,'sip')}<circle cx="400" cy="352" r="9" fill="#d61f1f" class="a sip"/>
<g class="scratch"><rect x="560" y="318" width="320" height="76" rx="38" fill="#e9a27f" stroke="#1d1410" stroke-width="4"/><rect x="566" y="326" width="64" height="60" rx="26" fill="#ffe7df" stroke="#1d1410" stroke-width="3"/></g>
<text x="640" y="250" font-size="50" fill="#ff4f2e" stroke="#fff" stroke-width="8" text-anchor="middle" transform="rotate(6 640 250)">SCRITCH!</text>`},
{t:'Egg o\'clock',bg:'#ffe9b3',
line:"Egg o'clock! I glue each baby to a hair, snug and close to your warm scalp. My glue is so strong it LAUGHS at your shampoo. Ha. Ha. Ha.",
facts:['A female lays about 6 eggs, called nits, a day.','Nits are glued within about 6 mm (¼ in) of the scalp, where it\'s warmest.','They\'re yellow-white teardrops. Unlike dandruff, they don\'t flick off.'],
svg:()=>{const xs=[170,270,370,470,570];let n='';xs.forEach((x,i)=>{[0,1].forEach(j=>{if(i==2&&j==0)return;n+=`<g transform="translate(${x+3+(j?6:-6)} ${336-j*26})"><ellipse class="pop" style="animation-delay:${(i*2+j)*.45}s" rx="8" ry="13" fill="#f6efd9" stroke="#8b7a5a" stroke-width="3" transform="rotate(${j?12:-12})"/></g>`})});
return `<rect width="800" height="450" fill="#ffe9b3"/>${strands(xs,365,-20,'#3b2416',12)}${scalp(365)}${n}${L(370,240,1.5,-90,'wig')}
<g stroke="#ff4f2e" stroke-width="5" stroke-linecap="round"><path d="M690 365 V300"/><path d="M675 365 h30"/><path d="M675 300 h30"/></g><text x="690" y="285" font-size="32" fill="#1d1410" stroke="#ffe9b3" stroke-width="6" text-anchor="middle">6 mm</text>`}},
{t:'Family reunion',bg:'#b8f0dc',
line:"The family grows FAST, darling! My eggs hatch in about a week, my kids shed their skin three times, and before you know it they're laying eggs too. It's a louse party!",
facts:['Eggs hatch in about 8–9 days.','Babies (nymphs) molt 3 times and are adults about 9–12 days after hatching.','An adult can live about 30 days on a head.'],
svg:()=>{const xs=[150,275,400,525,650],lab=['Egg','Baby','Teen','Big kid','Adult'],sc=[0,.34,.48,.62,.82];
return `<rect width="800" height="450" fill="#b8f0dc"/><path d="M150 225 H650" stroke="#1d1410" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/><path d="M650 290 Q400 430 150 290" stroke="#1d1410" stroke-width="5" fill="none" stroke-dasharray="4 14" stroke-linecap="round"/><path d="M168 300 l-20 -12 l2 24" fill="none" stroke="#1d1410" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`+
xs.map((x,i)=>`<circle cx="${x}" cy="225" r="52" fill="#fff" stroke="#1d1410" stroke-width="4"/>`+(i?L(x,225,sc[i],-20,''):`<ellipse cx="${x}" cy="225" rx="16" ry="24" fill="#f6efd9" stroke="#8b7a5a" stroke-width="4"/>`)+`<text x="${x}" y="150" font-size="28" text-anchor="middle" fill="#1d1410" stroke="#b8f0dc" stroke-width="6">${lab[i]}</text>`).join('')+
`<g class="hop"><circle cx="150" cy="225" r="64" fill="none" stroke="#ff4f2e" stroke-width="7"/></g><text x="400" y="385" font-size="26" text-anchor="middle" fill="#1d1410" stroke="#b8f0dc" stroke-width="6">and round again</text>`}},
{t:'THE COMB',bg:'#3b2416',
line:"NOOOOO! Not the fine-tooth NIT COMB! My arch-nemesis! Its teeth are closer together than I am wide! Run, kids, RUUUUN!",
facts:['A fine-tooth nit comb pulled through wet, conditioned hair removes lice and nits.','Pharmacy treatments work too. Follow the label exactly.','Most are repeated after about 7–9 days to catch any late hatchers.'],
svg:()=>`<rect width="800" height="450" fill="#3b2416"/>${strands([80,190,300,410,520,630,740],-20,470,'#8a5a35',18)}<g class="fling">${L(410,230,1.8,-90,'')}</g>
<text class="shout" x="560" y="200" font-size="58" fill="#ffe14d" stroke="#1d1410" stroke-width="8" transform="rotate(-6 560 200)">NOOOO!</text>
<g class="comb"><rect x="120" y="-70" width="560" height="56" rx="14" fill="#ff4f2e" stroke="#1d1410" stroke-width="5"/>${[...Array(34)].map((_,i)=>`<rect x="${136+i*16}" y="-18" width="8" height="74" rx="3" fill="#ff4f2e" stroke="#1d1410" stroke-width="2.5"/>`).join('')}</g>`},
{t:'Pillow exile',bg:'#1f2a5a',
line:"Fell onto a pillow. No head. No lunch. I give it a day, MAYBE two, before I dramatically fade away. Tell my story. Tell them Lou was here...",
facts:['Away from a head, lice usually die within 1–2 days.','No need to fumigate: wash recent pillowcases and hats in hot water, or seal them in a bag for 2 weeks.','Lice don\'t care if hair is clean or dirty. Getting them says nothing about hygiene.'],
svg:()=>`<rect width="800" height="450" fill="#1f2a5a"/><circle cx="660" cy="90" r="46" fill="#fff6a8"/><circle cx="680" cy="78" r="44" fill="#1f2a5a"/>`+[[90,70],[200,40],[320,95],[480,50],[560,130],[740,190],[130,160]].map(([x,y],i)=>`<circle class="twinkle" style="animation-delay:${i*.3}s" cx="${x}" cy="${y}" r="3.5" fill="#fff"/>`).join('')+
`<rect x="-20" y="330" width="840" height="140" fill="#3a5bd9"/><rect x="170" y="225" width="460" height="140" rx="70" fill="#f4f1ff" stroke="#1d1410" stroke-width="5"/><path d="M230 300 q170 30 340 0" stroke="#d9d2f2" stroke-width="5" fill="none"/>
<g class="fade">${L(400,248,1.1,185,'')}</g>`+[0,1,2].map(i=>`<text class="zz" style="animation-delay:${i}s" x="460" y="220" font-size="${30+i*6}" fill="#fff">z</text>`).join('')}
];


window.S=S;window.L=L;
