import type { Algorithm, AlgorithmResult, Point, ControlDefinition } from '../types';

export class DBSCAN implements Algorithm {
  name = 'DBSCAN';
  description = 'Density-Based Spatial Clustering of Applications with Noise. Groups points that are closely packed together.';

  controls: ControlDefinition[] = [
    { id: 'eps', label: 'Epsilon (Radius)', type: 'slider', min: 10, max: 100, step: 1, default: 40 },
    { id: 'minSamples', label: 'Min Samples', type: 'slider', min: 2, max: 10, step: 1, default: 3 }
  ];

  params: Record<string, any> = {};

  run(points: Point[], params: Record<string, any>, _width: number, _height: number): AlgorithmResult {
    const eps = params.eps || 40;
    const minSamples = params.minSamples || 3;

    if (points.length === 0) return { metrics: { 'Status': 'Add points' } };

    const labels: number[] = new Array(points.length).fill(-2); 
    let clusterCount = 0;

    const getNeighbors = (idx: number) => {
      const neighbors: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const d = Math.sqrt(Math.pow(points[i].x - points[idx].x, 2) + Math.pow(points[i].y - points[idx].y, 2));
        if (d <= eps) neighbors.push(i);
      }
      return neighbors;
    };

    for (let i = 0; i < points.length; i++) {
      if (labels[i] !== -2) continue;

      const neighbors = getNeighbors(i);
      if (neighbors.length < minSamples) {
        labels[i] = -1; // Noise
      } else {
        const clusterId = clusterCount++;
        labels[i] = clusterId;
        
        const queue = [...neighbors.filter(n => n !== i)];
        for (let j = 0; j < queue.length; j++) {
          const neighborIdx = queue[j];
          if (labels[neighborIdx] === -1) labels[neighborIdx] = clusterId;
          if (labels[neighborIdx] !== -2) continue;

          labels[neighborIdx] = clusterId;
          const nextNeighbors = getNeighbors(neighborIdx);
          if (nextNeighbors.length >= minSamples) {
            queue.push(...nextNeighbors.filter(n => !queue.includes(n)));
          }
        }
      }
    }

    return {
      metrics: {
        'Clusters': clusterCount,
        'Noise Points': labels.filter(l => l === -1).length
      },
      data: { labels, eps }
    };
  }

  render(ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number): void {
    ctx.save();
    if (!result.data) {
      for (const p of points) {
        ctx.beginPath(); ctx.fillStyle = '#333'; ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    const { labels, eps } = result.data;
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const label = labels[i];

      if (label === -1) {
        ctx.beginPath();
        ctx.fillStyle = '#ccc';
        ctx.strokeStyle = '#999';
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.fillStyle = colors[label % colors.length];
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.beginPath();
        ctx.strokeStyle = colors[label % colors.length];
        ctx.globalAlpha = 0.1;
        ctx.arc(p.x, p.y, eps, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }
    }
    ctx.restore();
  }
}
