import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';
import { EVIDENCE_CARDS } from './EvidenceStrip';

describe('EvidenceStrip', () => {
  it('every named path exists in the repo', () => {
    for (const c of EVIDENCE_CARDS) for (const p of c.paths) expect(existsSync(resolve(import.meta.dirname, '../../..', p)), p).toBe(true);
  });

  it('shows the three cards and the provenance line', () => {
    const { screen } = renderApp();
    expect(screen.getByRole('heading', { name: 'How this check was built' })).toBeInTheDocument();
    expect(screen.getByText('Ran in this browser \u00b7 Rule-based reader \u00b7 Simulated receiver')).toBeInTheDocument();
    for (const c of EVIDENCE_CARDS) {
      expect(screen.getByText(c.label)).toBeInTheDocument();
      expect(screen.getByText(c.sentence)).toBeInTheDocument();
    }
    expect(screen.getByRole('region', { name: 'How this check was built' }).querySelectorAll('li')).toHaveLength(3);
  });
});