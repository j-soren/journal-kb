import type { Entry, Tag } from '@/app/types';

export interface GraphNode {
  id: string;
  type: 'entry' | 'tag';
  label: string;
  size: number;
  color: string;
  data: Entry | Tag;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  strength: number;
  type: 'entry-tag' | 'entry-entry';
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface GraphFilters {
  minConnections?: number;
  selectedTags?: string[];
  dateRange?: { start: Date; end: Date };
  nodeTypes?: ('entry' | 'tag')[];
  searchQuery?: string;
}

/**
 * Generate graph data from entries and tags
 */
export function generateGraphData(
  entries: Entry[], 
  tags: Tag[], 
  filters: GraphFilters = {}
): GraphData {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeMap = new Map<string, GraphNode>();
  
  // Apply filters
  let filteredEntries = entries;
  
  if (filters.dateRange) {
    filteredEntries = filteredEntries.filter(entry => {
      const entryDate = new Date(entry.created_at);
      return entryDate >= filters.dateRange!.start && entryDate <= filters.dateRange!.end;
    });
  }
  
  if (filters.searchQuery) {
    const query = filters.searchQuery.toLowerCase();
    filteredEntries = filteredEntries.filter(entry => 
      entry.title?.toLowerCase().includes(query) ||
      entry.content?.toLowerCase().includes(query)
    );
  }
  
  if (filters.selectedTags && filters.selectedTags.length > 0) {
    filteredEntries = filteredEntries.filter(entry =>
      filters.selectedTags!.some(tagId =>
        entry.tags.some(tag => tag.id === tagId)
      )
    );
  }

  // Create entry nodes
  if (!filters.nodeTypes || filters.nodeTypes.includes('entry')) {
    filteredEntries.forEach(entry => {
      const connectionCount = entry.tags.length;
      
      if (filters.minConnections && connectionCount < filters.minConnections) {
        return;
      }
      
      const node: GraphNode = {
        id: `entry-${entry.id}`,
        type: 'entry',
        label: entry.title || 'Untitled',
        size: Math.max(8, Math.min(20, 8 + connectionCount * 2)),
        color: '#3B82F6', // Blue for entries
        data: entry
      };
      
      nodes.push(node);
      nodeMap.set(node.id, node);
    });
  }

  // Create tag nodes and collect connections
  const tagConnections = new Map<string, number>();
  filteredEntries.forEach(entry => {
    entry.tags.forEach(tag => {
      tagConnections.set(tag.id, (tagConnections.get(tag.id) || 0) + 1);
    });
  });

  if (!filters.nodeTypes || filters.nodeTypes.includes('tag')) {
    tags.forEach(tag => {
      const connectionCount = tagConnections.get(tag.id) || 0;
      
      if (connectionCount === 0) return; // Skip unconnected tags
      if (filters.minConnections && connectionCount < filters.minConnections) {
        return;
      }
      
      const node: GraphNode = {
        id: `tag-${tag.id}`,
        type: 'tag',
        label: tag.name,
        size: Math.max(6, Math.min(16, 6 + connectionCount * 1.5)),
        color: getTagColor(tag.name),
        data: tag
      };
      
      nodes.push(node);
      nodeMap.set(node.id, node);
    });
  }

  // Create entry-tag links
  filteredEntries.forEach(entry => {
    const entryNode = nodeMap.get(`entry-${entry.id}`);
    if (!entryNode) return;
    
    entry.tags.forEach(tag => {
      const tagNode = nodeMap.get(`tag-${tag.id}`);
      if (!tagNode) return;
      
      links.push({
        source: entryNode.id,
        target: tagNode.id,
        strength: 1,
        type: 'entry-tag'
      });
    });
  });

  // Create entry-entry links based on shared tags
  if (!filters.nodeTypes || filters.nodeTypes.includes('entry')) {
    const entryNodes = nodes.filter(n => n.type === 'entry');
    
    for (let i = 0; i < entryNodes.length; i++) {
      for (let j = i + 1; j < entryNodes.length; j++) {
        const entry1 = entryNodes[i].data as Entry;
        const entry2 = entryNodes[j].data as Entry;
        
        const sharedTags = getSharedTags(entry1, entry2);
        if (sharedTags.length > 0) {
          const strength = Math.min(1, sharedTags.length * 0.3);
          
          links.push({
            source: entryNodes[i].id,
            target: entryNodes[j].id,
            strength,
            type: 'entry-entry'
          });
        }
      }
    }
  }

  return { nodes, links };
}

/**
 * Get shared tags between two entries
 */
function getSharedTags(entry1: Entry, entry2: Entry): Tag[] {
  return entry1.tags.filter(tag1 => 
    entry2.tags.some(tag2 => tag2.id === tag1.id)
  );
}

/**
 * Generate color for tag based on name hash
 */
function getTagColor(name: string): string {
  const colors = [
    '#EF4444', // Red
    '#F59E0B', // Amber
    '#10B981', // Emerald
    '#3B82F6', // Blue
    '#8B5CF6', // Violet
    '#EC4899', // Pink
    '#14B8A6', // Teal
    '#F97316', // Orange
    '#84CC16', // Lime
    '#6366F1', // Indigo
  ];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
}

/**
 * Get node statistics
 */
export function getGraphStats(data: GraphData): {
  totalNodes: number;
  entryNodes: number;
  tagNodes: number;
  totalLinks: number;
  entryTagLinks: number;
  entryEntryLinks: number;
  avgConnections: number;
  mostConnectedNodes: GraphNode[];
} {
  const entryNodes = data.nodes.filter(n => n.type === 'entry');
  const tagNodes = data.nodes.filter(n => n.type === 'tag');
  const entryTagLinks = data.links.filter(l => l.type === 'entry-tag');
  const entryEntryLinks = data.links.filter(l => l.type === 'entry-entry');
  
  const connectionCounts = new Map<string, number>();
  data.links.forEach(link => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;
    
    connectionCounts.set(sourceId, (connectionCounts.get(sourceId) || 0) + 1);
    connectionCounts.set(targetId, (connectionCounts.get(targetId) || 0) + 1);
  });
  
