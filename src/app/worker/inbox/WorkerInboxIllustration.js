export default function WorkerInboxIllustration() {
  return (
    <aside aria-hidden="true" style={{ position: "sticky", top: "max(24px, calc((100vh - 540px) / 2))", alignSelf: "start" }} className="worker-inbox-art relative min-h-[440px] overflow-hidden rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[radial-gradient(ellipse_at_22%_24%,rgba(99,71,56,.46),transparent_48%),radial-gradient(ellipse_at_82%_75%,rgba(30,70,133,.3),transparent_52%),linear-gradient(145deg,#111116,#090b11)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_16px_40px_rgba(0,0,0,.18)] sm:min-h-[500px] sm:p-8">
      <div className="pointer-events-none absolute inset-0 opacity-[.12] [background-image:linear-gradient(rgba(255,255,255,.2)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.2)_1px,transparent_1px)] [background-size:40px_40px]" />
      <style>{`@keyframes inbox-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-9px) rotate(-1deg)}}@keyframes inbox-card-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes inbox-twinkle{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1.12)}}.worker-inbox-paper{animation:inbox-float 5.5s ease-in-out infinite}.worker-inbox-card{animation:inbox-card-float 4.8s ease-in-out infinite}.worker-inbox-star{animation:inbox-twinkle 3.4s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.worker-inbox-paper,.worker-inbox-card,.worker-inbox-star{animation:none}}`}</style>
      <div className="relative flex h-full min-h-[390px] items-center justify-center sm:min-h-[436px]">
        <span className="worker-inbox-star absolute left-[14%] top-[16%] text-2xl text-[#d4ff19]">✦</span>
        <span className="worker-inbox-star absolute right-[18%] top-[25%] text-lg text-[#72a9ff] [animation-delay:.8s]">✧</span>
        <span className="worker-inbox-star absolute bottom-[18%] left-[22%] text-xl text-[#d2c6c6] [animation-delay:1.4s]">✦</span>
        <svg className="worker-inbox-paper relative z-10 w-full max-w-[480px] drop-shadow-[0_26px_30px_rgba(0,0,0,.42)]" viewBox="0 0 520 420" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M100 96 348 58l60 253-247 48L100 96Z" fill="#31415C" stroke="#72A9FF" strokeOpacity=".5" strokeWidth="2" />
          <path d="m121 112 234-35 48 207-234 42-48-214Z" fill="#5B4032" stroke="#B99A86" strokeOpacity=".42" strokeWidth="2" />
          <rect x="132" y="105" width="255" height="220" rx="20" fill="url(#paper)" stroke="#E7D8CD" strokeOpacity=".75" strokeWidth="2" />
          <rect x="158" y="132" width="74" height="9" rx="4.5" fill="#D4FF19" />
          <rect x="158" y="157" width="150" height="17" rx="8.5" fill="#F2EAE4" />
          <rect x="158" y="186" width="204" height="9" rx="4.5" fill="#C7B8AF" fillOpacity=".75" />
          <rect x="158" y="205" width="170" height="9" rx="4.5" fill="#C7B8AF" fillOpacity=".5" />
          <rect x="158" y="236" width="91" height="31" rx="15.5" fill="#24477F" stroke="#72A9FF" />
          <circle cx="175" cy="251" r="4" fill="#D4FF19" />
          <rect x="185" y="247" width="49" height="8" rx="4" fill="#EAF1FF" />
          <rect x="158" y="283" width="91" height="25" rx="12.5" fill="#D4FF19" />
          <path d="m174 295 6 6 12-14" stroke="#11130A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="350" cy="254" r="61" fill="#18263D" fillOpacity=".88" stroke="#72A9FF" strokeWidth="10" />
          <circle cx="350" cy="254" r="39" stroke="#C5DBFF" strokeOpacity=".92" strokeWidth="3" />
          <path d="m395 299 46 47" stroke="#72A9FF" strokeWidth="20" strokeLinecap="round" />
          <path d="m398 302 43 44" stroke="#B7D2FF" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" />
          <circle cx="341" cy="244" r="7" fill="#D4FF19" />
          <defs><linearGradient id="paper" x1="132" y1="105" x2="387" y2="325" gradientUnits="userSpaceOnUse"><stop stopColor="#624635" /><stop offset=".66" stopColor="#372720" /><stop offset="1" stopColor="#242631" /></linearGradient></defs>
        </svg>
        <div className="worker-inbox-card absolute right-[3%] top-[11%] rounded-2xl border border-[#72a9ff]/65 bg-[#24477f] px-4 py-3 shadow-xl sm:right-[2%]"><p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#c4d9ff]">New match</p><p className="mb-0 text-sm font-bold text-white">Nearby shift</p></div>
        <div className="worker-inbox-card absolute bottom-[9%] left-[2%] rounded-2xl border border-white/20 bg-[#171519]/95 px-4 py-3 shadow-xl [animation-delay:.65s]"><p className="mb-1 text-[10px] font-semibold text-[#d2c6c6]">Your next step</p><p className="mb-0 text-sm font-bold text-[#d4ff19]">Review and apply</p></div>
      </div>
      <div className="relative mt-2 text-center"><p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[.17em] text-[#d2c6c6]">Matched to your preferences</p><p className="mx-auto mb-0 max-w-sm text-sm leading-relaxed text-[#d2c6c6]">Browse nearby shifts that fit the markets and work types you selected.</p></div>
    </aside>
  );
}
