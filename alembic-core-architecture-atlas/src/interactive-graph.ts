import cytoscape from 'cytoscape';
import elk from 'cytoscape-elk';
import { elements } from './graph-model.ts';
import type { Graph } from '../schemas/model.ts';
cytoscape.use(elk);
export function createInteractive(
  graph: Graph,
  target: HTMLElement,
  onEvidence: (id: string) => void,
  onNode: (id: string) => void,
) {
  const palette = getComputedStyle(target);
  const tone = (name: string) => palette.getPropertyValue(name).trim();
  const cy = cytoscape({
    container: target,
    elements: elements(graph),
    layout: {
      name: 'elk',
      fit: false,
      nodeDimensionsIncludeLabels: true,
      elk: {
        algorithm: 'layered',
        'elk.direction': 'DOWN',
        'elk.spacing.nodeNode': '50',
        'elk.layered.spacing.nodeNodeBetweenLayers': '80',
      },
    } as cytoscape.LayoutOptions,
    style: [
      {
        selector: 'node',
        style: {
          label: 'data(label)',
          shape: 'round-rectangle',
          'background-color': tone('--diagram-public-fill'),
          'border-color': tone('--diagram-public-stroke'),
          'border-width': 1,
          width: 190,
          height: 52,
          'text-wrap': 'wrap',
          'text-overflow-wrap': 'anywhere',
          'text-max-width': '180px',
          'font-size': 12,
          'text-valign': 'center',
          'text-halign': 'center',
          color: tone('--foreground'),
        },
      },
      {
        selector: 'edge',
        style: {
          label: 'data(label)',
          'font-size': 11,
          color: tone('--foreground'),
          'curve-style': 'bezier',
          'target-arrow-shape': 'triangle',
          'line-color': tone('--diagram-edge'),
          'target-arrow-color': tone('--diagram-edge'),
        },
      },
    ],
  });
  // Canvas 不会自动跟随 CSS 变量，主题改变时更新已打开的交互依赖图。
  const observer = new MutationObserver(() => {
    if (cy.destroyed()) return;
    cy.style()
      .selector('node')
      .style({
        'background-color': tone('--diagram-public-fill'),
        'border-color': tone('--diagram-public-stroke'),
        color: tone('--foreground'),
      })
      .selector('edge')
      .style({
        'line-color': tone('--diagram-edge'),
        'target-arrow-color': tone('--diagram-edge'),
        color: tone('--foreground'),
      })
      .update();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  cy.one('destroy', () => observer.disconnect());
  cy.on('tap', 'node', (event) => onNode(event.target.id()));
  cy.on('tap', 'edge', (event) => onEvidence(event.target.id()));
  cy.one('layoutstop', () => {
    if (cy.destroyed()) return;
    cy.fit(undefined, 24);
  });

  return cy;
}
