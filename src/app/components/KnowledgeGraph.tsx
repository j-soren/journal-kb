'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import type { Entry, Tag } from '@/app/types';
import { 
  generateGraphData, 
  getGraphStats,
  findShortestPath,
  type GraphNode, 
  type GraphLink, 
  type GraphData,
  type GraphFilters 
} from '@/app/lib/graphUtils';

interface KnowledgeGraphProps {
  entries: Entry[];
  tags: Tag[];
  onNodeClick?: (node: GraphNode) => void;
  onNodeHover?: (node: GraphNode | null) => void;
  className?: string;
  width?: number;
  height?: number;
}

export default function KnowledgeGraph({ 
  entries, 
  tags, 
  onNodeClick,
  onNodeHover,
  className = '',
  width = 800, 
  height = 600 
}: KnowledgeGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [filters, setFilters] = useState<GraphFilters>({});
  const [showControls, setShowControls] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // D3 simulation refs
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Generate graph data when entries, tags, or filters change
  useEffect(() => {
    setIsLoading(true);
    const data = generateGraphData(entries, tags, filters);
    setGraphData(data);
    setIsLoading(false);
  }, [entries, tags, filters]);

  // Initialize and update D3 visualization
  useEffect(() => {
    if (!svgRef.current || graphData.nodes.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const containerWidth = containerRef.current?.clientWidth || width;
    const containerHeight = containerRef.current?.clientHeight || height;

    svg.attr('width', containerWidth).attr('height', containerHeight);

    // Create main group for zooming/panning
    const g = svg.append('g').attr('class', 'main-group');

    // Setup zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);
    zoomRef.current = zoom;

    // Create arrow markers for directed edges
    svg.append('defs').selectAll('marker')
      .data(['entry-tag', 'entry-entry'])
      .enter().append('marker')
      .attr('id', d => `arrow-${d}`)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 15)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', d => d === 'entry-tag' ? '#64748B' : '#94A3B8')
      .attr('opacity', 0.6);

    // Create force simulation
    const simulation = d3.forceSimulation<GraphNode>(graphData.nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(graphData.links)
        .id(d => d.id)
        .distance(d => d.type === 'entry-tag' ? 50 : 80)
        .strength(d => d.strength * 0.3)
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(containerWidth / 2, containerHeight / 2))
      .force('collision', d3.forceCollide().radius(d => d.size + 2));

    simulationRef.current = simulation;

    // Create links
    const link = g.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(graphData.links)
      .enter().append('line')
      .attr('stroke', d => d.type === 'entry-tag' ? '#64748B' : '#94A3B8')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', d => Math.sqrt(d.strength * 3))
      .attr('marker-end', d => `url(#arrow-${d.type})`);

    // Create nodes
    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('circle')
      .data(graphData.nodes)
      .enter().append('circle')
      .attr('r', d => d.size)
      .attr('fill', d => d.color)
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')
      .call(d3.drag<SVGCircleElement, GraphNode>()
        .on('start', (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on('end', (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
      );

    // Add labels
    const label = g.append('g')
      .attr('class', 'labels')
      .selectAll('text')
      .data(graphData.nodes)
      .enter().append('text')
      .text(d => d.label)
      .attr('font-size', d => Math.max(10, d.size * 0.8))
      .attr('font-family', 'system-ui, sans-serif')
      .attr('fill', '#374151')
      .attr('text-anchor', 'middle')
      .attr('dy', '.35em')
      .style('pointer-events', 'none')
      .style('user-select', 'none');

    // Node interactions
    node
      .on('click', (event, d) => {
        event.stopPropagation();
        setSelectedNode(d);
        onNodeClick?.(d);
      })
      .on('mouseenter', (event, d) => {
        setHoveredNode(d);
        onNodeHover?.(d);
        
        // Highlight connected nodes
        const connectedNodeIds = new Set<string>();
        graphData.links.forEach(link => {
          const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
          const targetId = typeof link.target === 'string' ? link.target : link.target.id;
          
          if (sourceId === d.id) connectedNodeIds.add(targetId);
          if (targetId === d.id) connectedNodeIds.add(sourceId);
        });

        node.attr('opacity', n => n.id === d.id || connectedNodeIds.has(n.id) ? 1 : 0.3);
        link.attr('opacity', l => {
          const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
          const targetId = typeof l.target === 'string' ? l.target : l.target.id;
          return sourceId === d.id || targetId === d.id ? 1 : 0.1;
        });
        label.attr('opacity', n => n.id === d.id || connectedNodeIds.has(n.id) ? 1 : 0.3);
      })
      .on('mouseleave', () => {
        setHoveredNode(null);
        onNodeHover?.(null);
        
        // Reset highlighting
        node.attr('opacity', 1);
        link.attr('opacity', 0.6);
        label.attr('opacity', 1);
      });

    // Update positions on simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as GraphNode).x!)
        .attr('y1', d => (d.source as GraphNode).y!)
        .attr('x2', d => (d.target as GraphNode).x!)
        .attr('y2', d => (d.target as GraphNode).y!);

      node
        .attr('cx', d => d.x!)
        .attr('cy', d => d.y!);

      label
        .attr('x', d => d.x!)
        .attr('y', d => d.y!);
    });

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [graphData, width, height, onNodeClick, onNodeHover]);

  const handleZoomReset = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    
    const svg = d3.select(svgRef.current);
    svg.transition().duration(750).call(
      zoomRef.current.transform,
      d3.zoomIdentity
    );
  }, []);

  const handleZoomFit = useCallback(() => {
    if (!svgRef.current || !zoomRef.current || graphData.nodes.length === 0) return;

    const svg = d3.select(svgRef.current);
    const containerWidth = containerRef.current?.clientWidth || width;
    const containerHeight = containerRef.current?.clientHeight || height;

    // Calculate bounds
    const xExtent = d3.extent(graphData.nodes, d => d.x!) as [number, number];
    const yExtent = d3.extent(graphData.nodes, d => d.y!) as [number, number];
    
    if (!xExtent[0] || !yExtent[0]) return;

    const padding = 50;
    const graphWidth = xExtent[1] - xExtent[0] + padding * 2;
    const graphHeight = yExtent[1] - yExtent[0] + padding * 2;
    
    const scale = Math.min(
      containerWidth / graphWidth,
      containerHeight / graphHeight,
      2
    );

    const centerX = (xExtent[0] + xExtent[1]) / 2;
    const centerY = (yExtent[0] + yExtent[1]) / 2;
    
    const transform = d3.zoomIdentity
      .translate(containerWidth / 2 - scale * centerX, containerHeight / 2 - scale * centerY)
      .scale(scale);

    svg.transition().duration(750).call(
      zoomRef.current.transform,
      transform
    );
  }, [graphData.nodes, width, height]);

  const stats = getGraphStats(graphData);

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-lg ${className}`} style={{ width, height }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">Generating knowledge graph...</p>
        </div>
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-lg ${className}`} style={{ width, height }}>
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <p className="text-slate-500 dark:text-slate-400 text-lg mb-2">No connections found</p>
          <p className="text-slate-400 dark:text-slate-500 text-sm">Create entries with tags to see the knowledge graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative bg-white dark:bg-slate-900 rounded-lg border ${className}`}>
      {/* Controls */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <button
          onClick={() => setShowControls(!showControls)}
          className="p-2 bg-white dark:bg-slate-800 border rounded-lg shadow-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          title="Toggle Controls"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
          </svg>
        </button>

        {showControls && (
          <div className="bg-white dark:bg-slate-800 border rounded-lg shadow-lg p-3 space-y-2">
            <button
              onClick={handleZoomReset}
              className="block w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
            >
              Reset Zoom
            </button>
            <button
              onClick={handleZoomFit}
              className="block w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
            >
              Fit to View
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="absolute top-4 left-4 z-10 bg-white dark:bg-slate-800 border rounded-lg shadow-lg p-3">
        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span>{stats.entryNodes} entries</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>{stats.tagNodes} tags</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {stats.totalLinks} connections
          </div>
        </div>
      </div>

      {/* Node Info */}
      {(selectedNode || hoveredNode) && (
        <div className="absolute bottom-4 left-4 z-10 bg-white dark:bg-slate-800 border rounded-lg shadow-lg p-3 max-w-xs">
          {(() => {
            const node = selectedNode || hoveredNode;
            const data = node?.data;
            return (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div 
                    className="w-4 h-4 rounded-full" 
                    style={{ backgroundColor: node?.color }}
                  ></div>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {node?.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {node?.type}
                  </span>
                </div>
                {node?.type === 'entry' && (
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    <p>Created: {new Date((data as Entry).created_at).toLocaleDateString()}</p>
                    <p>Tags: {(data as Entry).tags.length}</p>
                  </div>
                )}
                {node?.type === 'tag' && (
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    <p>Usage: {(data as Tag).entry_count || 0} entries</p>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* SVG Container */}
      <div ref={containerRef} className="w-full h-full">
        <svg
          ref={svgRef}
          className="w-full h-full"
          style={{ minHeight: height }}
        />
      </div>
    </div>
  );
}