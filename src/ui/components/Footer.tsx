// Footer: LS-20, LS-03, LS-10 and the non-affiliation line.
import { LS } from '../../core/strings';
import '../styles/evidence.css';
import type { SectionProps } from './types';

export const NOT_AFFILIATED = 'Not affiliated with or endorsed by Swift, ISO, Kiro or Amazon Web Services.';

export function Footer(_props: SectionProps) {
  return (
    <footer className="site-footer">
      <p>{LS.returnedGlossary}</p>
      <p>{LS.notSchemaValidated}</p>
      <p>{LS.instructionNotOutcome}</p>
      <p>{NOT_AFFILIATED}</p>
    </footer>
  );
}