// ============================================================
// ZenBonsai – Animated 5-stage SVG Zen Plant / Bonsai visual
// Evolves: Seed -> Sprout -> Sapling -> Blooming Zen Tree -> Golden Mastery
// ============================================================
import { ZEN_STAGES, getZenStage } from "../lib/zenGrowth";

const BonsaiSvg = ({ stage, accent }) => {
  return (
    <svg
      viewBox="0 0 240 220"
      className="zen-bonsai-svg"
      role="img"
      aria-label={`Zen Bonsai Stage ${stage}`}
    >
      <defs>
        <radialGradient id="zenAura" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#262626" />
          <stop offset="100%" stopColor="#0a0a0a" />
        </linearGradient>
        <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={stage === 5 ? "#e5e5e5" : "#737373"} />
          <stop offset="100%" stopColor={stage === 5 ? "#a3a3a3" : "#404040"} />
        </linearGradient>
        <linearGradient id="leafGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stage === 5 ? "#ffffff" : "#e5e5e5"} />
          <stop offset="100%" stopColor={stage === 5 ? "#a3a3a3" : "#737373"} />
        </linearGradient>
      </defs>

      {/* Ambient Zen Aura */}
      <circle cx="120" cy="105" r="90" fill="url(#zenAura)" className="zen-aura-pulse" />

      {/* Enso / Halo Ring */}
      <circle
        cx="120"
        cy="106"
        r="76"
        fill="none"
        stroke={accent}
        strokeOpacity={stage === 5 ? "0.45" : "0.22"}
        strokeWidth={stage === 5 ? "3" : "2"}
        strokeDasharray="360 60"
        strokeLinecap="round"
        className="zen-enso-ring"
      />

      {/* Ceramic Bonsai Pot */}
      <g className="zen-pot">
        <path d="M68 172 L172 172 L162 198 C160 202 156 204 152 204 L88 204 C84 204 80 202 78 198 Z" fill="url(#potGrad)" />
        <rect x="60" y="164" width="120" height="10" rx="5" fill="#404040" />
        {/* Soil mound */}
        <path d="M74 164 Q120 148 166 164 Z" fill="#262626" />
        {stage >= 3 && (
          <>
            <ellipse cx="90" cy="162" rx="9" ry="4" fill="#525252" opacity="0.8" />
            <ellipse cx="150" cy="163" rx="7" ry="3.5" fill="#525252" opacity="0.7" />
          </>
        )}
      </g>

      {/* Stage 1: Seed */}
      {stage === 1 && (
        <g className="zen-stage-1">
          <path d="M120 162 Q114 170 108 174" stroke="#a3a3a3" strokeWidth="1.5" fill="none" opacity="0.5" />
          <path d="M120 162 Q126 170 132 173" stroke="#a3a3a3" strokeWidth="1.5" fill="none" opacity="0.5" />
          <ellipse
            cx="120"
            cy="151"
            rx="10"
            ry="13"
            transform="rotate(12 120 151)"
            fill="#d4d4d4"
            className="zen-seed-glow"
          />
          <path d="M117 143 Q122 150 119 159" stroke="#ffffff" strokeWidth="1.5" fill="none" opacity="0.8" />
        </g>
      )}

      {/* Stage 2: Sprout */}
      {stage === 2 && (
        <g className="zen-sway">
          <path
            d="M120 160 Q116 138 120 118"
            stroke="#a3a3a3"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="105" cy="118" rx="16" ry="7.5" transform="rotate(-24 105 118)" fill="url(#leafGrad)" />
          <ellipse cx="135" cy="122" rx="15" ry="7" transform="rotate(24 135 122)" fill="url(#leafGrad)" />
          <circle cx="120" cy="114" r="3" fill="#ffffff" />
        </g>
      )}

      {/* Stage 3: Sapling */}
      {stage === 3 && (
        <g className="zen-sway-gentle">
          <path
            d="M116 160 C106 136 132 120 120 92"
            stroke="url(#trunkGrad)"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M118 128 Q98 118 90 108"
            stroke="url(#trunkGrad)"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="122" cy="86" rx="30" ry="18" fill="url(#leafGrad)" />
          <ellipse cx="88" cy="106" rx="20" ry="13" fill="#a3a3a3" />
          <ellipse cx="136" cy="96" rx="18" ry="12" fill="#d4d4d4" opacity="0.9" />
        </g>
      )}

      {/* Stage 4 & 5: Blooming Zen Tree & Monochrome Mastery */}
      {stage >= 4 && (
        <g className="zen-sway-gentle">
          {/* Sculpted Bonsai Trunk & Branches */}
          <path
            d="M114 162 C98 134 138 118 118 82"
            stroke="url(#trunkGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M116 124 Q86 112 72 98"
            stroke="url(#trunkGrad)"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M122 104 Q148 94 162 84"
            stroke="url(#trunkGrad)"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Layered Canopy */}
          <ellipse cx="120" cy="74" rx="44" ry="24" fill="url(#leafGrad)" />
          <ellipse cx="72" cy="96" rx="28" ry="17" fill="url(#leafGrad)" opacity="0.95" />
          <ellipse cx="162" cy="86" rx="26" ry="16" fill="url(#leafGrad)" opacity="0.92" />
          <ellipse cx="102" cy="88" rx="26" ry="16" fill={stage === 5 ? "#f5f5f5" : "#a3a3a3"} opacity="0.85" />

          {/* Blossoms */}
          {[
            [92, 68],
            [132, 62],
            [62, 92],
            [168, 82],
            [116, 84],
            [146, 76],
          ].map(([bx, by], i) => (
            <g key={i} className="zen-blossom" style={{ animationDelay: `${i * 0.35}s` }}>
              <circle
                cx={bx}
                cy={by}
                r={stage === 5 ? 5.2 : 4.5}
                fill="#ffffff"
              />
              <circle
                cx={bx}
                cy={by}
                r="2"
                fill="#171717"
              />
            </g>
          ))}
        </g>
      )}

      {/* Stage 5 Floating Monochrome Motes */}
      {stage === 5 && (
        <g className="zen-motes">
          {[
            [56, 62],
            [184, 58],
            [44, 126],
            [196, 120],
            [120, 34],
          ].map(([mx, my], i) => (
            <circle
              key={i}
              cx={mx}
              cy={my}
              r="3"
              fill="#ffffff"
              className="zen-mote"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          ))}
        </g>
      )}
    </svg>
  );
};

