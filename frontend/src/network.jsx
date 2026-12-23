import React from 'react';

export function makeLayout(layers, nodes, vertical) {
  const groups = layers.map(layer => nodes.filter(node => node.layer === layer.id));
  const points = new Map();
  groups.forEach((group, layerIndex) => {
    group.forEach((node, index) => {
      const offset = (index - (group.length - 1) / 2) * 112;
      points.set(node.id, {
        x: vertical ? offset : layerIndex * 560,
        y: vertical ? layerIndex * 180 : offset,
        index, layerIndex
      });
    });
  });
  const edges = [];
  groups.slice(0, -1).forEach((group, index) => {
    group.forEach(from => groups[index + 1].forEach(to => edges.push({ from, to, layerIndex: index })));
  });
  return { groups, points, edges, vertical };
}

function edgePath(a, b, vertical) {
  if (vertical) {
    const mid = (a.y + b.y) / 2;
    return `M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`;
  }
  const mid = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`;
}

function bounds(points) {
  const all = [...points.values()];
  const minX = Math.min(...all.map(p => p.x)) - 85;
  const minY = Math.min(...all.map(p => p.y)) - 75;
  const maxX = Math.max(...all.map(p => p.x)) + 85;
  const maxY = Math.max(...all.map(p => p.y)) + 85;
  return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
}

export function Network({ layout, selected, skill, mode, onNavigate, layers, intro = false, viewport }) {
  const { points, edges, vertical } = layout;
  const focused = points.get(selected);
  const overview = mode !== 'focus';
  const mini = mode === 'mini';
  const width = viewport?.width || (vertical ? 360 : 1200);
  const height = viewport?.height || (vertical ? 270 : 650);
  const reversed = focused?.layerIndex >= 2;
  const scale = vertical ? 0.8 : Math.max(0.95, Math.min(1.9, width / 930));
  const targetX = vertical ? width / 2 : width * (reversed ? 0.72 : 0.28);
  const targetY = vertical ? height * 0.42 : height * 0.44;
  const transform = focused && !overview
    ? `translate(${targetX - focused.x * scale}px, ${targetY - focused.y * scale}px) scale(${scale})`
    : undefined;
  const matches = node => !!skill && (node.skills?.includes(skill) || node.skills?.includes('*'));
  const highlighted = new Set(
    skill ? layout.groups.flat().filter(matches).map(node => node.id) : []
  );
  function isHighlightedEdge(from, to) {
    if (!highlighted.has(from.id) || !highlighted.has(to.id)) return false;
    if (from.layer === 'experience' && to.layer === 'projects') {
      return (from.projects || []).includes(to.id);
    }
    if (to.layer === 'experience' && from.layer === 'projects') {
      return (to.projects || []).includes(from.id);
    }
    return true;
  }
  function follow(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(id);
  }
  return (
    <svg
      className={`network-svg ${intro ? 'is-firing' : ''} ${mini ? 'mini-svg' : ''}`}
      viewBox={overview ? bounds(points) : `0 0 ${width} ${height}`}
      role="group"
      aria-label={mini ? 'Network minimap' : overview ? 'Full portfolio network' : 'Portfolio network'}
    >
      <defs>
        <radialGradient id={`node-fill-${mode}`}>
          <stop offset="0%" stopColor="#243b49" />
          <stop offset="100%" stopColor="#101b24" />
        </radialGradient>
      </defs>
      <g className={!overview ? 'world-transform' : undefined} style={{ transform }}>
        {edges.map(({ from, to, layerIndex }) => (
          <path key={`${from.id}-${to.id}`}
            d={edgePath(points.get(from.id), points.get(to.id), vertical)}
            pathLength="1"
            className={`edge ${from.id === selected || to.id === selected ? 'connected' : ''} ${skill ? (isHighlightedEdge(from, to) ? 'lit' : 'dim') : ''}`}
            style={{ '--delay': `${layerIndex * 320}ms` }}
          />
        ))}
        {[...points.entries()].map(([id, point]) => {
          const node = layout.groups[point.layerIndex][point.index];
          const active = id === selected;
          const large = active && !overview;
          const radius = mini ? 24 : large ? 58 : 28;
          const label = node.title.length > 23 ? node.title.slice(0, 21) + '…' : node.title;
          const initials = String(node.nodeText || node.title.slice(0, 2)).trim();
          const clipId = `node-clip-${mode}-${id}`;
          const compact = vertical && overview;
          const words = label.split(' ');
          const lines = compact && words.length > 1
            ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')]
            : [compact && label.length > 13 ? label.slice(0, 12) + '…' : label];
          return (
            <a key={id} href={`#${encodeURIComponent(id)}`} onClick={e => follow(e, id)}
              data-node-id={id}
              className={`network-node ${active ? 'active' : ''} ${node.placeholder ? 'untrained' : ''} ${skill && !active ? (highlighted.has(id) ? 'lit' : 'dim') : ''}`}
              aria-label={`${node.title}, ${layers[point.layerIndex].label}`}
              aria-current={active ? 'page' : undefined}
              style={{ '--delay': `${point.layerIndex * 320 + 160}ms` }}>
              <g transform={`translate(${point.x} ${point.y})`}>
                <circle className="node-halo" r={radius + 7} />
                <circle className="node-disc" r={radius} fill={`url(#node-fill-${mode})`} />
                {large && <circle className="node-core" r={radius - 8} />}
                {!mini && <>
                  {node.image ? <>
                    <defs><clipPath id={clipId}><circle r={radius * 0.82} /></clipPath></defs>
                    <image href={import.meta.env.BASE_URL + node.image.replace(/^\//, '')}
                      x={-radius * 0.82} y={-radius * 0.82} width={radius * 1.64} height={radius * 1.64}
                      preserveAspectRatio="xMidYMid meet" clipPath={`url(#${clipId})`} />
                  </> : <text className="node-symbol" textAnchor="middle" dominantBaseline="central"
                    style={{ fontSize: Math.min(radius * 1.05, radius * 1.5 / (initials.length * 0.65)) }}>
                    {initials}
                  </text>}
                  {!large && <text className="node-label" y={radius + 20} textAnchor="middle">
                    {lines.map((line, i) => <tspan key={i} x="0" dy={i ? 13 : 0}>{line}</tspan>)}
                  </text>}
                </>}
              </g>
            </a>
          );
        })}
      </g>
    </svg>
  );
}
