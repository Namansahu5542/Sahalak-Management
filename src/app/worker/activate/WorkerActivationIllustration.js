export default function WorkerActivationIllustration() {
  return (
    <aside aria-hidden="true" className="worker-activation-art relative min-h-[clamp(300px,50vw,540px)] overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[radial-gradient(ellipse_at_20%_25%,rgba(91,59,43,.38),transparent_48%),radial-gradient(ellipse_at_82%_76%,rgba(36,71,127,.3),transparent_52%),linear-gradient(145deg,#111116,#090b11)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.16)]">
      <div className="pointer-events-none absolute inset-0 opacity-[.12] [background-image:linear-gradient(rgba(255,255,255,.2)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.2)_1px,transparent_1px)] [background-size:40px_40px]" />
      <style>{`@keyframes activation-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}@keyframes activation-sign{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}@keyframes activation-glow{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:.9;transform:scale(1.08)}}@keyframes activation-twinkle{0%,100%{opacity:.3}50%{opacity:1}}.activation-store{animation:activation-float 5.5s ease-in-out infinite}.activation-sign{transform-box:fill-box;transform-origin:center;animation:activation-sign 5s ease-in-out infinite}.activation-float-card{animation:activation-float 4.8s ease-in-out infinite}.activation-glow{animation:activation-glow 5s ease-in-out infinite}.activation-star{animation:activation-twinkle 3.4s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.activation-store,.activation-sign,.activation-float-card,.activation-glow,.activation-star{animation:none}}`}</style>
      <div className="relative flex h-full min-h-[clamp(250px,42vw,470px)] items-center justify-center">
        <span className="activation-star absolute left-[14%] top-[14%] text-2xl text-[#d4ff19]">✦</span>
        <span className="activation-star absolute right-[15%] top-[24%] text-lg text-[#72a9ff] [animation-delay:.8s]">✧</span>
        <span className="activation-star absolute bottom-[15%] left-[21%] text-xl text-[#efedef] [animation-delay:1.3s]">✦</span>
        <div className="activation-glow absolute left-1/2 top-1/2 size-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#24477f]/40 blur-3xl" />
        <svg className="activation-store relative z-10 w-full max-w-[460px] drop-shadow-[0_28px_34px_rgba(0,0,0,.46)]" viewBox="0 0 500 420" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="250" cy="370" rx="176" ry="23" fill="#08090D" fillOpacity=".7" />
          <path d="M105 172h291v182H105z" fill="url(#shop-wall)" stroke="#D6C6BC" strokeOpacity=".65" strokeWidth="3" />
          <path d="M91 166 126 86h250l36 80H91Z" fill="#443127" stroke="#D6C6BC" strokeOpacity=".62" strokeWidth="3" />
          <path d="M126 87h250l16 38H109l17-38Z" fill="#24477F" stroke="#72A9FF" strokeWidth="2" />
          <path d="m109 125 3 41h51l-4-41h-50Zm50 0 4 41h51v-41h-55Zm55 0v41h53v-41h-53Zm53 0v41h53l-4-41h-49Zm49 0 4 41h51l-3-41h-52Z" fill="#6CA4FF" fillOpacity=".9" />
          <path d="M174 205h154v149H174z" fill="#101116" stroke="#72A9FF" strokeOpacity=".7" strokeWidth="3" />
          <path d="M251 207v147M176 275h151" stroke="#72A9FF" strokeOpacity=".58" strokeWidth="3" />
          <path d="M192 253h34v-27h-34zM276 253h34v-27h-34zM193 331h35v-35h-35zM276 331h34v-35h-34z" fill="#7A5338" stroke="#E2D0C2" strokeOpacity=".65" strokeWidth="2" />
          <path d="M233 354v-45a18 18 0 0 1 36 0v45" fill="#302724" stroke="#D4FF19" strokeWidth="3" />
          <g className="activation-sign"><rect x="179" y="40" width="143" height="55" rx="14" fill="#D4FF19"/><path d="M202 69h14l8-15 11 28 9-18 7 5h34" stroke="#14170B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="300" cy="68" r="4" fill="#14170B"/></g>
          <path d="M95 355h311" stroke="#B99A86" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" />
          <defs><linearGradient id="shop-wall" x1="105" y1="172" x2="396" y2="354" gradientUnits="userSpaceOnUse"><stop stopColor="#72503B"/><stop offset=".7" stopColor="#3B2A25"/><stop offset="1" stopColor="#22232B"/></linearGradient></defs>
        </svg>
        <div className="activation-float-card absolute right-[3%] top-[13%] rounded-2xl border border-[#6ca4ff]/70 bg-[#24477f] px-4 py-3 shadow-xl"><p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#d2c6c6]">Local work</p><p className="mb-0 text-sm font-bold text-white">Your market</p></div>
        <div className="activation-float-card absolute bottom-[10%] left-[2%] rounded-2xl border border-white/20 bg-[#171519]/95 px-4 py-3 shadow-xl [animation-delay:.65s]"><p className="mb-1 text-[10px] font-semibold text-[#d2c6c6]">Worker profile</p><p className="mb-0 text-sm font-bold text-[#d4ff19]">Ready to help</p></div>
      </div>
      <div className="relative mt-1 text-center"><p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[.17em] text-[#d2c6c6]">Your next shift starts here</p><p className="mx-auto mb-0 max-w-sm text-sm leading-relaxed text-[#d2c6c6]">Set up your profile and choose where and how you want to work.</p></div>
    </aside>
  );
}
