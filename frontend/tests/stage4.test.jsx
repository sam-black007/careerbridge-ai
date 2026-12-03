import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActivityTimeline,
  BarDistributionChart,
  ChartContainer,
  CircularProgressRing,
  LineAreaTrendChart,
  PipelineFunnel,
  RadarSkillChart,
  buildAreaPath,
  buildLinePath,
  buildLinePoints,
  buildRadarGeometry,
  calcFunnelConversions,
  calcPercent,
  clamp,
  computeAxisScale,
  formatCompactCount,
  formatPercent,
} from '../src/components/charts';

describe('Stage 4 Chart Utilities (Pure Math & Guards)', () => {
  it('clamps numeric values and guards non-finite inputs', () => {
    expect(clamp(125, 0, 100)).toBe(100);
    expect(clamp(-15, 0, 100)).toBe(0);
    expect(clamp(42, 0, 100)).toBe(42);
    expect(clamp(NaN, 0, 100)).toBe(0);
    expect(clamp(null, 5, 50)).toBe(5);
    expect(clamp(undefined, 10, 50)).toBe(10);
  });

  it('computes percentages with divide-by-zero protection', () => {
    expect(calcPercent(25, 100)).toBe(25);
    expect(calcPercent(1, 3, 1)).toBe(33.3);
    expect(calcPercent(10, 0)).toBe(0);
    expect(calcPercent(10, -5)).toBe(0);
    expect(calcPercent(0, 0)).toBe(0);
    expect(calcPercent(null, 50)).toBe(0);
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(84.2, 0)).toBe('84%');
  });

  it('computes recruitment funnel conversions safely including zero-count stages', () => {
    const funnel = calcFunnelConversions([
      { key: 'applied', label: 'Applied', count: 100 },
      { key: 'shortlisted', label: 'Shortlisted', count: 40 },
      { key: 'interview', label: 'Interview', count: 10 },
      { key: 'offered', label: 'Offered', count: 2 },
    ]);

    expect(funnel).toHaveLength(4);
    expect(funnel[0].conversionFromPrev).toBe(100);
    expect(funnel[1].conversionFromPrev).toBe(40);
    expect(funnel[2].conversionFromPrev).toBe(25);
    expect(funnel[3].conversionFromPrev).toBe(20);
    expect(funnel[3].conversionFromTop).toBe(2);

    const zeroFunnel = calcFunnelConversions([
      { key: 'applied', label: 'Applied', count: 0 },
      { key: 'shortlisted', label: 'Shortlisted', count: 0 },
      { key: 'interview', label: 'Interview', count: 0 },
      { key: 'offered', label: 'Offered', count: 0 },
    ]);
    zeroFunnel.forEach((stage) => {
      expect(Number.isFinite(stage.conversionFromPrev)).toBe(true);
      expect(Number.isFinite(stage.conversionFromTop)).toBe(true);
      expect(stage.conversionFromPrev).toBe(0);
      expect(stage.barWidthPercent).toBe(0);
    });

    // Null/empty falls back to canonical 4-stage default
    expect(calcFunnelConversions(null)).toHaveLength(4);
  });

  it('computes axis scales cleanly for empty, all-zero, and normal datasets', () => {
    const emptyScale = computeAxisScale([]);
    expect(emptyScale.domainMax).toBeGreaterThan(emptyScale.domainMin);
    expect(emptyScale.ticks.length).toBeGreaterThanOrEqual(2);

    const zeroScale = computeAxisScale([0, 0, 0]);
    expect(zeroScale.domainMin).toBe(0);
    expect(zeroScale.domainMax).toBeGreaterThan(0);

    const normalScale = computeAxisScale([12, 48, 95]);
    expect(normalScale.domainMin).toBeLessThanOrEqual(12);
    expect(normalScale.domainMax).toBeGreaterThanOrEqual(95);
  });

  it('builds SVG line, area, and radar geometry safely', () => {
    expect(buildLinePoints([]).points).toEqual([]);
    expect(buildLinePath([])).toBe('');
    expect(buildAreaPath([], 200)).toBe('');

    const single = buildLinePoints([{ label: 'Jan', value: 10 }]);
    expect(single.points).toHaveLength(1);
    expect(buildAreaPath(single.points, single.baselineY)).toContain('Z');

    const radar = buildRadarGeometry([
      { skill: 'React', candidate: 120, required: 80 },
      { skill: 'Node', candidate: 75, required: 70 },
      { skill: 'SQL', candidate: 60, required: 85 },
    ]);
    expect(radar.vertices[0].candidate).toBe(100);
    expect(radar.gridPolygons).toHaveLength(4);
    expect(formatCompactCount(1500)).toBe('1.5k');
  });
});