  const avgConnections = data.nodes.length > 0 
    ? Array.from(connectionCounts.values()).reduce((sum, count) => sum + count, 0) / data.nodes.length 
    : 0;
  
  const mostConnectedNodes = data.nodes
    .map(node => ({ ...node, connections: connectionCounts.get(node.id) || 0 }))
    .sort((a, b) => b.connections - a.connections)
    .slice(0, 5);
  
  return {
    totalNodes: data.nodes.length,
    entryNodes: entryNodes.length,
    tagNodes: tagNodes.length,
    totalLinks: data.links.length,
    entryTagLinks: entryTagLinks.length,
    entryEntryLinks: entryEntryLinks.length,
    avgConnections,
    mostConnectedNodes: mostConnectedNodes.map(({ connections, ...node }) => node)
  };
}

/**
 * Find shortest path between two nodes
 */
export function findShortestPath(
  data: GraphData, 
  startId: string, 
  endId: string
): GraphNode[] | null {
  if (startId === endId) return [data.nodes.find(n => n.id === startId)!];
  
  const adjacencyMap = new Map<string, string[]>();
  
  // Build adjacency list
  data.links.forEach(link => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;
    
    if (!adjacencyMap.has(sourceId)) adjacencyMap.set(sourceId, []);
    if (!adjacencyMap.has(targetId)) adjacencyMap.set(targetId, []);
    
    adjacencyMap.get(sourceId)!.push(targetId);
    adjacencyMap.get(targetId)!.push(sourceId);
  });
  
  // BFS to find shortest path
  const queue: { id: string; path: string[] }[] = [{ id: startId, path: [startId] }];
  const visited = new Set<string>([startId]);
  
  while (queue.length > 0) {
    const { id: currentId, path } = queue.shift()!;
    
    const neighbors = adjacencyMap.get(currentId) || [];
    for (const neighborId of neighbors) {
      if (neighborId === endId) {
        const finalPath = [...path, neighborId];
        return finalPath.map(nodeId => data.nodes.find(n => n.id === nodeId)!);
      }
      
      if (!visited.has(neighborId)) {
        visited.add(neighborId);
        queue.push({ id: neighborId, path: [...path, neighborId] });
      }
    }
  }
  
  return null; // No path found
}

/**
 * Get connected components
 */
export function getConnectedComponents(data: GraphData): GraphNode[][] {
  const visited = new Set<string>();
  const components: GraphNode[][] = [];
  
  const adjacencyMap = new Map<string, string[]>();
  
  // Build adjacency list
  data.links.forEach(link => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;
    
    if (!adjacencyMap.has(sourceId)) adjacencyMap.set(sourceId, []);
    if (!adjacencyMap.has(targetId)) adjacencyMap.set(targetId, []);
    
    adjacencyMap.get(sourceId)!.push(targetId);
    adjacencyMap.get(targetId)!.push(sourceId);
  });
  
  // DFS to find connected components
  function dfs(nodeId: string, component: GraphNode[]) {
    visited.add(nodeId);
    const node = data.nodes.find(n => n.id === nodeId);
    if (node) component.push(node);
    
    const neighbors = adjacencyMap.get(nodeId) || [];
    neighbors.forEach(neighborId => {
      if (!visited.has(neighborId)) {
        dfs(neighborId, component);
      }
    });
  }
  
  data.nodes.forEach(node => {
    if (!visited.has(node.id)) {
      const component: GraphNode[] = [];
      dfs(node.id, component);
      components.push(component);
    }
  });
  
  return components.sort((a, b) => b.length - a.length);
}