import React from 'react';
import type {
  CustomSvgSceneSpec,
  SafeSvgElement,
  SafeSvgTag,
  SceneTemplateId,
} from '../../../types/listenRepeatScene';

export interface SceneComponentProps {
  activeZoneId?: string;
}

const ZoneGroup: React.FC<{
  zoneId: string;
  activeZoneId?: string;
  children: React.ReactNode;
}> = ({ zoneId, activeZoneId, children }) => {
  const isActive = activeZoneId === zoneId;
  const hasActive = Boolean(activeZoneId);
  return (
    <g
      data-zone-id={zoneId}
      opacity={hasActive && !isActive ? 0.62 : 1}
      style={{
        transition: 'opacity 250ms ease, filter 250ms ease',
        filter: isActive ? 'drop-shadow(0 0 6px rgba(13, 148, 136, 0.55))' : undefined,
      }}
    >
      {children}
    </g>
  );
};

const SceneFrame: React.FC<{ bg?: string; children: React.ReactNode }> = ({
  bg = '#f8fafc',
  children,
}) => (
  <svg
    viewBox="0 0 400 250"
    className="w-full h-auto block select-none"
    role="img"
    aria-label="Scene visual context"
  >
    <rect x={0} y={0} width={400} height={250} rx={12} fill={bg} />
    {children}
  </svg>
);

const CoffeeMachineScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f8fafc">
    {/* Countertop */}
    <rect x={16} y={224} width={368} height={14} rx={4} fill="#cbd5e1" />
    {/* Main machine body */}
    <rect x={34} y={34} width={322} height={192} rx={14} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={2} />
    <rect x={116} y={40} width={132} height={180} rx={8} fill="#f1f5f9" />

    {/* Zone: reservoir (42, 46, 68, 122) */}
    <ZoneGroup zoneId="reservoir" activeZoneId={activeZoneId}>
      <rect x={44} y={48} width={64} height={118} rx={8} fill="#e0f2fe" stroke="#0284c7" strokeWidth={2} />
      <rect x={48} y={84} width={56} height={78} rx={4} fill="#38bdf8" opacity={0.45} />
      <path d="M50 84 Q62 80 76 84 T102 84" fill="none" stroke="#0284c7" strokeWidth={1.5} />
    </ZoneGroup>

    {/* Zone: max-water-level (46, 72, 60, 24) */}
    <ZoneGroup zoneId="max-water-level" activeZoneId={activeZoneId}>
      <line x1={50} y1={82} x2={102} y2={82} stroke="#0f766e" strokeWidth={2.5} strokeDasharray="4 3" />
      <polygon points="48,82 55,78 55,86" fill="#0f766e" />
      <rect x={68} y={76} width={28} height={12} rx={3} fill="#ccfbf1" stroke="#0f766e" strokeWidth={1} />
    </ZoneGroup>

    {/* Zone: filter (145, 54, 86, 52) */}
    <ZoneGroup zoneId="filter" activeZoneId={activeZoneId}>
      <polygon points="150,58 226,58 212,100 164,100" fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
      <rect x={146} y={54} width={84} height={10} rx={4} fill="#334155" />
      <path d="M174 66 L180 94 M188 66 L188 94 M202 66 L196 94" stroke="#b45309" strokeWidth={1.5} opacity={0.6} />
    </ZoneGroup>

    {/* Coffee carafe / cup area */}
    <rect x={156} y={126} width={64} height={64} rx={8} fill="#ffffff" stroke="#64748b" strokeWidth={2} />
    <rect x={160} y={152} width={56} height={34} rx={4} fill="#78350f" opacity={0.85} />
    <path d="M220 140 C234 140, 234 168, 220 168" fill="none" stroke="#64748b" strokeWidth={3} />
    <line x1={188} y1={104} x2={188} y2={122} stroke="#78350f" strokeWidth={3} strokeLinecap="round" strokeDasharray="3 4" />

    {/* Zone: drip-tray (122, 194, 132, 36) */}
    <ZoneGroup zoneId="drip-tray" activeZoneId={activeZoneId}>
      <rect x={124} y={196} width={128} height={28} rx={5} fill="#475569" stroke="#1e293b" strokeWidth={2} />
      <line x1={134} y1={202} x2={242} y2={202} stroke="#94a3b8" strokeWidth={2} strokeDasharray="6 4" />
      <line x1={134} y1={210} x2={242} y2={210} stroke="#94a3b8" strokeWidth={2} strokeDasharray="6 4" />
    </ZoneGroup>

    {/* Zone: timer (256, 52, 92, 44) */}
    <ZoneGroup zoneId="timer" activeZoneId={activeZoneId}>
      <rect x={258} y={54} width={88} height={40} rx={6} fill="#0f172a" stroke="#334155" strokeWidth={2} />
      <circle cx={276} cy={74} r={10} fill="none" stroke="#2dd4bf" strokeWidth={2} />
      <line x1={276} y1={74} x2={276} y2={68} stroke="#2dd4bf" strokeWidth={2} strokeLinecap="round" />
      <line x1={276} y1={74} x2={281} y2={76} stroke="#2dd4bf" strokeWidth={2} strokeLinecap="round" />
      <rect x={294} y={66} width={42} height={16} rx={3} fill="#1e293b" />
      <line x1={300} y1={74} x2={330} y2={74} stroke="#5eead4" strokeWidth={2.5} strokeDasharray="5 3" />
    </ZoneGroup>

    {/* Zone: control-panel (256, 104, 92, 72) */}
    <ZoneGroup zoneId="control-panel" activeZoneId={activeZoneId}>
      <rect x={258} y={106} width={88} height={68} rx={8} fill="#334155" stroke="#1e293b" strokeWidth={2} />
      <circle cx={280} cy={128} r={9} fill="#14b8a6" />
      <circle cx={312} cy={128} r={9} fill="#f59e0b" />
      <rect x={270} y={148} width={64} height={14} rx={4} fill="#64748b" />
    </ZoneGroup>

    {/* Zone: cleaning-indicator (266, 184, 72, 34) */}
    <ZoneGroup zoneId="cleaning-indicator" activeZoneId={activeZoneId}>
      <rect x={268} y={186} width={68} height={30} rx={6} fill="#fef2f2" stroke="#f43f5e" strokeWidth={2} />
      <circle cx={284} cy={201} r={6} fill="#f43f5e" />
      <line x1={296} y1={201} x2={326} y2={201} stroke="#be123c" strokeWidth={2.5} strokeLinecap="round" />
    </ZoneGroup>
  </SceneFrame>
);

const KitchenPrepScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#fffbeb">
    <rect x={16} y={132} width={368} height={102} rx={8} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={2} />

    {/* Zone: timer-bell (146, 20, 54, 40) */}
    <ZoneGroup zoneId="timer-bell" activeZoneId={activeZoneId}>
      <path d="M154 48 A19 19 0 0 1 192 48 Z" fill="#f59e0b" stroke="#b45309" strokeWidth={2} />
      <rect x={150} y={48} width={46} height={8} rx={3} fill="#78350f" />
      <circle cx={173} cy={26} r={4} fill="#b45309" />
    </ZoneGroup>

    {/* Zone: oven-dial (178, 54, 84, 56) */}
    <ZoneGroup zoneId="oven-dial" activeZoneId={activeZoneId}>
      <rect x={182} y={58} width={76} height={48} rx={8} fill="#334155" stroke="#0f172a" strokeWidth={2} />
      <circle cx={204} cy={82} r={12} fill="#e2e8f0" />
      <line x1={204} y1={82} x2={212} y2={74} stroke="#ef4444" strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={238} cy={82} r={10} fill="#cbd5e1" />
    </ZoneGroup>

    {/* Zone: spice-rack (282, 42, 86, 74) */}
    <ZoneGroup zoneId="spice-rack" activeZoneId={activeZoneId}>
      <rect x={284} y={46} width={82} height={66} rx={6} fill="#fde68a" stroke="#d97706" strokeWidth={2} />
      <rect x={294} y={56} width={16} height={42} rx={3} fill="#ef4444" opacity={0.8} />
      <rect x={317} y={56} width={16} height={42} rx={3} fill="#10b981" opacity={0.8} />
      <rect x={340} y={56} width={16} height={42} rx={3} fill="#f59e0b" opacity={0.8} />
    </ZoneGroup>

    {/* Zone: mixing-bowl (52, 72, 90, 62) */}
    <ZoneGroup zoneId="mixing-bowl" activeZoneId={activeZoneId}>
      <path d="M58 84 H136 L124 128 H70 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth={2} />
      <ellipse cx={97} cy={84} rx={39} ry={8} fill="#bae6fd" stroke="#0284c7" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: cutting-board (38, 152, 112, 62) */}
    <ZoneGroup zoneId="cutting-board" activeZoneId={activeZoneId}>
      <rect x={42} y={156} width={104} height={54} rx={8} fill="#fdba74" stroke="#c2410c" strokeWidth={2} />
      <circle cx={56} cy={183} r={5} fill="#fffbeb" />
      <line x1={74} y1={172} x2={132} y2={198} stroke="#475569" strokeWidth={4} strokeLinecap="round" />
    </ZoneGroup>

    {/* Zone: stove-burner (170, 138, 100, 78) */}
    <ZoneGroup zoneId="stove-burner" activeZoneId={activeZoneId}>
      <rect x={174} y={142} width={92} height={70} rx={8} fill="#1e293b" />
      <circle cx={220} cy={177} r={24} fill="none" stroke="#f97316" strokeWidth={3} />
      <circle cx={220} cy={177} r={14} fill="none" stroke="#fb923c" strokeWidth={2.5} strokeDasharray="4 3" />
    </ZoneGroup>

    {/* Zone: measuring-cup (286, 134, 74, 74) */}
    <ZoneGroup zoneId="measuring-cup" activeZoneId={activeZoneId}>
      <path d="M294 144 H344 L338 202 H300 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth={2} />
      <path d="M344 152 C358 152, 358 184, 341 184" fill="none" stroke="#0284c7" strokeWidth={3} />
      <line x1={304} y1={162} x2={318} y2={162} stroke="#0369a1" strokeWidth={2} />
      <line x1={304} y1={176} x2={322} y2={176} stroke="#0369a1" strokeWidth={2} />
      <line x1={304} y1={190} x2={318} y2={190} stroke="#0369a1" strokeWidth={2} />
    </ZoneGroup>
  </SceneFrame>
);

const TransitStationScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f1f5f9">
    <rect x={12} y={222} width={376} height={16} rx={4} fill="#cbd5e1" />

    {/* Zone: route-map (24, 24, 78, 58) */}
    <ZoneGroup zoneId="route-map" activeZoneId={activeZoneId}>
      <rect x={26} y={26} width={74} height={54} rx={6} fill="#ffffff" stroke="#64748b" strokeWidth={2} />
      <polyline points="36,64 54,44 72,56 90,36" fill="none" stroke="#0d9488" strokeWidth={3} />
      <circle cx={36} cy={64} r={3.5} fill="#0f766e" />
      <circle cx={54} cy={44} r={3.5} fill="#0f766e" />
      <circle cx={90} cy={36} r={3.5} fill="#f43f5e" />
    </ZoneGroup>

    {/* Zone: departure-board (116, 24, 168, 68) */}
    <ZoneGroup zoneId="departure-board" activeZoneId={activeZoneId}>
      <rect x={118} y={26} width={164} height={64} rx={6} fill="#0f172a" stroke="#334155" strokeWidth={2} />
      <line x1={132} y1={44} x2={268} y2={44} stroke="#38bdf8" strokeWidth={3} strokeDasharray="18 6" />
      <line x1={132} y1={58} x2={268} y2={58} stroke="#fbbf24" strokeWidth={3} strokeDasharray="24 8" />
      <line x1={132} y1={72} x2={268} y2={72} stroke="#34d399" strokeWidth={3} strokeDasharray="14 6" />
    </ZoneGroup>

    {/* Zone: platform-sign (298, 34, 78, 54) */}
    <ZoneGroup zoneId="platform-sign" activeZoneId={activeZoneId}>
      <rect x={300} y={36} width={74} height={48} rx={6} fill="#0f766e" stroke="#115e59" strokeWidth={2} />
      <polygon points="322,60 350,60 342,50 356,60 342,70 350,60" fill="#ffffff" stroke="#ffffff" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: ticket-kiosk (24, 92, 78, 128) */}
    <ZoneGroup zoneId="ticket-kiosk" activeZoneId={activeZoneId}>
      <rect x={28} y={96} width={70} height={122} rx={8} fill="#334155" stroke="#1e293b" strokeWidth={2} />
      <rect x={38} y={108} width={50} height={44} rx={4} fill="#38bdf8" />
      <rect x={44} y={164} width={38} height={12} rx={2} fill="#94a3b8" />
      <rect x={44} y={186} width={38} height={18} rx={3} fill="#0f172a" />
    </ZoneGroup>

    {/* Zone: fare-gate (118, 136, 92, 86) */}
    <ZoneGroup zoneId="fare-gate" activeZoneId={activeZoneId}>
      <rect x={122} y={140} width={22} height={80} rx={4} fill="#64748b" />
      <rect x={184} y={140} width={22} height={80} rx={4} fill="#64748b" />
      <rect x={144} y={156} width={18} height={36} rx={2} fill="#f43f5e" opacity={0.8} />
      <rect x={166} y={156} width={18} height={36} rx={2} fill="#f43f5e" opacity={0.8} />
      <circle cx={133} cy={150} r={5} fill="#22c55e" />
    </ZoneGroup>

    {/* Zone: waiting-bench (218, 152, 70, 64) */}
    <ZoneGroup zoneId="waiting-bench" activeZoneId={activeZoneId}>
      <rect x={222} y={170} width={62} height={12} rx={3} fill="#d97706" />
      <rect x={222} y={186} width={62} height={10} rx={3} fill="#b45309" />
      <line x1={230} y1={196} x2={230} y2={216} stroke="#475569" strokeWidth={4} />
      <line x1={276} y1={196} x2={276} y2={216} stroke="#475569" strokeWidth={4} />
    </ZoneGroup>

    {/* Zone: luggage-locker (296, 104, 84, 114) */}
    <ZoneGroup zoneId="luggage-locker" activeZoneId={activeZoneId}>
      <rect x={298} y={108} width={80} height={108} rx={6} fill="#94a3b8" stroke="#475569" strokeWidth={2} />
      <rect x={304} y={114} width={32} height={44} rx={3} fill="#e2e8f0" />
      <rect x={340} y={114} width={32} height={44} rx={3} fill="#e2e8f0" />
      <rect x={304} y={164} width={32} height={44} rx={3} fill="#e2e8f0" />
      <rect x={340} y={164} width={32} height={44} rx={3} fill="#e2e8f0" />
    </ZoneGroup>
  </SceneFrame>
);

const MuseumGalleryScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#faf5ff">
    <rect x={12} y={222} width={376} height={14} rx={4} fill="#e2e8f0" />

    {/* Zone: audio-guide (36, 62, 66, 66) */}
    <ZoneGroup zoneId="audio-guide" activeZoneId={activeZoneId}>
      <path d="M48 98 A20 20 0 0 1 88 98" fill="none" stroke="#4f46e5" strokeWidth={5} strokeLinecap="round" />
      <rect x={42} y={94} width={12} height={22} rx={5} fill="#6366f1" />
      <rect x={82} y={94} width={12} height={22} rx={5} fill="#6366f1" />
    </ZoneGroup>

    {/* Zone: info-desk (24, 138, 92, 84) */}
    <ZoneGroup zoneId="info-desk" activeZoneId={activeZoneId}>
      <rect x={28} y={160} width={84} height={60} rx={6} fill="#0d9488" />
      <rect x={24} y={152} width={92} height={12} rx={4} fill="#115e59" />
      <circle cx={70} cy={186} r={12} fill="#ffffff" />
      <circle cx={70} cy={180} r={2.5} fill="#0d9488" />
      <line x1={70} y1={185} x2={70} y2={194} stroke="#0d9488" strokeWidth={3} strokeLinecap="round" />
    </ZoneGroup>

    {/* Zone: wall-painting (134, 22, 128, 54) */}
    <ZoneGroup zoneId="wall-painting" activeZoneId={activeZoneId}>
      <rect x={138} y={26} width={120} height={48} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={4} />
      <polygon points="150,66 178,40 202,66" fill="#f59e0b" />
      <polygon points="186,66 216,36 246,66" fill="#d97706" />
      <circle cx={232} cy={40} r={6} fill="#ef4444" />
    </ZoneGroup>

    {/* Zone: sculpture-pedestal (152, 84, 92, 136) */}
    <ZoneGroup zoneId="sculpture-pedestal" activeZoneId={activeZoneId}>
      <rect x={168} y={146} width={60} height={72} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={2} />
      <circle cx={198} cy={112} r={20} fill="#e2e8f0" stroke="#475569" strokeWidth={2} />
      <path d="M180 144 C180 128, 216 128, 216 144 Z" fill="#94a3b8" />
    </ZoneGroup>

    {/* Zone: exit-stairs (118, 164, 46, 58) */}
    <ZoneGroup zoneId="exit-stairs" activeZoneId={activeZoneId}>
      <polyline points="120,218 120,202 134,202 134,186 148,186 148,170 162,170" fill="none" stroke="#10b981" strokeWidth={4} />
    </ZoneGroup>

    {/* Zone: gallery-map (282, 32, 92, 72) */}
    <ZoneGroup zoneId="gallery-map" activeZoneId={activeZoneId}>
      <rect x={286} y={36} width={84} height={64} rx={6} fill="#ffffff" stroke="#64748b" strokeWidth={2} />
      <rect x={296} y={46} width={28} height={20} rx={2} fill="#ddd6fe" />
      <rect x={332} y={46} width={28} height={20} rx={2} fill="#bae6fd" />
      <rect x={296} y={72} width={64} height={18} rx={2} fill="#bbf7d0" />
    </ZoneGroup>

    {/* Zone: gift-shop (282, 118, 92, 102) */}
    <ZoneGroup zoneId="gift-shop" activeZoneId={activeZoneId}>
      <rect x={286} y={122} width={84} height={96} rx={6} fill="#fef2f2" stroke="#f43f5e" strokeWidth={2} />
      <rect x={306} y={154} width={44} height={46} rx={4} fill="#fb7185" />
      <path d="M316 154 A12 12 0 0 1 340 154" fill="none" stroke="#be123c" strokeWidth={3} />
    </ZoneGroup>
  </SceneFrame>
);

const SportsComplexScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#ecfeff">
    {/* Zone: locker-room (24, 34, 88, 84) */}
    <ZoneGroup zoneId="locker-room" activeZoneId={activeZoneId}>
      <rect x={28} y={38} width={80} height={76} rx={6} fill="#64748b" />
      <rect x={34} y={44} width={30} height={64} rx={3} fill="#e2e8f0" />
      <rect x={70} y={44} width={30} height={64} rx={3} fill="#e2e8f0" />
    </ZoneGroup>

    {/* Zone: check-in-counter (22, 132, 92, 90) */}
    <ZoneGroup zoneId="check-in-counter" activeZoneId={activeZoneId}>
      <rect x={26} y={156} width={84} height={62} rx={6} fill="#0d9488" />
      <rect x={44} y={138} width={48} height={18} rx={3} fill="#38bdf8" />
    </ZoneGroup>

    {/* Zone: running-track (128, 34, 144, 84) */}
    <ZoneGroup zoneId="running-track" activeZoneId={activeZoneId}>
      <rect x={132} y={38} width={136} height={76} rx={38} fill="#fb923c" stroke="#ea580c" strokeWidth={3} />
      <rect x={150} y={54} width={100} height={44} rx={22} fill="#22c55e" stroke="#ffffff" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: court-scoreboard (148, 128, 104, 48) */}
    <ZoneGroup zoneId="court-scoreboard" activeZoneId={activeZoneId}>
      <rect x={152} y={132} width={96} height={40} rx={6} fill="#0f172a" stroke="#334155" strokeWidth={2} />
      <rect x={162} y={142} width={28} height={20} rx={3} fill="#ef4444" />
      <rect x={210} y={142} width={28} height={20} rx={3} fill="#3b82f6" />
    </ZoneGroup>

    {/* Zone: first-aid (158, 184, 84, 46) */}
    <ZoneGroup zoneId="first-aid" activeZoneId={activeZoneId}>
      <rect x={162} y={188} width={76} height={38} rx={6} fill="#ffffff" stroke="#ef4444" strokeWidth={2} />
      <rect x={196} y={195} width={8} height={24} rx={2} fill="#ef4444" />
      <rect x={188} y={203} width={24} height={8} rx={2} fill="#ef4444" />
    </ZoneGroup>

    {/* Zone: equipment-rack (286, 38, 90, 86) */}
    <ZoneGroup zoneId="equipment-rack" activeZoneId={activeZoneId}>
      <rect x={290} y={42} width={82} height={78} rx={6} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
      <circle cx={312} cy={66} r={12} fill="#f97316" />
      <circle cx={348} cy={66} r={12} fill="#eab308" />
      <line x1={300} y1={96} x2={362} y2={96} stroke="#475569" strokeWidth={4} strokeLinecap="round" />
    </ZoneGroup>

    {/* Zone: hydration-station (288, 138, 86, 82) */}
    <ZoneGroup zoneId="hydration-station" activeZoneId={activeZoneId}>
      <rect x={302} y={146} width={58} height={70} rx={6} fill="#bae6fd" stroke="#0284c7" strokeWidth={2} />
      <rect x={316} y={156} width={30} height={32} rx={4} fill="#38bdf8" />
    </ZoneGroup>
  </SceneFrame>
);

const CustomerServiceScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f8fafc">
    {/* Zone: queue-number (26, 30, 84, 68) */}
    <ZoneGroup zoneId="queue-number" activeZoneId={activeZoneId}>
      <rect x={30} y={34} width={76} height={60} rx={8} fill="#0f172a" />
      <circle cx={68} cy={64} r={18} fill="#ef4444" />
    </ZoneGroup>

    {/* Zone: return-bin (28, 124, 80, 96) */}
    <ZoneGroup zoneId="return-bin" activeZoneId={activeZoneId}>
      <rect x={32} y={128} width={72} height={88} rx={8} fill="#dbeafe" stroke="#2563eb" strokeWidth={2} />
      <rect x={44} y={140} width={48} height={12} rx={4} fill="#1d4ed8" />
    </ZoneGroup>

    {/* Zone: receipt-printer (132, 42, 72, 58) */}
    <ZoneGroup zoneId="receipt-printer" activeZoneId={activeZoneId}>
      <rect x={136} y={56} width={64} height={40} rx={6} fill="#334155" />
      <rect x={148} y={44} width={40} height={22} rx={2} fill="#ffffff" stroke="#94a3b8" strokeWidth={1.5} />
    </ZoneGroup>

    {/* Zone: card-terminal (214, 42, 62, 58) */}
    <ZoneGroup zoneId="card-terminal" activeZoneId={activeZoneId}>
      <rect x={220} y={46} width={50} height={50} rx={6} fill="#1e293b" />
      <rect x={228} y={52} width={34} height={20} rx={3} fill="#38bdf8" />
    </ZoneGroup>

    {/* Zone: service-counter (124, 110, 148, 108) */}
    <ZoneGroup zoneId="service-counter" activeZoneId={activeZoneId}>
      <rect x={128} y={128} width={140} height={86} rx={8} fill="#0d9488" />
      <rect x={124} y={116} width={148} height={16} rx={4} fill="#115e59" />
    </ZoneGroup>

    {/* Zone: pickup-shelf (288, 32, 88, 110) */}
    <ZoneGroup zoneId="pickup-shelf" activeZoneId={activeZoneId}>
      <rect x={292} y={36} width={80} height={102} rx={6} fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
      <rect x={302} y={48} width={26} height={26} rx={3} fill="#f59e0b" />
      <rect x={334} y={48} width={26} height={26} rx={3} fill="#fb923c" />
      <rect x={302} y={92} width={58} height={32} rx={3} fill="#d97706" />
    </ZoneGroup>

    {/* Zone: packaging-station (288, 152, 88, 68) */}
    <ZoneGroup zoneId="packaging-station" activeZoneId={activeZoneId}>
      <rect x={292} y={156} width={80} height={60} rx={6} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
      <rect x={308} y={168} width={48} height={36} rx={4} fill="#fdba74" stroke="#c2410c" strokeWidth={2} />
    </ZoneGroup>
  </SceneFrame>
);

const LibraryFloorScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#fefce8">
    {/* Zone: self-checkout (28, 32, 88, 86) */}
    <ZoneGroup zoneId="self-checkout" activeZoneId={activeZoneId}>
      <rect x={32} y={36} width={80} height={78} rx={6} fill="#334155" />
      <rect x={42} y={46} width={60} height={38} rx={4} fill="#38bdf8" />
    </ZoneGroup>

    {/* Zone: reference-desk (24, 130, 96, 92) */}
    <ZoneGroup zoneId="reference-desk" activeZoneId={activeZoneId}>
      <rect x={28} y={144} width={88} height={74} rx={8} fill="#b45309" />
      <rect x={24} y={134} width={96} height={14} rx={4} fill="#78350f" />
    </ZoneGroup>

    {/* Zone: book-stacks (138, 26, 124, 96) */}
    <ZoneGroup zoneId="book-stacks" activeZoneId={activeZoneId}>
      <rect x={142} y={30} width={116} height={88} rx={6} fill="#fde68a" stroke="#b45309" strokeWidth={2} />
      <rect x={152} y={40} width={14} height={32} fill="#ef4444" />
      <rect x={168} y={40} width={14} height={32} fill="#3b82f6" />
      <rect x={184} y={40} width={14} height={32} fill="#10b981" />
      <rect x={200} y={40} width={14} height={32} fill="#f59e0b" />
      <rect x={152} y={80} width={96} height={28} fill="#0d9488" opacity={0.7} />
    </ZoneGroup>

    {/* Zone: quiet-study (138, 134, 124, 88) */}
    <ZoneGroup zoneId="quiet-study" activeZoneId={activeZoneId}>
      <rect x={142} y={138} width={116} height={80} rx={8} fill="#e0f2fe" stroke="#0284c7" strokeWidth={2} />
      <rect x={162} y={160} width={76} height={36} rx={4} fill="#ffffff" stroke="#64748b" strokeWidth={2} />
      <circle cx={200} cy={150} r={8} fill="#f59e0b" />
    </ZoneGroup>

    {/* Zone: printer-station (280, 30, 94, 86) */}
    <ZoneGroup zoneId="printer-station" activeZoneId={activeZoneId}>
      <rect x={286} y={46} width={82} height={54} rx={6} fill="#475569" />
      <rect x={302} y={34} width={50} height={18} rx={2} fill="#ffffff" stroke="#94a3b8" strokeWidth={1.5} />
    </ZoneGroup>

    {/* Zone: return-slot (280, 128, 94, 48) */}
    <ZoneGroup zoneId="return-slot" activeZoneId={activeZoneId}>
      <rect x={284} y={132} width={86} height={40} rx={6} fill="#0f766e" />
      <rect x={296} y={146} width={62} height={12} rx={3} fill="#0f172a" />
    </ZoneGroup>

    {/* Zone: group-room (280, 184, 94, 44) */}
    <ZoneGroup zoneId="group-room" activeZoneId={activeZoneId}>
      <rect x={284} y={188} width={86} height={36} rx={6} fill="#ede9fe" stroke="#7c3aed" strokeWidth={2} />
      <circle cx={308} cy={206} r={7} fill="#8b5cf6" />
      <circle cx={328} cy={206} r={7} fill="#8b5cf6" />
      <circle cx={348} cy={206} r={7} fill="#8b5cf6" />
    </ZoneGroup>
  </SceneFrame>
);

const CommunityCenterScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f0fdf4">
    {/* Zone: bulletin-board (24, 28, 96, 86) */}
    <ZoneGroup zoneId="bulletin-board" activeZoneId={activeZoneId}>
      <rect x={28} y={32} width={88} height={78} rx={6} fill="#fdba74" stroke="#9a3412" strokeWidth={3} />
      <rect x={38} y={42} width={28} height={24} rx={2} fill="#fef08a" />
      <rect x={74} y={42} width={32} height={28} rx={2} fill="#bae6fd" />
      <rect x={44} y={74} width={44} height={24} rx={2} fill="#fbcfe8" />
    </ZoneGroup>

    {/* Zone: sign-in-table (24, 132, 96, 90) */}
    <ZoneGroup zoneId="sign-in-table" activeZoneId={activeZoneId}>
      <rect x={28} y={146} width={88} height={70} rx={6} fill="#0d9488" />
      <rect x={44} y={136} width={56} height={18} rx={3} fill="#ffffff" stroke="#cbd5e1" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: main-hall (136, 32, 128, 94) */}
    <ZoneGroup zoneId="main-hall" activeZoneId={activeZoneId}>
      <rect x={140} y={36} width={120} height={86} rx={8} fill="#dbeafe" stroke="#2563eb" strokeWidth={2} />
      <rect x={156} y={52} width={88} height={24} rx={4} fill="#3b82f6" />
    </ZoneGroup>

    {/* Zone: donation-box (168, 108, 64, 36) */}
    <ZoneGroup zoneId="donation-box" activeZoneId={activeZoneId}>
      <rect x={172} y={112} width={56} height={28} rx={4} fill="#f43f5e" stroke="#be123c" strokeWidth={2} />
      <rect x={186} y={116} width={28} height={5} rx={2} fill="#0f172a" />
    </ZoneGroup>

    {/* Zone: craft-workshop (136, 138, 128, 84) */}
    <ZoneGroup zoneId="craft-workshop" activeZoneId={activeZoneId}>
      <rect x={140} y={146} width={120} height={72} rx={8} fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
      <circle cx={176} cy={182} r={14} fill="#f59e0b" />
      <rect x={206} y={168} width={34} height={28} rx={4} fill="#10b981" />
    </ZoneGroup>

    {/* Zone: garden-patio (280, 28, 96, 94) */}
    <ZoneGroup zoneId="garden-patio" activeZoneId={activeZoneId}>
      <rect x={284} y={32} width={88} height={86} rx={8} fill="#bbf7d0" stroke="#16a34a" strokeWidth={2} />
      <circle cx={312} cy={64} r={16} fill="#22c55e" />
      <circle cx={344} cy={82} r={14} fill="#15803d" />
    </ZoneGroup>

    {/* Zone: refreshment-bar (280, 136, 96, 86) */}
    <ZoneGroup zoneId="refreshment-bar" activeZoneId={activeZoneId}>
      <rect x={284} y={148} width={88} height={70} rx={6} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={2} />
      <rect x={302} y={158} width={18} height={26} rx={3} fill="#f97316" />
      <rect x={334} y={158} width={18} height={26} rx={3} fill="#06b6d4" />
    </ZoneGroup>
  </SceneFrame>
);

const CampusServicesScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f8fafc">
    {/* Zone: id-card-office (24, 32, 92, 88) */}
    <ZoneGroup zoneId="id-card-office" activeZoneId={activeZoneId}>
      <rect x={28} y={36} width={84} height={80} rx={8} fill="#e0f2fe" stroke="#0284c7" strokeWidth={2} />
      <rect x={40} y={54} width={60} height={42} rx={4} fill="#ffffff" stroke="#0369a1" strokeWidth={2} />
      <circle cx={56} cy={74} r={8} fill="#38bdf8" />
    </ZoneGroup>

    {/* Zone: advisor-window (24, 134, 92, 88) */}
    <ZoneGroup zoneId="advisor-window" activeZoneId={activeZoneId}>
      <rect x={28} y={138} width={84} height={80} rx={8} fill="#ccfbf1" stroke="#0f766e" strokeWidth={2} />
      <circle cx={70} cy={168} r={14} fill="#14b8a6" />
      <rect x={44} y={188} width={52} height={20} rx={4} fill="#0f766e" />
    </ZoneGroup>

    {/* Zone: mailroom-lockers (134, 30, 132, 92) */}
    <ZoneGroup zoneId="mailroom-lockers" activeZoneId={activeZoneId}>
      <rect x={138} y={34} width={124} height={84} rx={6} fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
      <rect x={146} y={42} width={34} height={32} rx={3} fill="#ffffff" />
      <rect x={184} y={42} width={34} height={32} rx={3} fill="#ffffff" />
      <rect x={222} y={42} width={32} height={32} rx={3} fill="#ffffff" />
    </ZoneGroup>

    {/* Zone: directory-stand (172, 110, 56, 36) */}
    <ZoneGroup zoneId="directory-stand" activeZoneId={activeZoneId}>
      <rect x={176} y={114} width={48} height={28} rx={4} fill="#334155" />
      <line x1={184} y1={124} x2={216} y2={124} stroke="#38bdf8" strokeWidth={3} />
      <line x1={184} y1={132} x2={210} y2={132} stroke="#94a3b8" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: it-helpdesk (134, 136, 132, 86) */}
    <ZoneGroup zoneId="it-helpdesk" activeZoneId={activeZoneId}>
      <rect x={138} y={142} width={124} height={76} rx={8} fill="#ede9fe" stroke="#6d28d9" strokeWidth={2} />
      <rect x={166} y={156} width={68} height={42} rx={4} fill="#1e293b" />
      <rect x={172} y={162} width={56} height={30} rx={2} fill="#38bdf8" />
    </ZoneGroup>

    {/* Zone: shuttle-stop (282, 30, 94, 92) */}
    <ZoneGroup zoneId="shuttle-stop" activeZoneId={activeZoneId}>
      <rect x={286} y={34} width={86} height={84} rx={8} fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
      <rect x={300} y={54} width={58} height={34} rx={6} fill="#f59e0b" />
      <circle cx={312} cy={92} r={6} fill="#1e293b" />
      <circle cx={346} cy={92} r={6} fill="#1e293b" />
    </ZoneGroup>

    {/* Zone: housing-board (282, 136, 94, 86) */}
    <ZoneGroup zoneId="housing-board" activeZoneId={activeZoneId}>
      <rect x={286} y={140} width={86} height={78} rx={8} fill="#dcfce7" stroke="#15803d" strokeWidth={2} />
      <polygon points="329,154 304,176 354,176" fill="#16a34a" />
      <rect x={312} y={176} width={34} height={28} fill="#86efac" />
    </ZoneGroup>
  </SceneFrame>
);

const MusicStudioScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#0f172a">
    {/* Zone: recording-light (170, 10, 60, 28) */}
    <ZoneGroup zoneId="recording-light" activeZoneId={activeZoneId}>
      <rect x={174} y={12} width={52} height={24} rx={6} fill="#be123c" stroke="#fda4af" strokeWidth={2} />
      <circle cx={200} cy={24} r={6} fill="#fecdd3" />
    </ZoneGroup>

    {/* Zone: studio-monitors (136, 28, 128, 74) */}
    <ZoneGroup zoneId="studio-monitors" activeZoneId={activeZoneId}>
      <rect x={142} y={36} width={44} height={62} rx={6} fill="#334155" stroke="#64748b" strokeWidth={2} />
      <circle cx={164} cy={72} r={14} fill="#1e293b" stroke="#94a3b8" strokeWidth={2} />
      <rect x={214} y={36} width={44} height={62} rx={6} fill="#334155" stroke="#64748b" strokeWidth={2} />
      <circle cx={236} cy={72} r={14} fill="#1e293b" stroke="#94a3b8" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: microphone-stand (30, 40, 80, 170) */}
    <ZoneGroup zoneId="microphone-stand" activeZoneId={activeZoneId}>
      <ellipse cx={70} cy={72} rx={14} ry={22} fill="#94a3b8" stroke="#e2e8f0" strokeWidth={2} />
      <line x1={70} y1={94} x2={70} y2={200} stroke="#cbd5e1" strokeWidth={4} />
      <line x1={48} y1={202} x2={92} y2={202} stroke="#cbd5e1" strokeWidth={5} strokeLinecap="round" />
    </ZoneGroup>

    {/* Zone: mixing-console (126, 118, 148, 96) */}
    <ZoneGroup zoneId="mixing-console" activeZoneId={activeZoneId}>
      <rect x={130} y={122} width={140} height={82} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2} />
      <line x1={152} y1={138} x2={152} y2={186} stroke="#64748b" strokeWidth={4} />
      <line x1={184} y1={138} x2={184} y2={186} stroke="#64748b" strokeWidth={4} />
      <line x1={216} y1={138} x2={216} y2={186} stroke="#64748b" strokeWidth={4} />
      <line x1={248} y1={138} x2={248} y2={186} stroke="#64748b" strokeWidth={4} />
      <rect x={144} y={154} width={16} height={10} rx={2} fill="#2dd4bf" />
      <rect x={176} y={168} width={16} height={10} rx={2} fill="#38bdf8" />
      <rect x={208} y={146} width={16} height={10} rx={2} fill="#f59e0b" />
      <rect x={240} y={162} width={16} height={10} rx={2} fill="#2dd4bf" />
    </ZoneGroup>

    {/* Zone: cable-patchbay (134, 196, 132, 34) */}
    <ZoneGroup zoneId="cable-patchbay" activeZoneId={activeZoneId}>
      <rect x={138} y={200} width={124} height={24} rx={4} fill="#334155" />
      <circle cx={158} cy={212} r={4} fill="#f59e0b" />
      <circle cx={186} cy={212} r={4} fill="#38bdf8" />
      <circle cx={214} cy={212} r={4} fill="#2dd4bf" />
      <circle cx={242} cy={212} r={4} fill="#f43f5e" />
    </ZoneGroup>

    {/* Zone: headphone-hook (288, 34, 82, 74) */}
    <ZoneGroup zoneId="headphone-hook" activeZoneId={activeZoneId}>
      <path d="M308 76 A22 22 0 0 1 352 76" fill="none" stroke="#38bdf8" strokeWidth={5} />
      <rect x={302} y={72} width={12} height={24} rx={4} fill="#0284c7" />
      <rect x={346} y={72} width={12} height={24} rx={4} fill="#0284c7" />
    </ZoneGroup>

    {/* Zone: keyboard-rack (284, 124, 92, 90) */}
    <ZoneGroup zoneId="keyboard-rack" activeZoneId={activeZoneId}>
      <rect x={288} y={136} width={84} height={64} rx={6} fill="#ffffff" stroke="#475569" strokeWidth={2} />
      <rect x={300} y={136} width={10} height={36} fill="#0f172a" />
      <rect x={320} y={136} width={10} height={36} fill="#0f172a" />
      <rect x={346} y={136} width={10} height={36} fill="#0f172a" />
    </ZoneGroup>
  </SceneFrame>
);

const WorkplaceSafetyScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#fffbeb">
    {/* Zone: hard-hat-rack (24, 32, 90, 86) */}
    <ZoneGroup zoneId="hard-hat-rack" activeZoneId={activeZoneId}>
      <path d="M40 88 A28 28 0 0 1 96 88 Z" fill="#facc15" stroke="#ca8a04" strokeWidth={2} />
      <rect x={34} y={88} width={68} height={8} rx={4} fill="#eab308" />
    </ZoneGroup>

    {/* Zone: badge-scanner (24, 134, 90, 86) */}
    <ZoneGroup zoneId="badge-scanner" activeZoneId={activeZoneId}>
      <rect x={44} y={142} width={50} height={70} rx={6} fill="#334155" />
      <circle cx={69} cy={162} r={8} fill="#22c55e" />
      <rect x={54} y={180} width={30} height={20} rx={3} fill="#e2e8f0" />
    </ZoneGroup>

    {/* Zone: control-switch (138, 34, 124, 86) */}
    <ZoneGroup zoneId="control-switch" activeZoneId={activeZoneId}>
      <rect x={144} y={38} width={112} height={78} rx={6} fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
      <circle cx={180} cy={76} r={16} fill="#22c55e" />
      <circle cx={224} cy={76} r={16} fill="#ef4444" />
    </ZoneGroup>

    {/* Zone: warning-beacon (172, 106, 56, 36) */}
    <ZoneGroup zoneId="warning-beacon" activeZoneId={activeZoneId}>
      <path d="M184 134 A16 16 0 0 1 216 134 Z" fill="#f97316" stroke="#c2410c" strokeWidth={2} />
      <rect x={180} y={134} width={40} height={6} rx={2} fill="#334155" />
    </ZoneGroup>

    {/* Zone: safety-barrier (138, 136, 124, 86) */}
    <ZoneGroup zoneId="safety-barrier" activeZoneId={activeZoneId}>
      <rect x={142} y={156} width={116} height={20} rx={3} fill="#facc15" stroke="#1e293b" strokeWidth={2} />
      <line x1={154} y1={176} x2={154} y2={216} stroke="#475569" strokeWidth={6} />
      <line x1={246} y1={176} x2={246} y2={216} stroke="#475569" strokeWidth={6} />
    </ZoneGroup>

    {/* Zone: extinguisher (284, 32, 88, 92) */}
    <ZoneGroup zoneId="extinguisher" activeZoneId={activeZoneId}>
      <rect x={312} y={54} width={32} height={62} rx={10} fill="#dc2626" />
      <rect x={322} y={42} width={12} height={12} fill="#1e293b" />
      <path d="M322 48 L302 64" stroke="#1e293b" strokeWidth={4} strokeLinecap="round" />
    </ZoneGroup>

    {/* Zone: emergency-exit (284, 136, 88, 86) */}
    <ZoneGroup zoneId="emergency-exit" activeZoneId={activeZoneId}>
      <rect x={288} y={140} width={80} height={78} rx={6} fill="#16a34a" stroke="#14532d" strokeWidth={2} />
      <polygon points="312,179 340,179 332,167 348,179 332,191 340,179" fill="#ffffff" stroke="#ffffff" strokeWidth={2} />
    </ZoneGroup>
  </SceneFrame>
);

const LabEquipmentScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f0fdfa">
    {/* Zone: eyewash-station (24, 32, 88, 88) */}
    <ZoneGroup zoneId="eyewash-station" activeZoneId={activeZoneId}>
      <rect x={28} y={36} width={80} height={80} rx={8} fill="#dcfce7" stroke="#16a34a" strokeWidth={2} />
      <circle cx={56} cy={76} r={10} fill="#38bdf8" />
      <circle cx={80} cy={76} r={10} fill="#38bdf8" />
    </ZoneGroup>

    {/* Zone: microscope-bench (24, 134, 92, 88) */}
    <ZoneGroup zoneId="microscope-bench" activeZoneId={activeZoneId}>
      <rect x={44} y={202} width={52} height={12} rx={3} fill="#334155" />
      <path d="M76 202 C92 184, 92 154, 72 146" fill="none" stroke="#475569" strokeWidth={6} />
      <rect x={60} y={140} width={16} height={36} rx={3} fill="#0d9488" transform="rotate(20 68 158)" />
    </ZoneGroup>

    {/* Zone: fume-hood (128, 26, 144, 104) */}
    <ZoneGroup zoneId="fume-hood" activeZoneId={activeZoneId}>
      <rect x={132} y={30} width={136} height={96} rx={6} fill="#e2e8f0" stroke="#475569" strokeWidth={2} />
      <rect x={144} y={44} width={112} height={58} rx={3} fill="#bae6fd" opacity={0.75} stroke="#0284c7" strokeWidth={2} />
      <line x1={144} y1={84} x2={256} y2={84} stroke="#0369a1" strokeWidth={3} />
    </ZoneGroup>

    {/* Zone: centrifuge (132, 142, 92, 80) */}
    <ZoneGroup zoneId="centrifuge" activeZoneId={activeZoneId}>
      <rect x={136} y={154} width={84} height={62} rx={8} fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
      <ellipse cx={178} cy={156} rx={34} ry={10} fill="#94a3b8" stroke="#334155" strokeWidth={2} />
    </ZoneGroup>

    {/* Zone: glassware-shelf (226, 142, 54, 80) */}
    <ZoneGroup zoneId="glassware-shelf" activeZoneId={activeZoneId}>
      <rect x={230} y={146} width={46} height={72} rx={4} fill="#ffffff" stroke="#94a3b8" strokeWidth={2} />
      <polygon points="240,206 246,184 252,184 258,206" fill="#38bdf8" />
      <rect x={262} y={182} width={8} height={24} rx={2} fill="#14b8a6" />
    </ZoneGroup>

    {/* Zone: refrigerator (286, 30, 88, 112) */}
    <ZoneGroup zoneId="refrigerator" activeZoneId={activeZoneId}>
      <rect x={290} y={34} width={80} height={104} rx={6} fill="#ffffff" stroke="#64748b" strokeWidth={2} />
      <line x1={290} y1={72} x2={370} y2={72} stroke="#94a3b8" strokeWidth={2} />
      <line x1={300} y1={48} x2={300} y2={64} stroke="#475569" strokeWidth={3} strokeLinecap="round" />
      <line x1={300} y1={84} x2={300} y2={116} stroke="#475569" strokeWidth={3} strokeLinecap="round" />
    </ZoneGroup>

    {/* Zone: biohazard-bin (286, 150, 88, 72) */}
    <ZoneGroup zoneId="biohazard-bin" activeZoneId={activeZoneId}>
      <rect x={298} y={156} width={64} height={62} rx={6} fill="#ef4444" stroke="#991b1b" strokeWidth={2} />
      <circle cx={330} cy={188} r={12} fill="none" stroke="#fef08a" strokeWidth={3} />
    </ZoneGroup>
  </SceneFrame>
);

