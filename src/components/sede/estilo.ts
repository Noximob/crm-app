/** Estilo da Sede. Fica em string porque o jogo é uma peça fechada: o mesmo
 *  componente roda no CRM e no protótipo, sem depender do Tailwind.
 *  Linguagem: a do CRM (o kit GX da Alumma, no fim deste arquivo): vidro escuro,
 *  borda fina, rosa neon na ação e dourado na moeda. O mundo 3D fica colorido. */
export const CSS_SEDE = `
.sd{--tinta:#2b2a3d;--papel:#fbf6ec;--linha:#e6dbc8;--sol:#f5c451;--solb:#b98518;--rosa:#e0607e;--cor:#ffd04a;position:absolute;inset:0;overflow:hidden;background:#bfe6ff;color:var(--tinta);font:500 15px/1.45 Inter,system-ui,sans-serif;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.sd *{box-sizing:border-box}
.sd :where(h1,h2,h3,p,ol,ul,dl,dd){margin:0;padding:0}
.sd :where(ol,ul){list-style:none}
.sd :where(h1,h2,h3),.sd .d{font-family:Rajdhani,'Arial Narrow',sans-serif;font-weight:700;font-variant-numeric:tabular-nums}
.sd :where(button){font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0;text-align:inherit}
.sd :where(button:disabled){cursor:default}
.sd :focus-visible{outline:3px solid var(--rosa);outline-offset:2px}
.sd-mundo,.sd-tela,.sd-textos{position:absolute;inset:0}
.sd-tela{width:100%;height:100%;touch-action:none;display:block}
.sd-pixel{image-rendering:pixelated}
.sd-textos{pointer-events:none;overflow:hidden}
.sd-textos>div{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform}
.sd-nome{font:600 12px/1 Inter,sans-serif;padding:4px 8px;border-radius:8px;background:rgba(45,36,64,.86);color:#fff}
.sd-nome.sd-eu{background:var(--sol);color:var(--tinta)}
.sd-nome.sd-cliente{background:#4fb4ff;color:#04203a}
.sd-nome.sd-nega{background:#211d20;color:#f2c14e;font-size:11px}
.sd-veu{position:absolute;inset:0;background:#0d0b12;opacity:0;pointer-events:none;transition:opacity .2s ease;z-index:3}
.sd-veu.on{opacity:1}
.sd-ic.sd-ic-mapa{width:auto!important;padding:0 14px 0 10px!important;gap:6px;display:inline-flex;align-items:center;font-weight:800;font-size:14px}
.sd-ic.sd-ic-mapa span{line-height:1}
.sd-nome.sd-janete{background:var(--rosa);color:#3a0019}
.sd-nome>b{display:inline-grid;place-items:center;min-width:17px;height:17px;margin:-3px 5px -3px -4px;padding:0 3px;border-radius:6px;background:var(--sol);color:var(--tinta);font:700 13px/1 Rajdhani,sans-serif}
.sd-nome.sd-eu>b{background:var(--tinta);color:var(--sol)}
.sd-cli{background:#fff;color:var(--tinta);border-bottom:3px solid var(--b)}
.sd-cli.vip{background:#fff3cf}
.sd-chefe{font:700 17px/1.1 Rajdhani,'Arial Narrow',sans-serif;background:var(--tinta);color:#fff;border-radius:14px;padding:9px 14px 11px;text-align:center}
.sd-chefe b{display:block;margin-bottom:6px}
.sd-chefe span{display:block;height:10px;border-radius:6px;background:rgba(255,255,255,.2);overflow:hidden}
.sd-chefe i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#ff8a3d,#ffd04a);transition:width .6s}
.sd-balao{font:600 14px/1.3 Inter,sans-serif;background:#fff;color:var(--tinta);padding:9px 13px;border-radius:15px;box-shadow:0 4px 0 rgba(45,36,64,.22);opacity:0;transition:opacity .2s;max-width:230px;white-space:normal!important;width:max-content}
.sd-balao.on{opacity:1}
.sd-balao:after{content:'';position:absolute;left:50%;bottom:-6px;width:13px;height:13px;background:#fff;transform:translateX(-50%) rotate(45deg);border-radius:3px}
.sd-placa{font:700 15px/1 Rajdhani,'Arial Narrow',sans-serif;padding:5px 11px 4px;border-radius:6px;background:var(--tinta);color:#fff;border:3px solid #fff}
.sd-nome small{display:block;font:500 11px/1.1 Inter,sans-serif;opacity:.85;margin-top:3px;text-align:center}
.sd-sobe{font:700 27px/1 Rajdhani,'Arial Narrow',sans-serif;color:var(--sol);-webkit-text-stroke:5px var(--tinta);paint-order:stroke fill}
.sd-sobe.sd-info{color:#fff}
.sd-textos>.sd-dica3d{pointer-events:auto;display:flex;align-items:center;gap:7px;padding:5px 12px 5px 5px!important;border-radius:12px;background:var(--sol)!important;color:var(--tinta)!important;font:700 14px/1 Inter,sans-serif;box-shadow:0 3px 0 var(--solb),0 8px 18px rgba(30,20,50,.3);cursor:pointer;animation:sd-dica 1.4s ease-in-out infinite}
.sd-dica3d kbd{font:800 13px/1 Inter,sans-serif;background:var(--tinta);color:#fff;border-radius:7px;padding:5px 7px}
.sd.toque .sd-textos>.sd-dica3d{display:none!important}
@keyframes sd-dica{50%{margin-top:-5px}}

.sd-bt{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:10px 20px!important;border-radius:16px;background:var(--sol)!important;color:var(--tinta)!important;font-weight:700!important;text-align:center!important;box-shadow:0 5px 0 var(--solb),inset 0 2px 0 rgba(255,255,255,.55);transition:transform .08s,box-shadow .08s,filter .15s}
.sd-bt:hover:not(:disabled){filter:brightness(1.05)}
.sd-bt:active:not(:disabled){transform:translateY(4px);box-shadow:0 1px 0 var(--solb),inset 0 2px 0 rgba(255,255,255,.55)}
.sd-bt:disabled{background:#e6dccb!important;color:#8b8199!important;box-shadow:0 5px 0 #cfc3ae}
.sd-bt.sec{background:#fff!important;box-shadow:0 5px 0 #d9ccb6,inset 0 0 0 2px var(--linha)}
.sd-bt.sec:active{box-shadow:0 1px 0 #d9ccb6,inset 0 0 0 2px var(--linha)}
.sd-bt.peq{min-height:40px;padding:6px 14px!important;border-radius:13px;font-size:14px;box-shadow:0 4px 0 var(--solb),inset 0 2px 0 rgba(255,255,255,.5)}
.sd-bt.sec.peq{box-shadow:0 4px 0 #d9ccb6,inset 0 0 0 2px var(--linha)}

.sd-chapa{background:var(--tinta);color:#fff;border-radius:18px;box-shadow:0 5px 0 rgba(45,36,64,.28)}
.sd-topo{position:absolute;left:14px;right:14px;top:14px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto) minmax(0,1fr);gap:12px;align-items:start;pointer-events:none}
.sd-topo>*{pointer-events:auto}
.sd-esq{justify-self:start;display:grid;gap:7px;justify-items:start}
.sd-recursos{display:flex;align-items:center;gap:13px;padding:7px 13px;font-size:14px;font-weight:600;border-radius:14px}
.sd-recursos .energia{display:flex;gap:3px}
.sd-recursos .energia i{width:9px;height:17px;border-radius:3px;background:rgba(255,255,255,.2);transform:skewX(-12deg)}
.sd-recursos .energia i.on{background:#ff9a4a}
.sd-recursos .seq{color:#ffc79a}
.sd-moeda{display:inline-flex;align-items:center;gap:6px;font:700 19px/1 Rajdhani,sans-serif}
.sd-moeda>i{width:17px;height:17px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffeeb8,#f3b93a 60%,#b98518);flex:none}
.so-leitor{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.sd-eu-card{display:flex;align-items:center;gap:12px;padding:8px 16px 9px 9px!important;text-align:left}
.sd-eu-card .rosto{position:relative;flex:none}
.sd-eu-card .rosto b{position:absolute;right:-5px;bottom:-4px;min-width:24px;height:24px;border-radius:9px;background:var(--sol);color:var(--tinta);display:grid;place-items:center;font:700 15px/1 Rajdhani,sans-serif;border:2px solid var(--tinta)}
.sd-eu-card .n{font-size:14px;font-weight:600;line-height:1.2}
.sd-eu-card .n span{color:#cfc2e6;font-weight:500}
.sd-pts{display:flex;align-items:baseline;gap:6px}
.sd-pts .d{font-size:30px;line-height:.95}
.sd-pts small{font-size:13px;color:#cfc2e6}
.sd-pts.pula .d{animation:sd-pula .45s}
@keyframes sd-pula{35%{transform:scale(1.35);color:var(--sol)}}
.sd-barra{height:8px;border-radius:6px;background:rgba(255,255,255,.18);overflow:hidden}
.sd-barra i{display:block;height:100%;border-radius:6px;background:var(--b,var(--sol));transition:width .7s cubic-bezier(.2,.8,.3,1)}
.sd-papel .sd-barra{background:#efe4d1}
.sd-eu-card .sd-barra{width:132px;height:6px;margin-top:5px}
.sd-obj{display:flex;align-items:center;gap:11px;padding:7px 8px 7px 9px!important;max-width:470px;text-align:left}
.sd-obj>svg{flex:none}
.sd-obj p{font-weight:600;font-size:15px;line-height:1.25}
.sd-obj small{display:block;color:#ffb3d3;font-size:13px;font-weight:600}
.sd-obj .sd-bt{flex:none;margin-left:4px}
.sd-ferr{justify-self:end;display:flex;gap:7px}
.sd-ic{position:relative;min-width:46px;height:46px;padding:0 12px!important;border-radius:15px;background:var(--tinta)!important;color:#fff!important;box-shadow:0 4px 0 rgba(45,36,64,.28);display:grid!important;place-items:center;font-weight:700!important;font-size:15px!important}
.sd-ic:hover{background:#44365f!important}
.sd-ic[aria-pressed=true]{background:var(--sol)!important;color:var(--tinta)!important}
.sd-ic svg{width:22px;height:22px}
.sd-ic .bolha{position:absolute;right:-5px;top:-6px;min-width:20px;height:20px;border-radius:9px;background:#e5533d;color:#fff;font:700 13px/20px Inter,sans-serif;text-align:center;padding:0 5px}
.sd-casa{position:absolute;left:14px;top:192px;width:226px;padding:11px 14px 14px;font-size:13px}
.sd-casa .tit{font:700 16px/1 Rajdhani,sans-serif;color:var(--sol);margin:0 0 8px}
.sd-casa ul+.tit{margin-top:13px}
.sd-missoes li{display:grid;grid-template-columns:16px 1fr auto;gap:8px;align-items:start;line-height:1.3;color:#e6e0ef}
.sd-missoes li i{width:15px;height:15px;border-radius:5px;border:2px solid rgba(255,255,255,.45);margin-top:1px}
.sd-missoes li.ok{color:#a9dfbd}
.sd-missoes li.ok i{background:#3fae74;border-color:#3fae74}
.sd-missoes li.bau{color:#f3d58f}
.sd-missoes li span{display:block!important;margin:0!important;color:inherit!important}
.sd-casa li+li{margin-top:9px}
.sd-casa span{display:flex;justify-content:space-between;margin-bottom:5px;color:#ddd2ee}
.sd-casa b{color:#fff;font:700 16px/1 Rajdhani,sans-serif}
.sd-feed{position:absolute;right:14px;top:74px;width:min(290px,58vw);display:grid;gap:7px;justify-items:end;pointer-events:none}
.sd-feed div{background:var(--tinta);color:#fff;border-radius:13px;padding:8px 13px;font-size:14px;font-weight:500;animation:sd-chega .3s both}
.sd-feed .quente{background:var(--sol);color:var(--tinta);font-weight:600}
@keyframes sd-chega{from{opacity:0;transform:translateX(24px)}}
.sd-baixo{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);z-index:2;display:grid;gap:10px;justify-items:center;width:max-content;max-width:calc(100% - 520px)}
.sd-usar{font-size:19px!important;padding:13px 26px!important;animation:sd-sobe .25s both}
@keyframes sd-sobe{from{opacity:0;transform:translateY(18px)}}
.sd-lugar{display:flex;align-items:center;gap:9px;padding:8px 15px;font-size:14px;border-radius:14px}
.sd-lugar i,.sd-chips i{width:10px;height:10px;border-radius:50%;flex:none}
.sd-voz{display:flex;align-items:center;gap:12px;padding:7px 9px 7px 14px;font-size:14px;border-radius:16px}
.sd-voz .on{width:10px;height:10px;border-radius:50%;background:#3fd07f;flex:none}
.sd-voz .caras{display:flex;gap:5px}
.sd-voz .caras i{border-radius:12px;line-height:0;border:3px solid transparent}
.sd-voz .caras i.fala{border-color:#3fd07f}
.sd-usar kbd{font:700 14px/1 Inter,sans-serif;background:rgba(45,36,64,.16);border-radius:7px;padding:6px 9px}
.sd-dica{padding:9px 16px;font-size:14px;border-radius:14px;text-align:center}
.sd-gestos{position:absolute;right:14px;bottom:20px;display:flex;gap:7px}
.sd-mini{position:absolute!important;left:14px;bottom:20px;padding:7px!important;border-radius:18px;line-height:0}
.sd-mini canvas{border-radius:12px;display:block}
.sd-alav{position:absolute;left:20px;bottom:26px;width:128px;height:128px;border-radius:50%;background:rgba(45,36,64,.36);border:3px solid rgba(255,255,255,.55);touch-action:none}
.sd-alav i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px;border-radius:50%;background:var(--sol);box-shadow:0 4px 0 var(--solb)}
.sd-nivel{position:absolute;left:50%;top:27%;transform:translateX(-50%);z-index:4;pointer-events:none;text-align:center;padding:16px 40px 18px;border:4px solid var(--sol);animation:sd-nivel 3.4s both;white-space:nowrap}
.sd-nivel b{display:block;font:700 52px/.95 Rajdhani,sans-serif;color:var(--sol)}
.sd-nivel span{font-size:17px;font-weight:600}
@keyframes sd-nivel{0%{opacity:0;transform:translateX(-50%) scale(.6)}9%{opacity:1;transform:translateX(-50%) scale(1.08)}14%,85%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) translateY(-24px)}}

.sd-fundo{position:absolute;inset:0;z-index:5;display:grid;place-items:center end;padding:16px}
.sd-papel{background:var(--papel);color:var(--tinta);border-radius:28px;box-shadow:0 8px 0 rgba(45,36,64,.25),0 22px 50px rgba(45,36,64,.28);user-select:text;-webkit-user-select:text}
.sd-painel{position:relative;width:min(484px,100%);max-height:100%;display:flex;flex-direction:column;border:4px solid var(--cor);animation:sd-abre .26s cubic-bezier(.2,1.3,.4,1) both}
@keyframes sd-abre{from{opacity:0;transform:translateX(46px) scale(.97)}}
.sd-painel>header{flex:none;display:flex;align-items:center;gap:12px;padding:14px 14px 12px 20px;border-radius:22px 22px 0 0;background:var(--tinta);color:#fff;background-image:radial-gradient(circle,rgba(255,255,255,.95) 0 2.4px,transparent 2.8px);background-size:22px 14px;background-position:4px 0;background-repeat:repeat-x}
.sd-painel h2{font-size:30px;line-height:1}
.sd-painel header small{display:block;font-size:13px;color:#d3c7e8;margin-top:3px;font-weight:500}
.sd-painel header>div{flex:1;min-width:0}
.sd-fecha{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.14)!important;color:#fff!important;flex:none;font-size:20px!important;text-align:center!important}
.sd-fecha:hover{background:rgba(255,255,255,.26)!important}
.sd-corpo{padding:18px 20px 22px;overflow:auto;overscroll-behavior:contain}
.sd-corpo>*+*{margin-top:14px}
.sd-corpo h3{font-size:20px;line-height:1.1}
.sd-corpo .leve{color:#665a7a;font-size:14px}
.sd-bloco{background:#fff;border:2px solid var(--linha);border-radius:18px;padding:13px 15px}
.sd-bloco>*+*{margin-top:9px}
.sd-fala{position:relative;background:#fff;border:2px solid var(--linha);border-radius:20px 20px 20px 5px;padding:13px 16px;font-weight:600;font-size:17px;line-height:1.35}
.sd-quem{display:flex;gap:12px;align-items:flex-end}
.sd-quem>svg{flex:none}
.sd-quem .sd-fala{flex:1}
.sd-acoes{display:flex;flex-wrap:wrap;gap:10px;padding-bottom:3px}
.sd-lista{display:grid;gap:7px}
.sd-lados{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#efe9f6;border-radius:14px;padding:4px;margin:10px 0}
.sd-lados button{min-height:42px;border-radius:11px;font-weight:700;font-size:15px;color:#4d4560}
.sd-lados button[aria-selected=true]{background:#fff;color:var(--tinta);box-shadow:0 2px 8px rgba(40,30,60,.14)}
.sd-grupo{margin-top:10px}.sd-grupo h4{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7a6f8c;margin:0 0 6px}
.sd-lista li{display:flex;align-items:center;gap:11px;background:#fff;border:2px solid var(--linha);border-radius:15px;padding:8px 13px}
.sd-lista li.eu{background:#fff0c2;border-color:var(--sol)}
.sd-lista li.feito{background:#e4f9ec;border-color:#9fdcb9}
.sd-lista li>div{flex:1;min-width:0}
.sd-lista li small{display:block;font-size:13px;color:#665a7a}
.sd-lista .d{font-size:21px;line-height:1}
.sd-lista .n{width:28px}
.sd-passos{display:grid;gap:10px;counter-reset:p}
.sd-passos li{counter-increment:p;display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:center;background:#fff;border:2px solid var(--linha);border-radius:18px;padding:11px 13px}
.sd-passos li:before{content:counter(p);width:34px;height:34px;border-radius:12px;background:var(--tinta);color:#fff;display:grid;place-items:center;font:700 20px/1 Rajdhani,sans-serif}
.sd-passos li:first-child{border-color:var(--rosa)}
.sd-passos li:first-child:before{background:var(--rosa);color:#3a0019}
.sd-passos b{display:block;line-height:1.25}
.sd-passos small{font-size:13px;color:#665a7a;display:block;margin-top:2px}
.sd-chips{display:flex;flex-wrap:wrap;gap:8px}
.sd-chips button,.sd-chips a{display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:6px 14px!important;border-radius:13px;background:#fff;border:2px solid var(--linha);font-weight:600;font-size:14px;color:inherit;text-decoration:none}
.sd-chips button:hover:not(:disabled){border-color:var(--tinta)}
.sd-chips [aria-pressed=true]{background:var(--tinta);color:#fff;border-color:var(--tinta)}
.sd-cx{width:100%;height:50px;border-radius:15px;border:2px solid var(--linha);padding:0 15px;font:600 17px Inter,sans-serif;background:#fff;color:var(--tinta);user-select:text;-webkit-user-select:text}

.sd-ferr{grid-column:-2/-1;justify-self:end}
.sd-lista li.destaque{border-color:var(--sol);background:#fff6dc}
.sd-duas{display:grid;grid-template-columns:1fr 1fr;gap:9px}.sd-duas .sd-bt{font-size:19px!important;padding-inline:8px!important}
.sd-passeio{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);z-index:4;width:min(560px,calc(100% - 28px));padding:15px 20px 20px;border:4px solid var(--tinta);overflow:hidden;animation:sd-abre .3s cubic-bezier(.2,1.1,.4,1) both}
.sd-passeio small{font-weight:600;color:#665a7a}
.sd-passeio h2{font-size:29px;line-height:1.05;margin:2px 0 5px}
.sd-passeio p{font-size:16px;line-height:1.4}
.sd-passeio .sd-acoes{margin-top:12px}
.sd-passeio>i{position:absolute;left:0;bottom:0;height:6px;width:100%;background:var(--sol);transform:scaleX(0);transform-origin:left}
.sd-passeio>i.anda{animation:sd-fio linear both}@keyframes sd-fio{to{transform:scaleX(1)}}
.sd-depo{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer}
.sd-depo>i{height:9.5vh;background:#0d0e12;flex:none;animation:sd-tarja .35s ease-out both}.sd-depo>i:last-child{animation-name:sd-tarja2}
@keyframes sd-tarja{from{transform:translateY(-100%)}}@keyframes sd-tarja2{from{transform:translateY(100%)}}
.sd-depo p{margin:auto auto 4.5vh;max-width:min(30ch,86vw);text-align:center;font:600 clamp(21px,2.5vw,33px)/1.28 Inter,sans-serif;color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.75),0 0 18px rgba(0,0,0,.55);text-wrap:balance;animation:sd-legenda .3s .45s both}
.sd-depo p b{display:block;font:700 17px/1 Rajdhani,sans-serif;color:var(--sol);margin-bottom:9px}
@keyframes sd-legenda{from{opacity:0}}
.sd-nome.sd-fora{background:rgba(43,42,61,.62);color:#e9e4da}
.sd-nome.sd-fora::after{content:'z z z';position:absolute;left:100%;top:-13px;margin-left:3px;font:700 13px/1 Rajdhani,sans-serif;color:#fff;letter-spacing:2px;white-space:nowrap;animation:sd-ronco 2.6s ease-in-out infinite}
@keyframes sd-ronco{0%{opacity:0;transform:translate(-4px,5px)}50%{opacity:.95}100%{opacity:0;transform:translate(9px,-9px)}}
.sd-nome.sd-folga{background:#f5c451;color:#2b2a3d}.sd-nome.sd-folga::after{content:none}
.sd-jeito{display:flex;gap:10px;align-items:flex-start}.sd-jeito i{width:13px;height:13px;border-radius:50%;flex:none;margin-top:4px}
.sd-mapa .lugares{grid-template-columns:1fr 1fr!important}
.sd-mapa svg.planta .sala{filter:saturate(.66)}
.sd-mini canvas{filter:saturate(.7)}
.sd-fundo.baixo{place-items:end center;pointer-events:none}
.sd-rende{display:inline-block;background:#fff0c9;border-radius:11px;padding:6px 12px;font-weight:600;font-size:14px}
.sd-saldo{display:flex;align-items:center;gap:14px;font-size:14px;color:#665a7a}
.sd-saldo .sd-moeda{font-size:30px;color:var(--tinta)}.sd-saldo .sd-moeda>i{width:25px;height:25px}
.sd-clima{display:flex;gap:12px;align-items:flex-start;background:#fff;border:2px solid var(--linha);border-left:7px solid var(--t);border-radius:14px;padding:11px 14px}
.sd-clima i{display:none}
.sd-album{display:grid;grid-template-columns:repeat(4,1fr);gap:13px;padding:16px;overflow:auto}
.sd-album article{background:#fff;border:2px solid var(--linha);border-radius:18px;padding:0 13px 13px;font-size:14px;line-height:1.35}
.sd-album .foto{margin:0 -13px 10px;height:148px;border-radius:16px 16px 0 0;background:var(--b);display:grid;place-items:end center;overflow:hidden}
.sd-album img{width:162px;height:162px;margin-bottom:-12px}
.sd-album h3{font-size:22px;line-height:1}
.sd-album p+p{margin-top:6px}.sd-album .tipo{margin:3px 0 0}
.sd-album .conta{font-weight:600}
.sd-album .falta .foto{background:#d9d0c1}.sd-album .falta img{filter:brightness(0);opacity:.2}.sd-album .falta{color:#665a7a}
.sd-mapa header>span{font-weight:600;color:#d3c7e8}
.sd-mapa .predios li{display:grid;grid-template-columns:1fr auto;gap:4px 10px;padding:5px 12px;font-weight:600;font-size:14px}
.sd-mapa .predios .sd-barra{grid-column:1/-1;background:var(--linha)}
.sd-cel{position:absolute;right:14px;top:74px;bottom:18px;z-index:4;width:352px;display:flex;flex-direction:column;background:var(--papel);border:9px solid var(--tinta);border-radius:34px;overflow:hidden;box-shadow:0 14px 34px rgba(43,42,61,.35);animation:sd-abre .26s cubic-bezier(.2,1.1,.4,1) both;user-select:text;-webkit-user-select:text}
.sd-cel nav{display:flex;gap:4px;padding:5px 6px 9px;background:var(--tinta);color:#fff}
.sd-cel nav button{flex:1;min-height:42px;border-radius:13px;font-weight:600;font-size:14px;text-align:center;color:#d8d2e4}
.sd-cel nav button[aria-pressed=true]{background:rgba(255,255,255,.16);color:#fff}
.sd-cel nav .x{flex:0 0 42px;font-size:17px}
.sd-cel .canais{display:flex;gap:6px;padding:10px 12px 8px;overflow-x:auto;scrollbar-width:none;border-bottom:2px solid var(--linha)}
.sd-cel .canais button{flex:none;padding:7px 12px;border-radius:11px;font-weight:600;font-size:13px;background:#fff;border:2px solid var(--linha)}
.sd-cel .canais [aria-pressed=true]{background:var(--sol);border-color:var(--sol)}
.sd-cel .msgs{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:5px;font-size:14px}
.sd-cel .msgs>div{max-width:84%;align-self:flex-start}
.sd-cel .msgs b{display:block;font-size:12px;margin:7px 0 2px 3px;color:#665a7a}
.sd-cel .msgs span{display:inline-block;background:#fff;border:2px solid var(--linha);border-radius:5px 15px 15px 15px;padding:7px 11px;line-height:1.35;overflow-wrap:anywhere}
.sd-cel .msgs .minha{align-self:flex-end}.sd-cel .msgs .minha span{background:#ffe9b3;border-color:#f3cf79;border-radius:15px 15px 5px 15px}
.sd-cel .vazio{color:#665a7a;text-align:center;margin:auto!important;max-width:24ch}
.sd-cel .prontas{display:flex;gap:6px;overflow-x:auto;padding:0 12px 9px;scrollbar-width:none}
.sd-cel .prontas button{flex:none;padding:7px 12px;border-radius:11px;background:#efe6d6;font-size:13px;font-weight:600}
.sd-cel form,.sd-cel .linha{display:flex;gap:8px;padding:0 12px 14px}.sd-cel .linha{padding:0}
.sd-cel form input{flex:1;min-width:0;height:44px;border-radius:13px;border:2px solid var(--linha);padding:0 13px;font:500 15px Inter,sans-serif;background:#fff;color:var(--tinta)}
.sd-cel .linha .sd-cx{height:44px;font-size:15px}
.sd-cel .rola{flex:1;overflow:auto;padding:15px 14px 18px;display:grid;gap:11px;align-content:start}
.sd-cel .rola h3{font-size:20px;line-height:1;margin-top:5px}
.sd-cel .leve,.sd-corpo .leve{color:#665a7a;font-size:14px}
.sd-cel .ponto{position:relative;line-height:0}.sd-cel .ponto i{position:absolute;right:-3px;bottom:-3px;width:13px;height:13px;border-radius:50%;border:2px solid #fff}
.sd-chips.quatro{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.sd-chips.quatro button{justify-content:center;padding:6px 4px!important;font-size:13px}
.sd-janela .abas span{align-self:center;color:#ddd2ee;font-size:14px}
.sd.com-cel .sd-feed{right:380px}
.sd-entra{position:absolute;inset:0;z-index:5;display:grid;align-items:center;justify-items:start;padding:20px clamp(16px,5vw,76px);overflow:auto;pointer-events:none}
.sd-entra>div{pointer-events:auto;width:min(416px,100%)}
.sd-titulo{font-size:clamp(60px,7.6vw,92px);line-height:.8;color:var(--sol);-webkit-text-stroke:14px var(--tinta);paint-order:stroke fill;letter-spacing:-.01em;filter:drop-shadow(0 7px 0 rgba(45,36,64,.35));margin-bottom:14px!important}
.sd-entra .sd-papel{padding:15px 20px 18px;border:4px solid var(--tinta)}
.sd-entra .sd-papel>*+*{margin-top:11px}
.sd-campo>label,.sd-campo>span{display:block;font-size:14px;font-weight:600;margin-bottom:4px}
.sd-cores{display:flex;flex-wrap:wrap;gap:8px}
.sd-cores button{width:36px;height:36px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px var(--linha)}
.sd-cores [aria-pressed=true]{box-shadow:0 0 0 3px var(--tinta)}
.sd-entra .sd-bt{width:100%;font-size:21px;min-height:54px}
.sd-entra .sd-cx{height:44px}

.sd-mapa{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:16px;background:rgba(45,36,64,.55)}
.sd-mapa>section{width:min(1240px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden;border:4px solid var(--tinta)}
.sd-mapa header{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 20px;background:var(--tinta);color:#fff}
.sd-mapa header h2{font-size:28px;flex:1}
.sd-mapa .dentro{display:grid;grid-template-columns:1.9fr 1fr;gap:16px;padding:16px;overflow:auto}
.sd-mapa svg.planta{width:100%;height:auto;max-height:calc(100dvh - 128px);display:block;border-radius:18px}
.sd-mapa svg.planta g[role=button]{cursor:pointer;outline-offset:1px}
.sd-mapa svg.planta g[role=button]:hover rect{stroke-width:.55}
.sd-mapa ul{display:grid;gap:1px;align-content:start}
.sd-mapa li button{display:grid;grid-template-columns:16px 1fr auto;gap:11px;align-items:center;width:100%;padding:4px 12px;border-radius:12px;min-height:36px;border:2px solid transparent;font-weight:600}
.sd-mapa li button:hover{background:#fff;border-color:var(--linha)}
.sd-mapa li i{width:16px;height:16px;border-radius:6px}
.sd-mapa li small{font-size:13px;font-weight:500;color:#665a7a}

.sd-janela{position:absolute;inset:0;z-index:7;display:grid;padding:16px;background:rgba(45,36,64,.5)}
.sd-janela>section{display:flex;flex-direction:column;overflow:hidden;border:4px solid var(--cor);animation:sd-janela .28s cubic-bezier(.2,1.2,.4,1) both;background:#0d0b12}
@keyframes sd-janela{from{opacity:0;transform:translateY(40px) scale(.97)}}
.sd-janela header{display:flex;align-items:center;gap:12px;padding:9px 10px 9px 18px;background:var(--tinta);color:#fff}
.sd-janela h2{font-size:26px;line-height:1}
.sd-janela header .abas{flex:1;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.sd-janela header .abas button{flex:none;padding:8px 13px!important;border-radius:12px;font-weight:600;font-size:14px;color:#ddd2ee}
.sd-janela header .abas button:hover{background:rgba(255,255,255,.1)}
.sd-janela header .abas [aria-pressed=true]{background:var(--cor);color:var(--tinta)}
.sd-janela iframe{flex:1;width:100%;border:0;background:#0d0b12}

@media(max-width:1180px){.sd-topo{grid-template-columns:auto 1fr}.sd-obj{grid-column:1/-1;grid-row:2;justify-self:center}.sd-casa{display:none}.sd-feed{top:264px}.sd-baixo{max-width:calc(100% - 460px)}.sd-album{grid-template-columns:repeat(3,1fr)}}
@media(max-width:760px){
.sd-mapa li button{min-height:46px}
.sd-topo{left:10px;right:10px;top:10px;gap:8px}.sd-eu-card{padding:6px 12px 7px 7px!important;gap:9px}.sd-eu-card .n span,.sd-eu-card .sd-barra{display:none}.sd-pts .d{font-size:24px}
.sd-ic{min-width:42px;height:42px;padding:0 9px!important}.sd-ferr .larga{display:none!important}
.sd-obj{justify-self:stretch;max-width:none;padding:6px 7px 6px 8px!important}.sd-obj p{flex:1;font-size:14px}.sd-obj small{display:none}
.sd-feed{top:238px;right:10px}.sd-feed div{font-size:13px}
.sd-baixo{left:auto;right:14px;bottom:40px;transform:none;justify-items:end;max-width:calc(100% - 172px)}.sd-usar{padding:16px 20px!important;font-size:17px!important}.sd-usar kbd,.sd-dica,.sd-mini,.sd-gestos,.sd-voz .caras{display:none!important}.sd-voz,.sd-lugar{flex-wrap:wrap;font-size:13px}
.sd-recursos{padding:6px 10px;gap:9px}.sd-recursos .seq{display:none}.sd-cel{left:0;right:0;top:auto;bottom:0;width:auto;height:78%;border-width:7px 0 0;border-radius:28px 28px 0 0}.sd.com-cel .sd-feed{right:10px}.sd-album{grid-template-columns:1fr 1fr;padding:10px;gap:9px}.sd-album .foto{height:120px}.sd-album img{width:132px;height:132px}
.sd-fundo{place-items:end center;padding:8px}.sd-painel{width:100%;max-height:66%}@keyframes sd-abre{from{opacity:0;transform:translateY(50px)}}
.sd-painel>header{padding:12px 12px 10px 16px}.sd-painel h2{font-size:26px}.sd-corpo{padding:14px 15px 18px}
.sd-entra{align-items:end;padding:10px}.sd-entra>div{width:100%}.sd-titulo{font-size:62px;-webkit-text-stroke-width:11px;margin:0 0 12px 6px!important}.sd-entra .sd-papel{padding:14px 15px 16px}.sd-entra .sd-papel>*+*{margin-top:11px}.sd-cores button{width:38px;height:38px}
.sd-mapa,.sd-janela{padding:0}.sd-mapa>section,.sd-janela>section{border-radius:0;border-width:0;max-height:100%;height:100%}.sd-mapa .dentro{grid-template-columns:1fr;padding:10px}
.sd-passos li{grid-template-columns:30px 1fr;padding:10px 11px}.sd-passos li .sd-bt{grid-column:2;justify-self:start}
.sd-nivel{padding:12px 26px}.sd-nivel b{font-size:40px}}
.sd-praca{display:flex;align-items:center;gap:9px;padding:6px 7px 6px 11px!important;border-radius:14px;font-size:14px;font-weight:600;color:#fff!important;background:var(--tinta)!important}
.sd-praca b{font:700 17px/1 Rajdhani,sans-serif;color:var(--sol)}.sd-praca i{font-style:normal}
.sd-praca .caras{display:flex}
.sd-praca .caras i{width:14px;height:14px;border-radius:50%;border:2px solid var(--tinta);margin-left:-5px}
.sd-praca .caras i:first-child{margin-left:0}
.sd-praca em{font-style:normal;background:var(--sol);color:var(--tinta);border-radius:10px;padding:5px 10px;font-weight:700;font-size:13px}
.sd-praca.limpa{padding:7px 12px!important;color:#a9dfbd!important}
.sd-obj .pula{background:none!important;color:#ffb3d3!important;text-decoration:underline;font-weight:600;font-size:12px;padding:0 0 0 8px!important}
.sd-obj.guia{box-shadow:0 0 0 3px var(--sol),0 5px 0 rgba(45,36,64,.28)}
.sd-missoes.claro li{color:var(--tinta)}.sd-missoes.claro li i{border-color:#cfc3ae}.sd-missoes.claro li.ok{color:#1f7a4a}.sd-missoes.claro li.bau{color:#9a6a10}
.sd-ajuda{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:16px;background:rgba(45,36,64,.55)}
.sd-ajuda>section{width:min(780px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden;border:4px solid var(--tinta)}
.sd-ajuda header{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 20px;background:var(--tinta);color:#fff}
.sd-ajuda header h2{font-size:28px;flex:1}
.sd-ajuda .dentro{display:grid;grid-template-columns:1.3fr 1fr;gap:16px 22px;padding:16px 18px 18px;overflow:auto}
.sd-ajuda .largo{grid-column:1/-1}
.sd-ajuda h3{font:700 20px/1.1 Rajdhani,sans-serif;margin:0 0 9px}
.sd-loop{display:grid;gap:9px;margin:0;padding:0;list-style:none;counter-reset:l}
.sd-loop li{counter-increment:l;display:grid;grid-template-columns:26px 1fr;gap:10px;font-size:14px;line-height:1.38}
.sd-loop li:before{content:counter(l);width:26px;height:26px;border-radius:9px;background:var(--sol);display:grid;place-items:center;font:700 16px/1 Rajdhani,sans-serif}
.sd-teclas{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;margin:0;font-size:14px;align-items:center}
.sd-teclas dt{display:flex;gap:4px;flex-wrap:wrap}
.sd-teclas kbd{font:700 12px/1 Inter,sans-serif;background:#fff;border:2px solid var(--linha);border-bottom-width:4px;border-radius:8px;padding:5px 8px;min-width:28px;text-align:center}
.sd-teclas dd{margin:0}
.sd-ajuda .rodape{display:flex;gap:10px;flex-wrap:wrap}
@media(max-width:760px){.sd-ajuda{padding:0}.sd-ajuda>section{border-radius:0;border-width:0;height:100%}.sd-ajuda .dentro{grid-template-columns:1fr}.sd-obj.guia small{display:block}.sd-praca{font-size:13px}}
@media(max-height:620px) and (min-width:761px){.sd-casa,.sd-mini{display:none}}
@media(prefers-reduced-motion:reduce){.sd *{animation:none!important;transition:none!important}}

.sd-gps{position:absolute!important;left:14px;bottom:20px;width:140px;height:140px;padding:0!important;border-radius:50%!important;background:var(--tinta)!important;box-shadow:0 0 0 4px var(--tinta),0 7px 0 rgba(45,36,64,.3);line-height:0;overflow:visible}
.sd-gps canvas{width:100%;height:100%;border-radius:50%;display:block;filter:saturate(.85)}
.sd-gps b{position:absolute;top:-7px;left:50%;transform:translateX(-50%);background:var(--sol);color:var(--tinta);font:800 11px/1 Inter,sans-serif;border-radius:7px;padding:3px 5px}
.sd.toque .sd-gps{left:auto;right:10px;bottom:auto;top:118px;width:112px;height:112px}
.sd-textos>.sd-selo{font:800 13px/1 Inter,sans-serif;padding:6px 11px;border-radius:999px;background:var(--tinta);color:#fff;box-shadow:0 3px 0 rgba(30,20,50,.35);display:flex;align-items:center;gap:6px}
.sd-textos>.sd-selo.alerta{background:#e0264a;animation:sd-pulsa 1.6s ease-in-out infinite}
.sd-textos>.sd-selo.alerta:before{content:'!';display:grid;place-items:center;width:16px;height:16px;border-radius:50%;background:#fff;color:#e0264a;font-size:12px}
@keyframes sd-pulsa{50%{box-shadow:0 3px 0 rgba(30,20,50,.35),0 0 0 7px rgba(224,38,74,.25)}}
.sd-moeda-bt{background:none!important;padding:0!important;color:inherit!important;cursor:pointer;border-radius:8px;font:inherit}
.sd-moeda-bt:hover{filter:brightness(1.18)}
.sd-ajuda header .saldo{font-weight:700;font-size:18px}
.sd-extrato{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.sd-extrato li{display:flex;justify-content:space-between;gap:10px;background:#fff;border:2px solid var(--linha);border-radius:12px;padding:8px 12px;font-size:14px}
.sd-extrato b{font:700 17px/1 Rajdhani,sans-serif;color:#1f7a4a}
.sd-tabela{width:100%;border-collapse:collapse;font-size:13.5px}
.sd-tabela th{text-align:left;font-size:12px;color:#8b8199;padding:4px 6px;border-bottom:2px solid var(--linha)}
.sd-tabela td{padding:7px 6px;border-bottom:1px solid var(--linha);vertical-align:top}
.sd-tabela td:nth-child(2){white-space:nowrap}
@media(max-width:760px){.sd-gps{display:block!important;width:104px;height:104px;left:10px;bottom:14px}.sd-tabela{font-size:12.5px}
.sd-esq{grid-template-columns:auto auto;align-items:center}.sd-esq .sd-eu-card{grid-column:1/-1}.sd-praca{padding:5px 6px 5px 9px!important}.sd-praca .caras,.sd-praca .txt{display:none}.sd-praca em{padding:4px 8px}}
@media(max-height:620px) and (min-width:761px){.sd-gps{display:block!important;width:124px;height:124px}}
/* ═══ PELE ALUMMA ═══ o mesmo kit GX das telas do CRM (globals.css): vidro escuro, borda fina, rosa neon
   na ação, dourado na moeda e no nível, Rajdhani em caixa alta nos títulos. O mundo 3D continua colorido;
   o que é janela, placar e botão fala a língua do sistema. */
.sd{--tinta:#101117;--sol:#ff1e56;--solb:#a50d35;--rosa:#ff1e56;--ouro:#e8c547;--vidro:rgba(12,13,19,.86);--borda:rgba(255,255,255,.09);--texto:#f4f5f7;--texto2:#9ca3b0;--papel:#13141b;--linha:rgba(255,255,255,.09)}
/* o placar e os chips: vidro escuro por cima da cidade */
.sd-chapa,.sd-ic,.sd-feed div,.sd-praca{background:var(--vidro)!important;color:var(--texto)!important;border:1px solid var(--borda);box-shadow:0 12px 28px -14px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.06)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.sd-ic:hover{background:rgba(40,16,26,.9)!important;border-color:rgba(255,30,86,.45)}
.sd-ic[aria-pressed=true]{background:linear-gradient(135deg,#ff1e56,#c4103f)!important;color:#fff!important;border-color:transparent}
.sd-ic .bolha{background:#ff1e56;box-shadow:0 0 12px rgba(255,30,86,.6)}
.sd-feed .quente{background:linear-gradient(90deg,rgba(255,30,86,.94),rgba(196,16,63,.94))!important;color:#fff!important;border-color:transparent}
.sd-praca em{color:#fff}.sd-praca.limpa{color:#7be0a8!important}
.sd-casa .tit{color:#ff3364;font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.sd-missoes li{color:#d8dbe2}.sd-casa span{color:var(--texto2)}
.sd-eu-card .rosto b{background:var(--ouro);color:#101117;border-color:#101117}
.sd-eu-card .n span,.sd-pts small{color:var(--texto2)}
.sd-obj small{color:#ff8fb1}.sd-obj .pula{color:#ff8fb1!important}
.sd-obj.guia{box-shadow:0 0 0 2px #ff1e56,0 0 26px rgba(255,30,86,.35)!important}
.sd-recursos .energia i.on{background:linear-gradient(180deg,#ff5c36,#ff1e56);box-shadow:0 0 8px rgba(255,30,86,.55)}
.sd-recursos .seq{color:#ffb27a}
.sd-nivel{border:1px solid rgba(232,197,71,.55)}.sd-nivel b{color:var(--ouro);text-shadow:0 0 18px rgba(232,197,71,.5)}
.sd-alav{background:rgba(12,13,19,.5);border:2px solid rgba(255,255,255,.28)}.sd-alav i{background:linear-gradient(135deg,#ff1e56,#c4103f);box-shadow:0 0 18px rgba(255,30,86,.5)}
.sd-gps{background:#101117!important;box-shadow:0 0 0 3px rgba(255,255,255,.1),0 0 0 5px rgba(255,30,86,.35),0 14px 30px -12px rgba(0,0,0,.75)}
.sd-gps b{background:#ff1e56;color:#fff}
/* botão: o rosa do CRM (o "+ Novo Lead"), sem o degrau de brinquedo */
.sd-bt{background:linear-gradient(135deg,#ff1e56,#c4103f)!important;color:#fff!important;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 10px 24px -10px rgba(255,30,86,.7);letter-spacing:.01em}
.sd-bt:hover:not(:disabled){filter:brightness(1.1)}
.sd-bt:active:not(:disabled){transform:translateY(1px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 4px 12px -6px rgba(255,30,86,.7)}
.sd-bt:disabled{background:rgba(255,255,255,.06)!important;color:#6b7280!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.sd-bt.sec{background:rgba(255,255,255,.05)!important;color:var(--texto)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.sd-bt.sec:hover:not(:disabled){background:rgba(255,255,255,.09)!important;filter:none}
.sd-bt.sec:active{box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.sd-bt.peq{border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 8px 18px -10px rgba(255,30,86,.7)}
.sd-bt.sec.peq{box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.sd-usar kbd{background:rgba(0,0,0,.28)}
/* o que flutua na cidade */
.sd-textos>.sd-dica3d{background:linear-gradient(135deg,#ff1e56,#c4103f)!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 10px 22px -8px rgba(255,30,86,.75)}
.sd-dica3d kbd{background:rgba(0,0,0,.35)}
.sd-nome{background:rgba(12,13,19,.84);color:var(--texto);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.sd-nome.sd-eu{background:linear-gradient(135deg,#ff1e56,#c4103f);color:#fff;box-shadow:0 0 14px rgba(255,30,86,.45)}
.sd-nome>b{background:var(--ouro);color:#101117}.sd-nome.sd-eu>b{background:#fff;color:#c4103f}
.sd-nome.sd-fora{background:rgba(12,13,19,.6);color:#c9ccd4}
.sd-cli{background:rgba(12,13,19,.88);color:var(--texto)}.sd-cli.vip{background:rgba(70,52,12,.92);color:#ffe9a6}
.sd-chefe{background:var(--vidro);box-shadow:inset 0 0 0 1px var(--borda)}.sd-chefe i{background:linear-gradient(90deg,#ff1e56,#ff8a3d)}
.sd-placa{background:rgba(12,13,19,.86);border:1px solid rgba(255,255,255,.18);text-transform:uppercase;letter-spacing:.06em}
.sd-sobe{-webkit-text-stroke-color:#101117}
.sd-textos>.sd-selo{background:var(--vidro);box-shadow:inset 0 0 0 1px var(--borda),0 6px 16px -8px rgba(0,0,0,.7);font-family:Rajdhani,sans-serif;font-size:14px;letter-spacing:.05em;text-transform:uppercase}
.sd-textos>.sd-selo.alerta{background:linear-gradient(90deg,#ff1e56,#c4103f)}
/* janelas: o card de vidro do CRM, com a linha acesa na cor do lugar */
.sd-papel{background:linear-gradient(160deg,#1b1c25 0%,#111218 100%);color:var(--texto);border-radius:20px;box-shadow:0 30px 60px -28px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.07)}
.sd-painel{border:1px solid rgba(255,255,255,.1)}
.sd-painel>header,.sd-mapa header,.sd-ajuda header,.sd-janela header{position:relative;background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,0));background-image:none;color:var(--texto);border-bottom:1px solid var(--borda)}
.sd-painel>header:after,.sd-janela header:after,.sd-mapa header:after,.sd-ajuda header:after{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,var(--cor),rgba(255,30,86,0) 70%);pointer-events:none}
.sd-mapa header:after,.sd-ajuda header:after{background:linear-gradient(90deg,#ff1e56,rgba(255,30,86,0) 70%)}
.sd-painel h2,.sd-mapa header h2,.sd-ajuda header h2,.sd-janela h2,.sd-passeio h2{text-transform:uppercase;letter-spacing:.04em}
.sd-painel header small,.sd-mapa header>span{color:var(--texto2)}
.sd-fecha{background:rgba(255,255,255,.06)!important;color:var(--texto)!important;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.sd-fecha:hover{background:rgba(255,30,86,.18)!important}
.sd-corpo .leve,.sd-cel .leve{color:var(--texto2)}
.sd-bloco,.sd-fala,.sd-lista li,.sd-passos li,.sd-chips button,.sd-chips a,.sd-clima,.sd-album article,.sd-extrato li{background:rgba(255,255,255,.035);border:1px solid var(--borda);color:var(--texto)}
.sd-clima{border-left:4px solid var(--t)}.sd-fala{border-radius:16px 16px 16px 4px}
.sd-lista li small,.sd-passos small,.sd-saldo,.sd-mapa li small,.sd-album .falta,.sd-passeio small,.sd-grupo h4{color:var(--texto2)}
.sd-lista li.eu,.sd-lista li.destaque{background:rgba(255,30,86,.1);border-color:rgba(255,30,86,.5)}
.sd-lista li.feito{background:rgba(58,193,124,.1);border-color:rgba(58,193,124,.45)}
.sd-passos li:before{background:rgba(255,255,255,.08);color:var(--texto)}
.sd-passos li:first-child{border-color:rgba(255,30,86,.6);box-shadow:inset 0 0 24px rgba(255,30,86,.08)}
.sd-passos li:first-child:before{background:#ff1e56;color:#fff}
.sd-chips button:hover:not(:disabled){border-color:rgba(255,30,86,.6)}
.sd-chips [aria-pressed=true]{background:#ff1e56;color:#fff;border-color:#ff1e56}
.sd-lados{background:rgba(255,255,255,.04)}.sd-lados button{color:var(--texto2)}
.sd-lados button[aria-selected=true]{background:rgba(255,30,86,.16);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,30,86,.5)}
.sd-rende{background:rgba(232,197,71,.1);color:#f3d77a;box-shadow:inset 0 0 0 1px rgba(232,197,71,.3)}
.sd-saldo .sd-moeda{color:var(--texto)}
.sd-cx{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);color:var(--texto)}
.sd-cx:focus{border-color:#ff1e56;outline:none;box-shadow:0 0 0 3px rgba(255,30,86,.2)}
.sd-cores button{border-color:#13141b;box-shadow:0 0 0 2px rgba(255,255,255,.12)}.sd-cores [aria-pressed=true]{box-shadow:0 0 0 3px #ff1e56}
.sd-papel .sd-barra{background:rgba(255,255,255,.08)}
.sd-missoes.claro li{color:var(--texto)}.sd-missoes.claro li i{border-color:rgba(255,255,255,.3)}.sd-missoes.claro li.ok{color:#7be0a8}.sd-missoes.claro li.bau{color:#f3d77a}
.sd-missoes li.ok{color:#7be0a8}.sd-missoes li.ok i{background:#3ac17c;border-color:#3ac17c}
.sd-teclas kbd{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-bottom-width:3px;color:var(--texto)}
.sd-loop li:before{background:#ff1e56;color:#fff}
.sd-extrato b{color:#7be0a8}
.sd-tabela th{color:var(--texto2);border-bottom:1px solid var(--borda)}.sd-tabela td{border-bottom:1px solid rgba(255,255,255,.05)}
.sd-album .falta .foto{background:#262833}
.sd-mapa,.sd-ajuda,.sd-janela{background:rgba(5,5,9,.6);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.sd-mapa>section,.sd-ajuda>section{border:1px solid rgba(255,255,255,.1)}
.sd-mapa li button:hover{background:rgba(255,255,255,.05);border-color:var(--borda)}
.sd-janela>section{border:1px solid rgba(255,255,255,.1);box-shadow:0 0 0 1px rgba(255,30,86,.22),0 40px 90px -30px rgba(0,0,0,.95);background:#0b0c11}
.sd-janela header .abas button{color:var(--texto2)}.sd-janela header .abas button:hover{background:rgba(255,255,255,.06)}
.sd-janela header .abas [aria-pressed=true]{background:rgba(255,30,86,.16);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,30,86,.5)}
.sd-janela .abas span{color:var(--texto2)}
.sd-janela iframe{background:#0b0c11}
.sd-passeio{border:1px solid rgba(255,255,255,.1)}.sd-passeio>i{background:linear-gradient(90deg,#ff1e56,#ff5c36)}
.sd-entra .sd-papel{border:1px solid rgba(255,255,255,.1)}
.sd-titulo{color:#fff;-webkit-text-stroke:0;text-shadow:0 0 26px rgba(255,30,86,.7),0 5px 0 rgba(0,0,0,.4);filter:none;text-transform:uppercase;letter-spacing:.02em}
/* o celular do jogo: a conversa no mesmo vidro escuro */
.sd-cel{background:#12131a;border-color:#08090d;color:var(--texto)}.sd-cel nav{background:#08090d}
.sd-cel nav button{color:var(--texto2)}.sd-cel nav button[aria-pressed=true]{background:rgba(255,30,86,.18);color:#fff}
.sd-cel .canais{border-bottom:1px solid var(--borda)}.sd-cel .canais button{background:rgba(255,255,255,.04);border:1px solid var(--borda);color:var(--texto2)}
.sd-cel .canais [aria-pressed=true]{background:#ff1e56;border-color:#ff1e56;color:#fff}
.sd-cel .msgs b{color:var(--texto2)}.sd-cel .msgs span{background:rgba(255,255,255,.05);border:1px solid var(--borda);color:var(--texto)}
.sd-cel .msgs .minha span{background:rgba(255,30,86,.16);border-color:rgba(255,30,86,.42)}
.sd-cel .prontas button{background:rgba(255,255,255,.06);color:var(--texto)}
.sd-cel form input{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);color:var(--texto)}
.sd-cel .vazio{color:var(--texto2)}
/* a janela do atendimento: quem é o cliente e o que ele paga */
.sd-atende{flex:none;display:flex;align-items:center;gap:12px;min-width:0;max-width:52%}
.sd-atende>svg{flex:none;border-radius:12px;background:rgba(255,255,255,.06)}
.sd-atende h2{font-size:22px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sd-atende small{display:block;color:var(--texto2);font-size:13px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sd-atende small b{color:var(--ouro)}
@media(max-width:760px){.sd-atende{max-width:none;flex:1}.sd-atende small{white-space:normal}.sd-janela header{flex-wrap:wrap;gap:8px}.sd-janela header .abas{order:5;flex-basis:100%}}
/* a conversa com um colega: faixa embaixo, a cidade e os dois aparecendo em cima */
.sd-conversa{pointer-events:auto;position:relative;width:min(600px,100%);padding:14px 16px 16px;animation:sd-janela .26s cubic-bezier(.2,1.2,.4,1) both}
.sd-conversa .sd-fecha{position:absolute;right:10px;top:10px}
.sd-conversa .quem{display:flex;gap:13px;align-items:center;padding-right:48px}
.sd-conversa .quem>svg{flex:none;border-radius:14px;background:rgba(255,255,255,.05)}
.sd-conversa h2{font-size:24px;line-height:1;text-transform:uppercase;letter-spacing:.04em;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.sd-conversa h2 b{font:700 12px/1 Inter,sans-serif;letter-spacing:0;text-transform:none;background:rgba(232,197,71,.14);color:#f3d77a;border-radius:7px;padding:4px 7px}
.sd-conversa .faz{color:var(--texto2);font-size:14px;margin-top:4px}
.sd-conversa .jeito{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#c9ccd4;margin-top:6px}.sd-conversa .jeito i{width:10px;height:10px;border-radius:50%;flex:none;margin-top:4px}
.sd-conversa .sd-acoes{margin-top:12px;gap:8px}.sd-conversa .sd-bt{min-height:42px;padding:8px 14px!important;font-size:14px}
/* além do E: o que mais dá pra fazer ali (a Nega, a churrasqueira) */
.sd-mais{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;max-width:470px}
.sd-mais .sd-bt{background:rgba(12,13,19,.88)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:sd-sobe .25s both}
/* reagir: o leque de gestos abre em cima do botão */
.sd-gestos{align-items:flex-end}.sd-gestos .leque{position:absolute;right:0;bottom:calc(100% + 8px);display:grid;grid-template-columns:repeat(3,46px);gap:6px}
.sd-emo{font-size:22px!important;min-width:46px!important;padding:0!important;animation:sd-sobe .2s both}
.sd-textos>.sd-balao{font-size:15px}
@media(max-width:760px){.sd-gestos{display:flex!important;right:auto;left:138px;bottom:14px;gap:6px}.sd-gestos .leque{left:0;right:auto}.sd-mais{justify-content:flex-end;max-width:100%}.sd-mais .sd-bt{min-height:38px;font-size:13px}.sd-conversa{padding:12px 13px 14px}.sd-conversa h2{font-size:21px}.sd-conversa .jeito{display:none}}
.sd.toque .sd-gestos{left:auto;right:10px;bottom:auto;top:240px;flex-direction:column}.sd.toque .sd-gestos .leque{bottom:auto;top:0;right:calc(100% + 8px)}
/* tela baixa ou estreita (o painel do app, o celular deitado): a conversa vira uma faixa fina, e o placar sai da frente */
@media(max-height:520px),(max-width:760px){.sd-conversa{padding:9px 11px 10px;border-radius:16px}.sd-conversa .quem{gap:10px;padding-right:40px}.sd-conversa .quem>svg{width:40px;height:40px}.sd-conversa h2{font-size:18px}.sd-conversa .faz{font-size:12.5px;margin-top:2px}.sd-conversa .jeito{display:none}.sd-conversa .sd-fecha{width:34px;height:34px;right:8px;top:8px;font-size:16px!important}.sd-conversa .sd-acoes{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-top:8px;gap:6px;padding-bottom:2px}.sd-conversa .sd-bt{flex:none;min-height:36px;padding:6px 12px!important;font-size:13px}
.sd.papo .sd-topo,.sd.papo .sd-casa,.sd.papo .sd-feed{opacity:0;pointer-events:none;transition:opacity .2s}}
/* tela baixa (o painel do app tem uns 350 de altura): o aviso sobe pra direita, o GPS encolhe, os botões de ação ficam livres */
@media(max-height:520px){.sd-feed{top:62px;right:10px;width:min(250px,42vw);gap:5px}.sd-feed div{padding:6px 10px;font-size:12.5px}.sd-feed div:nth-last-child(n+3){display:none}
.sd-gps{width:88px!important;height:88px!important}.sd-gestos{left:116px!important}.sd-baixo{bottom:16px!important}}
/* ═══ O MENU DO ALUMMA ═══ a barra do CRM dentro da Sede: fina com ícone, abre o nome quando passa o mouse.
   Tocou, a pessoa já está lá e a tela abre. O placar, o GPS e o resto chegam pro lado. */
.sd-menu{position:absolute;left:0;top:0;bottom:0;z-index:3;width:60px;display:flex;flex-direction:column;background:rgba(13,13,18,.93);border-right:1px solid rgba(255,255,255,.06);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);transition:width .2s;overflow:hidden;box-shadow:12px 0 32px -18px rgba(0,0,0,.6)}
.sd-menu:hover,.sd-menu:focus-within{width:214px}
.sd-menu .marca{display:flex;align-items:center;gap:10px;height:56px;padding:0 12px!important;flex:none;width:100%}
.sd-menu .marca span{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;border:2px solid #FF3364;box-shadow:0 0 14px rgba(255,30,86,.55),inset 0 0 10px rgba(255,30,86,.22);font:700 16px/1 Rajdhani,sans-serif;color:#FF3364;text-shadow:0 0 10px rgba(255,30,86,.85);flex:none;transition:box-shadow .2s}
.sd-menu .marca:hover span{box-shadow:0 0 22px rgba(255,30,86,.8),inset 0 0 12px rgba(255,30,86,.35)}
.sd-menu .marca b{font:700 15px/1 Rajdhani,sans-serif;color:#fff;text-transform:uppercase;letter-spacing:.18em;white-space:nowrap;opacity:0;transition:opacity .2s}
.sd-menu .linha{display:block;height:2px;margin:0 14px;background:linear-gradient(90deg,#FF1E56,rgba(255,30,86,0));opacity:.3;flex:none}
.sd-menu .itens{flex:1;overflow-y:auto;overflow-x:hidden;padding:8px 10px 12px;scrollbar-width:none}.sd-menu .itens::-webkit-scrollbar{display:none}
.sd-menu .grupo+.grupo{margin-top:12px}
.sd-menu .grupo p{padding-left:10px;height:14px;margin-bottom:4px;font:800 9px/14px Inter,sans-serif;text-transform:uppercase;letter-spacing:.2em;color:rgba(255,255,255,.25);opacity:0;transition:opacity .2s;white-space:nowrap}
.sd-menu li+li{margin-top:2px}
.sd-menu li button{position:relative;display:flex;align-items:center;gap:12px;width:100%;padding:8px 8px 8px 10px!important;border-radius:9px;color:#9ca3b0;font:600 12.5px/1.1 Inter,sans-serif;white-space:nowrap;transition:background .15s,color .15s}
.sd-menu li button:hover{background:rgba(255,255,255,.05);color:#fff}
.sd-menu li button.ativo{background:rgba(255,255,255,.06);color:#fff}
.sd-menu li button.ativo:before{content:'';position:absolute;left:-10px;top:50%;transform:translateY(-50%);height:24px;width:3px;border-radius:0 3px 3px 0;background:#FF1E56;box-shadow:0 0 12px #FF1E56}
.sd-menu .ic{width:19px;height:19px;flex:none;color:var(--c);opacity:.8;transition:opacity .15s,filter .15s}
.sd-menu li button:hover .ic,.sd-menu li button.ativo .ic{opacity:1;filter:drop-shadow(0 0 6px currentColor)}
.sd-menu li span{opacity:0;transition:opacity .2s;overflow:hidden;text-overflow:ellipsis}
.sd-menu:hover .marca b,.sd-menu:hover .grupo p,.sd-menu:hover li span,.sd-menu:focus-within .marca b,.sd-menu:focus-within .grupo p,.sd-menu:focus-within li span{opacity:1}
.sd-menu li em{position:absolute;left:24px;top:2px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:#2f313b;color:#fff;font:800 10px/16px Inter,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #0d0d12;transition:left .2s}
.sd-menu li em.alerta{background:#FF1E56;box-shadow:0 0 0 2px #0d0d12,0 0 10px rgba(255,30,86,.6)}
.sd-menu:hover li em,.sd-menu:focus-within li em{left:auto;right:8px;top:50%;transform:translateY(-50%)}
.sd-topo{left:74px}.sd-casa{left:74px}.sd-gps{left:74px!important}.sd-alav{left:76px}.sd-passeio{margin-left:30px}
@media(max-width:760px){.sd-menu{width:52px}.sd-menu .marca{height:48px;padding:0 7px!important}.sd-menu .marca span{width:34px;height:34px}.sd-menu .linha{margin:0 9px}.sd-menu .itens{padding:6px 7px 10px}.sd-menu li button{padding:7px 7px!important}.sd-menu li button.ativo:before{left:-7px}.sd-menu .grupo+.grupo{margin-top:8px}.sd-menu li em{left:21px}
.sd-topo{left:60px!important}.sd-gps{left:60px!important}.sd-gestos{left:174px!important}.sd-alav{left:64px}}
@media(max-height:520px){.sd-menu .marca{height:44px}.sd-menu li button{padding:6px 7px!important}.sd-menu .grupo+.grupo{margin-top:5px}.sd-menu .grupo p{height:10px;line-height:10px;margin-bottom:2px}.sd-gestos{left:156px!important}}
.sd.toque .sd-menu{width:50px}
/* o mapa inteiro: a lista é o menu do Alumma, com o ícone e a cor de cada item */
.sd-mapa .menu-mapa{display:grid;gap:10px;align-content:start}.sd-mapa .menu-mapa h4{font:800 10px/1 Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.3);margin:4px 0 6px 6px}
.sd-mapa .menu-mapa li button{grid-template-columns:20px 1fr;color:var(--texto)}.sd-mapa .menu-mapa .ic{width:19px;height:19px;color:var(--c);filter:drop-shadow(0 0 5px currentColor)}
/* com o menu do lado, a janela da tela do CRM, o mapa e os painéis abrem do lado dele: dá pra pular de uma função pra outra sem fechar nada, igual no CRM */
.sd-menu{z-index:8}.sd-janela,.sd-mapa,.sd-ajuda,.sd-fundo{left:60px}
@media(max-width:760px){.sd-janela,.sd-mapa,.sd-ajuda,.sd-fundo{left:52px}}
.sd.toque .sd-janela,.sd.toque .sd-mapa,.sd.toque .sd-ajuda,.sd.toque .sd-fundo{left:50px}
/* na primeira vez: o balãozinho que aponta pro menu */
.sd-dica-menu{position:absolute;left:72px;top:210px;z-index:9;width:250px;padding:12px 14px 12px 16px;border-radius:14px;background:rgba(18,19,26,.96);color:var(--texto);font-size:13.5px;line-height:1.4;box-shadow:0 0 0 1px rgba(255,30,86,.45),0 18px 36px -12px rgba(0,0,0,.8);animation:sd-sobe .3s both}
.sd-dica-menu:before{content:'';position:absolute;left:-7px;top:22px;width:12px;height:12px;background:rgba(18,19,26,.96);transform:rotate(45deg);box-shadow:-1px 1px 0 rgba(255,30,86,.45)}
.sd-dica-menu b{display:block;font:700 15px/1.1 Rajdhani,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#ff3364;margin-bottom:4px}
.sd-dica-menu button{display:inline-block;margin-top:9px;padding:6px 12px!important;border-radius:9px;background:linear-gradient(135deg,#ff1e56,#c4103f)!important;color:#fff!important;font-weight:700!important;font-size:12.5px}
@media(max-width:760px){.sd-dica-menu{left:62px;top:205px;width:220px;font-size:12.5px}}@media(max-height:520px){.sd-dica-menu{top:150px}}
/* ═══ O MAPA INTEIRO ═══ a planta escura com a grade do CRM e o menu em blocos embaixo (no estreito) ou do lado */
.sd-mapa2{width:min(1240px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.1)}
.sd-mapa2>header{display:flex;align-items:center;gap:12px;padding:12px 14px 12px 20px}.sd-mapa2 .tit{flex:1;min-width:0}.sd-mapa2 .tit h2{font-size:26px;line-height:1}.sd-mapa2 .tit span{display:block;margin-top:3px;font-size:13px;color:var(--texto2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sd-mapa2 .dentro{display:grid;grid-template-columns:minmax(0,2fr) minmax(250px,1fr);grid-auto-rows:max-content;align-content:start;gap:16px;padding:14px 16px 16px;overflow:auto;min-height:0}
.sd-mapa2 .planta-caixa{border-radius:16px;overflow:clip;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);background:#0d0e14;align-self:start}
.sd-mapa2 svg.planta{display:block;width:100%;height:100%;max-height:none}
.sd-mapa2 .lugar{cursor:pointer;outline:none}.sd-mapa2 .lugar:focus-visible rect{stroke-width:.7}
.sd-mapa2 .pulso{animation:sd-mapa-pulso 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes sd-mapa-pulso{50%{opacity:.35;transform:scale(1.18)}}
.sd-mapa2 .menu-mapa{display:grid;gap:12px;align-content:start}
.sd-mapa2 .menu-mapa h4{font:800 10px/1 Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.3);margin:2px 0 7px 4px}
.sd-mapa2 .menu-mapa ul{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.sd-mapa2 .menu-mapa li button{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 10px!important;border-radius:12px;background:rgba(255,255,255,.035);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);color:var(--texto);font:600 13px/1.15 Inter,sans-serif;text-align:left;transition:background .15s,box-shadow .15s}
.sd-mapa2 .menu-mapa li button:hover{background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px var(--c),0 0 18px -6px var(--c)}
.sd-mapa2 .menu-mapa .ic{width:19px;height:19px;flex:none;color:var(--c);filter:drop-shadow(0 0 5px currentColor)}
.sd-mapa2 .menu-mapa li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-mapa2 .menu-mapa li em{font:800 10.5px/18px Inter,sans-serif;font-style:normal;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#2f313b;color:#fff;text-align:center}.sd-mapa2 .menu-mapa li em.alerta{background:#ff1e56;box-shadow:0 0 10px rgba(255,30,86,.5)}
@media(max-width:980px){.sd-mapa2 .dentro{grid-template-columns:1fr}.sd-mapa2 .menu-mapa ul{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}}
@media(max-width:760px){.sd-mapa2>header{padding:10px 10px 10px 14px}.sd-mapa2 .tit h2{font-size:21px}.sd-mapa2 .dentro{padding:10px;gap:12px}.sd-mapa2 .menu-mapa ul{grid-template-columns:1fr 1fr}.sd-mapa2 .menu-mapa li button{min-height:40px;font-size:12.5px}}
.sd-mapa>.sd-mapa2{border-width:1px}
`;
