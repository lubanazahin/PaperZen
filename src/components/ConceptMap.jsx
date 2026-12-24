// ============================================================
// ConceptMap – Interactive SVG Concept Map for the Live Demo
// ============================================================
import { useState } from "react";
import { DEMO_CONCEPT_MAP } from "../lib/demoData";
import { hapticTap } from "../lib/haptics";

const ConceptMap = () => {
  const [selectedId, setSelectedId] = useState(DEMO_CONCEPT_MAP.nodes[0].id);

  const selected =
    selectedId === DEMO_CONCEPT_MAP.center.id
      ? DEMO_CONCEPT_MAP.center
      : DEMO_CONCEPT_MAP.nodes.find((n) => n.id === selectedId) ||
        DEMO_CONCEPT_MAP.center;

  return (
    <div className="concept-map-wrap">
      <div className="concept-map-header">
        <h3>🗺️ Interactive Concept Map</h3>
        <p className="muted">Tap any node to explore how deep learning principles connect.</p>
      </div>

      <svg
        viewBox="0 0 500 320"
        className="concept-map-svg"
        role="img"
        aria-label="Concept map of Deep Learning and Memory"
      >
        {/* Connecting edges */}
        {DEMO_CONCEPT_MAP.nodes.map((node) => {
          const active = selectedId === node.id;
          return (
            <line
              key={`edge-${node.id}`}
              x1="250"
              y1="150"
              x2={node.x}
              y2={node.y}
              stroke={active ? node.color : "#cbd5e1"}
              strokeWidth={active ? 3 : 1.8}
              strokeDasharray={active ? "none" : "5 4"}
            />
          );
        })}

        {/* Center node */}
        <g
          className="cm-node"
          onClick={() => {
            hapticTap(10);
            setSelectedId(DEMO_CONCEPT_MAP.center.id);
          }}
        >
          <rect
            x="176"
            y="126"
            width="148"
            height="48"
            rx="24"
            fill="#000000"
            stroke={
              selectedId === DEMO_CONCEPT_MAP.center.id ? "#000000" : "#525252"
            }
            strokeWidth="2.5"
          />
          <text
            x="250"
            y="155"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="13"
            fontWeight="700"
          >
            {DEMO_CONCEPT_MAP.center.label}
          </text>
        </g>

        {/* Satellite nodes */}
        {DEMO_CONCEPT_MAP.nodes.map((node) => {
          const active = selectedId === node.id;
          return (
            <g
              key={node.id}
              className="cm-node"
              onClick={() => {
                hapticTap(10);
                setSelectedId(node.id);
              }}
            >
              <rect
                x={node.x - 68}
                y={node.y - 20}
                width="136"
                height="40"
                rx="20"
                fill={active ? node.color : "#ffffff"}
                stroke={node.color}
                strokeWidth="2"
              />
              <text
                x={node.x}
                y={node.y + 5}
                textAnchor="middle"
                fill={active ? "#ffffff" : "#1e293b"}
                fontSize="12"
                fontWeight="700"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="concept-detail-card">
        <span className="concept-detail-title">{selected.label}</span>
        <p className="concept-detail-body">{selected.detail}</p>
      </div>
    </div>
  );
};

export default ConceptMap;