const EverydayKioskScene: React.FC<SceneComponentProps> = ({ activeZoneId }) => (
  <SceneFrame bg="#f8fafc">
    <rect x={20} y={24} width={360} height={206} rx={14} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={2} />

    {/* Zone: barcode-scanner (30, 44, 82, 76) */}
    <ZoneGroup zoneId="barcode-scanner" activeZoneId={activeZoneId}>
      <rect x={36} y={48} width={70} height={68} rx={8} fill="#1e293b" />
      <line x1={48} y1={82} x2={94} y2={82} stroke="#ef4444" strokeWidth={3} />
    </ZoneGroup>

    {/* Zone: receipt-chute (30, 134, 82, 68) */}
    <ZoneGroup zoneId="receipt-chute" activeZoneId={activeZoneId}>
      <rect x={36} y={140} width={70} height={56} rx={6} fill="#334155" />
      <rect x={48} y={154} width={46} height={28} rx={2} fill="#ffffff" />
    </ZoneGroup>

    {/* Zone: touch-screen (128, 36, 144, 98) */}
    <ZoneGroup zoneId="touch-screen" activeZoneId={activeZoneId}>
      <rect x={132} y={40} width={136} height={90} rx={8} fill="#0f172a" stroke="#334155" strokeWidth={2} />
      <rect x={140} y={48} width={120} height={74} rx={4} fill="#38bdf8" />
      <rect x={152} y={62} width={42} height={22} rx={4} fill="#ffffff" opacity={0.85} />
      <rect x={204} y={62} width={42} height={22} rx={4} fill="#ffffff" opacity={0.85} />
      <rect x={152} y={92} width={94} height={18} rx={4} fill="#0f766e" />
    </ZoneGroup>

    {/* Zone: help-button (170, 136, 60, 28) */}
    <ZoneGroup zoneId="help-button" activeZoneId={activeZoneId}>
      <rect x={174} y={138} width={52} height={24} rx={12} fill="#f59e0b" stroke="#b45309" strokeWidth={2} />
      <circle cx={200} cy={150} r={5} fill="#ffffff" />
    </ZoneGroup>

    {/* Zone: dispense-tray (128, 164, 144, 58) */}
    <ZoneGroup zoneId="dispense-tray" activeZoneId={activeZoneId}>
      <rect x={134} y={168} width={132} height={48} rx={6} fill="#1e293b" stroke="#475569" strokeWidth={2} />
      <rect x={146} y={180} width={108} height={24} rx={3} fill="#0f172a" />
    </ZoneGroup>

    {/* Zone: card-slot (286, 42, 84, 68) */}
    <ZoneGroup zoneId="card-slot" activeZoneId={activeZoneId}>
      <rect x={290} y={46} width={76} height={60} rx={8} fill="#334155" />
      <rect x={302} y={68} width={52} height={12} rx={3} fill="#22c55e" />
    </ZoneGroup>

    {/* Zone: cash-acceptor (286, 124, 84, 64) */}
    <ZoneGroup zoneId="cash-acceptor" activeZoneId={activeZoneId}>
      <rect x={290} y={128} width={76} height={56} rx={8} fill="#475569" />
      <rect x={304} y={148} width={48} height={14} rx={3} fill="#10b981" />
    </ZoneGroup>
  </SceneFrame>
);

export const SCENE_REGISTRY: Record<SceneTemplateId, React.FC<SceneComponentProps>> = {
  'coffee-machine': CoffeeMachineScene,
  'kitchen-prep': KitchenPrepScene,
  'transit-station': TransitStationScene,
  'museum-gallery': MuseumGalleryScene,
  'sports-complex': SportsComplexScene,
  'customer-service': CustomerServiceScene,
  'library-floor': LibraryFloorScene,
  'community-center': CommunityCenterScene,
  'campus-services': CampusServicesScene,
  'music-studio': MusicStudioScene,
  'workplace-safety': WorkplaceSafetyScene,
  'lab-equipment': LabEquipmentScene,
  'everyday-kiosk': EverydayKioskScene,
};

const ALLOWED_CUSTOM_SVG_TAGS = new Set<SafeSvgTag>([
  'rect',
  'circle',
  'ellipse',
  'line',
  'polygon',
  'polyline',
  'path',
  'g',
]);

function renderSafeSvgElement(
  el: SafeSvgElement,
  key: string,
  activeZoneId?: string,
): React.ReactNode {
  if (!ALLOWED_CUSTOM_SVG_TAGS.has(el.tag)) return null;

  const isZoneMatch = Boolean(el.zoneId && activeZoneId && el.zoneId === activeZoneId);
  const hasActiveZone = Boolean(activeZoneId);

  const props: Record<string, unknown> = { key };
  if (el.x !== undefined) props.x = el.x;
  if (el.y !== undefined) props.y = el.y;
  if (el.width !== undefined) props.width = el.width;
  if (el.height !== undefined) props.height = el.height;
  if (el.rx !== undefined) props.rx = el.rx;
  if (el.ry !== undefined) props.ry = el.ry;
  if (el.cx !== undefined) props.cx = el.cx;
  if (el.cy !== undefined) props.cy = el.cy;
  if (el.r !== undefined) props.r = el.r;
  if (el.x1 !== undefined) props.x1 = el.x1;
  if (el.y1 !== undefined) props.y1 = el.y1;
  if (el.x2 !== undefined) props.x2 = el.x2;
  if (el.y2 !== undefined) props.y2 = el.y2;
  if (el.points !== undefined) props.points = el.points;
  if (el.d !== undefined) props.d = el.d;
  if (el.fill !== undefined) props.fill = el.fill;
  if (el.stroke !== undefined) props.stroke = el.stroke;
  if (el.strokeWidth !== undefined) props.strokeWidth = el.strokeWidth;
  if (el.strokeLinecap !== undefined) props.strokeLinecap = el.strokeLinecap;
  if (el.strokeLinejoin !== undefined) props.strokeLinejoin = el.strokeLinejoin;
  if (el.strokeDasharray !== undefined) props.strokeDasharray = el.strokeDasharray;
  if (el.transform !== undefined) props.transform = el.transform;

  if (el.zoneId) {
    props['data-zone-id'] = el.zoneId;
    props.opacity = hasActiveZone && !isZoneMatch ? 0.62 : el.opacity ?? 1;
    if (isZoneMatch) {
      props.style = { filter: 'drop-shadow(0 0 6px rgba(13, 148, 136, 0.55))' };
    }
  } else if (el.opacity !== undefined) {
    props.opacity = el.opacity;
  }

  const children = Array.isArray(el.children)
    ? el.children.map((child, idx) => renderSafeSvgElement(child, `${key}-${idx}`, activeZoneId))
    : undefined;

  return React.createElement(el.tag, props, ...(children || []));
}

export const SafeCustomSvgRenderer: React.FC<{
  spec: CustomSvgSceneSpec;
  activeZoneId?: string;
}> = ({ spec, activeZoneId }) => {
  return (
    <svg
      viewBox={spec.viewBox || '0 0 400 250'}
      className="w-full h-auto block select-none"
      role="img"
      aria-label="Custom scene visual context"
    >
      <rect
        x={0}
        y={0}
        width={400}
        height={250}
        rx={12}
        fill={spec.background || '#f8fafc'}
      />
      {spec.elements.map((el, idx) => renderSafeSvgElement(el, `el-${idx}`, activeZoneId))}
    </svg>
  );
};