describe('Stage 4 Carbon Noir Chart Components', () => {
  it('renders ChartContainer states and Data Table alternative', () => {
    const loadingHtml = renderToStaticMarkup(
      <ChartContainer title="Match Velocity" loading />
    );
    expect(loadingHtml).toContain('aria-busy="true"');

    const unavailableHtml = renderToStaticMarkup(
      <ChartContainer title="Match Velocity" unavailable />
    );
    expect(unavailableHtml).toContain('Unavailable');

    const emptyHtml = renderToStaticMarkup(
      <ChartContainer title="Match Velocity" empty emptyMessage="Nothing yet" />
    );
    expect(emptyHtml).toContain('Nothing yet');

    const tableHtml = renderToStaticMarkup(
      <ChartContainer
        title="Match Velocity"
        subtitle="Weekly"
        defaultView="table"
        tableData={{
          columns: [
            { key: 'week', label: 'Week' },
            { key: 'count', label: 'Count', align: 'right' },
          ],
          rows: [{ week: 'W1', count: 14 }],
        }}
      >
        <div>Chart body</div>
      </ChartContainer>
    );
    expect(tableHtml).toContain('<table');
    expect(tableHtml).toContain('Chart View');
    expect(tableHtml).toContain('tabular-nums');
    expect(tableHtml).toContain('14');
  });

  it('renders CircularProgressRing with accessible progressbar attributes and clamping', () => {
    const html = renderToStaticMarkup(
      <CircularProgressRing value={135} max={100} label="Match Score" />
    );
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toContain('aria-valuemax="100"');
    expect(html).toContain('tabular-nums');
    expect(html).toContain('100%');
    expect(html).toContain('#8275FF');
  });

  it('renders PipelineFunnel without NaN on zero-count stages', () => {
    const html = renderToStaticMarkup(
      <PipelineFunnel
        stages={[
          { key: 'applied', label: 'Applied', count: 0 },
          { key: 'shortlisted', label: 'Shortlisted', count: 0 },
          { key: 'interview', label: 'Interview', count: 0 },
          { key: 'offered', label: 'Offered', count: 0 },
        ]}
      />
    );
    expect(html).toContain('Applied');
    expect(html).toContain('Shortlisted');
    expect(html).toContain('Interview');
    expect(html).toContain('Offered');
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('Infinity');
  });

  it('renders BarDistributionChart, LineAreaTrendChart, RadarSkillChart, and ActivityTimeline', () => {
    const barHtml = renderToStaticMarkup(
      <BarDistributionChart
        data={[
          { label: 'Eligible', value: 18 },
          { label: 'Ineligible', value: 0 },
        ]}
      />
    );
    expect(barHtml).toContain('Eligible');
    expect(barHtml).toContain('18');
    expect(barHtml).not.toContain('NaN');

    const lineHtml = renderToStaticMarkup(
      <LineAreaTrendChart
        data={[
          { label: 'Mon', value: 4 },
          { label: 'Tue', value: 9 },
        ]}
      />
    );
    expect(lineHtml).toContain('<svg');
    expect(lineHtml).toContain('#8275FF');

    const radarHtml = renderToStaticMarkup(
      <RadarSkillChart
        data={[
          { skill: 'React', candidate: 85, required: 80 },
          { skill: 'Node.js', candidate: 70, required: 75 },
          { skill: 'MongoDB', candidate: 65, required: 60 },
        ]}
      />
    );
    expect(radarHtml).toContain('React');
    expect(radarHtml).toContain('#FF792F');

    const timelineHtml = renderToStaticMarkup(
      <ActivityTimeline
        events={[
          {
            status: 'shortlisted',
            description: 'Moved to technical screen',
            timestamp: '2026-12-01T10:00:00.000Z',
          },
        ]}
      />
    );
    expect(timelineHtml).toContain('shortlisted');
    expect(timelineHtml).toContain('Moved to technical screen');
  });
});
