export default function Art({ kind }) {
  const bars = [38, 62, 46, 80, 58, 92, 70]
  return (
    <svg className="art" viewBox="0 0 320 150" aria-hidden="true">
      <rect x="1" y="1" width="318" height="148" rx="4" className="a-bg" />
      <rect x="9" y="10" width="7" height="7" className="a-dot" /><rect x="21" y="10" width="7" height="7" className="a-dot" /><rect x="33" y="10" width="7" height="7" className="a-dot" />
      {kind === 'dash' && <>
        <rect x="16" y="30" width="62" height="34" rx="3" className="a-box" /><rect x="86" y="30" width="62" height="34" rx="3" className="a-box" /><rect x="156" y="30" width="62" height="34" rx="3" className="a-box" />
        {bars.map((h, i) => <rect key={'b' + i} x={20 + i * 22} y={134 - h * 0.7} width="14" height={h * 0.7} rx="2" className="a-bar" style={{ '--i': i }} />)}
        <path d="M180 126 L205 100 L228 112 L256 78 L284 90 L304 60" className="a-line" />
      </>}
      {kind === 'people' && <>
        {[0, 1, 2].map((i) => <g key={i}><circle cx={44 + i * 90} cy="62" r="16" className="a-box" /><rect x={20 + i * 90} y="88" width="48" height="8" rx="2" className="a-bar" /><rect x={26 + i * 90} y="104" width="36" height="6" rx="2" className="a-box" /></g>)}
        <path d="M20 132 L300 132" className="a-line" />
      </>}
      {kind === 'table' && <>
        <rect x="16" y="30" width="288" height="14" rx="3" className="a-bar" />
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x="16" y={52 + i * 18} width="288" height="12" rx="3" className="a-box" /><rect x="22" y={55 + i * 18} width={50 + ((i * 37) % 70)} height="6" rx="2" className="a-bar" /><rect x="236" y={55 + i * 18} width="30" height="6" rx="2" className="a-line-f" /></g>)}
      </>}
      {kind === 'cards' && <>
        {[0, 1, 2, 3].map((i) => <g key={i}><rect x={16 + (i % 2) * 148} y={30 + Math.floor(i / 2) * 58} width="140" height="50" rx="4" className="a-box" /><rect x={26 + (i % 2) * 148} y={40 + Math.floor(i / 2) * 58} width="60" height="7" rx="2" className="a-bar" /><rect x={26 + (i % 2) * 148} y={56 + Math.floor(i / 2) * 58} width="90" height="6" rx="2" className="a-line-f" /></g>)}
      </>}
      {kind === 'flow' && <>
        {[0, 1, 2].map((i) => <g key={i}><rect x={20 + i * 100} y="56" width="80" height="40" rx="4" className="a-box" /><rect x={30 + i * 100} y="70" width="40" height="7" rx="2" className="a-bar" />{i < 2 && <path d={`M${100 + i * 100} 76 L${120 + i * 100} 76`} className="a-line" />}</g>)}
        <rect x="20" y="112" width="280" height="8" rx="2" className="a-box" /><rect x="20" y="112" width="170" height="8" rx="2" className="a-bar" />
      </>}
      {kind === 'phone' && <>
        {[0, 1].map((i) => <g key={i}>
          <rect x={70 + i * 110} y={i ? 26 : 22} width="80" height="118" rx="8" className="a-box" />
          <rect x={80 + i * 110} y={i ? 40 : 36} width="60" height="8" rx="2" className="a-bar" />
          <rect x={80 + i * 110} y={i ? 56 : 52} width="60" height="30" rx="3" className="a-line-f" />
          <rect x={80 + i * 110} y={i ? 94 : 90} width="40" height="6" rx="2" className="a-bar" />
          <rect x={80 + i * 110} y={i ? 106 : 102} width="52" height="6" rx="2" className="a-box" />
        </g>)}
      </>}
      {kind === 'chat' && <>
        <rect x="16" y="30" width="180" height="30" rx="12" className="a-box" /><rect x="30" y="42" width="120" height="6" rx="2" className="a-bar" />
        <rect x="124" y="68" width="180" height="30" rx="12" className="a-box" /><rect x="140" y="80" width="140" height="6" rx="2" className="a-line-f" />
        <rect x="16" y="106" width="110" height="30" rx="12" className="a-box" />
        {[0, 1, 2].map((i) => <circle key={i} cx={48 + i * 22} cy="121" r="5" className="a-bar" />)}
      </>}
      {kind === 'game' && <>
        <rect x="70" y="42" width="180" height="86" rx="40" className="a-box" />
        <path d="M108 70 h16 v10 h10 v16 h-10 v10 h-16 v-10 h-10 v-16 h10 Z" className="a-bar" />
        <circle cx="196" cy="96" r="10" className="a-line-f" /><circle cx="216" cy="74" r="10" className="a-line-f" />
      </>}
      {kind === 'shop' && <>
        {[0, 1, 2, 3].map((i) => <g key={i}><rect x={16 + i * 74} y="30" width="66" height="60" rx="4" className="a-box" /><rect x={16 + i * 74} y="98" width="44" height="6" rx="2" className="a-bar" /><rect x={16 + i * 74} y="110" width="26" height="6" rx="2" className="a-line-f" /></g>)}
        <rect x="16" y="128" width="90" height="14" rx="3" className="a-bar" />
      </>}
    </svg>
  )
}