const ZenBonsai = ({
  streak = 0,
  completionPercent = 0,
  quizAccuracy = null,
  unlockedCount = 0,
  onShareClick,
}) => {
  const info = getZenStage(streak, completionPercent);

  return (
    <section className="zen-garden-card" aria-label="Zen Botanical Growth">
      <div className="zen-garden-visual">
        <BonsaiSvg stage={info.stage} accent={info.accent} />
      </div>

      <div className="zen-garden-body">
        <div className="zen-stage-pill" style={{ "--zen-accent": info.accent }}>
          <span className="zen-stage-dot" />
          Stage {info.stage} of 5 · {info.name}
        </div>

        <h2 className="zen-garden-title">Your Zen Study Garden</h2>
        <p className="zen-garden-desc">{info.description}</p>

        {/* 5-Stage Stepper */}
        <div className="zen-stage-track" aria-label="Growth stages">
          {ZEN_STAGES.map((st) => (
            <div
              key={st.stage}
              className={`zen-stage-step ${
                st.stage <= info.stage ? "zen-stage-step--active" : ""
              } ${st.stage === info.stage ? "zen-stage-step--current" : ""}`}
              title={`Stage ${st.stage}: ${st.name}`}
            >
              <span className="zen-stage-node">{st.stage}</span>
              <span className="zen-stage-label">{st.shortName}</span>
            </div>
          ))}
        </div>

        {/* Metrics Row */}
        <div className="zen-metrics-row">
          <div className="zen-metric">
            <span className="zen-metric-label">🔥 Streak</span>
            <span className="zen-metric-val">
              {streak} {streak === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="zen-metric">
            <span className="zen-metric-label">📈 Progress</span>
            <span className="zen-metric-val">{completionPercent}%</span>
          </div>
          <div className="zen-metric">
            <span className="zen-metric-label">🎯 Quiz Avg</span>
            <span className="zen-metric-val">
              {quizAccuracy !== null && quizAccuracy !== undefined
                ? `${quizAccuracy}%`
                : "—"}
            </span>
          </div>
          <div className="zen-metric">
            <span className="zen-metric-label">🪪 Zen Cards</span>
            <span className="zen-metric-val">{unlockedCount}</span>
          </div>
        </div>

        {/* Next Stage Progress */}
        {info.nextStage ? (
          <div className="zen-next-wrap">
            <div className="zen-next-head">
              <span>Next: {info.nextStage.name}</span>
              <span>{info.nextHint}</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill zen-next-fill"
                style={{ width: `${info.progressToNext}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="zen-next-head">
            <span>✨ {info.nextHint}</span>
          </div>
        )}

        {onShareClick && (
          <div className="zen-garden-actions">
            <button
              type="button"
              className="btn btn-primary zen-share-btn"
              onClick={onShareClick}
            >
              ✨ Share Milestone
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ZenBonsai;
